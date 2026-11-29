import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Download,
  Film,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ClipSegmentSpec,
  buildFixedDurationClips,
  buildUncompressedZip,
  detectAudioEnergyPeaks,
  detectSilenceSplitRanges,
  formatSecToTimecode,
  parseChapterTimestamps,
  sanitizeFileSlug,
  validateClipRanges,
} from '../../core/phase2/videoPart1Helpers';

const MAX_LONG_VIDEO_BYTES = 350 * 1024 * 1024;

interface GeneratedClipItem {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  url: string;
  ext: string;
  mime: string;
  sizeBytes: number;
  bytes: Uint8Array;
}

type SplitterMode = 'custom' | 'fixed' | 'energy' | 'silence' | 'chapters' | 'scene';

function initialModeFromPreset(preset?: string): SplitterMode {
  if (preset === 'fixed-split' || preset === 'multi-split') return 'fixed';
  if (preset === 'auto-clip' || preset === 'highlights') return 'energy';
  if (preset === 'silence-split') return 'silence';
  if (preset === 'chapters') return 'chapters';
  if (preset === 'scene-split') return 'scene';
  return 'custom';
}

function initialAspectFromPreset(preset?: string): 'native' | '9:16-crop' | '9:16-blur' | '1:1' | '16:9' {
  if (preset === 'youtube-shorts' || preset === 'instagram-reels' || preset === 'tiktok') return '9:16-crop';
  if (preset === 'podcast') return '1:1';
  return 'native';
}

export function pickSupportedVideoMime(preferred: 'auto' | 'webm' | 'mp4'): { mime: string; ext: string; fallbackNote?: string } {
  if (typeof MediaRecorder === 'undefined') {
    return { mime: 'video/webm', ext: 'webm', fallbackNote: 'MediaRecorder unavailable in this browser.' };
  }
  const mp4Candidates = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4'];
  const webmCandidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

  if (preferred === 'mp4') {
    const okMp4 = mp4Candidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (okMp4) return { mime: okMp4, ext: 'mp4' };
    const okWebm = webmCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    return { mime: okWebm, ext: 'webm', fallbackNote: 'Native MP4 MediaRecorder is not enabled in this browser engine; exported clean WebM instead.' };
  }
  if (preferred === 'auto') {
    const okMp4 = mp4Candidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (okMp4) return { mime: okMp4, ext: 'mp4' };
  }
  const okWebm = webmCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  return { mime: okWebm, ext: 'webm' };
}

export function probeVideoMetadata(url: string): Promise<{ w: number; h: number; dur: number }> {
  return new Promise((resolve, reject) => {
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => {
      const w = probe.videoWidth || 1280;
      const h = probe.videoHeight || 720;
      if (Number.isFinite(probe.duration) && probe.duration > 0) {
        resolve({ w, h, dur: probe.duration });
        return;
      }
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        probe.ontimeupdate = null;
        probe.onseeked = null;
        const d = Number.isFinite(probe.duration) && probe.duration > 0 ? probe.duration : 0;
        resolve({ w, h, dur: d });
      };
      probe.ontimeupdate = finish;
      probe.onseeked = finish;
      probe.currentTime = 1e7;
      setTimeout(finish, 900);
    };
    probe.onerror = () => reject(new Error('decode'));
    probe.src = url;
  });
}

export const LongVideoClipperWorkbench: React.FC<{ preset?: string }> = ({ preset = 'long-clipper' }) => {
  const [videoUrl, setVideoUrl] = useState('');
  const [meta, setMeta] = useState<{ name: string; w: number; h: number; dur: number; sizeMb: number } | null>(null);
  const [currentPlaySec, setCurrentPlaySec] = useState(0);

  const [mode, setMode] = useState<SplitterMode>(() => initialModeFromPreset(preset));
  const [aspectMode, setAspectMode] = useState<'native' | '9:16-crop' | '9:16-blur' | '1:1' | '16:9'>(() => initialAspectFromPreset(preset));
  const [formatPref, setFormatPref] = useState<'auto' | 'webm' | 'mp4'>('auto');
  const [bitrateMbps, setBitrateMbps] = useState<number>(3);
  const [includeAudio, setIncludeAudio] = useState<boolean>(true);
  const [podcastBanner, setPodcastBanner] = useState<string>(preset === 'podcast' ? 'Podcast Highlight' : '');

  const [fixedChunkSec, setFixedChunkSec] = useState<number>(preset === 'tiktok' || preset === 'instagram-reels' ? 15 : 30);
  const [peakMaxCount, setPeakMaxCount] = useState<number>(4);
  const [peakDurSec, setPeakDurSec] = useState<number>(15);
  const [chaptersText, setChaptersText] = useState<string>('00:00 Opening Hook\n00:15 Core Point\n00:30 Summary');

  const [ranges, setRanges] = useState<ClipSegmentSpec[]>([
    { id: 'c1', title: 'Clip 1', startSec: 0, endSec: 5, source: 'manual' },
  ]);

  const [generatedClips, setGeneratedClips] = useState<GeneratedClipItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const playerRef = useRef<HTMLVideoElement | null>(null);
  const cancelRef = useRef<boolean>(false);

  useEffect(() => {
    setMode(initialModeFromPreset(preset));
    setAspectMode(initialAspectFromPreset(preset));
  }, [preset]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      generatedClips.forEach((c) => URL.revokeObjectURL(c.url));
    };
  }, [videoUrl, generatedClips]);

  const handleLoadVideo = async (file: File) => {
    setError('');
    setNotice('');
    if (file.size > MAX_LONG_VIDEO_BYTES) {
      setError('Video exceeds the 350 MiB browser memory safety cap.');
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const info = await probeVideoMetadata(url);
      setMeta({
        name: file.name,
        w: info.w,
        h: info.h,
        dur: info.dur,
        sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)),
      });
      setVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setRanges([
        {
          id: 'c1',
          title: 'Clip 01',
          startSec: 0,
          endSec: Number(Math.min(Math.max(0.5, info.dur), 15).toFixed(2)),
          source: 'manual',
        },
      ]);
    } catch {
      URL.revokeObjectURL(url);
      setError('This video codec cannot be decoded natively in your browser. Try H.264 MP4 or VP8/VP9 WebM.');
    }
  };

  const applyFixedSplit = () => {
    if (!meta) return;
    setError('');
    const built = buildFixedDurationClips(meta.dur, fixedChunkSec, 'Part');
    if (!built.length) {
      setError('Video duration is too short for fixed splitting.');
      return;
    }
    setRanges(built);
    setNotice(`Prepared ${built.length} fixed ${fixedChunkSec}s clip segment(s). Edit or remove any row before generating.`);
  };

  const applyChapterSplit = () => {
    if (!meta) return;
    setError('');
    const parsed = parseChapterTimestamps(chaptersText, meta.dur);
    if (parsed.errors.length && !parsed.clips.length) {
      setError(parsed.errors[0]);
      return;
    }
    setRanges(parsed.clips);
    setNotice(`Parsed ${parsed.clips.length} chapter clip(s).`);
  };

  const runAudioPeakOrSilenceScan = async (kind: 'energy' | 'silence') => {
    if (!videoUrl || !meta) return;
    setError('');
    setNotice('');
    setAnalyzing(true);
    try {
      const resp = await fetch(videoUrl);
      const arr = await resp.arrayBuffer();
      const actx = new AudioContext();
      const decoded = await actx.decodeAudioData(arr);
      await actx.close();
      const pcm = decoded.getChannelData(0);

      const found =
        kind === 'energy'
          ? detectAudioEnergyPeaks(pcm, decoded.sampleRate, Math.min(peakDurSec, meta.dur), peakMaxCount)
          : detectSilenceSplitRanges(pcm, decoded.sampleRate, 0.7, 0.015);

      if (!found.length) {
        setError(
          kind === 'energy'
            ? 'No distinct audio amplitude peaks detected. Falling back to fixed intervals or manual ranges.'
            : 'No clear silence pauses found in this audio track.'
        );
        return;
      }
      setRanges(found);
      setNotice(
        kind === 'energy'
          ? `Audio-Energy Peak Detector suggested ${found.length} loudest moment(s) using Web Audio RMS measurement.`
          : `Silence-Aware Splitter detected ${found.length} natural speech segment(s).`
      );
    } catch {
      setError('Could not decode audio track for waveform analysis (video may be silent). Use Fixed Split or Manual Ranges.');
    } finally {
      setAnalyzing(false);
    }
  };

  const runSceneDeltaScan = async () => {
    if (!videoUrl || !meta) return;
    setError('');
    setNotice('');
    setAnalyzing(true);
    try {
      const v = document.createElement('video');
      v.src = videoUrl;
      v.muted = true;
      await new Promise<void>((res, rej) => {
        v.onloadeddata = () => res();
        v.onerror = () => rej(new Error('load'));
      });
      const sampleW = 64;
      const sampleH = 36;
      const c = document.createElement('canvas');
      c.width = sampleW;
      c.height = sampleH;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('canvas');

      const stepSec = Math.max(0.5, Math.min(3, meta.dur / 24));
      let prevLuma: Float32Array | null = null;
      const cuts: number[] = [0];

      for (let t = 0; t < meta.dur - 0.3; t += stepSec) {
        v.currentTime = t;
        await new Promise<void>((r) => {
          v.onseeked = () => r();
        });
        ctx.drawImage(v, 0, 0, sampleW, sampleH);
        const rgba = ctx.getImageData(0, 0, sampleW, sampleH).data;
        const curLuma = new Float32Array(sampleW * sampleH);
        let diffSum = 0;
        for (let i = 0; i < curLuma.length; i++) {
          const lum = 0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
          curLuma[i] = lum;
          if (prevLuma) diffSum += Math.abs(lum - prevLuma[i]);
        }
        if (prevLuma && diffSum / curLuma.length > 26 && t - cuts[cuts.length - 1] >= 2.0) {
          cuts.push(Number(t.toFixed(2)));
        }
        prevLuma = curLuma;
      }
      cuts.push(Number(meta.dur.toFixed(2)));

      const built: ClipSegmentSpec[] = [];
      for (let i = 0; i < cuts.length - 1 && built.length < 25; i++) {
        if (cuts[i + 1] - cuts[i] >= 0.4) {
          built.push({
            id: `scene-${i + 1}`,
            title: `Scene ${String(i + 1).padStart(2, '0')} (${formatSecToTimecode(cuts[i])})`,
            startSec: cuts[i],
            endSec: cuts[i + 1],
            source: 'manual',
          });
        }
      }
      setRanges(built);
      setNotice(`Frame-Luma Scene Scanner found ${built.length} visual segment(s).`);
    } catch {
      setError('Scene scanning failed on this video.');
    } finally {
      setAnalyzing(false);
    }
  };

  const addRangeRow = () => {
    const maxD = meta?.dur || 60;
    const lastEnd = ranges.length ? ranges[ranges.length - 1].endSec : 0;
    const nextStart = Math.min(Math.max(0, maxD - 1), lastEnd);
    const nextEnd = Math.min(maxD, nextStart + 10);
    setRanges((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}-${prev.length}`,
        title: `Clip ${String(prev.length + 1).padStart(2, '0')}`,
        startSec: Number(nextStart.toFixed(2)),
        endSec: Number(nextEnd.toFixed(2)),
        source: 'manual',
      },
    ]);
  };

  const generateAllClips = async () => {
    if (!videoUrl || !meta) return;
    if (typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder API is unavailable in this browser.');
      return;
    }

    const check = validateClipRanges(ranges, meta.dur);
    if (!check.valid) {
      setError(check.errors[0] || 'Check clip timestamps.');
      return;
    }

    cancelRef.current = false;
    setError('');
    setNotice('');
    setBusy(true);

    const { mime, ext, fallbackNote } = pickSupportedVideoMime(formatPref);
    if (fallbackNote) setNotice(fallbackNote);

    const produced: GeneratedClipItem[] = [];
    try {
      for (let i = 0; i < check.normalized.length; i++) {
        if (cancelRef.current) break;
        const spec = check.normalized[i];
        setProgressText(`Rendering clip ${i + 1} of ${check.normalized.length}: "${spec.title}" (${formatSecToTimecode(spec.startSec)}–${formatSecToTimecode(spec.endSec)})`);

        const v = document.createElement('video');
        v.src = videoUrl;
        v.playsInline = true;
        v.muted = !includeAudio;

        await new Promise<void>((res, rej) => {
          v.onloadeddata = () => res();
          v.onerror = () => rej(new Error('Video decode failed'));
        });

        let outW = meta.w;
        let outH = meta.h;
        if (aspectMode === '9:16-crop' || aspectMode === '9:16-blur') {
          outW = 720;
          outH = 1280;
        } else if (aspectMode === '1:1') {
          const s = Math.min(720, Math.min(meta.w, meta.h));
          outW = s;
          outH = s;
        } else if (aspectMode === '16:9') {
          outW = Math.min(1280, meta.w);
          outH = Math.round((outW * 9) / 16);
        } else {
          const scale = Math.min(1, 1280 / Math.max(meta.w, meta.h));
          outW = Math.max(2, Math.round((meta.w * scale) / 2) * 2);
          outH = Math.max(2, Math.round((meta.h * scale) / 2) * 2);
        }

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D unavailable');

        const canvasStream = canvas.captureStream(30);
        const combinedTracks = [...canvasStream.getVideoTracks()];
        let audioCtx: AudioContext | null = null;

        if (includeAudio) {
          try {
            audioCtx = new AudioContext();
            const srcNode = audioCtx.createMediaElementSource(v);
            const destNode = audioCtx.createMediaStreamDestination();
            srcNode.connect(destNode);
            // Do not route to speakers during batch encode unless muted fallback needed
            destNode.stream.getAudioTracks().forEach((tr) => combinedTracks.push(tr));
          } catch {
            // Video may have no audio track; continue cleanly with video-only track
          }
        }

        const stream = new MediaStream(combinedTracks);
        const chunks: BlobPart[] = [];
        const recorder = new MediaRecorder(stream, {
          mimeType: mime,
          videoBitsPerSecond: Math.round(bitrateMbps * 1_000_000),
        });
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        const recDone = new Promise<void>((res) => {
          recorder.onstop = () => res();
        });

        v.currentTime = spec.startSec;
        await new Promise<void>((r) => {
          let done = false;
          const ok = () => {
            if (done) return;
            done = true;
            r();
          };
          v.onseeked = ok;
          setTimeout(ok, 450);
        });

        recorder.start(200);
        let rafId = 0;

        const renderFrame = () => {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, outW, outH);

          if (aspectMode === '9:16-blur') {
            ctx.save();
            ctx.filter = 'blur(18px) brightness(0.65)';
            const coverScale = Math.max(outW / meta.w, outH / meta.h);
            const cw = meta.w * coverScale;
            const ch = meta.h * coverScale;
            ctx.drawImage(v, (outW - cw) / 2, (outH - ch) / 2, cw, ch);
            ctx.restore();
            const fitScale = Math.min(outW / meta.w, outH / meta.h);
            const fw = meta.w * fitScale;
            const fh = meta.h * fitScale;
            ctx.drawImage(v, (outW - fw) / 2, (outH - fh) / 2, fw, fh);
          } else {
            const coverScale = Math.max(outW / meta.w, outH / meta.h);
            const dw = meta.w * coverScale;
            const dh = meta.h * coverScale;
            ctx.drawImage(v, (outW - dw) / 2, (outH - dh) / 2, dw, dh);
          }

          if (podcastBanner.trim()) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.fillRect(0, 0, outW, 44);
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(podcastBanner.trim().slice(0, 60), outW / 2, 22);
          }

          if (!v.paused && !v.ended && v.currentTime < spec.endSec && !cancelRef.current) {
            rafId = requestAnimationFrame(renderFrame);
          }
        };

        try {
          await v.play();
        } catch {
          v.muted = true;
          await v.play();
        }
        renderFrame();

        const clipMs = Math.max(300, (spec.endSec - spec.startSec) * 1000);
        await new Promise<void>((resolve) => {
          const checkTimer = window.setInterval(() => {
            if (cancelRef.current || v.ended || v.currentTime >= spec.endSec) {
              window.clearInterval(checkTimer);
              v.pause();
              cancelAnimationFrame(rafId);
              resolve();
            }
          }, 80);
          window.setTimeout(() => {
            window.clearInterval(checkTimer);
            v.pause();
            cancelAnimationFrame(rafId);
            resolve();
          }, clipMs + 300);
        });

        if (recorder.state !== 'inactive') recorder.stop();
        await recDone;
        stream.getTracks().forEach((t) => t.stop());
        if (audioCtx) {
          try {
            await audioCtx.close();
          } catch {}
        }

        if (!cancelRef.current) {
          const blob = new Blob(chunks, { type: mime });
          const bytes = new Uint8Array(await blob.arrayBuffer());
          produced.push({
            id: `${spec.id}-${Date.now()}`,
            title: spec.title,
            startSec: spec.startSec,
            endSec: spec.endSec,
            url: URL.createObjectURL(blob),
            ext,
            mime,
            sizeBytes: blob.size,
            bytes,
          });
        }
      }

      if (produced.length) {
        setGeneratedClips((prev) => [...prev, ...produced]);
      }
      setProgressText(cancelRef.current ? 'Generation cancelled.' : `Completed ${produced.length} short clip(s).`);
    } catch {
      setError('Clip generation encountered a browser codec error.');
    } finally {
      setBusy(false);
    }
  };

  const renameGeneratedClip = (id: string, nextTitle: string) => {
    setGeneratedClips((prev) => prev.map((c) => (c.id === id ? { ...c, title: nextTitle } : c)));
  };

  const deleteGeneratedClip = (id: string) => {
    setGeneratedClips((prev) => {
      const target = prev.find((c) => c.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((c) => c.id !== id);
    });
  };

  const downloadAllAsZip = () => {
    if (!generatedClips.length) return;
    const used = new Set<string>();
    const entries = generatedClips.map((c, idx) => {
      let base = sanitizeFileSlug(c.title, `clip-${idx + 1}`);
      if (used.has(base)) base = `${base}-${idx + 1}`;
      used.add(base);
      return { name: `${base}.${c.ext}`, data: c.bytes };
    });
    const zipBytes = buildUncompressedZip(entries);
    const zipBlob = new Blob([zipBytes.slice().buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFileSlug(meta?.name.replace(/\.[^.]+$/, '') || 'omnitools-clips')}-clips.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const downloadAllIndividually = () => {
    generatedClips.forEach((c, idx) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = c.url;
        a.download = `${sanitizeFileSlug(c.title, `clip-${idx + 1}`)}.${c.ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, idx * 250);
    });
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Scissors className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Long Video to Short Clips Studio</span>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
          100% Browser Local · No Uploads
        </span>
      </div>

      {/* Upload Dropzone */}
      <label className="flex items-center justify-center gap-2 min-h-[52px] px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4 shrink-0" />
        <span>
          {meta
            ? `${meta.name} (${meta.w}×${meta.h} · ${formatSecToTimecode(meta.dur, meta.dur >= 3600)} · ${meta.sizeMb} MB)`
            : 'Upload Long Video (MP4 / WebM / MOV, max 350 MiB)'}
        </span>
        <input
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleLoadVideo(f);
          }}
        />
      </label>

      {/* Source Video Preview Player */}
      {videoUrl && meta && (
        <div className="space-y-2">
          <video
            ref={playerRef}
            controls
            src={videoUrl}
            onTimeUpdate={(e) => setCurrentPlaySec(e.currentTarget.currentTime)}
            className="w-full max-h-72 rounded-lg bg-slate-950 border border-slate-200 dark:border-slate-800"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
            <span>Playhead: {currentPlaySec.toFixed(2)}s / {meta.dur.toFixed(2)}s</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!ranges.length) return;
                  const lastIdx = ranges.length - 1;
                  setRanges((prev) =>
                    prev.map((r, idx) =>
                      idx === lastIdx ? { ...r, startSec: Number(currentPlaySec.toFixed(2)) } : r
                    )
                  );
                }}
                className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-sans font-medium"
              >
                Set Last Clip Start = Playhead
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!ranges.length) return;
                  const lastIdx = ranges.length - 1;
                  setRanges((prev) =>
                    prev.map((r, idx) =>
                      idx === lastIdx ? { ...r, endSec: Number(currentPlaySec.toFixed(2)) } : r
                    )
                  );
                }}
                className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-sans font-medium"
              >
                Set Last Clip End = Playhead
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mode Switcher */}
      {meta && (
        <>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
            {(
              [
                ['custom', 'Custom Ranges'],
                ['fixed', 'Fixed Duration Split'],
                ['energy', 'Audio Peak Clips'],
                ['silence', 'Silence-Aware Split'],
                ['chapters', 'Chapter Timestamps'],
                ['scene', 'Scene-Cut Scan'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMode(k)}
                className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
                  mode === k
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === 'fixed' && (
            <div className="flex flex-wrap items-end gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-xs">
              <div>
                <label className="block font-medium mb-1">Clip Length (seconds)</label>
                <div className="flex items-center gap-1.5">
                  {[15, 30, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setFixedChunkSec(sec)}
                      className={`px-2.5 py-1.5 rounded-md border font-mono ${
                        fixedChunkSec === sec
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                  <input
                    type="number"
                    min={2}
                    max={600}
                    value={fixedChunkSec}
                    onChange={(e) => setFixedChunkSec(Math.max(2, Number(e.target.value) || 30))}
                    aria-label="Custom split interval in seconds"
                    className="w-20 min-h-[34px] px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={applyFixedSplit}
                className="min-h-[36px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold"
              >
                Build Fixed Clip Queue
              </button>
            </div>
          )}

          {mode === 'energy' && (
            <div className="flex flex-wrap items-end gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-xs">
              <div>
                <label className="block font-medium mb-1">Highlight Window (sec)</label>
                <input
                  type="number"
                  min={3}
                  max={120}
                  value={peakDurSec}
                  onChange={(e) => setPeakDurSec(Math.max(3, Number(e.target.value) || 15))}
                  className="w-24 min-h-[36px] px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Top Peaks</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={peakMaxCount}
                  onChange={(e) => setPeakMaxCount(Math.min(12, Math.max(1, Number(e.target.value) || 4)))}
                  className="w-20 min-h-[36px] px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void runAudioPeakOrSilenceScan('energy')}
                className="min-h-[36px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{analyzing ? 'Scanning Audio RMS...' : 'Find Loud Audio-Energy Peaks'}</span>
              </button>
            </div>
          )}

          {mode === 'silence' && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-xs">
              <span>Detects silent pauses (&ge;0.7s) in the audio waveform to split speech into clean segments.</span>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void runAudioPeakOrSilenceScan('silence')}
                className="min-h-[36px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold shrink-0"
              >
                {analyzing ? 'Analyzing Pauses...' : 'Detect Speech Segments'}
              </button>
            </div>
          )}

          {mode === 'chapters' && (
            <div className="space-y-2 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-xs">
              <label className="block font-medium">Chapter Lines (mm:ss Title)</label>
              <textarea
                rows={3}
                value={chaptersText}
                onChange={(e) => setChaptersText(e.target.value)}
                className="w-full p-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
              />
              <button
                type="button"
                onClick={applyChapterSplit}
                className="min-h-[36px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold"
              >
                Parse Chapters to Clips
              </button>
            </div>
          )}

          {mode === 'scene' && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-xs">
              <span>Samples video frame luminance changes to propose cut points across scene shifts.</span>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => void runSceneDeltaScan()}
                className="min-h-[36px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold shrink-0"
              >
                {analyzing ? 'Scanning Frames...' : 'Detect Visual Scene Cuts'}
              </button>
            </div>
          )}

          {/* Editable Clip Queue */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span>Queued Clips ({ranges.length})</span>
              <button
                type="button"
                onClick={addRangeRow}
                className="min-h-[32px] px-3 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Custom Clip Range</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              {ranges.map((r, idx) => (
                <div key={r.id} className="p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs bg-white dark:bg-slate-900">
                  <div className="sm:col-span-5">
                    <label className="sr-only" htmlFor={`clip-title-${r.id}`}>Clip {idx + 1} title</label>
                    <input
                      id={`clip-title-${r.id}`}
                      type="text"
                      value={r.title}
                      onChange={(e) => setRanges((prev) => prev.map((x) => (x.id === r.id ? { ...x, title: e.target.value } : x)))}
                      className="w-full min-h-[34px] px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <span className="text-slate-500">Start</span>
                    <input
                      type="number"
                      min={0}
                      max={meta.dur}
                      step={0.1}
                      aria-label={`Clip ${idx + 1} start seconds`}
                      value={r.startSec}
                      onChange={(e) => setRanges((prev) => prev.map((x) => (x.id === r.id ? { ...x, startSec: Number(e.target.value) || 0 } : x)))}
                      className="w-full min-h-[34px] px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-1.5">
                    <span className="text-slate-500">End</span>
                    <input
                      type="number"
                      min={0.2}
                      max={meta.dur}
                      step={0.1}
                      aria-label={`Clip ${idx + 1} end seconds`}
                      value={r.endSec}
                      onChange={(e) => setRanges((prev) => prev.map((x) => (x.id === r.id ? { ...x, endSec: Number(e.target.value) || 0.2 } : x)))}
                      className="w-full min-h-[34px] px-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={ranges.length <= 1}
                      aria-label={`Remove queued range ${r.title}`}
                      onClick={() => setRanges((prev) => prev.filter((x) => x.id !== r.id))}
                      className="min-h-[34px] px-2 rounded-md text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Export Profile Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1">
            <div>
              <label className="block font-medium mb-1">Framing / Aspect</label>
              <select
                value={aspectMode}
                onChange={(e) => setAspectMode(e.target.value as typeof aspectMode)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="native">Original Framing</option>
                <option value="9:16-crop">9:16 Shorts/Reels (Center Crop)</option>
                <option value="9:16-blur">9:16 Vertical (Blurred Backdrop)</option>
                <option value="1:1">1:1 Square Feed</option>
                <option value="16:9">16:9 Landscape</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Output Format</label>
              <select
                value={formatPref}
                onChange={(e) => setFormatPref(e.target.value as typeof formatPref)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="auto">Auto Best (.mp4 or .webm)</option>
                <option value="webm">WebM (VP8/VP9 Universal)</option>
                <option value="mp4">MP4 (When browser supports)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Video Quality ({bitrateMbps} Mbps)</label>
              <select
                value={bitrateMbps}
                onChange={(e) => setBitrateMbps(Number(e.target.value))}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value={1.5}>Compact (1.5 Mbps)</option>
                <option value={3}>Balanced HD (3.0 Mbps)</option>
                <option value={5}>High Quality (5.0 Mbps)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Top Title Banner (Optional)</label>
              <input
                type="text"
                value={podcastBanner}
                onChange={(e) => setPodcastBanner(e.target.value)}
                placeholder="Optional top headline"
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs">
              <input type="checkbox" checked={includeAudio} onChange={(e) => setIncludeAudio(e.target.checked)} />
              <span>Preserve Audio Track when available</span>
            </label>

            <div className="flex flex-wrap items-center gap-2">
              {busy && (
                <button
                  type="button"
                  onClick={() => {
                    cancelRef.current = true;
                  }}
                  className="min-h-[40px] px-4 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void generateAllClips()}
                className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                <Film className="w-4 h-4" />
                <span>{busy ? 'Generating Short Clips...' : `Generate ${ranges.length} Short Clip(s)`}</span>
              </button>
            </div>
          </div>
        </>
      )}

      {progressText && (
        <div className="text-xs font-mono text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-lg px-3 py-2">
          {progressText}
        </div>
      )}
      {notice && <p className="text-xs text-slate-600 dark:text-slate-300">{notice}</p>}
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 font-medium">{error}</p>}

      {/* Generated Clips Library */}
      {generatedClips.length > 0 && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Generated Short Clips ({generatedClips.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadAllAsZip}
                className="min-h-[38px] px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Download All Clips (.ZIP)</span>
              </button>
              <button
                type="button"
                onClick={downloadAllIndividually}
                className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download All Separately</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {generatedClips.map((clip, idx) => (
              <div
                key={clip.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-3 space-y-2.5"
              >
                <video controls src={clip.url} className="w-full max-h-56 rounded bg-black" />
                <div className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`rename-${clip.id}`}>Rename clip {idx + 1}</label>
                  <input
                    id={`rename-${clip.id}`}
                    type="text"
                    value={clip.title}
                    onChange={(e) => renameGeneratedClip(clip.id, e.target.value)}
                    aria-label={`Rename clip ${clip.title}`}
                    className="flex-1 min-h-[34px] px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                  />
                  <button
                    type="button"
                    aria-label={`Delete clip ${clip.title}`}
                    onClick={() => deleteGeneratedClip(clip.id)}
                    className="min-h-[34px] px-2.5 rounded-md border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  <span>
                    {formatSecToTimecode(clip.startSec)}–{formatSecToTimecode(clip.endSec)} · {(clip.sizeBytes / 1024).toFixed(0)} KB · .{clip.ext.toUpperCase()}
                  </span>
                  <a
                    href={clip.url}
                    download={`${sanitizeFileSlug(clip.title, `clip-${idx + 1}`)}.${clip.ext}`}
                    className="min-h-[34px] px-3 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-sans font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
