import React, { useEffect, useState } from 'react';
import { Download, Image as ImageIcon, Layers, SlidersHorizontal, Upload } from 'lucide-react';

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Invalid image data'));
    img.src = src;
  });
}

export const ImageAdvancedStudioWidget: React.FC<{ preset?: string }> = ({ preset = 'passport' }) => {
  const [files, setFiles] = useState<string[]>([]);
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [passportStandard, setPassportStandard] = useState<'us-2x2' | 'in-eu-35x45' | 'visa-33x48'>('us-2x2');
  const [passportBg, setPassportBg] = useState('#ffffff');
  const [collageLayout, setCollageLayout] = useState<'2x2' | '1x2' | '2x1'>('2x2');
  const [collageGap, setCollageGap] = useState(16);
  const [sliderPct, setSliderPct] = useState(50);
  const [shotCaption, setShotCaption] = useState('WORLD CALCULATOR Local Preview');
  const [shotBg, setShotBg] = useState('#1e3a8a');
  const [outUrl, setOutUrl] = useState('');
  const [sheetUrl, setSheetUrl] = useState('');
  const [iconPack, setIconPack] = useState<{ size: number; url: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
      if (sheetUrl) URL.revokeObjectURL(sheetUrl);
      iconPack.forEach((ic) => URL.revokeObjectURL(ic.url));
    };
  }, [outUrl, sheetUrl, iconPack]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const arr = Array.from(fileList).slice(0, 4);
    if (arr.some((f) => f.size > MAX_IMAGE_BYTES)) {
      setError('One or more images exceed the 25 MiB limit.');
      return;
    }
    try {
      const urls = await Promise.all(arr.map(readFileAsDataUrl));
      setFiles(urls);
      setFileNames(arr.map((f) => f.name));
    } catch {
      setError('Could not read selected image file(s).');
    }
  };

  const renderPassport = async () => {
    if (!files[0]) {
      setError('Upload a portrait photo first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const img = await loadHtmlImage(files[0]);
      // 300 DPI dimensions
      const dims =
        passportStandard === 'us-2x2'
          ? { w: 600, h: 600 }
          : passportStandard === 'in-eu-35x45'
          ? { w: 413, h: 531 }
          : { w: 390, h: 567 };

      const single = document.createElement('canvas');
      single.width = dims.w;
      single.height = dims.h;
      const sctx = single.getContext('2d');
      if (!sctx) throw new Error('Canvas error');
      sctx.fillStyle = passportBg;
      sctx.fillRect(0, 0, dims.w, dims.h);

      const scale = Math.max(dims.w / img.width, dims.h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      sctx.drawImage(img, (dims.w - dw) / 2, (dims.h - dh) / 2, dw, dh);

      const singleBlob = await new Promise<Blob | null>((res) => single.toBlob(res, 'image/png'));
      if (singleBlob) {
        setOutUrl((p) => {
          if (p) URL.revokeObjectURL(p);
          return URL.createObjectURL(singleBlob);
        });
      }

      // Printable 4x6 inch sheet at 300 DPI (1800 x 1200) -> up to 6 photos
      const sheet = document.createElement('canvas');
      sheet.width = 1800;
      sheet.height = 1200;
      const shCtx = sheet.getContext('2d');
      if (shCtx) {
        shCtx.fillStyle = '#f8fafc';
        shCtx.fillRect(0, 0, 1800, 1200);
        const cols = 3;
        const rows = 2;
        const gapX = Math.floor((1800 - cols * dims.w) / (cols + 1));
        const gapY = Math.floor((1200 - rows * dims.h) / (rows + 1));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = gapX + c * (dims.w + gapX);
            const y = gapY + r * (dims.h + gapY);
            if (x + dims.w <= 1800 && y + dims.h <= 1200) {
              shCtx.drawImage(single, x, y);
              shCtx.strokeStyle = '#cbd5e1';
              shCtx.lineWidth = 2;
              shCtx.strokeRect(x, y, dims.w, dims.h);
            }
          }
        }
        const shBlob = await new Promise<Blob | null>((res) => sheet.toBlob(res, 'image/png'));
        if (shBlob) {
          setSheetUrl((p) => {
            if (p) URL.revokeObjectURL(p);
            return URL.createObjectURL(shBlob);
          });
        }
      }
    } catch {
      setError('Failed to render passport photo.');
    } finally {
      setBusy(false);
    }
  };

  const renderCollage = async () => {
    if (files.length < 2) {
      setError('Select 2 to 4 photos to build a collage.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const imgs = await Promise.all(files.map(loadHtmlImage));
      const cellW = 480;
      const cellH = 360;
      const cols = collageLayout === '2x1' ? 1 : 2;
      const rows = collageLayout === '1x2' ? 1 : 2;
      const canvas = document.createElement('canvas');
      canvas.width = cols * cellW + (cols + 1) * collageGap;
      canvas.height = rows * cellH + (rows + 1) * collageGap;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < cols * rows; i++) {
        const img = imgs[i % imgs.length];
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = collageGap + col * (cellW + collageGap);
        const y = collageGap + row * (cellH + collageGap);
        const scale = Math.max(cellW / img.width, cellH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, cellW, cellH);
        ctx.clip();
        ctx.drawImage(img, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
        ctx.restore();
      }
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (blob) {
        setOutUrl((p) => {
          if (p) URL.revokeObjectURL(p);
          return URL.createObjectURL(blob);
        });
      }
    } catch {
      setError('Collage rendering failed.');
    } finally {
      setBusy(false);
    }
  };

  const renderFaviconPack = async () => {
    if (!files[0]) {
      setError('Upload a square logo or graphic first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const img = await loadHtmlImage(files[0]);
      const sizes = [16, 32, 180, 512];
      const nextPack: { size: number; url: string }[] = [];
      for (const sz of sizes) {
        const c = document.createElement('canvas');
        c.width = sz;
        c.height = sz;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, sz, sz);
          const b = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
          if (b) nextPack.push({ size: sz, url: URL.createObjectURL(b) });
        }
      }
      setIconPack((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.url));
        return nextPack;
      });
    } catch {
      setError('Favicon icon pack export failed.');
    } finally {
      setBusy(false);
    }
  };

  const renderScreenshotBeautifier = async () => {
    if (!files[0]) {
      setError('Upload a screenshot image first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const img = await loadHtmlImage(files[0]);
      const pad = Math.max(40, Math.round(Math.min(img.width, img.height) * 0.08));
      const footerH = shotCaption.trim() ? 48 : 0;
      const canvas = document.createElement('canvas');
      canvas.width = img.width + pad * 2;
      canvas.height = img.height + pad * 2 + footerH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, shotBg);
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(pad, pad, img.width, img.height, 16);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, img.width, img.height, 16);
      ctx.clip();
      ctx.drawImage(img, pad, pad);
      ctx.restore();

      if (shotCaption.trim()) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '600 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(shotCaption.trim(), canvas.width / 2, img.height + pad + 36);
      }

      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (blob) {
        setOutUrl((p) => {
          if (p) URL.revokeObjectURL(p);
          return URL.createObjectURL(blob);
        });
      }
    } catch {
      setError('Screenshot beautifier failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        {preset === 'compare' ? <SlidersHorizontal className="w-4 h-4 text-blue-700 dark:text-blue-400" /> : <Layers className="w-4 h-4 text-blue-700 dark:text-blue-400" />}
        <span>
          {preset === 'passport' && 'Passport & ID Photo Studio (300 DPI + 4×6 Printable Sheet)'}
          {preset === 'collage' && 'Multi-Photo Grid Collage Maker (Zero Uploads)'}
          {preset === 'compare' && 'Interactive Before / After Photo Comparison Slider'}
          {preset === 'favicon' && 'Favicon & PWA App Icon Pack Generator (16–512 px)'}
          {preset === 'screenshot' && 'Screenshot Frame Beautifier & Caption Annotator'}
        </span>
      </div>

      <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4" />
        <span>
          {fileNames.length > 0
            ? `Loaded ${fileNames.length} image(s): ${fileNames.join(', ')}`
            : preset === 'collage' || preset === 'compare'
            ? 'Select 2 (or up to 4) local PNG/JPEG/WebP photos'
            : 'Select local PNG / JPEG / WebP image (max 25 MiB)'}
        </span>
        <input
          type="file"
          accept="image/*"
          multiple={preset === 'collage' || preset === 'compare'}
          className="sr-only"
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </label>

      {preset === 'passport' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">ID Standard (300 DPI)</label>
            <select value={passportStandard} onChange={(e) => setPassportStandard(e.target.value as typeof passportStandard)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="us-2x2">US Passport 2×2 in (600×600 px)</option>
              <option value="in-eu-35x45">India / EU / UK 35×45 mm (413×531 px)</option>
              <option value="visa-33x48">33×48 mm Standard Visa (390×567 px)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Sheet Canvas Backdrop</label>
            <input type="color" value={passportBg} onChange={(e) => setPassportBg(e.target.value)} className="w-full h-[38px] rounded border border-slate-300 dark:border-slate-700 bg-white" />
          </div>
          <div className="flex items-end">
            <button type="button" disabled={busy} onClick={() => void renderPassport()} className="w-full min-h-[38px] px-4 rounded-lg bg-blue-700 text-white font-semibold">
              {busy ? 'Generating...' : 'Build ID Photo + 4×6 Sheet'}
            </button>
          </div>
        </div>
      )}

      {preset === 'collage' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Grid Layout</label>
            <select value={collageLayout} onChange={(e) => setCollageLayout(e.target.value as typeof collageLayout)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="2x2">2×2 Four-Photo Grid</option>
              <option value="1x2">1×2 Side-by-Side</option>
              <option value="2x1">2×1 Stacked Vertical</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Border Gap ({collageGap} px)</label>
            <input type="range" min={0} max={48} value={collageGap} onChange={(e) => setCollageGap(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div className="flex items-end">
            <button type="button" disabled={busy} onClick={() => void renderCollage()} className="w-full min-h-[38px] px-4 rounded-lg bg-blue-700 text-white font-semibold">
              {busy ? 'Rendering...' : 'Render Collage PNG'}
            </button>
          </div>
        </div>
      )}

      {preset === 'compare' && files.length >= 2 && (
        <div className="space-y-3">
          <div className="relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-950 select-none">
            <img src={files[1]} alt="After photo" className="w-full h-auto block" />
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}>
              <img src={files[0]} alt="Before photo" className="w-full h-full object-cover block" />
            </div>
            <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow" style={{ left: `${sliderPct}%` }} />
          </div>
          <div className="max-w-2xl mx-auto flex items-center gap-3 text-xs">
            <span className="font-semibold">Before (A)</span>
            <input type="range" min={0} max={100} value={sliderPct} onChange={(e) => setSliderPct(Number(e.target.value))} className="flex-1" aria-label="Before and after split percentage" />
            <span className="font-semibold">After (B): {sliderPct}%</span>
          </div>
        </div>
      )}

      {preset === 'favicon' && (
        <button type="button" disabled={busy} onClick={() => void renderFaviconPack()} className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
          {busy ? 'Generating Icons...' : 'Generate 16 / 32 / 180 / 512px Icon Pack'}
        </button>
      )}

      {preset === 'screenshot' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input value={shotCaption} onChange={(e) => setShotCaption(e.target.value)} placeholder="Footer caption (optional)" className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
          <label className="flex items-center gap-2">
            <span>Frame Accent:</span>
            <input type="color" value={shotBg} onChange={(e) => setShotBg(e.target.value)} className="h-[36px] w-14 rounded border border-slate-300" />
          </label>
          <button type="button" disabled={busy} onClick={() => void renderScreenshotBeautifier()} className="min-h-[38px] px-4 rounded-lg bg-blue-700 text-white font-semibold">
            {busy ? 'Framing...' : 'Render Framed Screenshot PNG'}
          </button>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {outUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <img src={outUrl} alt="Rendered studio result" className="max-h-60 rounded border border-slate-200 dark:border-slate-800" />
          <div className="flex flex-wrap gap-2">
            <a href={outUrl} download={`worldcalc-${preset}.png`} className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>Download Primary PNG</span>
            </a>
            {sheetUrl && (
              <a href={sheetUrl} download="worldcalc-passport-4x6-sheet.png" className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>Download 4×6 Printable Sheet (6 Photos)</span>
              </a>
            )}
          </div>
        </div>
      )}

      {iconPack.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {iconPack.map((ic) => (
            <div key={ic.size} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col items-center gap-2 text-xs">
              <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
              <img src={ic.url} alt={`${ic.size}x${ic.size} icon`} className="w-12 h-12 object-contain border border-slate-200 dark:border-slate-700 rounded" />
              <span className="font-mono">{ic.size}×{ic.size}</span>
              <a href={ic.url} download={`icon-${ic.size}x${ic.size}.png`} className="px-2.5 py-1 rounded bg-emerald-700 text-white font-semibold">
                Save PNG
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
