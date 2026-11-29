import React, { useEffect, useState } from 'react';
import { Download, ExternalLink, FileImage, Globe, ShieldCheck, Upload } from 'lucide-react';
import { evaluateVideoPlatformDownload } from '../../core/phase2/mediaAndDocHelpers';
import { PLATFORM_DOWNLOAD_PROFILES, evaluatePlatformToolUrl } from '../../core/phase2/videoPart1Helpers';

const MAX_PDF_BYTES = 50 * 1024 * 1024;

// ============================================================================
// 1. Client-Side PDF-to-Image Renderer (Powered by pdfjs-dist)
// ============================================================================
export const PdfToImageWidget: React.FC = () => {
  const [fileName, setFileName] = useState('');
  const [scale, setScale] = useState<1 | 1.5 | 2>(1.5);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png');
  const [pages, setPages] = useState<{ pageNum: number; url: string; width: number; height: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      pages.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [pages]);

  const handlePdfUpload = async (file: File) => {
    setError('');
    if (file.size > MAX_PDF_BYTES) {
      setError('PDF exceeds 50 MiB browser safety cap.');
      return;
    }
    setBusy(true);
    setFileName(file.name);
    try {
      const pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

      const data = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data }).promise;
      const limit = Math.min(doc.numPages, 20);
      const rendered: { pageNum: number; url: string; width: number; height: number }[] = [];

      for (let i = 1; i <= limit; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, format, 0.92));
        if (blob) {
          rendered.push({
            pageNum: i,
            url: URL.createObjectURL(blob),
            width: canvas.width,
            height: canvas.height,
          });
        }
      }

      setPages((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.url));
        return rendered;
      });
      if (doc.numPages > 20) {
        setError(`Rendered first 20 of ${doc.numPages} pages to keep browser RAM safe.`);
      }
    } catch {
      setError('Could not render PDF pages in browser. Verify the PDF is unencrypted.');
    } finally {
      setBusy(false);
    }
  };

  const ext = format === 'image/png' ? 'png' : 'jpg';

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <FileImage className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Local PDF to PNG / JPEG Page Renderer (pdfjs-dist · 0 Bytes Uploaded)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block font-medium mb-1">Render Scale (Resolution)</label>
          <select value={scale} onChange={(e) => setScale(Number(e.target.value) as typeof scale)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value={1}>1.0× Standard Screen</option>
            <option value={1.5}>1.5× Crisp Presentation</option>
            <option value={2}>2.0× High-DPI Print</option>
          </select>
        </div>
        <div>
          <label className="block font-medium mb-1">Output Image Format</label>
          <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="image/png">Lossless PNG (.png)</option>
            <option value="image/jpeg">Compact JPEG (.jpg)</option>
          </select>
        </div>
      </div>

      <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4" />
        <span>{busy ? 'Rendering PDF Pages...' : fileName ? `Replace "${fileName}"` : 'Select local PDF document (up to 20 pages rendered)'}</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handlePdfUpload(f);
          }}
        />
      </label>

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {pages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pages.map((p) => (
            <div key={p.pageNum} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
              <img src={p.url} alt={`PDF page ${p.pageNum}`} className="w-full max-h-60 object-contain rounded border border-slate-100 dark:border-slate-800 bg-slate-50" />
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-600 dark:text-slate-400">
                  Page {p.pageNum} ({p.width}×{p.height})
                </span>
                <a href={p.url} download={`page-${p.pageNum}.${ext}`} className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1">
                  <Download className="w-3 h-3" />
                  <span>.{ext.toUpperCase()}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. Legally Compliant Authorized Video / Image / File URL Downloader
// ============================================================================
export const MediaDownloadWorkbench: React.FC<{ preset?: string }> = ({ preset = 'video' }) => {
  const platformProfile = PLATFORM_DOWNLOAD_PROFILES.find((p) => p.id === preset);
  const [urlInput, setUrlInput] = useState(
    preset === 'image-file'
      ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/640px-PNG_transparency_demonstration_1.png'
      : platformProfile
      ? platformProfile.sampleUrl
      : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
  );
  const [confirmed, setConfirmed] = useState(true);
  const [probe, setProbe] = useState<{ status?: number; contentType?: string; contentLength?: number | null; corsReadable?: boolean } | null>(null);
  const [savedUrl, setSavedUrl] = useState('');
  const [savedMime, setSavedMime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setUrlInput(
      preset === 'image-file'
        ? 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/640px-PNG_transparency_demonstration_1.png'
        : platformProfile
        ? platformProfile.sampleUrl
        : 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
    );
    setProbe(null);
    setError('');
  }, [preset, platformProfile]);

  useEffect(() => {
    return () => {
      if (savedUrl) URL.revokeObjectURL(savedUrl);
    };
  }, [savedUrl]);

  const assessment = platformProfile
    ? evaluatePlatformToolUrl(urlInput, platformProfile.id, confirmed)
    : evaluateVideoPlatformDownload(urlInput, confirmed);

  const inspectAndFetchAuthorized = async () => {
    setError('');
    setProbe(null);
    if (!assessment.allowedDirectDownload || !assessment.cleanUrl) {
      setError(assessment.explanation);
      return;
    }
    setBusy(true);
    try {
      try {
        const resp = await fetch('/api/media/inspect-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: assessment.cleanUrl }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            status: number;
            contentType: string;
            contentLength: number | null;
            corsReadable: boolean;
          };
          setProbe(data);
        }
      } catch {
        // Static-export deployment without /api backend gracefully continues with direct client fetch
      }

      const fileResp = await fetch(assessment.cleanUrl, { mode: 'cors' });
      if (fileResp.ok) {
        const blob = await fileResp.blob();
        setSavedMime(blob.type || 'application/octet-stream');
        setSavedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      }
    } catch {
      setError('Remote host restricts cross-origin browser fetch (CORS). Use the direct verified URL link below if you hold permission to save it.');
    } finally {
      setBusy(false);
    }
  };

  const fileNameGuess = (() => {
    try {
      const seg = new URL(urlInput).pathname.split('/').pop();
      return seg && seg.includes('.') ? seg : preset === 'image-file' ? 'authorized-media.png' : 'authorized-video.mp4';
    } catch {
      return 'authorized-media';
    }
  })();

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <Globe className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>
          {platformProfile
            ? `${platformProfile.platformName} Authorized Export & Public Media Checker`
            : 'Legally Compliant Media URL Inspector & Authorized Downloader'}
        </span>
      </div>

      <div className="space-y-2 text-xs">
        <label htmlFor="media-url-input" className="block font-medium">
          Public Direct Media URL or Platform Link
        </label>
        <input
          id="media-url-input"
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://example.com/public-domain-video.mp4"
          className="w-full min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs"
        />
        <label className="inline-flex items-center gap-2 pt-1">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          <span>I confirm this file is user-owned, Creative Commons / Public Domain, or explicitly authorized for download.</span>
        </label>
      </div>

      <div className={`rounded-lg border p-3 text-xs space-y-1.5 ${
        assessment.allowedDirectDownload
          ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30'
          : 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30'
      }`}>
        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{assessment.platformName}: {assessment.statusLabel}</span>
        </div>
        <p className="text-slate-700 dark:text-slate-300">{assessment.explanation}</p>
        <p className="text-slate-600 dark:text-slate-400"><strong>Official Export Path:</strong> {assessment.officialGuide}</p>
      </div>

      {assessment.allowedDirectDownload && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy} onClick={() => void inspectAndFetchAuthorized()} className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold">
            {busy ? 'Checking Headers & Loading...' : 'Inspect & Prepare Authorized Save'}
          </button>
          {assessment.cleanUrl && (
            <a href={assessment.cleanUrl} target="_blank" rel="noopener noreferrer" download={fileNameGuess} className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold inline-flex items-center gap-1.5">
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Direct Source</span>
            </a>
          )}
        </div>
      )}

      {probe && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs font-mono text-slate-700 dark:text-slate-300">
          HTTP {probe.status} · Content-Type: {probe.contentType} · Size:{' '}
          {probe.contentLength ? `${(probe.contentLength / 1024).toFixed(1)} KB` : 'Chunked / Unknown'}
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {savedUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          {savedMime.startsWith('image/') && <img src={savedUrl} alt="Authorized media preview" className="max-h-56 rounded border border-slate-200 dark:border-slate-800" />}
          {savedMime.startsWith('video/') && <video controls src={savedUrl} className="max-h-60 w-full rounded" />}
          {savedMime.startsWith('audio/') && <audio controls src={savedUrl} className="w-full" />}
          <a href={savedUrl} download={fileNameGuess} className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Save Authorized File ({fileNameGuess})</span>
          </a>
        </div>
      )}
    </div>
  );
};
