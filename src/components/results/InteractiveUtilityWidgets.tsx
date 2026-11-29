import React, { useEffect, useState } from 'react';
import { Download, FileCheck2, Image as ImageIcon, Upload } from 'lucide-react';
import { crc32Hex } from '../../core/phase2/domainDevWebTools1';

const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MiB mobile-safe cap
const MAX_HASH_BYTES = 50 * 1024 * 1024; // 50 MiB browser-memory cap
const ALLOWED_IMAGE_MIME = /^image\/(png|jpeg|jpg|webp|gif|bmp|avif|svg\+xml)$/i;

export const ClientImageProcessorWidget: React.FC = () => {
  const [origInfo, setOrigInfo] = useState<{ name: string; width: number; height: number; size: number } | null>(null);
  const [targetW, setTargetW] = useState<number>(1200);
  const [quality, setQuality] = useState<number>(80);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [outputUrl, setOutputUrl] = useState<string>('');
  const [outputBytes, setOutputBytes] = useState<number>(0);
  const [outDims, setOutDims] = useState<{ w: number; h: number } | null>(null);
  const [error, setError] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  const processFile = (file: File, wLimit: number, q: number, fmt: 'image/webp' | 'image/jpeg' | 'image/png') => {
    setError('');
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image exceeds the 25 MiB mobile-safe browser limit. Please pick a smaller image.');
      return;
    }
    if (file.type && !ALLOWED_IMAGE_MIME.test(file.type)) {
      setError(`Unsupported file type (${file.type}). Select PNG, JPEG, WebP, GIF, BMP, or AVIF.`);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => setError('Could not read selected image file.');
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        setOrigInfo({ name: file.name, width: img.width, height: img.height, size: file.size });
        const clampedW = Math.min(8000, Math.max(64, wLimit));
        const scale = img.width > clampedW ? clampedW / img.width : 1;
        const nw = Math.max(1, Math.round(img.width * scale));
        const nh = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = nw;
        canvas.height = nh;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setError('Canvas 2D context unavailable in this browser.');
          return;
        }
        ctx.drawImage(img, 0, 0, nw, nh);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              setError('Image export failed.');
              return;
            }
            setOutputUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return URL.createObjectURL(blob);
            });
            setOutputBytes(blob.size);
            setOutDims({ w: nw, h: nh });
          },
          fmt,
          q / 100
        );
      };
      img.onerror = () => setError('Unsupported or corrupt image file.');
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const ext = format === 'image/webp' ? 'webp' : format === 'image/png' ? 'png' : 'jpg';

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <ImageIcon className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Live Browser Canvas Compressor &amp; Converter (0 KB Uploaded)</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Max Width (px)</label>
          <input
            type="number"
            min={64}
            max={8000}
            value={targetW}
            onChange={(e) => {
              const v = Math.min(8000, Math.max(64, Number(e.target.value) || 1200));
              setTargetW(v);
              if (selectedFile) processFile(selectedFile, v, quality, format);
            }}
            className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Quality ({quality}%)</label>
          <input
            type="range"
            min={10}
            max={100}
            value={quality}
            onChange={(e) => {
              const q = Number(e.target.value);
              setQuality(q);
              if (selectedFile) processFile(selectedFile, targetW, q, format);
            }}
            className="w-full mt-2"
          />
        </div>
        <div>
          <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Output Format</label>
          <select
            value={format}
            onChange={(e) => {
              const f = e.target.value as 'image/webp' | 'image/jpeg' | 'image/png';
              setFormat(f);
              if (selectedFile) processFile(selectedFile, targetW, quality, f);
            }}
            className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="image/webp">WebP (Smallest)</option>
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG (Lossless)</option>
          </select>
        </div>
      </div>

      <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4" />
        <span>{origInfo ? `Replace "${origInfo.name}"` : 'Choose PNG / JPEG / WebP image from device (max 25 MiB)'}</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setSelectedFile(f);
              processFile(f, targetW, quality, format);
            }
          }}
        />
      </label>

      {error && (
        <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 font-medium">
          {error}
        </p>
      )}

      {origInfo && outDims && outputUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 font-mono tabular-nums">
            <div>Original: {origInfo.width}×{origInfo.height} · {(origInfo.size / 1024).toFixed(1)} KB</div>
            <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
              Output: {outDims.w}×{outDims.h} · {(outputBytes / 1024).toFixed(1)} KB ({((1 - outputBytes / Math.max(1, origInfo.size)) * 100).toFixed(1)}% change)
            </div>
          </div>
          <a
            href={outputUrl}
            download={`worldcalc-optimized.${ext}`}
            className="min-h-[38px] px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .{ext.toUpperCase()}</span>
          </a>
        </div>
      )}
    </div>
  );
};

export const ClientFileHasherWidget: React.FC = () => {
  const [info, setInfo] = useState<{
    name: string;
    bytes: number;
    type: string;
    sha256: string;
    crc32: string;
  } | null>(null);
  const [error, setError] = useState<string>('');
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    setError('');
    if (file.size > MAX_HASH_BYTES) {
      setError('File exceeds the 50 MiB browser memory limit for instant local SHA-256 hashing.');
      return;
    }
    setBusy(true);
    try {
      const buf = await file.arrayBuffer();
      let sha = 'Web Crypto unavailable';
      if (window.crypto?.subtle) {
        const digest = await window.crypto.subtle.digest('SHA-256', buf);
        sha = Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      }
      const previewStr = new TextDecoder('latin1').decode(new Uint8Array(buf.slice(0, 1024 * 1024)));
      const crc = crc32Hex(previewStr).hex;
      setInfo({
        name: file.name,
        bytes: file.size,
        type: file.type || 'application/octet-stream',
        sha256: sha,
        crc32: file.size <= 1024 * 1024 ? crc : `${crc} (first 1 MiB)`,
      });
    } catch {
      setError('Could not read file bytes in this browser.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <FileCheck2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Local Web Crypto File Checksum Analyzer (No Server Upload)</span>
      </div>

      <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4" />
        <span>{busy ? 'Hashing file...' : info ? `Inspect another file (${info.name})` : 'Select any local file (max 50 MiB) to compute SHA-256'}</span>
        <input
          type="file"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
          }}
        />
      </label>

      {error && (
        <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 font-medium">
          {error}
        </p>
      )}

      {info && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5 text-xs font-mono">
          <div>File: <span className="font-semibold">{info.name}</span> ({info.type})</div>
          <div>Exact Size: {info.bytes.toLocaleString('en-US')} bytes · {(info.bytes / (1024 * 1024)).toFixed(3)} MiB</div>
          <div className="break-all">SHA-256: <span className="text-blue-700 dark:text-blue-400">{info.sha256}</span></div>
          <div>CRC32: {info.crc32}</div>
        </div>
      )}
    </div>
  );
};
