import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Copy,
  Check,
  Download,
  Film,
  Music,
  Sliders,
  Upload,
} from 'lucide-react';
import {
  buildFixedDurationClips,
  buildUncompressedZip,
  encodeMjpegAvi,
  formatSecToTimecode,
  getActiveSubtitleText,
  parseSubtitleCues,
  sanitizeFileSlug,
} from '../../core/phase2/videoPart1Helpers';
import { pickSupportedVideoMime, probeVideoMetadata } from './LongVideoClipperWorkbench';

const MAX_MEDIA_BYTES = 250 * 1024 * 1024;

type WorkbenchGroup = 'convert' | 'audio' | 'visual' | 'time';

function inferGroup(preset?: string): WorkbenchGroup {
  if (!preset) return 'convert';
  if (['to-mp3', 'to-aac', 'to-ogg', 'volume-boost', 'audio-replace', 'music-mix'].includes(preset)) {
    return 'audio';
  }
  if (
    [
      'watermark',
      'text-overlay',
      'subtitle-burn',
      'brightness-contrast',
      'filters',
      'blur-pixelate',
    ].includes(preset)
  ) {
    return 'visual';
  }
  if (['reverse', 'loop', 'split-parts'].includes(preset)) {
    return 'time';
  }
  return 'convert';
}

function encodeWav16(samples: Float32Array, sampleRate: number): Blob {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

interface SplitPartOutput {
  name: string;
  url: string;
  ext: string;
  bytes: Uint8Array;
  sizeBytes: number;
}

export const VideoEffectsAndConverterWorkbench: React.FC<{ preset?: string }> = ({ preset = 'to-mp4' }) => {
  const [group, setGroup] = useState<WorkbenchGroup>(() => inferGroup(preset));
  const [videoUrl, setVideoUrl] = useState('');
  const [meta, setMeta] = useState<{ name: string; w: number; h: number; dur: number; sizeMb: number } | null>(null);

  // Convert / Resize / Clean Metadata
  const [targetContainer, setTargetContainer] = useState<'auto' | 'mp4' | 'webm' | 'avi' | 'mkv' | 'mov'>(() => {
    if (preset === 'to-webm' || preset === 'mp4-to-webm') return 'webm';
    if (preset === 'to-avi') return 'avi';
    if (preset === 'to-mkv') return 'mkv';
    if (preset === 'to-mov') return 'mov';
    if (preset === 'to-mp4' || preset === 'webm-to-mp4' || preset === 'mov-to-mp4') return 'mp4';
    return 'auto';
  });
  const [resMode, setResMode] = useState<'original' | '1080p' | '720p' | '480p' | 'custom'>(() => {
    if (preset === 'to-1080p') return '1080p';
    if (preset === 'to-720p') return '720p';
    if (preset === 'resize') return '720p';
    return 'original';
  });
  const [customW, setCustomW] = useState<number>(1280);
  const [customH, setCustomH] = useState<number>(720);
  const [stripMetadata, setStripMetadata] = useState<boolean>(preset === 'metadata-clean');
  const [bitrateMbps, setBitrateMbps] = useState<number>(3);

  // Audio Conversion & Mixing
  const [audioTarget, setAudioTarget] = useState<'wav' | 'ogg' | 'aac-mp4' | 'mp3-guide'>(() => {
    if (preset === 'to-ogg') return 'ogg';
    if (preset === 'to-aac') return 'aac-mp4';
    if (preset === 'to-mp3') return 'wav';
    return 'wav';
  });
  const [gainPercent, setGainPercent] = useState<number>(preset === 'volume-boost' ? 180 : 100);
  const [audioMode, setAudioMode] = useState<'extract' | 'boost-video' | 'replace-video' | 'mix-video'>(() => {
    if (preset === 'volume-boost') return 'boost-video';
    if (preset === 'audio-replace') return 'replace-video';
    if (preset === 'music-mix') return 'mix-video';
    return 'extract';
  });
  const [extraAudioUrl, setExtraAudioUrl] = useState('');
  const [extraAudioName, setExtraAudioName] = useState('');
  const [bgMusicGain, setBgMusicGain] = useState<number>(0.45);

  // Visual Filters, Watermark, Text, Subtitles, Blur
  const [brightness, setBrightness] = useState<number>(preset === 'brightness-contrast' ? 115 : 100);
  const [contrast, setContrast] = useState<number>(preset === 'brightness-contrast' ? 115 : 100);
  const [saturate, setSaturate] = useState<number>(preset === 'filters' ? 125 : 100);
  const [grayscale, setGrayscale] = useState<number>(0);
  const [sepia, setSepia] = useState<number>(0);
  const [blurPx, setBlurPx] = useState<number>(preset === 'blur-pixelate' ? 4 : 0);
  const [pixelSize, setPixelSize] = useState<number>(preset === 'blur-pixelate' ? 10 : 0);
  const [overlayText, setOverlayText] = useState<string>(
    preset === 'watermark' ? '© WORLD CALCULATOR' : preset === 'text-overlay' ? 'Key Highlight' : ''
  );
  const [overlayPos, setOverlayPos] = useState<'top-left' | 'bottom-right' | 'bottom-center' | 'center'>(
    preset === 'watermark' ? 'bottom-right' : 'bottom-center'
  );
  const [subtitlesText, setSubtitlesText] = useState<string>(
    preset === 'subtitle-burn'
      ? '1\n00:00:00,200 --> 00:00:04,500\nBurned-in captions directly in your browser'
      : ''
  );

  // Time Effects & Multi-Part Splitter
  const [timeAction, setTimeAction] = useState<'reverse' | 'loop' | 'split-parts'>(() => {
    if (preset === 'reverse') return 'reverse';
    if (preset === 'loop') return 'loop';
    return 'split-parts';
  });
  const [loopCount, setLoopCount] = useState<number>(2);
  const [splitCount, setSplitCount] = useState<number>(3);

  // Shared Output State
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [outMime, setOutMime] = useState('');
  const [outName, setOutName] = useState('');
  const [outSizeKb, setOutSizeKb] = useState(0);
  const [splitOutputs, setSplitOutputs] = useState<SplitPartOutput[]>([]);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const pixelScratchRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setGroup(inferGroup(preset));
  }, [preset]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (extraAudioUrl) URL.revokeObjectURL(extraAudioUrl);
      if (outUrl) URL.revokeObjectURL(outUrl);
      splitOutputs.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [videoUrl, extraAudioUrl, outUrl, splitOutputs]);

  const codecSupport = useMemo(() => {
    if (typeof MediaRecorder === 'undefined') {
      return { mp4: false, webm: false, mkv: false, oggAudio: false, aacAudio: false };
    }
    return {
      mp4: MediaRecorder.isTypeSupported('video/mp4;codecs=avc1.42E01E,mp4a.40.2') || MediaRecorder.isTypeSupported('video/mp4'),
      webm: MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') || MediaRecorder.isTypeSupported('video/webm'),
      mkv: MediaRecorder.isTypeSupported('video/x-matroska;codecs=avc1') || MediaRecorder.isTypeSupported('video/x-matroska'),
      oggAudio: MediaRecorder.isTypeSupported('audio/ogg;codecs=opus') || MediaRecorder.isTypeSupported('audio/ogg'),
      aacAudio: MediaRecorder.isTypeSupported('audio/mp4'),
    };
  }, []);

  const parsedSubCues = useMemo(() => parseSubtitleCues(subtitlesText), [subtitlesText]);

  const drawStyledFrame = (ctx: CanvasRenderingContext2D, source: HTMLVideoElement, w: number, h: number, timeSec: number) => {
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%) blur(${blurPx}px)`;
    if (pixelSize > 1) {
      if (!pixelScratchRef.current) pixelScratchRef.current = document.createElement('canvas');
      const sc = pixelScratchRef.current;
      const sw = Math.max(8, Math.floor(w / pixelSize));
      const sh = Math.max(8, Math.floor(h / pixelSize));
      sc.width = sw;
      sc.height = sh;
      const sctx = sc.getContext('2d');
      if (sctx) {
        sctx.drawImage(source, 0, 0, sw, sh);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sc, 0, 0, w, h);
        ctx.imageSmoothingEnabled = true;
      } else {
        ctx.drawImage(source, 0, 0, w, h);
      }
    } else {
      ctx.drawImage(source, 0, 0, w, h);
    }
    ctx.restore();

    if (overlayText.trim()) {
      ctx.save();
      ctx.font = `600 ${Math.max(16, Math.round(h * 0.04))}px sans-serif`;
      const txt = overlayText.trim().slice(0, 70);
      const metrics = ctx.measureText(txt);
      const padX = 14;
      const boxH = Math.max(28, Math.round(h * 0.065));
      let x = w / 2;
      let y = h - boxH;
      if (overlayPos === 'top-left') {
        ctx.textAlign = 'left';
        x = 20;
        y = 20;
      } else if (overlayPos === 'bottom-right') {
        ctx.textAlign = 'right';
        x = w - 20;
        y = h - boxH - 12;
      } else if (overlayPos === 'center') {
        ctx.textAlign = 'center';
        x = w / 2;
        y = h / 2 - boxH / 2;
      } else {
        ctx.textAlign = 'center';
        x = w / 2;
        y = h - boxH - 16;
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      const boxW = metrics.width + padX * 2;
      const boxX =
        overlayPos === 'top-left' ? x - padX / 2 : overlayPos === 'bottom-right' ? x - boxW + padX / 2 : x - boxW / 2;
      ctx.fillRect(boxX, y, boxW, boxH);
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x, y + boxH / 2);
      ctx.restore();
    }

    const activeSub = getActiveSubtitleText(parsedSubCues, timeSec);
    if (activeSub) {
      ctx.save();
      ctx.font = `600 ${Math.max(16, Math.round(h * 0.042))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = activeSub.split('\n').slice(0, 2);
      const lineH = Math.max(24, Math.round(h * 0.055));
      const boxH = lines.length * lineH + 12;
      const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28;
      const yTop = h - boxH - 22;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.fillRect((w - maxW) / 2, yTop, maxW, boxH);
      ctx.fillStyle = '#f8fafc';
      lines.forEach((line, idx) => {
        ctx.fillText(line, w / 2, yTop + 14 + idx * lineH + lineH / 3);
      });
      ctx.restore();
    }
  };

  // Update visual live preview canvas when frame/sliders change
  useEffect(() => {
    if (group !== 'visual' || !previewVideoRef.current || !previewCanvasRef.current || !meta) return;
    const v = previewVideoRef.current;
    const c = previewCanvasRef.current;
    c.width = Math.min(720, meta.w);
    c.height = Math.round((c.width * meta.h) / Math.max(1, meta.w));
    const ctx = c.getContext('2d');
    if (ctx && v.readyState >= 2) {
      drawStyledFrame(ctx, v, c.width, c.height, v.currentTime || 0);
    }
  });

  const handleVideoUpload = async (file: File) => {
    setError('');
    setStatusMsg('');
    if (file.size > MAX_MEDIA_BYTES) {
      setError('File exceeds 250 MiB browser memory limit.');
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
      setCustomW(info.w);
      setCustomH(info.h);
      setVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch {
      URL.revokeObjectURL(url);
      setError('This video codec cannot be decoded in your browser. Try H.264 MP4 or WebM.');
    }
  };

  const resolveOutputDimensions = (srcW: number, srcH: number): { w: number; h: number } => {
    if (resMode === '1080p') return { w: 1920, h: Math.round((1920 * srcH) / Math.max(1, srcW)) };
    if (resMode === '720p') return { w: 1280, h: Math.round((1280 * srcH) / Math.max(1, srcW)) };
    if (resMode === '480p') return { w: 854, h: Math.round((854 * srcH) / Math.max(1, srcW)) };
    if (resMode === 'custom') return { w: Math.max(160, Math.min(3840, customW)), h: Math.max(120, Math.min(2160, customH)) };
    const scale = Math.min(1, 1280 / Math.max(srcW, srcH));
    return { w: Math.max(2, Math.round((srcW * scale) / 2) * 2), h: Math.max(2, Math.round((srcH * scale) / 2) * 2) };
  };

  const saveBlobOutput = (blob: Blob, filename: string, mime: string) => {
    const nextUrl = URL.createObjectURL(blob);
    setOutUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setOutName(filename);
    setOutMime(mime);
    setOutSizeKb(Number((blob.size / 1024).toFixed(1)));
  };

  const runVideoConversionOrVisualExport = async () => {
    if (!videoUrl || !meta) return;
    setError('');
    setStatusMsg('');
    setBusy(true);
    try {
      const { w: targetW, h: targetH } = resolveOutputDimensions(meta.w, meta.h);
      const baseSlug = sanitizeFileSlug(meta.name.replace(/\.[^.]+$/, ''), 'video');

      // Pure TypeScript MJPEG AVI path
      if (group === 'convert' && targetContainer === 'avi') {
        setStatusMsg('Extracting JPEG frames for pure TypeScript RIFF .AVI container...');
        const v = document.createElement('video');
        v.src = videoUrl;
        v.muted = true;
        await new Promise<void>((res, rej) => {
          v.onloadeddata = () => res();
          v.onerror = () => rej(new Error('decode'));
        });
        const capDur = Math.min(meta.dur, 12);
        const fps = 10;
        const aviW = Math.min(640, targetW);
        const aviH = Math.round((aviW * targetH) / Math.max(1, targetW));
        const c = document.createElement('canvas');
        c.width = aviW;
        c.height = aviH;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');

        const frames: Uint8Array[] = [];
        const totalFrames = Math.max(2, Math.floor(capDur * fps));
        for (let i = 0; i < totalFrames; i++) {
          v.currentTime = Math.min(meta.dur - 0.02, (i / totalFrames) * capDur);
          await new Promise<void>((r) => {
            v.onseeked = () => r();
          });
          ctx.drawImage(v, 0, 0, aviW, aviH);
          const jpgBlob = await new Promise<Blob | null>((r) => c.toBlob((b) => r(b), 'image/jpeg', 0.82));
          if (jpgBlob) frames.push(new Uint8Array(await jpgBlob.arrayBuffer()));
        }
        const aviBytes = encodeMjpegAvi(frames, aviW, aviH, fps);
        const aviBlob = new Blob([aviBytes.slice().buffer], { type: 'video/x-msvideo' });
        saveBlobOutput(aviBlob, `${baseSlug}.avi`, 'video/x-msvideo');
        setStatusMsg(`Exported playable MJPEG .AVI (${frames.length} frames, ${aviW}×${aviH}).`);
        return;
      }

      if (typeof MediaRecorder === 'undefined') {
        setError('MediaRecorder API is unavailable in this browser.');
        return;
      }

      let mimePick = pickSupportedVideoMime(targetContainer === 'mp4' ? 'mp4' : 'webm');
      let ext = mimePick.ext;
      if (targetContainer === 'mkv') {
        if (MediaRecorder.isTypeSupported('video/x-matroska;codecs=avc1')) {
          mimePick = { mime: 'video/x-matroska;codecs=avc1', ext: 'mkv' };
          ext = 'mkv';
        } else if (MediaRecorder.isTypeSupported('video/x-matroska')) {
          mimePick = { mime: 'video/x-matroska', ext: 'mkv' };
          ext = 'mkv';
        } else {
          ext = 'mkv';
          setStatusMsg('Matroska (.mkv) uses EBML WebM bitstream; saved with compatible EBML stream.');
        }
      } else if (targetContainer === 'mov' && mimePick.fallbackNote) {
        setStatusMsg('QuickTime ProRes .MOV requires native FFmpeg; browser exported clean H.264/WebM (or copy FFmpeg CLI command below).');
      } else if (mimePick.fallbackNote) {
        setStatusMsg(mimePick.fallbackNote);
      }

      const v = document.createElement('video');
      v.src = videoUrl;
      v.playsInline = true;
      v.muted = false;
      await new Promise<void>((res, rej) => {
        v.onloadeddata = () => res();
        v.onerror = () => rej(new Error('decode'));
      });

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const canvasStream = canvas.captureStream(30);
      const tracks = [...canvasStream.getVideoTracks()];
      let actx: AudioContext | null = null;
      try {
        actx = new AudioContext();
        const src = actx.createMediaElementSource(v);
        const dest = actx.createMediaStreamDestination();
        src.connect(dest);
        dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
      } catch {
        // Silent video fallback
      }

      const recorder = new MediaRecorder(new MediaStream(tracks), {
        mimeType: mimePick.mime,
        videoBitsPerSecond: Math.round(bitrateMbps * 1_000_000),
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      const done = new Promise<void>((res) => {
        recorder.onstop = () => res();
      });

      const clipEnd = Math.min(meta.dur, 25);
      v.currentTime = 0;
      await new Promise<void>((r) => {
        v.onseeked = () => r();
      });

      recorder.start(200);
      let raf = 0;
      const tick = () => {
        drawStyledFrame(ctx, v, targetW, targetH, v.currentTime);
        if (!v.paused && !v.ended && v.currentTime < clipEnd) {
          raf = requestAnimationFrame(tick);
        }
      };

      setStatusMsg(`Rendering ${targetW}×${targetH} (${stripMetadata ? 'clean metadata' : 'local encode'})...`);
      await v.play();
      tick();

      await new Promise<void>((resolve) => {
        const timer = window.setInterval(() => {
          if (v.ended || v.currentTime >= clipEnd) {
            window.clearInterval(timer);
            v.pause();
            cancelAnimationFrame(raf);
            resolve();
          }
        }, 80);
      });

      if (recorder.state !== 'inactive') recorder.stop();
      await done;
      tracks.forEach((t) => t.stop());
      if (actx) {
        try {
          await actx.close();
        } catch {}
      }

      const blob = new Blob(chunks, { type: mimePick.mime });
      saveBlobOutput(blob, `${baseSlug}-${resMode}.${ext}`, mimePick.mime);
      setStatusMsg(`Finished ${targetW}×${targetH} .${ext.toUpperCase()} export (${(blob.size / 1024).toFixed(0)} KB).`);
    } catch {
      setError('Video export failed on this clip/browser codec combination.');
    } finally {
      setBusy(false);
    }
  };

  const runAudioStudioAction = async () => {
    if (!videoUrl || !meta) return;
    setError('');
    setStatusMsg('');
    setBusy(true);
    const baseSlug = sanitizeFileSlug(meta.name.replace(/\.[^.]+$/, ''), 'audio');

    try {
      if (audioMode === 'extract') {
        setStatusMsg('Decoding soundtrack via Web Audio API...');
        const resp = await fetch(videoUrl);
        const arr = await resp.arrayBuffer();
        const actx = new AudioContext();
        const decoded = await actx.decodeAudioData(arr);
        await actx.close();

        const gainFactor = gainPercent / 100;
        const ch0 = new Float32Array(decoded.length);
        const raw = decoded.getChannelData(0);
        for (let i = 0; i < raw.length; i++) {
          ch0[i] = Math.max(-1, Math.min(1, raw[i] * gainFactor));
        }

        if (audioTarget === 'ogg' && codecSupport.oggAudio) {
          const recCtx = new AudioContext();
          const buf = recCtx.createBuffer(1, ch0.length, decoded.sampleRate);
          buf.copyToChannel(ch0, 0);
          const bs = recCtx.createBufferSource();
          bs.buffer = buf;
          const dest = recCtx.createMediaStreamDestination();
          bs.connect(dest);
          const mime = MediaRecorder.isTypeSupported('audio/ogg;codecs=opus') ? 'audio/ogg;codecs=opus' : 'audio/ogg';
          const rec = new MediaRecorder(dest.stream, { mimeType: mime });
          const chunks: BlobPart[] = [];
          rec.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };
          const done = new Promise<void>((res) => {
            rec.onstop = () => res();
          });
          rec.start();
          bs.start();
          await new Promise((r) => setTimeout(r, Math.min(20000, decoded.duration * 1000) + 200));
          rec.stop();
          await done;
          await recCtx.close();
          const oggBlob = new Blob(chunks, { type: mime });
          saveBlobOutput(oggBlob, `${baseSlug}.ogg`, mime);
          setStatusMsg(`Exported OGG Opus soundtrack (${(oggBlob.size / 1024).toFixed(0)} KB).`);
        } else {
          const wavBlob = encodeWav16(ch0, decoded.sampleRate);
          saveBlobOutput(wavBlob, `${baseSlug}.wav`, 'audio/wav');
          setStatusMsg(
            audioTarget === 'wav'
              ? `Extracted lossless 16-bit PCM .WAV (${(wavBlob.size / 1024).toFixed(0)} KB).`
              : 'Browser MediaRecorder lacks native MP3/AAC standalone encoding; exported lossless PCM .WAV cleanly (FFmpeg command also shown below).'
          );
        }
        return;
      }

      // boost-video, replace-video, mix-video
      const v = document.createElement('video');
      v.src = videoUrl;
      v.playsInline = true;
      await new Promise<void>((res, rej) => {
        v.onloadeddata = () => res();
        v.onerror = () => rej(new Error('decode'));
      });

      const { w, h } = resolveOutputDimensions(meta.w, meta.h);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const actx = new AudioContext();
      const dest = actx.createMediaStreamDestination();

      if (audioMode === 'boost-video' || audioMode === 'mix-video') {
        const vSrc = actx.createMediaElementSource(v);
        const vGain = actx.createGain();
        vGain.gain.value = gainPercent / 100;
        vSrc.connect(vGain);
        vGain.connect(dest);
      } else {
        v.muted = true;
      }

      let bgAudioEl: HTMLAudioElement | null = null;
      if ((audioMode === 'replace-video' || audioMode === 'mix-video') && extraAudioUrl) {
        bgAudioEl = new Audio(extraAudioUrl);
        await new Promise<void>((res) => {
          if (!bgAudioEl) return res();
          bgAudioEl.onloadeddata = () => res();
          bgAudioEl.onerror = () => res();
        });
        const aSrc = actx.createMediaElementSource(bgAudioEl);
        const aGain = actx.createGain();
        aGain.gain.value = audioMode === 'replace-video' ? 1.0 : bgMusicGain;
        aSrc.connect(aGain);
        aGain.connect(dest);
      }

      const { mime, ext } = pickSupportedVideoMime('auto');
      const stream = new MediaStream([...canvas.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        rec.onstop = () => res();
      });

      const endT = Math.min(meta.dur, 25);
      v.currentTime = 0;
      await new Promise<void>((r) => {
        v.onseeked = () => r();
      });
      rec.start(200);
      let raf = 0;
      const draw = () => {
        ctx.drawImage(v, 0, 0, w, h);
        if (!v.paused && !v.ended && v.currentTime < endT) raf = requestAnimationFrame(draw);
      };
      await v.play();
      if (bgAudioEl) await bgAudioEl.play().catch(() => {});
      draw();

      await new Promise<void>((resolve) => {
        const timer = window.setInterval(() => {
          if (v.ended || v.currentTime >= endT) {
            window.clearInterval(timer);
            v.pause();
            if (bgAudioEl) bgAudioEl.pause();
            cancelAnimationFrame(raf);
            resolve();
          }
        }, 80);
      });

      if (rec.state !== 'inactive') rec.stop();
      await done;
      stream.getTracks().forEach((t) => t.stop());
      await actx.close();

      const blob = new Blob(chunks, { type: mime });
      saveBlobOutput(blob, `${baseSlug}-${audioMode}.${ext}`, mime);
      setStatusMsg(`Exported audio-processed video (.${ext.toUpperCase()}, ${(blob.size / 1024).toFixed(0)} KB).`);
    } catch {
      setError('Audio track decoding failed (check that video or extra audio file is valid).');
    } finally {
      setBusy(false);
    }
  };

  const runTimeOrSplitAction = async () => {
    if (!videoUrl || !meta) return;
    setError('');
    setStatusMsg('');
    setBusy(true);
    const baseSlug = sanitizeFileSlug(meta.name.replace(/\.[^.]+$/, ''), 'video');

    try {
      const { mime, ext } = pickSupportedVideoMime('auto');
      const v = document.createElement('video');
      v.src = videoUrl;
      v.muted = true;
      await new Promise<void>((res, rej) => {
        v.onloadeddata = () => res();
        v.onerror = () => rej(new Error('decode'));
      });

      const { w, h } = resolveOutputDimensions(meta.w, meta.h);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      if (timeAction === 'reverse') {
        setStatusMsg('Capturing frames for backward playback...');
        const capDur = Math.min(meta.dur, 8);
        const fps = 12;
        const count = Math.max(4, Math.floor(capDur * fps));
        const frames: ImageBitmap[] = [];
        for (let i = 0; i < count; i++) {
          v.currentTime = Math.min(meta.dur - 0.02, (i / count) * capDur);
          await new Promise<void>((r) => {
            v.onseeked = () => r();
          });
          ctx.drawImage(v, 0, 0, w, h);
          frames.push(await createImageBitmap(c));
        }

        const rec = new MediaRecorder(c.captureStream(fps), { mimeType: mime, videoBitsPerSecond: 2_500_000 });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        const done = new Promise<void>((res) => {
          rec.onstop = () => res();
        });
        rec.start(100);
        for (let i = frames.length - 1; i >= 0; i--) {
          ctx.drawImage(frames[i], 0, 0, w, h);
          frames[i].close();
          await new Promise((r) => setTimeout(r, Math.round(1000 / fps)));
        }
        rec.stop();
        await done;
        const blob = new Blob(chunks, { type: mime });
        saveBlobOutput(blob, `${baseSlug}-reversed.${ext}`, mime);
        setStatusMsg(`Reversed ${count} frames cleanly (.${ext.toUpperCase()}).`);
        return;
      }

      if (timeAction === 'loop') {
        setStatusMsg(`Recording ${loopCount}× seamless loop...`);
        const rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 2_500_000 });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        const done = new Promise<void>((res) => {
          rec.onstop = () => res();
        });
        rec.start(200);
        const segDur = Math.min(meta.dur, 8);

        for (let loopIdx = 0; loopIdx < loopCount; loopIdx++) {
          v.currentTime = 0;
          await new Promise<void>((r) => {
            v.onseeked = () => r();
          });
          let raf = 0;
          const render = () => {
            ctx.drawImage(v, 0, 0, w, h);
            if (!v.paused && !v.ended && v.currentTime < segDur) raf = requestAnimationFrame(render);
          };
          await v.play();
          render();
          await new Promise<void>((resolve) => {
            const t = window.setInterval(() => {
              if (v.ended || v.currentTime >= segDur) {
                window.clearInterval(t);
                v.pause();
                cancelAnimationFrame(raf);
                resolve();
              }
            }, 80);
          });
        }
        rec.stop();
        await done;
        const blob = new Blob(chunks, { type: mime });
        saveBlobOutput(blob, `${baseSlug}-${loopCount}x-loop.${ext}`, mime);
        setStatusMsg(`Exported ${loopCount}× looped video (.${ext.toUpperCase()}).`);
        return;
      }

      // split-parts
      const partDur = Math.max(0.5, meta.dur / Math.max(2, splitCount));
      const specs = buildFixedDurationClips(meta.dur, partDur, 'Part', 12);
      const partsOut: SplitPartOutput[] = [];
      for (let idx = 0; idx < specs.length; idx++) {
        const sp = specs[idx];
        setStatusMsg(`Splitting part ${idx + 1}/${specs.length} (${formatSecToTimecode(sp.startSec)}–${formatSecToTimecode(sp.endSec)})...`);
        const rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 2_500_000 });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => {
          if (e.data.size > 0) chunks.push(e.data);
        };
        const done = new Promise<void>((res) => {
          rec.onstop = () => res();
        });
        v.currentTime = sp.startSec;
        await new Promise<void>((r) => {
          v.onseeked = () => r();
        });
        rec.start(150);
        let raf = 0;
        const render = () => {
          ctx.drawImage(v, 0, 0, w, h);
          if (!v.paused && !v.ended && v.currentTime < sp.endSec) raf = requestAnimationFrame(render);
        };
        await v.play();
        render();
        await new Promise<void>((resolve) => {
          const timer = window.setInterval(() => {
            if (v.ended || v.currentTime >= sp.endSec) {
              window.clearInterval(timer);
              v.pause();
              cancelAnimationFrame(raf);
              resolve();
            }
          }, 80);
        });
        rec.stop();
        await done;
        const blob = new Blob(chunks, { type: mime });
        partsOut.push({
          name: `${baseSlug}-part-${idx + 1}.${ext}`,
          url: URL.createObjectURL(blob),
          ext,
          bytes: new Uint8Array(await blob.arrayBuffer()),
          sizeBytes: blob.size,
        });
      }
      setSplitOutputs(partsOut);
      setStatusMsg(`Split video into ${partsOut.length} downloadable part(s).`);
    } catch {
      setError('Time/split processing failed.');
    } finally {
      setBusy(false);
    }
  };

  const ffmpegCommandSnippet = useMemo(() => {
    const file = meta?.name || 'input.mp4';
    if (group === 'audio') {
      if (audioTarget === 'mp3-guide' || preset === 'to-mp3') {
        return `ffmpeg -i "${file}" -vn -codec:a libmp3lame -qscale:a 2 "${file.replace(/\.[^.]+$/, '')}.mp3"`;
      }
      if (audioTarget === 'aac-mp4' || preset === 'to-aac') {
        return `ffmpeg -i "${file}" -vn -c:a aac -b:a 192k "${file.replace(/\.[^.]+$/, '')}.m4a"`;
      }
      return `ffmpeg -i "${file}" -vn -c:a libvorbis -qscale:a 5 "${file.replace(/\.[^.]+$/, '')}.ogg"`;
    }
    if (targetContainer === 'mov') {
      return `ffmpeg -i "${file}" -c:v libx264 -pix_fmt yuv420p -c:a aac -f mov "${file.replace(/\.[^.]+$/, '')}.mov"`;
    }
    if (targetContainer === 'mkv') {
      return `ffmpeg -i "${file}" -c copy "${file.replace(/\.[^.]+$/, '')}.mkv"`;
    }
    return `ffmpeg -i "${file}" -vf "scale=${customW}:-2" -map_metadata -1 -c:v libx264 -crf 22 "${file.replace(/\.[^.]+$/, '')}.mp4"`;
  }, [meta?.name, group, audioTarget, preset, targetContainer, customW]);

  const downloadSplitZip = () => {
    if (!splitOutputs.length) return;
    const zipBytes = buildUncompressedZip(splitOutputs.map((p) => ({ name: p.name, data: p.bytes })));
    const url = URL.createObjectURL(new Blob([zipBytes.slice().buffer], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sanitizeFileSlug(meta?.name.replace(/\.[^.]+$/, '') || 'split-parts')}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Sliders className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Browser Video Converter & Effects Workbench</span>
        </div>
        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">WebM: {codecSupport.webm ? 'Yes' : 'No'}</span>
          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">MP4: {codecSupport.mp4 ? 'Yes' : 'No'}</span>
          <span className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">AVI/WAV: Native TS</span>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
        {(
          [
            ['convert', 'Format & Resize'],
            ['visual', 'Filters, Blur, Text & Subtitles'],
            ['audio', 'Audio Export & Mix'],
            ['time', 'Reverse, Loop & Split'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setGroup(k)}
            className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap transition-colors ${
              group === k ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Video Upload */}
      <label className="flex items-center justify-center gap-2 min-h-[50px] px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/40 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4 shrink-0" />
        <span>
          {meta
            ? `${meta.name} (${meta.w}×${meta.h} · ${formatSecToTimecode(meta.dur)} · ${meta.sizeMb} MB)`
            : 'Upload Local Video File (MP4, WebM, MOV — max 250 MiB)'}
        </span>
        <input
          type="file"
          accept="video/*"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleVideoUpload(f);
          }}
        />
      </label>

      {videoUrl && meta && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <video
            ref={previewVideoRef}
            controls
            src={videoUrl}
            onTimeUpdate={() => {
              if (group === 'visual' && previewCanvasRef.current && previewVideoRef.current) {
                const c = previewCanvasRef.current;
                const ctx = c.getContext('2d');
                if (ctx) drawStyledFrame(ctx, previewVideoRef.current, c.width, c.height, previewVideoRef.current.currentTime);
              }
            }}
            className="w-full max-h-60 rounded-lg bg-slate-950 border border-slate-200 dark:border-slate-800"
          />
          {group === 'visual' && (
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">Live Filter / Overlay Preview</div>
              <canvas
                ref={previewCanvasRef}
                className="w-full max-h-60 rounded-lg bg-slate-950 border border-slate-200 dark:border-slate-800 object-contain"
              />
            </div>
          )}
        </div>
      )}

      {/* Group 1: Format & Resolution Conversion */}
      {group === 'convert' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Target Video Format</label>
              <select
                value={targetContainer}
                onChange={(e) => setTargetContainer(e.target.value as typeof targetContainer)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="auto">Auto Browser Optimal (.MP4 / .WebM)</option>
                <option value="mp4">MP4 (H.264 / WebM fallback)</option>
                <option value="webm">WebM (VP8 / VP9)</option>
                <option value="avi">AVI (Pure TS RIFF MJPEG)</option>
                <option value="mkv">MKV (Matroska / EBML)</option>
                <option value="mov">MOV (QuickTime-compatible + CLI)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Target Resolution</label>
              <select
                value={resMode}
                onChange={(e) => setResMode(e.target.value as typeof resMode)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="original">Original Resolution</option>
                <option value="1080p">1080p Full HD (1920w)</option>
                <option value="720p">720p HD (1280w)</option>
                <option value="480p">480p Compact (854w)</option>
                <option value="custom">Custom Width × Height</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Target Bitrate</label>
              <select
                value={bitrateMbps}
                onChange={(e) => setBitrateMbps(Number(e.target.value))}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value={1.5}>1.5 Mbps (Small File)</option>
                <option value={3}>3.0 Mbps (Balanced)</option>
                <option value={6}>6.0 Mbps (Crisp HD)</option>
              </select>
            </div>
          </div>

          {resMode === 'custom' && (
            <div className="flex flex-wrap gap-3">
              <div>
                <label className="block font-medium mb-1">Width (px)</label>
                <input
                  type="number"
                  value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value) || 1280)}
                  className="w-28 min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Height (px)</label>
                <input
                  type="number"
                  value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value) || 720)}
                  className="w-28 min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
            </div>
          )}

          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={stripMetadata} onChange={(e) => setStripMetadata(e.target.checked)} />
            <span>Strip source metadata (clean re-encode removes EXIF/camera location tags)</span>
          </label>

          <div>
            <button
              type="button"
              disabled={!meta || busy}
              onClick={() => void runVideoConversionOrVisualExport()}
              className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2"
            >
              <Film className="w-4 h-4" />
              <span>{busy ? 'Converting Video...' : `Convert & Export .${targetContainer.toUpperCase()}`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Group 2: Visual Filters, Watermark, Text, Blur, Subtitles */}
      {group === 'visual' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span>Brightness ({brightness}%)</span>
              <input type="range" min={50} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span>Contrast ({contrast}%)</span>
              <input type="range" min={50} max={180} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span>Saturation ({saturate}%)</span>
              <input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span>Blur ({blurPx}px)</span>
              <input type="range" min={0} max={12} value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span>Grayscale ({grayscale}%)</span>
              <input type="range" min={0} max={100} value={grayscale} onChange={(e) => setGrayscale(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span>Sepia ({sepia}%)</span>
              <input type="range" min={0} max={100} value={sepia} onChange={(e) => setSepia(Number(e.target.value))} className="w-full" />
            </label>
            <label className="space-y-1">
              <span>Pixelate ({pixelSize || 'Off'})</span>
              <input type="range" min={0} max={32} step={2} value={pixelSize} onChange={(e) => setPixelSize(Number(e.target.value))} className="w-full" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Watermark / Text Overlay</label>
              <input
                type="text"
                value={overlayText}
                onChange={(e) => setOverlayText(e.target.value)}
                placeholder="Optional watermark or title text"
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Overlay Position</label>
              <select
                value={overlayPos}
                onChange={(e) => setOverlayPos(e.target.value as typeof overlayPos)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="bottom-right">Bottom Right Corner</option>
                <option value="bottom-center">Lower-Third Center</option>
                <option value="top-left">Top Left Watermark</option>
                <option value="center">Center Banner</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Burn-In Subtitles (.SRT / .VTT optional)</label>
            <textarea
              rows={3}
              value={subtitlesText}
              onChange={(e) => setSubtitlesText(e.target.value)}
              placeholder="Paste SRT or VTT cues to burn permanent captions onto video frames..."
              className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>

          <button
            type="button"
            disabled={!meta || busy}
            onClick={() => void runVideoConversionOrVisualExport()}
            className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
          >
            {busy ? 'Rendering Video Effects...' : 'Render & Download Styled Video'}
          </button>
        </div>
      )}

      {/* Group 3: Audio Export & Mixing */}
      {group === 'audio' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Audio Operation</label>
              <select
                value={audioMode}
                onChange={(e) => setAudioMode(e.target.value as typeof audioMode)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="extract">Extract Audio File from Video</option>
                <option value="boost-video">Boost Volume & Export Video</option>
                <option value="replace-video">Replace Video Audio Track</option>
                <option value="mix-video">Mix Background Music into Video</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Output Audio Container</label>
              <select
                value={audioTarget}
                onChange={(e) => setAudioTarget(e.target.value as typeof audioTarget)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="wav">Lossless 16-bit PCM .WAV</option>
                <option value="ogg">OGG Opus (if browser supports)</option>
                <option value="aac-mp4">M4A/AAC (or lossless WAV fallback)</option>
                <option value="mp3-guide">MP3 Workflow (WAV + FFmpeg CLI)</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Volume Gain ({gainPercent}%)</label>
              <input
                type="range"
                min={25}
                max={400}
                step={5}
                value={gainPercent}
                onChange={(e) => setGainPercent(Number(e.target.value))}
                className="w-full mt-2"
              />
            </div>
          </div>

          {(audioMode === 'replace-video' || audioMode === 'mix-video') && (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40">
              <label className="min-h-[36px] px-3 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer inline-flex items-center gap-2 font-medium">
                <Music className="w-3.5 h-3.5 text-blue-700" />
                <span>{extraAudioName ? `Audio: ${extraAudioName}` : 'Choose Replacement / Music Audio (.mp3/.wav)'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setExtraAudioName(f.name);
                      setExtraAudioUrl((prev) => {
                        if (prev) URL.revokeObjectURL(prev);
                        return URL.createObjectURL(f);
                      });
                    }
                  }}
                />
              </label>
              {audioMode === 'mix-video' && (
                <label className="inline-flex items-center gap-2">
                  <span>Music Level ({Math.round(bgMusicGain * 100)}%)</span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={bgMusicGain}
                    onChange={(e) => setBgMusicGain(Number(e.target.value))}
                  />
                </label>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!meta || busy}
            onClick={() => void runAudioStudioAction()}
            className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
          >
            {busy ? 'Processing Audio...' : 'Run Audio Operation'}
          </button>
        </div>
      )}

      {/* Group 4: Reverse, Loop, Equal Splitter */}
      {group === 'time' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Time Operation</label>
              <select
                value={timeAction}
                onChange={(e) => setTimeAction(e.target.value as typeof timeAction)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="split-parts">Split Video into Equal Parts</option>
                <option value="reverse">Reverse Video Playback (up to 8s)</option>
                <option value="loop">Loop Video (2×–6× Repeats)</option>
              </select>
            </div>
            {timeAction === 'loop' && (
              <div>
                <label className="block font-medium mb-1">Repeat Count</label>
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={loopCount}
                  onChange={(e) => setLoopCount(Math.min(6, Math.max(2, Number(e.target.value) || 2)))}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
            )}
            {timeAction === 'split-parts' && (
              <div>
                <label className="block font-medium mb-1">Equal Parts Count (2–12)</label>
                <input
                  type="number"
                  min={2}
                  max={12}
                  value={splitCount}
                  onChange={(e) => setSplitCount(Math.min(12, Math.max(2, Number(e.target.value) || 3)))}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!meta || busy}
            onClick={() => void runTimeOrSplitAction()}
            className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
          >
            {busy ? 'Processing Video...' : 'Execute Time / Split Export'}
          </button>
        </div>
      )}

      {/* Optional Zero-Cost Local FFmpeg CLI Helper for ProRes MOV / MP3 CBR */}
      <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-300">Exact Local FFmpeg CLI Equivalent (Optional Desktop Transcode)</span>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(ffmpegCommandSnippet);
              setCopiedCmd(true);
              setTimeout(() => setCopiedCmd(false), 1500);
            }}
            className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-900 inline-flex items-center gap-1"
          >
            {copiedCmd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedCmd ? 'Copied' : 'Copy CLI'}</span>
          </button>
        </div>
        <pre className="font-mono text-[11px] overflow-x-auto text-slate-600 dark:text-slate-400">{ffmpegCommandSnippet}</pre>
      </div>

      {statusMsg && <p className="text-xs font-mono text-blue-700 dark:text-blue-300">{statusMsg}</p>}
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 font-medium">{error}</p>}

      {outUrl && (
        <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-2.5">
          {outMime.startsWith('audio/') ? (
            <audio controls src={outUrl} className="w-full" />
          ) : outMime !== 'video/x-msvideo' ? (
            <video controls src={outUrl} className="w-full max-h-56 rounded bg-black" />
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
              {outName} ({outSizeKb} KB)
            </span>
            <a
              href={outUrl}
              download={outName}
              className="min-h-[38px] px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {outName}</span>
            </a>
          </div>
        </div>
      )}

      {splitOutputs.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold">Split Parts ({splitOutputs.length})</h4>
            <button
              type="button"
              onClick={downloadSplitZip}
              className="min-h-[34px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Download All (.ZIP)</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {splitOutputs.map((part) => (
              <div key={part.name} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                <video controls src={part.url} className="w-full max-h-40 rounded bg-black" />
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="truncate">{part.name} ({(part.sizeBytes / 1024).toFixed(0)} KB)</span>
                  <a href={part.url} download={part.name} className="px-2.5 py-1 rounded bg-blue-700 text-white font-sans font-semibold shrink-0">
                    Save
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
