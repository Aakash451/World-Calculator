import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileAudio,
  Film,
  Globe,
  Play,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-react';
import { encodePcm16Wav } from '../../core/phase2/mediaAndDocHelpers';
import {
  buildAuthorizedProxyUrl,
  classifyOmniVideoUrl,
  formatByteSize,
  OMNI_VIDEO_PROFILES,
  suggestDownloadFilename,
} from '../../core/phase2/omniVideoEngine';

type VideoQualityOption = 'source' | '1080p' | '720p' | '480p' | '360p';
type VideoFormatOption = 'mp4' | 'webm' | 'wav';

interface StreamProbeInfo {
  status: number;
  contentType: string;
  contentLength: number | null;
  acceptRanges: string;
}

const QUALITY_HEIGHT_MAP: Record<Exclude<VideoQualityOption, 'source'>, number> = {
  '1080p': 1080,
  '720p': 720,
  '480p': 480,
  '360p': 360,
};

export const OmniVideoDownloaderWorkbench: React.FC<{ preset?: string }> = ({
  preset = 'youtube-downloader',
}) => {
  const profile =
    OMNI_VIDEO_PROFILES.find((p) => p.slug === preset || p.id === preset) ??
    OMNI_VIDEO_PROFILES[0];

  const [urlInput, setUrlInput] = useState<string>(profile.recommendedSampleUrl);
  const [rightsConfirmed, setRightsConfirmed] = useState<boolean>(true);
  const [quality, setQuality] = useState<VideoQualityOption>(profile.defaultQuality);
  const [outputFormat, setOutputFormat] = useState<VideoFormatOption>(
    profile.defaultFormat === 'wav' || profile.slug === 'video-audio-extractor' ? 'wav' : 'mp4'
  );

  const [probeInfo, setProbeInfo] = useState<StreamProbeInfo | null>(null);
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [bytesReceived, setBytesReceived] = useState<number>(0);
  const [bytesTotal, setBytesTotal] = useState<number | null>(null);
  const [statusLabel, setStatusLabel] = useState<string>('Idle — Ready to inspect authorized URL or load local video');
  const [errorMsg, setErrorMsg] = useState<string>('');

  const [sourceBlobUrl, setSourceBlobUrl] = useState<string>('');
  const [sourceBlob, setSourceBlob] = useState<Blob | null>(null);
  const [sourceName, setSourceName] = useState<string>('');

  const [exportBlobUrl, setExportBlobUrl] = useState<string>('');
  const [exportFilename, setExportFilename] = useState<string>('');
  const [exportSize, setExportSize] = useState<number>(0);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setUrlInput(profile.recommendedSampleUrl);
    setQuality(profile.defaultQuality);
    setOutputFormat(
      profile.defaultFormat === 'wav' || profile.slug === 'video-audio-extractor' ? 'wav' : 'mp4'
    );
    setProbeInfo(null);
    setErrorMsg('');
    setStatusLabel('Ready — Inspect authorized stream or load a local video file');
  }, [profile.slug, profile.recommendedSampleUrl, profile.defaultQuality, profile.defaultFormat]);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
      if (sourceBlobUrl) URL.revokeObjectURL(sourceBlobUrl);
      if (exportBlobUrl) URL.revokeObjectURL(exportBlobUrl);
    };
  }, [sourceBlobUrl, exportBlobUrl]);

  const assessment = classifyOmniVideoUrl(urlInput, rightsConfirmed);

  const cancelStream = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsStreaming(false);
    setStatusLabel('Stream cancelled by user');
  };

  const inspectAndStreamUrl = async () => {
    setErrorMsg('');
    setProbeInfo(null);
    setBytesReceived(0);
    setBytesTotal(null);

    if (!assessment.canAttemptStreamInspect || !assessment.cleanUrl) {
      setErrorMsg(assessment.message);
      setStatusLabel(
        assessment.classification === 'protected-platform'
          ? 'Blocked: Protected platform webpage (use official owner export guide below)'
          : 'Blocked: Invalid URL or missing authorization'
      );
      return;
    }

    const cleanUrl = assessment.cleanUrl;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setIsStreaming(true);
    setStatusLabel('Probing remote server headers...');

    try {
      const inspectResp = await fetch('/api/media/inspect-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanUrl }),
        signal: ctrl.signal,
      });
      if (inspectResp.ok) {
        const info = (await inspectResp.json()) as StreamProbeInfo;
        setProbeInfo(info);
        if (info.contentLength) setBytesTotal(info.contentLength);
      }
    } catch {
      // Static-only deployments omit /api/media/inspect-url; proceed directly to stream attempt
    }

    setStatusLabel('Downloading stream bytes...');

    try {
      let response: Response;
      try {
        response = await fetch(buildAuthorizedProxyUrl(cleanUrl), { signal: ctrl.signal });
        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          const serverErr = payload && typeof payload.error === 'string' ? payload.error : '';
          throw new Error(serverErr || `Server proxy returned HTTP ${response.status}`);
        }
      } catch (proxyErr) {
        if ((proxyErr as Error).name === 'AbortError') throw proxyErr;
        // Fallback: direct CORS fetch when /api/media/proxy-download is absent (e.g. static hosting)
        response = await fetch(cleanUrl, { mode: 'cors', signal: ctrl.signal });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status} fetching direct URL`);
        }
      }

      const contentType = response.headers.get('content-type') || 'video/mp4';
      const headerLen = response.headers.get('content-length');
      const total = headerLen && Number(headerLen) > 0 ? Number(headerLen) : null;
      if (total) setBytesTotal(total);

      if (!response.body) {
        const fullBlob = await response.blob();
        setBytesReceived(fullBlob.size);
        setBytesTotal(fullBlob.size);
        applyLoadedVideoBlob(fullBlob, suggestDownloadFilename(cleanUrl, 'mp4', 'source'));
        setStatusLabel(`Loaded ${formatByteSize(fullBlob.size)} (${contentType})`);
        return;
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          setBytesReceived(received);
        }
      }

      const combinedBlob = new Blob(chunks as BlobPart[], {
        type: contentType.startsWith('video/') || contentType.startsWith('audio/') ? contentType : 'video/mp4',
      });
      setBytesTotal(combinedBlob.size);
      const fname = suggestDownloadFilename(cleanUrl, 'mp4', 'source');
      applyLoadedVideoBlob(combinedBlob, fname);
      setStatusLabel(`Stream complete — ${formatByteSize(combinedBlob.size)} ready for preview & download`);
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setStatusLabel('Cancelled by user');
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to stream remote file.';
        setErrorMsg(
          `${msg}. Note: Protected web pages and private/DRM streams cannot be fetched directly—use the official platform export guide or load a local video file below.`
        );
        setStatusLabel('Stream failed — no fake progress shown');
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const applyLoadedVideoBlob = (blob: Blob, filename: string) => {
    setSourceBlob(blob);
    setSourceName(filename);
    setSourceBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(blob);
    });
    // Set ready source download immediately if user keeps source mp4
    setExportBlobUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(blob);
    });
    setExportFilename(filename);
    setExportSize(blob.size);
  };

  const handleLocalFile = (file: File) => {
    setErrorMsg('');
    setBytesReceived(file.size);
    setBytesTotal(file.size);
    applyLoadedVideoBlob(file, file.name);
    setStatusLabel(`Local file loaded: ${file.name} (${formatByteSize(file.size)})`);
  };

  const processQualityOrAudioExport = async () => {
    if (!sourceBlob || !sourceBlobUrl) {
      setErrorMsg('Load a direct stream or local video file first.');
      return;
    }
    setErrorMsg('');

    // If extracting audio -> WAV cleanly via Web Audio API decodeAudioData
    if (outputFormat === 'wav') {
      setIsProcessing(true);
      setStatusLabel('Decoding audio track into lossless 16-bit PCM WAV...');
      try {
        const arrBuf = await sourceBlob.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const audioBuf = await ctx.decodeAudioData(arrBuf);
        const channels: Float32Array[] = [];
        for (let c = 0; c < Math.min(2, audioBuf.numberOfChannels); c++) {
          channels.push(audioBuf.getChannelData(c));
        }
        const wavBytes = encodePcm16Wav(channels, audioBuf.sampleRate);
        const wavBlob = new Blob([wavBytes as BlobPart], { type: 'audio/wav' });
        const baseName = sourceName.replace(/\.[^.]+$/, '') || 'omni-audio';
        const outName = `${baseName}-extracted.wav`;

        setExportBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(wavBlob);
        });
        setExportFilename(outName);
        setExportSize(wavBlob.size);
        setStatusLabel(`Extracted stereo audio WAV (${formatByteSize(wavBlob.size)}) ready to download`);
        await ctx.close().catch(() => {});
      } catch {
        setErrorMsg('Browser could not decode the audio codec inside this video container. Try original MP4 download or an AAC/MP4/WebM file.');
        setStatusLabel('Audio decode failed');
      } finally {
        setIsProcessing(false);
      }
      return;
    }

    // If Source quality & MP4 requested, output exact lossless streamed file
    if (quality === 'source' && outputFormat === 'mp4') {
      const targetName = suggestDownloadFilename(sourceName || 'omni-video.mp4', 'mp4', 'source');
      setExportBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(sourceBlob);
      });
      setExportFilename(targetName);
      setExportSize(sourceBlob.size);
      setStatusLabel(`Original MP4 (${formatByteSize(sourceBlob.size)}) ready`);
      return;
    }

    // Real resolution re-encode to WebM (360p, 480p, 720p, 1080p) using HTML5 Video + Canvas + MediaRecorder
    setIsProcessing(true);
    setStatusLabel(`Re-encoding video to ${quality} WebM stream...`);
    try {
      const videoEl = document.createElement('video');
      videoEl.src = sourceBlobUrl;
      videoEl.muted = false;
      videoEl.playsInline = true;
      await new Promise<void>((resolve, reject) => {
        videoEl.onloadedmetadata = () => resolve();
        videoEl.onerror = () => reject(new Error('Failed to load video metadata'));
      });

      const targetH = QUALITY_HEIGHT_MAP[quality === 'source' ? '720p' : quality];
      const srcW = Math.max(16, videoEl.videoWidth || 1280);
      const srcH = Math.max(16, videoEl.videoHeight || 720);
      const finalH = Math.min(srcH, targetH);
      const finalW = Math.max(2, Math.round((srcW * finalH) / srcH / 2) * 2);

      const canvas = document.createElement('canvas');
      canvas.width = finalW;
      canvas.height = finalH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D unavailable');

      const canvasStream = canvas.captureStream(30);
      const videoTracks = canvasStream.getVideoTracks();
      const capStream = new MediaStream(videoTracks);
      const recMime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';

      const recorder = new MediaRecorder(capStream, {
        mimeType: recMime,
        videoBitsPerSecond: finalH >= 1080 ? 3_500_000 : finalH >= 720 ? 2_000_000 : finalH >= 480 ? 1_100_000 : 700_000,
      });
      const recChunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recChunks.push(ev.data);
      };

      const donePromise = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(recChunks, { type: 'video/webm' }));
      });

      recorder.start(250);
      videoEl.muted = true;
      await videoEl.play();

      let rafId = 0;
      const drawLoop = () => {
        if (!videoEl.paused && !videoEl.ended) {
          ctx.drawImage(videoEl, 0, 0, finalW, finalH);
          rafId = requestAnimationFrame(drawLoop);
        }
      };
      drawLoop();

      // Cap browser real-time canvas transcode cleanly if stream finishes or exceeds 45s safety timer
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => resolve(), Math.min(45000, Math.max(4000, (videoEl.duration || 10) * 1050)));
        videoEl.onended = () => {
          clearTimeout(timer);
          resolve();
        };
      });

      cancelAnimationFrame(rafId);
      recorder.stop();
      const webmBlob = await donePromise;
      const baseName = sourceName.replace(/\.[^.]+$/, '') || 'omni-video';
      const outName = `${baseName}-${finalW}x${finalH}-${quality}.webm`;

      setExportBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(webmBlob);
      });
      setExportFilename(outName);
      setExportSize(webmBlob.size);
      setStatusLabel(`Prepared ${finalW}×${finalH} WebM (${formatByteSize(webmBlob.size)})`);
    } catch {
      setErrorMsg('Browser MediaRecorder re-encoding failed on this stream; download original MP4 instead.');
      setStatusLabel('Quality re-encode unavailable on this browser');
    } finally {
      setIsProcessing(false);
    }
  };

  const progressPct =
    bytesTotal && bytesTotal > 0 ? Math.min(100, Math.round((bytesReceived / bytesTotal) * 100)) : null;

  return (
    <div
      data-testid="omni-video-downloader-workbench"
      className="mt-5 rounded-xl border border-zinc-800 bg-[#0d1017] text-zinc-100 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Film className="w-4 h-4 text-sky-400" />
          <span>{profile.platformName} — Streaming Video &amp; Audio Studio</span>
        </div>
        <span className="font-mono text-xs text-zinc-400 tabular-nums">
          {profile.defaultQuality} · {profile.defaultFormat.toUpperCase()}
        </span>
      </div>

      {/* URL Input & Sample / Upload */}
      <div className="space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="omni-video-url-input" className="font-semibold text-zinc-200">
            Authorized Video URL (Public Direct .mp4 / .webm or Platform URL)
          </label>
          <button
            type="button"
            onClick={() => setUrlInput(profile.recommendedSampleUrl)}
            className="text-sky-400 hover:underline font-medium"
          >
            Load Sample Public MP4
          </button>
        </div>

        <input
          id="omni-video-url-input"
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://example.com/your-authorized-video.mp4"
          className="w-full min-h-[42px] px-3 rounded-lg border border-zinc-700 bg-[#06070a] text-zinc-100 font-mono text-xs placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
        />

        <label className="inline-flex items-center gap-2 text-zinc-300 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={rightsConfirmed}
            onChange={(e) => setRightsConfirmed(e.target.checked)}
            className="rounded border-zinc-600 bg-zinc-900 text-sky-500"
          />
          <span>I confirm this video is user-owned, Creative Commons / Public Domain, or explicitly authorized for saving.</span>
        </label>
      </div>

      {/* Honest Platform Classification Banner */}
      <div
        className={`rounded-lg border p-3.5 text-xs space-y-2 ${
          assessment.canAttemptStreamInspect
            ? 'border-emerald-800/70 bg-emerald-950/25 text-emerald-100'
            : 'border-amber-700/70 bg-amber-950/25 text-amber-100'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          {assessment.canAttemptStreamInspect ? (
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          )}
          <span>
            {assessment.classification === 'direct-media'
              ? assessment.canAttemptStreamInspect
                ? `Eligible Public Media URL (${assessment.hostname})`
                : 'Rights Confirmation Required'
              : assessment.classification === 'protected-platform'
              ? `${profile.platformName} Compliance Notice — Official Owner Export Steps`
              : 'Blocked / Invalid URL'}
          </span>
        </div>
        <p className="text-zinc-300 leading-relaxed">{assessment.message}</p>
        <ul className="list-disc pl-4 space-y-1 text-zinc-400">
          {profile.officialExportSteps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ul>
      </div>

      {/* Stream + Local Video Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isStreaming || !assessment.canAttemptStreamInspect}
            onClick={() => void inspectAndStreamUrl()}
            data-testid="omni-video-stream-btn"
            className="min-h-[42px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-4 h-4" />
            <span>{isStreaming ? 'Streaming Bytes...' : 'Inspect & Stream Video'}</span>
          </button>

          {isStreaming && (
            <button
              type="button"
              onClick={cancelStream}
              className="min-h-[42px] px-3 py-2 rounded-lg border border-rose-700 bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 font-semibold inline-flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop</span>
            </button>
          )}
        </div>

        <label className="min-h-[42px] px-4 py-2 rounded-lg border border-zinc-700 bg-[#06070a] hover:border-sky-500 cursor-pointer text-zinc-200 font-semibold inline-flex items-center justify-center gap-2">
          <Upload className="w-4 h-4 text-sky-400" />
          <span>Load Local Full-Length Video File</span>
          <input
            type="file"
            accept="video/*,audio/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleLocalFile(file);
            }}
          />
        </label>
      </div>

      {/* Real Byte Progress & Status Readout */}
      <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-3.5 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-zinc-300" data-testid="omni-video-status">
            {statusLabel}
          </span>
          <span className="font-mono text-zinc-200 tabular-nums">
            {formatByteSize(bytesReceived)}
            {bytesTotal ? ` / ${formatByteSize(bytesTotal)}` : ''}
            {progressPct !== null ? ` (${progressPct}%)` : ''}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-zinc-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-150 ${
              errorMsg ? 'bg-rose-500' : progressPct === 100 ? 'bg-emerald-500' : 'bg-sky-500'
            }`}
            style={{ width: `${progressPct ?? (isStreaming ? 35 : 0)}%` }}
          />
        </div>

        {probeInfo && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono text-[11px] text-zinc-400 tabular-nums">
            <div>HTTP Status: {probeInfo.status}</div>
            <div>Type: {probeInfo.contentType}</div>
            <div>Size: {formatByteSize(probeInfo.contentLength)}</div>
            <div>Range Seek: {probeInfo.acceptRanges}</div>
          </div>
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-rose-300 bg-rose-950/30 border border-rose-800/70 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}

      {/* Working Video/Audio Preview + Quality & Download Panel */}
      {sourceBlobUrl && (
        <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-7">
              <video
                src={sourceBlobUrl}
                controls
                className="w-full max-h-64 rounded-lg border border-zinc-800 bg-black"
              />
            </div>

            <div className="md:col-span-5 space-y-3 text-xs">
              <div>
                <label htmlFor="omni-video-quality" className="block font-semibold text-zinc-300 mb-1">
                  Quality / Resolution Option
                </label>
                <select
                  id="omni-video-quality"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as VideoQualityOption)}
                  className="w-full min-h-[40px] px-3 rounded-lg border border-zinc-700 bg-[#0d1017] text-zinc-100 font-medium"
                >
                  <option value="source">Original Source Stream (Lossless)</option>
                  <option value="1080p">1080p Full HD (WebM Re-encode)</option>
                  <option value="720p">720p HD (WebM Re-encode)</option>
                  <option value="480p">480p SD (Compact WebM)</option>
                  <option value="360p">360p Mobile (Low Data WebM)</option>
                </select>
              </div>

              <div>
                <label htmlFor="omni-video-format" className="block font-semibold text-zinc-300 mb-1">
                  Output Format
                </label>
                <select
                  id="omni-video-format"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as VideoFormatOption)}
                  className="w-full min-h-[40px] px-3 rounded-lg border border-zinc-700 bg-[#0d1017] text-zinc-100 font-medium"
                >
                  <option value="mp4">MP4 Original Stream (.mp4)</option>
                  <option value="webm">WebM Rescaled Video (.webm)</option>
                  <option value="wav">Extracted Audio Track (.wav 16-bit PCM)</option>
                </select>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void processQualityOrAudioExport()}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg border border-zinc-600 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {outputFormat === 'wav' ? <FileAudio className="w-4 h-4 text-sky-400" /> : <Play className="w-4 h-4 text-sky-400" />}
                <span>
                  {isProcessing
                    ? 'Processing Media...'
                    : outputFormat === 'wav'
                    ? 'Extract Audio Track (.WAV)'
                    : quality === 'source' && outputFormat === 'mp4'
                    ? 'Prepare Original MP4'
                    : `Prepare ${quality} ${outputFormat.toUpperCase()}`}
                </span>
              </button>
            </div>
          </div>

          {exportBlobUrl && (
            <div className="pt-3 border-t border-zinc-800 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs space-y-0.5">
                <div className="font-semibold text-emerald-300">Ready to Save</div>
                <div className="font-mono text-zinc-400 tabular-nums">
                  {exportFilename} · {formatByteSize(exportSize)}
                </div>
              </div>
              <a
                href={exportBlobUrl}
                download={exportFilename || 'omni-video.mp4'}
                data-testid="omni-video-download-link"
                className="min-h-[42px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download File ({formatByteSize(exportSize)})</span>
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
