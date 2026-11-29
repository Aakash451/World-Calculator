// Pure deterministic pixel & geometry helpers for World Calculator Image Editing Studio
// Decoupled from DOM Canvas so all math/pixel kernels can be unit-tested in Node (node:test).

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Clamps an arbitrary user crop rectangle safely inside [0..imageWidth, 0..imageHeight]
 * with a minimum non-zero extent of 1x1 pixels.
 */
export function clampCropRect(
  rect: CropRect,
  imageWidth: number,
  imageHeight: number
): CropRect {
  const maxW = Math.max(1, Math.floor(imageWidth));
  const maxH = Math.max(1, Math.floor(imageHeight));
  const x = Math.max(0, Math.min(maxW - 1, Math.round(rect.x)));
  const y = Math.max(0, Math.min(maxH - 1, Math.round(rect.y)));
  const width = Math.max(1, Math.min(maxW - x, Math.round(rect.width)));
  const height = Math.max(1, Math.min(maxH - y, Math.round(rect.height)));
  return { x, y, width, height };
}

/**
 * Computes scaled target dimensions preserving aspect ratio when lockAspect is true.
 */
export function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  desiredWidth: number,
  desiredHeight: number,
  lockAspect: boolean
): { width: number; height: number } {
  const sw = Math.max(1, Math.round(srcWidth));
  const sh = Math.max(1, Math.round(srcHeight));
  const dw = Math.max(1, Math.min(8192, Math.round(desiredWidth || sw)));
  const dh = Math.max(1, Math.min(8192, Math.round(desiredHeight || sh)));
  if (!lockAspect) return { width: dw, height: dh };
  const ratio = sh / sw;
  return {
    width: dw,
    height: Math.max(1, Math.min(8192, Math.round(dw * ratio))),
  };
}

/**
 * Euclidean RGB color distance normalized into [0..441.67].
 */
export function rgbColorDistance(a: RgbaColor, b: RgbaColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Removes pixels matching targetColor within tolerance [0..200] and applies smooth alpha
 * feathering across [tolerance .. tolerance + feather] to avoid jagged cutout halos.
 */
export function removeBackgroundByChroma(
  rgba: Uint8ClampedArray,
  targetColor: RgbaColor,
  tolerance = 48,
  feather = 24
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(rgba);
  const tol = Math.max(0, Math.min(220, tolerance));
  const feath = Math.max(0, Math.min(120, feather));

  for (let i = 0; i < out.length; i += 4) {
    const dist = rgbColorDistance(
      { r: out[i], g: out[i + 1], b: out[i + 2] },
      targetColor
    );
    if (dist <= tol) {
      out[i + 3] = 0;
    } else if (feath > 0 && dist < tol + feath) {
      const factor = (dist - tol) / feath;
      out[i + 3] = Math.round(out[i + 3] * factor);
    }
  }
  return out;
}

/**
 * Composites foreground RGBA buffer cleanly onto a solid background color (alpha blending).
 */
export function compositeOntoSolidColor(
  fgRgba: Uint8ClampedArray,
  bgColor: RgbaColor
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(fgRgba.length);
  for (let i = 0; i < fgRgba.length; i += 4) {
    const alpha = fgRgba[i + 3] / 255;
    const inv = 1 - alpha;
    out[i] = Math.round(fgRgba[i] * alpha + bgColor.r * inv);
    out[i + 1] = Math.round(fgRgba[i + 1] * alpha + bgColor.g * inv);
    out[i + 2] = Math.round(fgRgba[i + 2] * alpha + bgColor.b * inv);
    out[i + 3] = 255;
  }
  return out;
}

/**
 * Applies brightness (-100..+100), contrast (-100..+100), and saturation (-100..+100) adjustments.
 */
export function adjustColorBrightnessContrast(
  rgba: Uint8ClampedArray,
  brightness = 0,
  contrast = 0,
  saturation = 0
): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(rgba);
  const bOffset = (Math.max(-100, Math.min(100, brightness)) / 100) * 128;
  const cVal = Math.max(-100, Math.min(100, contrast)) * 2.55;
  const cFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));
  const satMult = 1 + Math.max(-100, Math.min(100, saturation)) / 100;

  for (let i = 0; i < out.length; i += 4) {
    let r = cFactor * (out[i] + bOffset - 128) + 128;
    let g = cFactor * (out[i + 1] + bOffset - 128) + 128;
    let b = cFactor * (out[i + 2] + bOffset - 128) + 128;

    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = luma + (r - luma) * satMult;
    g = luma + (g - luma) * satMult;
    b = luma + (b - luma) * satMult;

    out[i] = Math.max(0, Math.min(255, Math.round(r)));
    out[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
    out[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
  }
  return out;
}

/**
 * 3x3 unsharp-mask clarity/sharpen convolution filter + optional luminance stretch for Image Enhancer.
 */
export function applySharpenEnhanceKernel(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  amount = 0.65,
  autoContrastStretch = true
): Uint8ClampedArray<ArrayBuffer> {
  const w = Math.max(1, Math.floor(width));
  const h = Math.max(1, Math.floor(height));
  const k = Math.max(0, Math.min(2.0, amount));
  const out = new Uint8ClampedArray(rgba);

  let minLuma = 255;
  let maxLuma = 0;
  if (autoContrastStretch) {
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] === 0) continue;
      const lum = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
      if (lum < minLuma) minLuma = lum;
      if (lum > maxLuma) maxLuma = lum;
    }
  }
  const span = maxLuma - minLuma;
  const doStretch = autoContrastStretch && span > 16 && span < 235;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let blurred = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = Math.max(0, Math.min(h - 1, y + dy));
          for (let dx = -1; dx <= 1; dx++) {
            const nx = Math.max(0, Math.min(w - 1, x + dx));
            blurred += rgba[(ny * w + nx) * 4 + c];
            count++;
          }
        }
        const avg = blurred / count;
        let val = rgba[idx + c] + (rgba[idx + c] - avg) * k;
        if (doStretch) {
          val = ((val - minLuma) / span) * 255;
        }
        out[idx + c] = Math.max(0, Math.min(255, Math.round(val)));
      }
    }
  }
  return out;
}

export function parseHexColor(hex: string, fallback: RgbaColor = { r: 255, g: 255, b: 255 }): RgbaColor {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16),
    };
  }
  return fallback;
}
