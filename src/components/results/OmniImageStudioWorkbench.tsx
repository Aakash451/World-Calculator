import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Pipette, RotateCcw, Sparkles, Upload } from 'lucide-react';
import {
  adjustColorBrightnessContrast,
  applySharpenEnhanceKernel,
  clampCropRect,
  compositeOntoSolidColor,
  computeTargetDimensions,
  parseHexColor,
  removeBackgroundByChroma,
  RgbaColor,
} from '../../core/phase2/omniImageHelpers';
import { formatByteSize } from '../../core/phase2/omniVideoEngine';

type ImagePresetMode =
  | 'background-remover'
  | 'background-changer'
  | 'image-resizer'
  | 'image-compressor'
  | 'image-cropper'
  | 'image-converter'
  | 'photo-filters'
  | 'watermark-editor'
  | 'color-brightness'
  | 'image-enhancer';

type FilterPreset =
  | 'none'
  | 'vintage'
  | 'cinema'
  | 'noir'
  | 'cool-teal'
  | 'sepia'
  | 'vivid'
  | 'vignette';

export const OmniImageStudioWorkbench: React.FC<{ preset?: string }> = ({
  preset = 'background-remover',
}) => {
  const mode = (preset || 'background-remover') as ImagePresetMode;

  const [fileName, setFileName] = useState<string>('');
  const [origBytes, setOrigBytes] = useState<number>(0);
  const [srcWidth, setSrcWidth] = useState<number>(0);
  const [srcHeight, setSrcHeight] = useState<number>(0);

  // Background Remover & Changer
  const [keyHex, setKeyHex] = useState<string>('#199b56');
  const [tolerance, setTolerance] = useState<number>(56);
  const [feather, setFeather] = useState<number>(22);
  const [bgReplaceMode, setBgReplaceMode] = useState<'transparent' | 'solid' | 'gradient' | 'image'>(
    mode === 'background-changer' ? 'solid' : 'transparent'
  );
  const [bgColorHex, setBgColorHex] = useState<string>('#0f172a');
  const [bgGradHex2, setBgGradHex2] = useState<string>('#1e3a8a');

  // Resize & Compress & Convert
  const [targetW, setTargetW] = useState<number>(800);
  const [targetH, setTargetH] = useState<number>(600);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [outputMime, setOutputMime] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(
    mode === 'image-compressor'
      ? 'image/webp'
      : mode === 'image-converter'
      ? 'image/jpeg'
      : 'image/png'
  );
  const [qualityPct, setQualityPct] = useState<number>(mode === 'image-compressor' ? 76 : 92);

  // Cropper
  const [cropX, setCropX] = useState<number>(0);
  const [cropY, setCropY] = useState<number>(0);
  const [cropW, setCropW] = useState<number>(480);
  const [cropH, setCropH] = useState<number>(360);

  // Filters & Color & Enhance
  const [filterPreset, setFilterPreset] = useState<FilterPreset>(mode === 'photo-filters' ? 'cinema' : 'none');
  const [brightness, setBrightness] = useState<number>(mode === 'color-brightness' ? 10 : 0);
  const [contrast, setContrast] = useState<number>(mode === 'color-brightness' ? 14 : 0);
  const [saturation, setSaturation] = useState<number>(mode === 'color-brightness' ? 18 : 0);
  const [warmth, setWarmth] = useState<number>(0);
  const [sharpenAmount, setSharpenAmount] = useState<number>(mode === 'image-enhancer' ? 0.85 : 0);
  const [autoLevels, setAutoLevels] = useState<boolean>(mode === 'image-enhancer');

  // Watermark
  const [watermarkMode, setWatermarkMode] = useState<'text' | 'logo'>('text');
  const [watermarkText, setWatermarkText] = useState<string>('WORLD CALCULATOR');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.45);
  const [watermarkSize, setWatermarkSize] = useState<number>(28);
  const [watermarkPosition, setWatermarkPosition] = useState<'bottom-right' | 'center' | 'top-left' | 'tiled'>('bottom-right');

  const [outUrl, setOutUrl] = useState<string>('');
  const [outBytes, setOutBytes] = useState<number>(0);
  const [outDims, setOutDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [statusMsg, setStatusMsg] = useState<string>('Load any photo or generate a Studio Demo Photo below.');

  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const outCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (mode === 'background-remover') {
      setBgReplaceMode('transparent');
      setOutputMime('image/png');
    } else if (mode === 'background-changer') {
      setBgReplaceMode('solid');
    } else if (mode === 'image-compressor') {
      setOutputMime('image/webp');
      setQualityPct(74);
    } else if (mode === 'photo-filters') {
      setFilterPreset('cinema');
    } else if (mode === 'color-brightness') {
      setBrightness(10);
      setContrast(14);
      setSaturation(18);
    } else if (mode === 'image-enhancer') {
      setSharpenAmount(0.85);
      setAutoLevels(true);
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [outUrl]);

  const renderPipeline = useCallback(() => {
    const srcImg = sourceImgRef.current;
    const outCanvas = outCanvasRef.current;
    const srcCanvas = sourceCanvasRef.current;
    if (!srcImg || !outCanvas || !srcCanvas) return;

    const sw = srcImg.naturalWidth || srcImg.width;
    const sh = srcImg.naturalHeight || srcImg.height;
    if (!sw || !sh) return;

    // Draw original into visible source canvas for eyedropper sampling
    srcCanvas.width = sw;
    srcCanvas.height = sh;
    const sCtx = srcCanvas.getContext('2d');
    if (sCtx) {
      sCtx.clearRect(0, 0, sw, sh);
      sCtx.drawImage(srcImg, 0, 0, sw, sh);
    }

    // 1. Determine crop rect
    const crop =
      mode === 'image-cropper'
        ? clampCropRect({ x: cropX, y: cropY, width: cropW, height: cropH }, sw, sh)
        : { x: 0, y: 0, width: sw, height: sh };

    // 2. Determine target dimensions
    const dims =
      mode === 'image-resizer'
        ? computeTargetDimensions(crop.width, crop.height, targetW, targetH, lockAspect)
        : { width: crop.width, height: crop.height };

    const workCanvas = document.createElement('canvas');
    workCanvas.width = dims.width;
    workCanvas.height = dims.height;
    const wCtx = workCanvas.getContext('2d');
    if (!wCtx) return;

    wCtx.drawImage(
      srcImg,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      dims.width,
      dims.height
    );

    let imgData = wCtx.getImageData(0, 0, dims.width, dims.height);
    let pixels: Uint8ClampedArray<ArrayBuffer> = new Uint8ClampedArray(imgData.data);

    // 3. Background Removal &/or Replacement
    if (mode === 'background-remover' || mode === 'background-changer') {
      const targetRgb: RgbaColor = parseHexColor(keyHex, { r: 25, g: 155, b: 86 });
      pixels = removeBackgroundByChroma(pixels, targetRgb, tolerance, feather);
      if (bgReplaceMode === 'solid') {
        pixels = compositeOntoSolidColor(pixels, parseHexColor(bgColorHex, { r: 15, g: 23, b: 42 }));
      }
    }

    // 4. Color, Brightness, Contrast, Saturation, Warmth
    if (brightness !== 0 || contrast !== 0 || saturation !== 0) {
      pixels = adjustColorBrightnessContrast(pixels, brightness, contrast, saturation);
    }
    if (warmth !== 0) {
      const wShift = Math.round(warmth * 0.45);
      for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = Math.max(0, Math.min(255, pixels[i] + wShift));
        pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] - wShift));
      }
    }

    // 5. Image Enhancer (Sharpen 3x3 + Auto Levels)
    if (sharpenAmount > 0 || autoLevels) {
      pixels = applySharpenEnhanceKernel(pixels, dims.width, dims.height, sharpenAmount, autoLevels);
    }

    // Put processed pixels back onto workCanvas
    imgData = new ImageData(new Uint8ClampedArray(pixels), dims.width, dims.height);
    wCtx.putImageData(imgData, 0, 0);

    // 6. Compose final output canvas (including gradient/image backdrop + filters + watermark)
    outCanvas.width = dims.width;
    outCanvas.height = dims.height;
    const oCtx = outCanvas.getContext('2d');
    if (!oCtx) return;
    oCtx.clearRect(0, 0, dims.width, dims.height);

    // Paint opaque white matte if JPEG output
    if (outputMime === 'image/jpeg') {
      oCtx.fillStyle = '#ffffff';
      oCtx.fillRect(0, 0, dims.width, dims.height);
    }

    // Gradient or custom backdrop image when background-changer selected
    if (mode === 'background-changer' && bgReplaceMode === 'gradient') {
      const grad = oCtx.createLinearGradient(0, 0, dims.width, dims.height);
      grad.addColorStop(0, bgColorHex);
      grad.addColorStop(1, bgGradHex2);
      oCtx.fillStyle = grad;
      oCtx.fillRect(0, 0, dims.width, dims.height);
    } else if (mode === 'background-changer' && bgReplaceMode === 'image' && bgImgRef.current) {
      oCtx.drawImage(bgImgRef.current, 0, 0, dims.width, dims.height);
    }

    // Apply CSS-style Canvas filter for curated presets
    if (filterPreset === 'vintage') oCtx.filter = 'sepia(45%) contrast(95%) brightness(105%) saturate(110%)';
    else if (filterPreset === 'cinema') oCtx.filter = 'contrast(118%) saturate(88%) brightness(96%)';
    else if (filterPreset === 'noir') oCtx.filter = 'grayscale(100%) contrast(125%) brightness(98%)';
    else if (filterPreset === 'cool-teal') oCtx.filter = 'hue-rotate(15deg) saturate(115%) contrast(106%)';
    else if (filterPreset === 'sepia') oCtx.filter = 'sepia(88%) contrast(105%)';
    else if (filterPreset === 'vivid') oCtx.filter = 'saturate(145%) contrast(112%) brightness(104%)';
    else oCtx.filter = 'none';

    oCtx.drawImage(workCanvas, 0, 0);
    oCtx.filter = 'none';

    if (filterPreset === 'vignette') {
      const radGrad = oCtx.createRadialGradient(
        dims.width / 2,
        dims.height / 2,
        Math.min(dims.width, dims.height) * 0.28,
        dims.width / 2,
        dims.height / 2,
        Math.max(dims.width, dims.height) * 0.72
      );
      radGrad.addColorStop(0, 'rgba(0,0,0,0)');
      radGrad.addColorStop(1, 'rgba(0,0,0,0.68)');
      oCtx.fillStyle = radGrad;
      oCtx.fillRect(0, 0, dims.width, dims.height);
    }

    // 7. Watermark layer
    if (mode === 'watermark-editor') {
      oCtx.save();
      oCtx.globalAlpha = Math.max(0.08, Math.min(1, watermarkOpacity));
      if (watermarkMode === 'logo' && logoImgRef.current) {
        const lw = Math.min(dims.width * 0.35, logoImgRef.current.naturalWidth || 120);
        const lh = lw * ((logoImgRef.current.naturalHeight || 60) / (logoImgRef.current.naturalWidth || 120));
        const px =
          watermarkPosition === 'center'
            ? (dims.width - lw) / 2
            : watermarkPosition === 'top-left'
            ? 20
            : dims.width - lw - 20;
        const py =
          watermarkPosition === 'center'
            ? (dims.height - lh) / 2
            : watermarkPosition === 'top-left'
            ? 20
            : dims.height - lh - 20;
        oCtx.drawImage(logoImgRef.current, px, py, lw, lh);
      } else if (watermarkText.trim()) {
        oCtx.font = `700 ${watermarkSize}px "Plus Jakarta Sans", sans-serif`;
        oCtx.fillStyle = '#ffffff';
        oCtx.strokeStyle = 'rgba(0,0,0,0.55)';
        oCtx.lineWidth = Math.max(1, watermarkSize * 0.08);
        if (watermarkPosition === 'tiled') {
          oCtx.translate(dims.width / 2, dims.height / 2);
          oCtx.rotate(-Math.PI / 6);
          for (let y = -dims.height; y < dims.height; y += watermarkSize * 3.5) {
            for (let x = -dims.width; x < dims.width; x += watermarkText.length * watermarkSize * 0.9) {
              oCtx.strokeText(watermarkText, x, y);
              oCtx.fillText(watermarkText, x, y);
            }
          }
        } else {
          oCtx.textAlign =
            watermarkPosition === 'center'
              ? 'center'
              : watermarkPosition === 'top-left'
              ? 'left'
              : 'right';
          const tx =
            watermarkPosition === 'center'
              ? dims.width / 2
              : watermarkPosition === 'top-left'
              ? 24
              : dims.width - 24;
          const ty =
            watermarkPosition === 'center'
              ? dims.height / 2
              : watermarkPosition === 'top-left'
              ? watermarkSize + 24
              : dims.height - 24;
          oCtx.strokeText(watermarkText, tx, ty);
          oCtx.fillText(watermarkText, tx, ty);
        }
      }
      oCtx.restore();
    }

    setOutDims({ w: dims.width, h: dims.height });
    outCanvas.toBlob(
      (blob) => {
        if (!blob) return;
        setOutBytes(blob.size);
        setOutUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      },
      outputMime,
      outputMime === 'image/png' ? undefined : qualityPct / 100
    );
  }, [
    mode,
    keyHex,
    tolerance,
    feather,
    bgReplaceMode,
    bgColorHex,
    bgGradHex2,
    targetW,
    targetH,
    lockAspect,
    outputMime,
    qualityPct,
    cropX,
    cropY,
    cropW,
    cropH,
    filterPreset,
    brightness,
    contrast,
    saturation,
    warmth,
    sharpenAmount,
    autoLevels,
    watermarkMode,
    watermarkText,
    watermarkOpacity,
    watermarkSize,
    watermarkPosition,
  ]);

  useEffect(() => {
    renderPipeline();
  }, [renderPipeline]);

  const loadImageObject = (img: HTMLImageElement, label: string, fileBytes: number) => {
    sourceImgRef.current = img;
    setFileName(label);
    setOrigBytes(fileBytes);
    setSrcWidth(img.naturalWidth || img.width);
    setSrcHeight(img.naturalHeight || img.height);
    setTargetW(img.naturalWidth || img.width);
    setTargetH(img.naturalHeight || img.height);
    setCropX(0);
    setCropY(0);
    setCropW(Math.min(img.naturalWidth || 640, img.naturalWidth || 640));
    setCropH(Math.min(img.naturalHeight || 420, img.naturalHeight || 420));
    setStatusMsg(`Loaded ${label} (${img.naturalWidth}×${img.naturalHeight})`);
    renderPipeline();
  };

  const handleUploadSource = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => loadImageObject(img, file.name, file.size);
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const loadDemoSamplePhoto = () => {
    const demo = document.createElement('canvas');
    demo.width = 640;
    demo.height = 420;
    const ctx = demo.getContext('2d');
    if (!ctx) return;

    // Studio green backdrop (#199b56) so background remover/changer immediately pops
    ctx.fillStyle = '#199b56';
    ctx.fillRect(0, 0, 640, 420);

    // Geometric product / portrait subject in foreground
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(210, 95, 220, 240, 24);
    ctx.fill();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(320, 185, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(320, 185, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(240, 275, 160, 26);

    const dataUrl = demo.toDataURL('image/png');
    const img = new Image();
    img.onload = () => loadImageObject(img, 'studio-demo-sample.png', Math.round((dataUrl.length * 3) / 4));
    img.src = dataUrl;
  };

  const handleSourceCanvasEyedropper = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = sourceCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const px = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
    const py = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
    const data = ctx.getImageData(px, py, 1, 1).data;
    const hex = `#${[data[0], data[1], data[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
    setKeyHex(hex);
    setStatusMsg(`Sampled key color ${hex} at (${px}, ${py})`);
  };

  const ext = outputMime === 'image/jpeg' ? 'jpg' : outputMime === 'image/webp' ? 'webp' : 'png';
  const savingsPct =
    origBytes > 0 && outBytes > 0
      ? Math.round(((origBytes - outBytes) / origBytes) * 100)
      : null;

  return (
    <div
      data-testid="omni-image-studio-workbench"
      className="mt-5 rounded-xl border border-zinc-800 bg-[#0d1017] text-zinc-100 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ImageIcon className="w-4 h-4 text-sky-400" />
          <span>Omni Image Studio — Canvas 2D Engine</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDemoSamplePhoto}
            data-testid="omni-image-load-demo"
            className="min-h-[36px] px-3 py-1 rounded-lg border border-sky-700 bg-sky-950/40 hover:bg-sky-900/50 text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Load Demo Photo</span>
          </button>
          <label className="min-h-[36px] px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Image</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadSource(f);
              }}
            />
          </label>
        </div>
      </div>

      {/* Mode-specific & Global Image Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs bg-[#06070a] border border-zinc-800 rounded-lg p-3.5">
        {(mode === 'background-remover' || mode === 'background-changer') && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300 flex items-center gap-1">
                <Pipette className="w-3.5 h-3.5 text-sky-400" />
                <span>Key Color (or click Source Canvas)</span>
              </label>
              <div className="flex items-center gap-2">
                <input type="color" value={keyHex} onChange={(e) => setKeyHex(e.target.value)} className="h-9 w-12 rounded bg-transparent cursor-pointer" />
                <span className="font-mono text-zinc-200">{keyHex}</span>
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Tolerance ({tolerance})</label>
              <input type="range" min={0} max={180} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-full" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Edge Feather ({feather})</label>
              <input type="range" min={0} max={80} value={feather} onChange={(e) => setFeather(Number(e.target.value))} className="w-full" />
            </div>
          </>
        )}

        {mode === 'background-changer' && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">New Background Style</label>
              <select value={bgReplaceMode} onChange={(e) => setBgReplaceMode(e.target.value as typeof bgReplaceMode)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-700 bg-[#0d1017] text-zinc-100">
                <option value="solid">Solid Color</option>
                <option value="gradient">Studio Gradient</option>
                <option value="image">Upload Custom Backdrop Photo</option>
                <option value="transparent">Transparent Cutout</option>
              </select>
            </div>
            {(bgReplaceMode === 'solid' || bgReplaceMode === 'gradient') && (
              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">Backdrop Color(s)</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={bgColorHex} onChange={(e) => setBgColorHex(e.target.value)} className="h-9 w-12 rounded cursor-pointer" />
                  {bgReplaceMode === 'gradient' && (
                    <input type="color" value={bgGradHex2} onChange={(e) => setBgGradHex2(e.target.value)} className="h-9 w-12 rounded cursor-pointer" />
                  )}
                  <button type="button" onClick={() => setBgColorHex('#ffffff')} className="px-2 py-1 rounded border border-zinc-700 text-[11px]">White</button>
                  <button type="button" onClick={() => setBgColorHex('#1d4ed8')} className="px-2 py-1 rounded border border-zinc-700 text-[11px]">Passport Blue</button>
                </div>
              </div>
            )}
            {bgReplaceMode === 'image' && (
              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">Custom Backdrop Image</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      const img = new Image();
                      img.onload = () => {
                        bgImgRef.current = img;
                        renderPipeline();
                      };
                      img.src = String(r.result || '');
                    };
                    r.readAsDataURL(f);
                  }}
                  className="text-[11px] text-zinc-300"
                />
              </div>
            )}
          </>
        )}

        {mode === 'image-resizer' && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Target Width (px)</label>
              <input type="number" min={16} max={4096} value={targetW} onChange={(e) => setTargetW(Number(e.target.value) || 1)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Target Height (px)</label>
              <input type="number" min={16} max={4096} disabled={lockAspect} value={lockAspect && srcWidth ? Math.round((targetW * srcHeight) / srcWidth) : targetH} onChange={(e) => setTargetH(Number(e.target.value) || 1)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-700 bg-[#0d1017] font-mono tabular-nums disabled:opacity-60" />
            </div>
            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
                <span>Lock Aspect Ratio</span>
              </label>
            </div>
          </>
        )}

        {mode === 'image-cropper' && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Crop X / Y (px)</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} value={cropX} onChange={(e) => setCropX(Number(e.target.value) || 0)} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
                <input type="number" min={0} value={cropY} onChange={(e) => setCropY(Number(e.target.value) || 0)} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Crop Width / Height (px)</label>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={10} value={cropW} onChange={(e) => setCropW(Number(e.target.value) || 10)} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
                <input type="number" min={10} value={cropH} onChange={(e) => setCropH(Number(e.target.value) || 10)} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
              </div>
            </div>
            <div className="space-y-1">
              <span className="font-semibold text-zinc-300 block">Aspect Preset</span>
              <div className="flex flex-wrap gap-1.5">
                {[['1:1', 1], ['16:9', 16 / 9], ['4:3', 4 / 3], ['9:16', 9 / 16]].map(([label, ratio]) => (
                  <button
                    key={String(label)}
                    type="button"
                    onClick={() => {
                      const w = srcWidth || 640;
                      const h = srcHeight || 420;
                      const r = Number(ratio);
                      const nw = Math.min(w, Math.round(h * r));
                      const nh = Math.min(h, Math.round(nw / r));
                      setCropX(Math.round((w - nw) / 2));
                      setCropY(Math.round((h - nh) / 2));
                      setCropW(nw);
                      setCropH(nh);
                    }}
                    className="px-2 py-1 rounded border border-zinc-700 hover:border-sky-500 text-zinc-200"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {mode === 'photo-filters' && (
          <div className="md:col-span-2 lg:col-span-3 space-y-1">
            <span className="font-semibold text-zinc-300 block">Studio Filter Preset</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['none', 'Original'],
                  ['vintage', 'Vintage Warm'],
                  ['cinema', 'Matte Cinema'],
                  ['noir', 'Crisp Noir B&W'],
                  ['cool-teal', 'Cool Teal'],
                  ['sepia', 'Sepia Classic'],
                  ['vivid', 'Vivid Pop'],
                  ['vignette', 'Soft Vignette'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilterPreset(id)}
                  className={`px-3 py-1.5 rounded-lg border font-medium ${
                    filterPreset === id
                      ? 'border-sky-500 bg-sky-600 text-white'
                      : 'border-zinc-700 bg-[#0d1017] text-zinc-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'color-brightness' && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Brightness ({brightness})</label>
              <input type="range" min={-80} max={80} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Contrast ({contrast})</label>
              <input type="range" min={-80} max={80} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full" />
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Saturation ({saturation}) · Warmth ({warmth})</label>
              <input type="range" min={-100} max={100} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full" />
              <input type="range" min={-80} max={80} value={warmth} onChange={(e) => setWarmth(Number(e.target.value))} className="w-full" />
            </div>
          </>
        )}

        {mode === 'image-enhancer' && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Unsharp Clarity ({sharpenAmount.toFixed(2)}×)</label>
              <input type="range" min={0} max={1.8} step={0.05} value={sharpenAmount} onChange={(e) => setSharpenAmount(Number(e.target.value))} className="w-full" />
            </div>
            <div className="flex items-center">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={autoLevels} onChange={(e) => setAutoLevels(e.target.checked)} />
                <span>Auto Dynamic-Range Contrast Stretch</span>
              </label>
            </div>
          </>
        )}

        {mode === 'watermark-editor' && (
          <>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Watermark Type &amp; Text</label>
              <div className="flex gap-2">
                <select value={watermarkMode} onChange={(e) => setWatermarkMode(e.target.value as 'text' | 'logo')} className="min-h-[38px] px-2 rounded border border-zinc-700 bg-[#0d1017]">
                  <option value="text">Text</option>
                  <option value="logo">Logo PNG</option>
                </select>
                {watermarkMode === 'text' ? (
                  <input type="text" value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} className="flex-1 min-h-[38px] px-2.5 rounded border border-zinc-700 bg-[#0d1017]" />
                ) : (
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => {
                        const img = new Image();
                        img.onload = () => {
                          logoImgRef.current = img;
                          renderPipeline();
                        };
                        img.src = String(r.result || '');
                      };
                      r.readAsDataURL(f);
                    }}
                    className="text-[11px]"
                  />
                )}
              </div>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Placement</label>
              <select value={watermarkPosition} onChange={(e) => setWatermarkPosition(e.target.value as typeof watermarkPosition)} className="w-full min-h-[38px] px-2.5 rounded border border-zinc-700 bg-[#0d1017]">
                <option value="bottom-right">Bottom Right</option>
                <option value="center">Center</option>
                <option value="top-left">Top Left</option>
                <option value="tiled">Diagonal Tiled Pattern</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="font-semibold text-zinc-300">Opacity ({Math.round(watermarkOpacity * 100)}%) &amp; Size ({watermarkSize}px)</label>
              <input type="range" min={0.1} max={1} step={0.05} value={watermarkOpacity} onChange={(e) => setWatermarkOpacity(Number(e.target.value))} className="w-full" />
              <input type="range" min={14} max={72} value={watermarkSize} onChange={(e) => setWatermarkSize(Number(e.target.value))} className="w-full" />
            </div>
          </>
        )}

        {/* Shared Format & Quality Row */}
        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Output Format</label>
          <select value={outputMime} onChange={(e) => setOutputMime(e.target.value as typeof outputMime)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-700 bg-[#0d1017] text-zinc-100">
            <option value="image/png">PNG (Lossless / Alpha Transparency)</option>
            <option value="image/webp">WebP (Smallest Size + Transparency)</option>
            <option value="image/jpeg">JPEG (Universal White Matte)</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Compression Quality ({qualityPct}%)</label>
          <input
            type="range"
            min={10}
            max={100}
            disabled={outputMime === 'image/png'}
            value={qualityPct}
            onChange={(e) => setQualityPct(Number(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => {
              setBrightness(0);
              setContrast(0);
              setSaturation(0);
              setWarmth(0);
              setSharpenAmount(0);
              setAutoLevels(false);
              setFilterPreset('none');
            }}
            className="min-h-[38px] px-3 py-1 rounded-lg border border-zinc-700 bg-[#0d1017] hover:bg-zinc-800 text-zinc-200 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Adjustments</span>
          </button>
        </div>
      </div>

      {/* Live Canvas Preview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Original ({srcWidth}×{srcHeight})</span>
            <span className="font-mono tabular-nums">{origBytes ? formatByteSize(origBytes) : '—'}</span>
          </div>
          <canvas
            ref={sourceCanvasRef}
            onClick={handleSourceCanvasEyedropper}
            title="Click to sample background key color"
            className="w-full max-h-64 object-contain rounded border border-zinc-800 cursor-crosshair bg-zinc-950"
          />
        </div>

        <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Processed ({outDims.w}×{outDims.h})</span>
            <span className="font-mono tabular-nums text-emerald-300">
              {outBytes ? formatByteSize(outBytes) : '—'}
              {savingsPct !== null && savingsPct > 0 ? ` (-${savingsPct}%)` : ''}
            </span>
          </div>
          <canvas
            ref={outCanvasRef}
            data-testid="omni-image-output-canvas"
            className="w-full max-h-64 object-contain rounded border border-zinc-800"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #181d29 25%, transparent 25%), linear-gradient(-45deg, #181d29 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #181d29 75%), linear-gradient(-45deg, transparent 75%, #181d29 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="text-xs text-zinc-400">{statusMsg}</div>
        {outUrl && (
          <a
            href={outUrl}
            download={`${(fileName || 'omni-image').replace(/\.[^.]+$/, '')}-edited.${ext}`}
            data-testid="omni-image-download-link"
            className="min-h-[42px] px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Download .{ext.toUpperCase()} ({formatByteSize(outBytes)})</span>
          </a>
        )}
      </div>
    </div>
  );
};
