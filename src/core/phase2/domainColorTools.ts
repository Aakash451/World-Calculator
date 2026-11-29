import { ToolDefinition } from '../types';
import { buildTool } from './toolFactory';
import { PairwiseHindiEntry } from './pairwiseConverters';

function parseHex(hex: string): [number, number, number] {
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [37, 99, 235];
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255; const gn = g / 255; const bn = b / 255;
  const max = Math.max(rn, gn, bn); const min = Math.min(rn, gn, bn);
  let h = 0; let s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
      case gn: h = (bn - rn) / d + 2; break;
      case bn: h = (rn - gn) / d + 4; break;
    }
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  if (sn === 0) { const v = Math.round(ln * 255); return [v, v, v]; }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t; if (tt < 0) tt += 1; if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return [Math.round(hue2rgb(p, q, hn + 1 / 3) * 255), Math.round(hue2rgb(p, q, hn) * 255), Math.round(hue2rgb(p, q, hn - 1 / 3) * 255)];
}

function relLuminance(r: number, g: number, b: number): number {
  const ch = (v: number) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

interface ColorDef {
  id: string;
  name: string;
  hiName: string;
  sub: string;
  desc: string;
  hiDesc: string;
  formula: string;
  inputs: { name: string; label: string; type: 'color' | 'number' | 'text'; def: string | number; min?: number; max?: number }[];
  run: (inp: Record<string, string | number | boolean>) => {
    primaryLabel: string;
    primaryValue: string;
    subtitle: string;
    hex: string;
    metrics: [string, string][];
    swatches?: { label: string; hex: string }[];
    note: string;
  };
  ex1: Record<string, string | number>;
  ex2: Record<string, string | number>;
}

export function buildColorTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  const DEFS: ColorDef[] = [
    {
      id: 'hex-to-rgb-converter', name: 'HEX to RGB & RGBA Converter', hiName: 'HEX से RGB और RGBA कलर कन्वर्टर', sub: 'Color Format Conversion',
      desc: 'Convert 6-digit or 3-digit CSS HEX colors into integer RGB, normalized 0–1 OpenGL float RGB, and CSS RGBA.',
      hiDesc: 'CSS HEX रंग कोड को RGB, RGBA और 0–1 फ्लोट मानों में बदलें।',
      formula: 'Parse pairs R=hex[0..1], G=hex[2..3], B=hex[4..5]',
      inputs: [{ name: 'hex', label: 'HEX Color', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const hx = toHex(r, g, b);
        const [h, s, l] = rgbToHsl(r, g, b);
        return {
          primaryLabel: 'RGB Color Value', primaryValue: `rgb(${r}, ${g}, ${b})`, subtitle: `HEX: ${hx} · HSL: hsl(${h}, ${s}%, ${l}%)`, hex: hx,
          metrics: [['Normalized Float RGB', `(${(r / 255).toFixed(3)}, ${(g / 255).toFixed(3)}, ${(b / 255).toFixed(3)})`], ['24-Bit Decimal Int', String((r << 16) + (g << 8) + b)], ['CSS RGBA (100%)', `rgba(${r}, ${g}, ${b}, 1)`]],
          note: 'Standard 8-bit sRGB channels range from 0 to 255.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#10B981' },
    },
    {
      id: 'rgb-to-hex-converter', name: 'RGB to HEX Color Converter', hiName: 'RGB से HEX कलर कोड कन्वर्टर', sub: 'Color Format Conversion',
      desc: 'Convert Red, Green, and Blue channel integers (0–255) into uppercase #RRGGBB HEX and CSS HSL.',
      hiDesc: 'लाल, हरा, नीला (RGB 0–255) मानों को #RRGGBB HEX और HSL में बदलें।',
      formula: 'HEX = # + pad2(R₁₆) + pad2(G₁₆) + pad2(B₁₆)',
      inputs: [{ name: 'r', label: 'Red (0–255)', type: 'number', def: 37, min: 0, max: 255 }, { name: 'g', label: 'Green (0–255)', type: 'number', def: 99, min: 0, max: 255 }, { name: 'b', label: 'Blue (0–255)', type: 'number', def: 235, min: 0, max: 255 }],
      run: (inp) => {
        const r = Number(inp.r); const g = Number(inp.g); const b = Number(inp.b);
        const hx = toHex(r, g, b); const [h, s, l] = rgbToHsl(r, g, b);
        return {
          primaryLabel: 'HEX Color Code', primaryValue: hx, subtitle: `rgb(${r}, ${g}, ${b}) · hsl(${h}, ${s}%, ${l}%)`, hex: hx,
          metrics: [['Lowercase HEX', hx.toLowerCase()], ['HSL', `hsl(${h}, ${s}%, ${l}%)`]],
          note: 'Supports full 16,777,216 24-bit colors.',
        };
      },
      ex1: { r: 37, g: 99, b: 235 }, ex2: { r: 239, g: 68, b: 68 },
    },
    {
      id: 'hex-to-hsl-converter', name: 'HEX to HSL & Hue Wheel Converter', hiName: 'HEX से HSL कलर कन्वर्टर', sub: 'Color Format Conversion',
      desc: 'Convert HEX colors into intuitive Hue (0–360°), Saturation %, and Lightness % for UI theming.',
      hiDesc: 'HEX कलर कोड को Hue, Saturation और Lightness (HSL) मानों में बदलें।',
      formula: 'sRGB → HSL cylindrical projection',
      inputs: [{ name: 'hex', label: 'HEX Color', type: 'color', def: '#0EA5E9' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const hx = toHex(r, g, b); const [h, s, l] = rgbToHsl(r, g, b);
        return {
          primaryLabel: 'CSS HSL Value', primaryValue: `hsl(${h}, ${s}%, ${l}%)`, subtitle: `HEX ${hx} · RGB(${r}, ${g}, ${b})`, hex: hx,
          metrics: [['Hue Angle', `${h}°`], ['Saturation', `${s}%`], ['Lightness', `${l}%`]],
          note: 'HSL makes building lighter/darker hover states trivial.',
        };
      },
      ex1: { hex: '#0EA5E9' }, ex2: { hex: '#F59E0B' },
    },
    {
      id: 'hsl-to-hex-converter', name: 'HSL to HEX & RGB Converter', hiName: 'HSL से HEX और RGB कन्वर्टर', sub: 'Color Format Conversion',
      desc: 'Convert Hue degree, Saturation %, and Lightness % directly into crisp HEX and RGB browser colors.',
      hiDesc: 'HSL (Hue, Saturation, Lightness) मानों से सटीक HEX और RGB कोड बनाएं।',
      formula: 'HSL → sRGB channel conversion',
      inputs: [{ name: 'h', label: 'Hue (0–360°)', type: 'number', def: 221, min: 0, max: 360 }, { name: 's', label: 'Saturation (0–100%)', type: 'number', def: 83, min: 0, max: 100 }, { name: 'l', label: 'Lightness (0–100%)', type: 'number', def: 53, min: 0, max: 100 }],
      run: (inp) => {
        const [r, g, b] = hslToRgb(Number(inp.h), Number(inp.s), Number(inp.l)); const hx = toHex(r, g, b);
        return {
          primaryLabel: 'Converted HEX', primaryValue: hx, subtitle: `rgb(${r}, ${g}, ${b})`, hex: hx,
          metrics: [['RGB Channels', `${r}, ${g}, ${b}`], ['HSL Input', `${inp.h}°, ${inp.s}%, ${inp.l}%`]],
          note: 'Hue wraps cleanly modulo 360°.',
        };
      },
      ex1: { h: 221, s: 83, l: 53 }, ex2: { h: 158, s: 64, l: 42 },
    },
    {
      id: 'rgb-to-cmyk-converter', name: 'RGB / HEX to Print CMYK Converter', hiName: 'RGB / HEX से प्रिंट CMYK कन्वर्टर', sub: 'Print & Press',
      desc: 'Convert screen HEX colors into Cyan, Magenta, Yellow, and Key Black (CMYK) ink percentages.',
      hiDesc: 'स्क्रीन RGB / HEX रंग को प्रिंटिंग के लिए CMYK स्याही प्रतिशत में बदलें।',
      formula: 'K = 1 − max(R,G,B)/255; C = (1−R′−K)/(1−K)',
      inputs: [{ name: 'hex', label: 'Screen HEX Color', type: 'color', def: '#1D4ED8' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const hx = toHex(r, g, b);
        const rn = r / 255; const gn = g / 255; const bn = b / 255;
        const k = 1 - Math.max(rn, gn, bn);
        const c = k === 1 ? 0 : ((1 - rn - k) / (1 - k)) * 100;
        const m = k === 1 ? 0 : ((1 - gn - k) / (1 - k)) * 100;
        const y = k === 1 ? 0 : ((1 - bn - k) / (1 - k)) * 100;
        return {
          primaryLabel: 'CMYK Ink Breakdown', primaryValue: `${Math.round(c)}%, ${Math.round(m)}%, ${Math.round(y)}%, ${Math.round(k * 100)}%`,
          subtitle: `Total Ink Coverage: ${Math.round(c + m + y + k * 100)}%`, hex: hx,
          metrics: [['Cyan (C)', `${c.toFixed(1)}%`], ['Magenta (M)', `${m.toFixed(1)}%`], ['Yellow (Y)', `${y.toFixed(1)}%`], ['Black Key (K)', `${(k * 100).toFixed(1)}%`]],
          note: 'Keep Total Ink Coverage under 300% for coated offset printing.',
        };
      },
      ex1: { hex: '#1D4ED8' }, ex2: { hex: '#DC2626' },
    },
    {
      id: 'cmyk-to-rgb-converter', name: 'Print CMYK to RGB & HEX Converter', hiName: 'CMYK से RGB और HEX कन्वर्टर', sub: 'Print & Press',
      desc: 'Convert CMYK print ink percentages (0–100%) into closest sRGB and HEX web colors.',
      hiDesc: 'प्रिंट CMYK प्रतिशत मानों को वेब उपयोग के लिए RGB और HEX रंग कोड में बदलें।',
      formula: 'R = 255 × (1 − C) × (1 − K)',
      inputs: [{ name: 'c', label: 'Cyan (%)', type: 'number', def: 85, min: 0, max: 100 }, { name: 'm', label: 'Magenta (%)', type: 'number', def: 50, min: 0, max: 100 }, { name: 'y', label: 'Yellow (%)', type: 'number', def: 0, min: 0, max: 100 }, { name: 'k', label: 'Black K (%)', type: 'number', def: 15, min: 0, max: 100 }],
      run: (inp) => {
        const c = Number(inp.c) / 100; const m = Number(inp.m) / 100; const y = Number(inp.y) / 100; const k = Number(inp.k) / 100;
        const r = Math.round(255 * (1 - c) * (1 - k)); const g = Math.round(255 * (1 - m) * (1 - k)); const b = Math.round(255 * (1 - y) * (1 - k));
        const hx = toHex(r, g, b);
        return {
          primaryLabel: 'Web HEX Preview', primaryValue: hx, subtitle: `rgb(${r}, ${g}, ${b})`, hex: hx,
          metrics: [['RGB', `${r}, ${g}, ${b}`], ['Total Ink %', `${Number(inp.c) + Number(inp.m) + Number(inp.y) + Number(inp.k)}%`]],
          note: 'Exact press proofs depend on ICC paper profiles.',
        };
      },
      ex1: { c: 85, m: 50, y: 0, k: 15 }, ex2: { c: 0, m: 90, y: 80, k: 0 },
    },
    {
      id: 'wcag-contrast-checker', name: 'WCAG 2.1 Color Contrast Checker (AA/AAA)', hiName: 'WCAG 2.1 रंग कंट्रास्ट अनुपात (AA/AAA) जांचक', sub: 'Accessibility & UI',
      desc: 'Test text vs background contrast ratio (1:1–21:1) against WCAG 2.1 AA Normal (4.5:1), AA Large (3:1), and AAA (7:1).',
      hiDesc: 'टेक्स्ट और बैकग्राउंड रंगों के बीच WCAG AA और AAA एक्सेसिबिलिटी कंट्रास्ट अनुपात जांचें।',
      formula: 'CR = (L_lighter + 0.05) ÷ (L_darker + 0.05)',
      inputs: [{ name: 'fg', label: 'Text Foreground HEX', type: 'color', def: '#1E293B' }, { name: 'bg', label: 'Background HEX', type: 'color', def: '#FFFFFF' }],
      run: (inp) => {
        const [r1, g1, b1] = parseHex(String(inp.fg)); const [r2, g2, b2] = parseHex(String(inp.bg));
        const l1 = relLuminance(r1, g1, b1); const l2 = relLuminance(r2, g2, b2);
        const cr = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        return {
          primaryLabel: 'Contrast Ratio', primaryValue: `${cr.toFixed(2)} : 1`,
          subtitle: `AA Normal (>=4.5): ${cr >= 4.5 ? 'PASS' : 'FAIL'} · AAA (>=7.0): ${cr >= 7 ? 'PASS' : 'FAIL'}`, hex: toHex(r1, g1, b1),
          metrics: [['WCAG AA Normal (4.5:1)', cr >= 4.5 ? 'PASS' : 'FAIL'], ['WCAG AA Large (3:1)', cr >= 3 ? 'PASS' : 'FAIL'], ['WCAG AAA Normal (7:1)', cr >= 7 ? 'PASS' : 'FAIL']],
          swatches: [{ label: 'Foreground', hex: toHex(r1, g1, b1) }, { label: 'Background', hex: toHex(r2, g2, b2) }],
          note: 'Ensure at least 4.5:1 for body text under WCAG 2.1 AA.',
        };
      },
      ex1: { fg: '#1E293B', bg: '#FFFFFF' }, ex2: { fg: '#1D4ED8', bg: '#F8FAFC' },
    },
    {
      id: 'relative-luminance-calculator', name: 'WCAG Relative Luminance Calculator', hiName: 'सापेक्ष चमक (Relative Luminance) कैलकुलेटर', sub: 'Accessibility & UI',
      desc: 'Calculate linearized sRGB WCAG 2.1 relative luminance L (0.000 black to 1.000 white) for any HEX color.',
      hiDesc: 'किसी भी HEX रंग का सटीक sRGB ल्यूमिनेंस मान (0 से 1 के बीच) निकालें।',
      formula: 'L = 0.2126·R_lin + 0.7152·G_lin + 0.0722·B_lin',
      inputs: [{ name: 'hex', label: 'Color HEX', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const L = relLuminance(r, g, b); const hx = toHex(r, g, b);
        return {
          primaryLabel: 'Relative Luminance (L)', primaryValue: L.toFixed(4),
          subtitle: `Contrast vs White: ${((1.05) / (L + 0.05)).toFixed(2)}:1 · vs Black: ${((L + 0.05) / 0.05).toFixed(2)}:1`, hex: hx,
          metrics: [['Vs Pure White (#FFF)', `${((1.05) / (L + 0.05)).toFixed(2)}:1`], ['Vs Pure Black (#000)', `${((L + 0.05) / 0.05).toFixed(2)}:1`]],
          note: 'Best text contrast threshold sits near L ≈ 0.179.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#FACC15' },
    },
    {
      id: 'color-tint-shade-scale', name: '50–900 Color Tint & Shade Scale Generator', hiName: '50–900 रंग टिंट और शेड पैलेट जनरेटर', sub: 'Color Palettes',
      desc: 'Generate a clean 9-step UI design system shade ramp (100 light tint to 900 deep shade) from a brand HEX.',
      hiDesc: 'अपने मुख्य ब्रांड रंग से UI डिज़ाइन सिस्टम के लिए हल्के और गहरे 9 शेड्स की श्रृंखला बनाएं।',
      formula: 'HSL Lightness interpolation preserving brand hue',
      inputs: [{ name: 'hex', label: 'Brand Base HEX (500)', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s] = rgbToHsl(r, g, b); const hx = toHex(r, g, b);
        const stops = [95, 85, 72, 60, 50, 40, 30, 20, 12];
        const swatches = stops.map((l, i) => {
          const [sr, sg, sb] = hslToRgb(h, s, l);
          return { label: `${(i + 1) * 100}`, hex: toHex(sr, sg, sb) };
        });
        return {
          primaryLabel: '9-Step Brand Color Ramp', primaryValue: `${swatches[0].hex} → ${swatches[8].hex}`,
          subtitle: `Base Hue ${h}° · Saturation ${s}%`, hex: hx,
          metrics: [['Lightest (100)', swatches[0].hex], ['Midtone (500)', swatches[4].hex], ['Deepest (900)', swatches[8].hex]],
          swatches,
          note: 'Ideal for CSS custom properties and Tailwind theme tokens.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#059669' },
    },
    {
      id: 'complementary-color-finder', name: 'Complementary Opposite Color Finder', hiName: 'पूरक रंग (Complementary Color) कैलकुलेटर', sub: 'Color Harmonies',
      desc: 'Find the exact 180° opposite color on the hue wheel for high-energy accents and CTAs.',
      hiDesc: 'रंग चक्र पर किसी भी रंग का ठीक 180° विपरीत (Complementary) रंग निकालें।',
      formula: 'Complement Hue = (H + 180°) mod 360°',
      inputs: [{ name: 'hex', label: 'Base Color HEX', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b);
        const [cr, cg, cb] = hslToRgb((h + 180) % 360, s, l); const compHex = toHex(cr, cg, cb);
        return {
          primaryLabel: '180° Complementary HEX', primaryValue: compHex, subtitle: `Base ${toHex(r, g, b)} (${h}°) ↔ ${compHex} (${(h + 180) % 360}°)`, hex: compHex,
          metrics: [['Base HEX', toHex(r, g, b)], ['Complementary HEX', compHex]],
          swatches: [{ label: 'Base', hex: toHex(r, g, b) }, { label: 'Complement (+180°)', hex: compHex }],
          note: 'Pair complementary hues sparingly for clear focal emphasis.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#DC2626' },
    },
    {
      id: 'triadic-color-palette', name: 'Triadic 3-Color Harmony Palette', hiName: 'त्रिक (Triadic) 3-रंग पैलेट जनरेटर', sub: 'Color Harmonies',
      desc: 'Generate a balanced 3-color triadic harmony spaced evenly at 120° intervals around the color wheel.',
      hiDesc: 'कलर व्हील पर 120° के समान अंतर पर 3 संतुलित रंगों का Triadic पैलेट बनाएं।',
      formula: 'Triad = H, (H + 120°) mod 360°, (H + 240°) mod 360°',
      inputs: [{ name: 'hex', label: 'Base Color HEX', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b);
        const hx = toHex(r, g, b);
        const c2 = toHex(...hslToRgb((h + 120) % 360, s, l));
        const c3 = toHex(...hslToRgb((h + 240) % 360, s, l));
        return {
          primaryLabel: 'Triadic Harmony Trio', primaryValue: `${hx} · ${c2} · ${c3}`, subtitle: `Hue angles: ${h}°, ${(h + 120) % 360}°, ${(h + 240) % 360}°`, hex: hx,
          metrics: [['Primary', hx], ['Triad +120°', c2], ['Triad +240°', c3]],
          swatches: [{ label: 'Primary', hex: hx }, { label: '+120°', hex: c2 }, { label: '+240°', hex: c3 }],
          note: 'Follow 60-30-10 rule when styling UI with triadic palettes.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#7C3AED' },
    },
    {
      id: 'analogous-color-palette', name: 'Analogous Color Harmony (±30°)', hiName: 'समानधर्मी (Analogous ±30°) रंग पैलेट', sub: 'Color Harmonies',
      desc: 'Build a calm, cohesive 3-color analogous palette separated by −30° and +30° on the HSL wheel.',
      hiDesc: '±30° के अंतर पर शांत और आकर्षक एनालॉगस रंग पैलेट बनाएं।',
      formula: 'Analogous = (H − 30°), H, (H + 30°)',
      inputs: [{ name: 'hex', label: 'Base Color HEX', type: 'color', def: '#0D9488' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b); const hx = toHex(r, g, b);
        const c1 = toHex(...hslToRgb((h + 330) % 360, s, l)); const c3 = toHex(...hslToRgb((h + 30) % 360, s, l));
        return {
          primaryLabel: 'Analogous Palette', primaryValue: `${c1} · ${hx} · ${c3}`, subtitle: 'Smooth −30° / 0° / +30° transition', hex: hx,
          metrics: [['Left (−30°)', c1], ['Center (0°)', hx], ['Right (+30°)', c3]],
          swatches: [{ label: '−30°', hex: c1 }, { label: 'Base', hex: hx }, { label: '+30°', hex: c3 }],
          note: 'Ideal for charts, gradients, and calm UI surfaces.',
        };
      },
      ex1: { hex: '#0D9488' }, ex2: { hex: '#2563EB' },
    },
    {
      id: 'split-complementary-palette', name: 'Split-Complementary Color Palette', hiName: 'स्प्लिट-कॉम्प्लिमेंटरी रंग पैलेट', sub: 'Color Harmonies',
      desc: 'Generate a softer alternative to direct complements using H, H+150°, and H+210° color angles.',
      hiDesc: 'H, H+150° और H+210° कोणों से आकर्षक स्प्लिट-कॉम्प्लिमेंटरी रंग पैलेट बनाएं।',
      formula: 'Angles: H, (H + 150°), (H + 210°)',
      inputs: [{ name: 'hex', label: 'Base Color HEX', type: 'color', def: '#E11D48' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b); const hx = toHex(r, g, b);
        const c2 = toHex(...hslToRgb((h + 150) % 360, s, l)); const c3 = toHex(...hslToRgb((h + 210) % 360, s, l));
        return {
          primaryLabel: 'Split-Complementary Trio', primaryValue: `${hx} · ${c2} · ${c3}`, subtitle: '150° and 210° flank complements', hex: hx,
          metrics: [['Base', hx], ['Split +150°', c2], ['Split +210°', c3]],
          swatches: [{ label: 'Base', hex: hx }, { label: '+150°', hex: c2 }, { label: '+210°', hex: c3 }],
          note: 'High visual contrast with less tension than pure 180° opposite.',
        };
      },
      ex1: { hex: '#E11D48' }, ex2: { hex: '#2563EB' },
    },
    {
      id: 'tetradic-square-palette', name: 'Square Tetradic 4-Color Palette', hiName: 'चतुर्भुज (Tetradic Square) 4-रंग पैलेट', sub: 'Color Harmonies',
      desc: 'Compute 4 equidistant colors spaced 90° apart around the hue circle for rich data visualization palettes.',
      hiDesc: 'डेटा चार्ट और ग्राफिक्स के लिए 90° के अंतर पर 4 समान रंगों का पैलेट बनाएं।',
      formula: 'H, H+90°, H+180°, H+270°',
      inputs: [{ name: 'hex', label: 'Base HEX', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b);
        const list = [0, 90, 180, 270].map((d) => ({ label: `+${d}°`, hex: toHex(...hslToRgb((h + d) % 360, s, l)) }));
        return {
          primaryLabel: 'Square 4-Color Set', primaryValue: list.map((x) => x.hex).join(' · '), subtitle: '90° square intervals', hex: list[0].hex,
          metrics: list.map((x) => [x.label, x.hex] as [string, string]),
          swatches: list,
          note: 'Distinct hues useful for multi-series bar/pie charts.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#16A34A' },
    },
    {
      id: 'css-linear-gradient-builder', name: 'CSS Linear Gradient Generator', hiName: 'CSS लीनियर ग्रेडिएंट (Linear Gradient) जनरेटर', sub: 'CSS Code Generators',
      desc: 'Generate clean multi-stop CSS linear-gradient() syntax with custom angle and two brand HEX colors.',
      hiDesc: 'दो रंगों और कोण (Angle) से तैयार CSS linear-gradient() कोड प्राप्त करें।',
      formula: 'linear-gradient(<deg>deg, <start>, <end>)',
      inputs: [{ name: 'c1', label: 'Start HEX', type: 'color', def: '#1D4ED8' }, { name: 'c2', label: 'End HEX', type: 'color', def: '#06B6D4' }, { name: 'deg', label: 'Angle (0–360°)', type: 'number', def: 135, min: 0, max: 360 }],
      run: (inp) => {
        const h1 = toHex(...parseHex(String(inp.c1))); const h2 = toHex(...parseHex(String(inp.c2)));
        const css = `background: linear-gradient(${inp.deg}deg, ${h1} 0%, ${h2} 100%);`;
        return {
          primaryLabel: 'CSS Gradient Declaration', primaryValue: css, subtitle: `${h1} → ${h2} at ${inp.deg}°`, hex: h1,
          metrics: [['Start Stop (0%)', h1], ['End Stop (100%)', h2], ['Direction', `${inp.deg}deg`]],
          swatches: [{ label: '0%', hex: h1 }, { label: '100%', hex: h2 }],
          note: 'Copy into any CSS rule or style sheet.',
        };
      },
      ex1: { c1: '#1D4ED8', c2: '#06B6D4', deg: 135 }, ex2: { c1: '#F97316', c2: '#EC4899', deg: 90 },
    },
    {
      id: 'css-radial-gradient-builder', name: 'CSS Radial Gradient Generator', hiName: 'CSS रेडियल ग्रेडिएंट जनरेटर', sub: 'CSS Code Generators',
      desc: 'Build responsive CSS radial-gradient(circle, ...) background declarations between inner core and outer edge colors.',
      hiDesc: 'आंतरिक और बाहरी रंग से CSS radial-gradient() कोड तुरंत जनरेट करें।',
      formula: 'radial-gradient(circle at center, <inner>, <outer>)',
      inputs: [{ name: 'c1', label: 'Inner Core HEX', type: 'color', def: '#3B82F6' }, { name: 'c2', label: 'Outer Edge HEX', type: 'color', def: '#0F172A' }],
      run: (inp) => {
        const h1 = toHex(...parseHex(String(inp.c1))); const h2 = toHex(...parseHex(String(inp.c2)));
        const css = `background: radial-gradient(circle at center, ${h1} 0%, ${h2} 100%);`;
        return {
          primaryLabel: 'CSS Radial Gradient', primaryValue: css, subtitle: `Core ${h1} fading into ${h2}`, hex: h1,
          metrics: [['Core Color', h1], ['Outer Edge', h2]],
          swatches: [{ label: 'Center', hex: h1 }, { label: 'Edge', hex: h2 }],
          note: 'Center glow spotlight effect.',
        };
      },
      ex1: { c1: '#3B82F6', c2: '#0F172A' }, ex2: { c1: '#FEF08A', c2: '#EA580C' },
    },
    {
      id: 'css-box-shadow-builder', name: 'CSS Box-Shadow Generator', hiName: 'CSS बॉक्स-शैडो (Box-Shadow) जनरेटर', sub: 'CSS Code Generators',
      desc: 'Generate clean CSS box-shadow declarations from X/Y offsets, blur radius, spread, and shadow opacity.',
      hiDesc: 'X/Y ऑफ़सेट, ब्लर और अपारदर्शिता से CSS box-shadow कोड तैयार करें।',
      formula: 'box-shadow: Xpx Ypx Blurpx Spreadpx rgba(R,G,B,Alpha)',
      inputs: [{ name: 'x', label: 'X Offset (px)', type: 'number', def: 0, min: -50, max: 50 }, { name: 'y', label: 'Y Offset (px)', type: 'number', def: 10, min: -50, max: 50 }, { name: 'blur', label: 'Blur Radius (px)', type: 'number', def: 25, min: 0, max: 100 }, { name: 'alpha', label: 'Opacity (0–1)', type: 'number', def: 0.15, min: 0, max: 1 }],
      run: (inp) => {
        const css = `box-shadow: ${inp.x}px ${inp.y}px ${inp.blur}px 0px rgba(15, 23, 42, ${inp.alpha});`;
        return {
          primaryLabel: 'CSS Box-Shadow Rule', primaryValue: css, subtitle: 'Soft Slate-900 shadow elevation', hex: '#0F172A',
          metrics: [['Offset', `${inp.x}px, ${inp.y}px`], ['Blur', `${inp.blur}px`], ['Alpha', String(inp.alpha)]],
          note: 'Subtle alpha (0.08–0.18) creates modern elevation without muddy borders.',
        };
      },
      ex1: { x: 0, y: 10, blur: 25, alpha: 0.15 }, ex2: { x: 0, y: 4, blur: 12, alpha: 0.1 },
    },
    {
      id: 'css-border-radius-builder', name: 'CSS Border-Radius Shorthand Builder', hiName: 'CSS बॉर्डर-रेडियस (Border-Radius) जनरेटर', sub: 'CSS Code Generators',
      desc: 'Generate 4-corner CSS border-radius shorthand declarations for cards, buttons, and asymmetric badges.',
      hiDesc: 'चारों कोनों की त्रिज्या से CSS border-radius शॉर्टहैंड कोड बनाएं।',
      formula: 'border-radius: TLpx TRpx BRpx BLpx;',
      inputs: [{ name: 'tl', label: 'Top-Left (px)', type: 'number', def: 16, min: 0, max: 200 }, { name: 'tr', label: 'Top-Right (px)', type: 'number', def: 16, min: 0, max: 200 }, { name: 'br', label: 'Bottom-Right (px)', type: 'number', def: 16, min: 0, max: 200 }, { name: 'bl', label: 'Bottom-Left (px)', type: 'number', def: 4, min: 0, max: 200 }],
      run: (inp) => {
        const css = `border-radius: ${inp.tl}px ${inp.tr}px ${inp.br}px ${inp.bl}px;`;
        return {
          primaryLabel: 'CSS Border Radius', primaryValue: css, subtitle: 'Clockwise: Top-Left, Top-Right, Bottom-Right, Bottom-Left', hex: '#334155',
          metrics: [['Top Corners', `${inp.tl}px / ${inp.tr}px`], ['Bottom Corners', `${inp.bl}px / ${inp.br}px`]],
          note: 'Standard clockwise CSS shorthand order.',
        };
      },
      ex1: { tl: 16, tr: 16, br: 16, bl: 4 }, ex2: { tl: 24, tr: 0, br: 24, bl: 0 },
    },
    {
      id: 'rgba-alpha-compositor', name: 'RGBA Over Background Alpha Blender', hiName: 'RGBA पारदर्शिता (Alpha Blend) कैलकुलेटर', sub: 'Color Blending',
      desc: 'Compute exact flattened solid HEX color produced when an RGBA overlay at alpha α is drawn over a solid background.',
      hiDesc: 'पृष्ठभूमि रंग के ऊपर पारदर्शी रंग रखने पर बनने वाला वास्तविक ठोस (Solid) HEX रंग निकालें।',
      formula: 'C_out = α × C_fg + (1 − α) × C_bg',
      inputs: [{ name: 'fg', label: 'Overlay Color', type: 'color', def: '#2563EB' }, { name: 'alpha', label: 'Overlay Alpha (0–1)', type: 'number', def: 0.2, min: 0, max: 1 }, { name: 'bg', label: 'Background Color', type: 'color', def: '#FFFFFF' }],
      run: (inp) => {
        const [r1, g1, b1] = parseHex(String(inp.fg)); const [r2, g2, b2] = parseHex(String(inp.bg));
        const a = Number(inp.alpha);
        const outHex = toHex(a * r1 + (1 - a) * r2, a * g1 + (1 - a) * g2, a * b1 + (1 - a) * b2);
        return {
          primaryLabel: 'Composited Solid HEX', primaryValue: outHex, subtitle: `${toHex(r1, g1, b1)} at ${Math.round(a * 100)}% alpha over ${toHex(r2, g2, b2)}`, hex: outHex,
          metrics: [['Result HEX', outHex], ['Overlay Opacity', `${Math.round(a * 100)}%`]],
          swatches: [{ label: 'Overlay', hex: toHex(r1, g1, b1) }, { label: 'Blended', hex: outHex }, { label: 'Background', hex: toHex(r2, g2, b2) }],
          note: 'Useful for converting translucent hover tints into opaque tokens.',
        };
      },
      ex1: { fg: '#2563EB', alpha: 0.2, bg: '#FFFFFF' }, ex2: { fg: '#000000', alpha: 0.5, bg: '#FFFFFF' },
    },
    {
      id: 'hex-alpha-opacity-converter', name: '8-Digit HEX Alpha (#RRGGBBAA) Converter', hiName: '8-अंकीय HEX अपारदर्शिता (#RRGGBBAA) कन्वर्टर', sub: 'Color Format Conversion',
      desc: 'Convert opacity percentage (0–100%) into 2-digit hex alpha suffix and full 8-digit CSS #RRGGBBAA value.',
      hiDesc: 'अपारदर्शिता प्रतिशत (0–100%) से 8-अंकीय CSS #RRGGBBAA रंग कोड बनाएं।',
      formula: 'AlphaByte = Round((Opacity% / 100) × 255).toString(16)',
      inputs: [{ name: 'hex', label: 'Base HEX', type: 'color', def: '#2563EB' }, { name: 'pct', label: 'Opacity (0–100%)', type: 'number', def: 50, min: 0, max: 100 }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const hx = toHex(r, g, b);
        const aByte = Math.round((Number(inp.pct) / 100) * 255).toString(16).padStart(2, '0').toUpperCase();
        return {
          primaryLabel: '8-Digit CSS HEX Alpha', primaryValue: `${hx}${aByte}`, subtitle: `rgba(${r}, ${g}, ${b}, ${(Number(inp.pct) / 100).toFixed(2)})`, hex: hx,
          metrics: [['Alpha Suffix', aByte], ['Decimal Alpha', (Number(inp.pct) / 100).toFixed(2)]],
          note: 'Supported in all modern browsers and Android XML (#AARRGGBB puts alpha first).',
        };
      },
      ex1: { hex: '#2563EB', pct: 50 }, ex2: { hex: '#000000', pct: 80 },
    },
    {
      id: 'kelvin-color-temperature', name: 'Kelvin Light Temperature to RGB / HEX', hiName: 'केल्विन लाइट तापमान (Kelvin) से RGB/HEX कन्वर्टर', sub: 'Lighting & Photography',
      desc: 'Approximate blackbody daylight/bulb color temperature (1,000K candle to 12,000K blue sky) into RGB & HEX.',
      hiDesc: '1,000K से 12,000K के प्रकाश तापमान को सटीक RGB और HEX रंग में बदलें।',
      formula: 'Tanner Helland Planckian locus RGB fit',
      inputs: [{ name: 'kelvin', label: 'Color Temperature (1000–12000 K)', type: 'number', def: 5500, min: 1000, max: 12000 }],
      run: (inp) => {
        const t = Number(inp.kelvin) / 100;
        const r = t <= 66 ? 255 : Math.max(0, Math.min(255, 329.698727 * Math.pow(t - 60, -0.1332047)));
        const g = t <= 66 ? Math.max(0, Math.min(255, 99.470802 * Math.log(t) - 161.119568)) : Math.max(0, Math.min(255, 288.12217 * Math.pow(t - 60, -0.0755148)));
        const b = t >= 66 ? 255 : t <= 19 ? 0 : Math.max(0, Math.min(255, 138.517731 * Math.log(t - 10) - 305.044792));
        const hx = toHex(r, g, b);
        return {
          primaryLabel: `${inp.kelvin}K Equivalent HEX`, primaryValue: hx, subtitle: `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`, hex: hx,
          metrics: [['Mood', Number(inp.kelvin) < 3500 ? 'Warm Bulb' : Number(inp.kelvin) < 6000 ? 'Neutral Daylight' : 'Cool Blue Sky']],
          note: '2700K = Warm incandescent, 5500K = Daylight, 6500K = sRGB D65 white point.',
        };
      },
      ex1: { kelvin: 5500 }, ex2: { kelvin: 2700 },
    },
    {
      id: 'color-inverter-tool', name: 'Color Negative / Inverter Calculator', hiName: 'रंग इनवर्टर (Negative Color) कैलकुलेटर', sub: 'Color Transformations',
      desc: 'Compute bitwise/RGB negative inverse (255−R, 255−G, 255−B) of any HEX color.',
      hiDesc: 'किसी भी HEX रंग का सटीक नेगेटिव / विपरीत रंग (255 − RGB) निकालें।',
      formula: 'R′ = 255 − R; G′ = 255 − G; B′ = 255 − B',
      inputs: [{ name: 'hex', label: 'Input Color', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const orig = toHex(r, g, b);
        const inv = toHex(255 - r, 255 - g, 255 - b);
        return {
          primaryLabel: 'Inverted HEX Color', primaryValue: inv, subtitle: `Original ${orig} → Inverted ${inv}`, hex: inv,
          metrics: [['Inverted RGB', `rgb(${255 - r}, ${255 - g}, ${255 - b})`]],
          swatches: [{ label: 'Original', hex: orig }, { label: 'Inverted', hex: inv }],
          note: 'Differs from 180° complement because lightness is also inverted.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#10B981' },
    },
    {
      id: 'grayscale-luma-converter', name: 'Perceptual Grayscale (Rec.709) Converter', hiName: 'ग्रेस्केल (Rec.709 Luma) कलर कन्वर्टर', sub: 'Color Transformations',
      desc: 'Convert any color into accurate perceptual monochrome gray using HDTV Rec.709 luminance weighting.',
      hiDesc: 'Rec.709 ल्यूमा सूत्र द्वारा किसी भी रंग को सही ग्रेस्केल (Grayscale) शेड में बदलें।',
      formula: 'Y = 0.2126·R + 0.7152·G + 0.0722·B',
      inputs: [{ name: 'hex', label: 'Color HEX', type: 'color', def: '#10B981' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex));
        const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
        const grayHex = toHex(y, y, y);
        return {
          primaryLabel: 'Rec.709 Grayscale HEX', primaryValue: grayHex, subtitle: `Luminance Level: ${y} / 255 (${Math.round((y / 255) * 100)}%)`, hex: grayHex,
          metrics: [['Luma Byte (Y)', String(y)], ['Simple Avg Gray', toHex((r + g + b) / 3, (r + g + b) / 3, (r + g + b) / 3)]],
          swatches: [{ label: 'Original', hex: toHex(r, g, b) }, { label: 'Grayscale', hex: grayHex }],
          note: 'Human eyes are ~3× more sensitive to green than red and ~10× more than blue.',
        };
      },
      ex1: { hex: '#10B981' }, ex2: { hex: '#2563EB' },
    },
    {
      id: 'hsl-hue-rotator', name: 'HSL Hue Wheel Rotator', hiName: 'HSL ह्यू व्हील रोटेटर टूल', sub: 'Color Transformations',
      desc: 'Rotate any HEX color smoothly around the 360° color wheel by a positive or negative degree offset.',
      hiDesc: 'किसी भी रंग को कलर व्हील पर ± डिग्री घुमाकर नया मेल खाता रंग निकालें।',
      formula: 'H′ = (H + Rotation) mod 360°',
      inputs: [{ name: 'hex', label: 'Base HEX', type: 'color', def: '#3B82F6' }, { name: 'deg', label: 'Rotation (°)', type: 'number', def: 45, min: -360, max: 360 }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b);
        const newH = ((h + Number(inp.deg)) % 360 + 360) % 360;
        const rotHex = toHex(...hslToRgb(newH, s, l));
        return {
          primaryLabel: 'Rotated Color HEX', primaryValue: rotHex, subtitle: `Hue shifted ${h}° → ${Math.round(newH)}°`, hex: rotHex,
          metrics: [['Original Hue', `${h}°`], ['New Hue', `${Math.round(newH)}°`]],
          swatches: [{ label: 'Original', hex: toHex(r, g, b) }, { label: 'Rotated', hex: rotHex }],
          note: 'Matches CSS filter: hue-rotate() concept inside HSL space.',
        };
      },
      ex1: { hex: '#3B82F6', deg: 45 }, ex2: { hex: '#EF4444', deg: -60 },
    },
    {
      id: 'color-delta-e-distance', name: 'Euclidean RGB & Perceptual Color Distance', hiName: 'दो रंगों के बीच अंतर (Color Distance) कैलकुलेटर', sub: 'Color Analysis',
      desc: 'Measure exact RGB Euclidean distance and redmean perceptual ΔC difference between two HEX colors.',
      hiDesc: 'दो रंगों के बीच RGB और मानवीय दृष्टि अंतर (Color Distance) की गणना करें।',
      formula: 'Δ = √((2 + r̄/256)ΔR² + 4ΔG² + (2 + (255−r̄)/256)ΔB²)',
      inputs: [{ name: 'c1', label: 'Color 1 HEX', type: 'color', def: '#2563EB' }, { name: 'c2', label: 'Color 2 HEX', type: 'color', def: '#1D4ED8' }],
      run: (inp) => {
        const [r1, g1, b1] = parseHex(String(inp.c1)); const [r2, g2, b2] = parseHex(String(inp.c2));
        const rMean = (r1 + r2) / 2; const dr = r1 - r2; const dg = g1 - g2; const db = b1 - b2;
        const redmean = Math.sqrt((2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db);
        const pctDiff = (redmean / 764.83) * 100;
        return {
          primaryLabel: 'Perceptual Distance (Redmean)', primaryValue: redmean.toFixed(2),
          subtitle: `Normalized Difference: ${pctDiff.toFixed(1)}% (${redmean < 25 ? 'Very Similar' : redmean < 120 ? 'Noticeably Distinct' : 'Highly Contrasting'})`, hex: toHex(r1, g1, b1),
          metrics: [['Euclidean RGB Distance', Math.hypot(dr, dg, db).toFixed(2)], ['Similarity %', `${(100 - pctDiff).toFixed(1)}%`]],
          swatches: [{ label: 'Color 1', hex: toHex(r1, g1, b1) }, { label: 'Color 2', hex: toHex(r2, g2, b2) }],
          note: 'Redmean weights green channel higher to match human cones.',
        };
      },
      ex1: { c1: '#2563EB', c2: '#1D4ED8' }, ex2: { c1: '#2563EB', c2: '#F97316' },
    },
    {
      id: 'web-safe-color-matcher', name: 'Nearest Classic 216 Web-Safe Color', hiName: 'वेब-सेफ (216 Web-Safe) रंग मैचिंग टूल', sub: 'Color Format Conversion',
      desc: 'Snap any arbitrary 24-bit HEX color to its closest classic 6×6×6 web-safe CSS color (#00, #33, #66, #99, #CC, #FF).',
      hiDesc: 'किसी भी HEX रंग को उसके सबसे नज़दीकी मानक 216 वेब-सेफ रंग में बदलें।',
      formula: 'Round each R,G,B channel to nearest multiple of 51 (0x33)',
      inputs: [{ name: 'hex', label: 'Any HEX Color', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const snap = (v: number) => Math.round(v / 51) * 51;
        const wsHex = toHex(snap(r), snap(g), snap(b));
        return {
          primaryLabel: 'Nearest Web-Safe HEX', primaryValue: wsHex, subtitle: `Original: ${toHex(r, g, b)} → Snapped: ${wsHex}`, hex: wsHex,
          metrics: [['Channel Steps (0x33)', `${snap(r)}, ${snap(g)}, ${snap(b)}`]],
          swatches: [{ label: 'Input', hex: toHex(r, g, b) }, { label: 'Web-Safe', hex: wsHex }],
          note: 'Every web-safe channel uses hex pairs 00, 33, 66, 99, CC, or FF.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#10B981' },
    },
    {
      id: 'yiq-perceived-brightness', name: 'YIQ Brightness & Auto Text Color Picker', hiName: 'YIQ चमक और स्वचालित टेक्स्ट रंग (काला/सफेद) चयनक', sub: 'Accessibility & UI',
      desc: 'Calculate YIQ perceived brightness (0–255) and automatically recommend Black or White foreground text.',
      hiDesc: 'बैकग्राउंड रंग की YIQ चमक निकालकर जानें कि उस पर काला या सफेद कौन-सा टेक्स्ट सबसे साफ दिखेगा।',
      formula: 'YIQ = (299·R + 587·G + 114·B) ÷ 1000',
      inputs: [{ name: 'hex', label: 'Button / Surface HEX', type: 'color', def: '#F59E0B' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const hx = toHex(r, g, b);
        const yiq = (299 * r + 587 * g + 114 * b) / 1000;
        const textChoice = yiq >= 128 ? '#0F172A (Dark Text)' : '#FFFFFF (White Text)';
        return {
          primaryLabel: 'Recommended Text Color', primaryValue: textChoice, subtitle: `YIQ Perceived Brightness: ${yiq.toFixed(1)} / 255`, hex: hx,
          metrics: [['YIQ Score', yiq.toFixed(1)], ['Surface Classification', yiq >= 128 ? 'Light Surface' : 'Dark Surface']],
          swatches: [{ label: 'Surface', hex: hx }, { label: 'Best Text', hex: yiq >= 128 ? '#0F172A' : '#FFFFFF' }],
          note: 'Standard YIQ >= 128 cutoff ensures crisp button label legibility.',
        };
      },
      ex1: { hex: '#F59E0B' }, ex2: { hex: '#1E3A8A' },
    },
    {
      id: 'color-saturation-mixer', name: 'Two-Color Midpoint & Gradient Mixer', hiName: 'दो रंगों का मिश्रण (Color Mixer) कैलकुलेटर', sub: 'Color Blending',
      desc: 'Linearly interpolate two HEX colors at any percentage mix ratio (0–100%) and generate intermediate step swatches.',
      hiDesc: 'दो रंगों को 0–100% के किसी भी अनुपात में मिलाकर मध्यवर्ती रंग और पैलेट निकालें।',
      formula: 'C_mix = C₁ × (1 − t) + C₂ × t',
      inputs: [{ name: 'c1', label: 'Color A', type: 'color', def: '#2563EB' }, { name: 'c2', label: 'Color B', type: 'color', def: '#EC4899' }, { name: 'pct', label: 'Mix % Toward Color B (0–100)', type: 'number', def: 50, min: 0, max: 100 }],
      run: (inp) => {
        const [r1, g1, b1] = parseHex(String(inp.c1)); const [r2, g2, b2] = parseHex(String(inp.c2));
        const mixAt = (t: number) => toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
        const t = Number(inp.pct) / 100; const mid = mixAt(t);
        return {
          primaryLabel: `Mixed Color (${inp.pct}% B)`, primaryValue: mid, subtitle: `${toHex(r1, g1, b1)} + ${toHex(r2, g2, b2)}`, hex: mid,
          metrics: [['25% Mix', mixAt(0.25)], ['50% Midpoint', mixAt(0.5)], ['75% Mix', mixAt(0.75)]],
          swatches: [{ label: '0%', hex: mixAt(0) }, { label: '25%', hex: mixAt(0.25) }, { label: '50%', hex: mixAt(0.5) }, { label: '75%', hex: mixAt(0.75) }, { label: '100%', hex: mixAt(1) }],
          note: 'Produces clean sRGB intermediate transition stops.',
        };
      },
      ex1: { c1: '#2563EB', c2: '#EC4899', pct: 50 }, ex2: { c1: '#10B981', c2: '#F59E0B', pct: 35 },
    },
    {
      id: 'dark-mode-surface-pair', name: 'Dark Mode Surface & Border Deriver', hiName: 'डार्क मोड सरफेस और बॉर्डर कलर कैलकुलेटर', sub: 'Accessibility & UI',
      desc: 'Derive cohesive dark-mode surface, elevated card, border, and subtle accent colors from a brand HEX.',
      hiDesc: 'अपने ब्रांड रंग से डार्क मोड UI के लिए कार्ड बैकग्राउंड और बॉर्डर रंग तैयार करें।',
      formula: 'Desaturated low-lightness HSL elevation surfaces',
      inputs: [{ name: 'hex', label: 'Brand Primary HEX', type: 'color', def: '#3B82F6' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h] = rgbToHsl(r, g, b);
        const bg = toHex(...hslToRgb(h, 28, 8));
        const card = toHex(...hslToRgb(h, 24, 13));
        const border = toHex(...hslToRgb(h, 20, 22));
        const accentText = toHex(...hslToRgb(h, 85, 68));
        return {
          primaryLabel: 'Dark Mode Card Surface', primaryValue: card, subtitle: `Canvas: ${bg} · Border: ${border} · Link/Accent: ${accentText}`, hex: card,
          metrics: [['Page Canvas', bg], ['Elevated Card', card], ['Hairline Border', border], ['Accessible Accent', accentText]],
          swatches: [{ label: 'Canvas', hex: bg }, { label: 'Card', hex: card }, { label: 'Border', hex: border }, { label: 'Accent', hex: accentText }],
          note: 'Raises accent lightness to ~68% so links pass WCAG AA on dark backgrounds.',
        };
      },
      ex1: { hex: '#3B82F6' }, ex2: { hex: '#10B981' },
    },
    {
      id: 'css-custom-props-exporter', name: 'CSS :root Color Variables Generator', hiName: 'CSS :root कलर वेरिएबल्स एक्सपोर्टर', sub: 'CSS Code Generators',
      desc: 'Export primary, hover, tint, and dark-accent CSS custom properties ready to paste into your global stylesheet.',
      hiDesc: 'मुख्य रंग से :root CSS वेरिएबल्स (--color-primary, hover, tint) कोड तैयार करें।',
      formula: 'HSL token derivation for CSS custom properties',
      inputs: [{ name: 'hex', label: 'Primary Color HEX', type: 'color', def: '#2563EB' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s, l] = rgbToHsl(r, g, b); const hx = toHex(r, g, b);
        const hover = toHex(...hslToRgb(h, s, Math.max(10, l - 8)));
        const tint = toHex(...hslToRgb(h, Math.min(100, s), 94));
        return {
          primaryLabel: 'CSS Custom Properties Token Set', primaryValue: `--color-primary: ${hx}; --color-hover: ${hover}; --color-tint: ${tint};`,
          subtitle: 'Ready to paste inside :root { ... }', hex: hx,
          metrics: [['--color-primary', hx], ['--color-hover', hover], ['--color-tint', tint]],
          swatches: [{ label: 'Primary', hex: hx }, { label: 'Hover', hex: hover }, { label: 'Tint', hex: tint }],
          note: 'Standard 3-token UI action color bundle.',
        };
      },
      ex1: { hex: '#2563EB' }, ex2: { hex: '#059669' },
    },
    {
      id: 'monochromatic-ui-palette', name: 'Monochromatic 5-Step Palette Generator', hiName: 'मोनोक्रोमैटिक 5-रंग पैलेट जनरेटर', sub: 'Color Palettes',
      desc: 'Create a 5-shade single-hue monochromatic palette with balanced lightness and saturation harmony.',
      hiDesc: 'एक ही रंग के 5 संतुलित हल्के और गहरे शेड्स का मोनोक्रोमैटिक पैलेट बनाएं।',
      formula: 'Fixed Hue H across 5 calibrated lightness tiers',
      inputs: [{ name: 'hex', label: 'Base HEX', type: 'color', def: '#6366F1' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h, s] = rgbToHsl(r, g, b);
        const swatches = [88, 72, 55, 38, 22].map((l, idx) => ({ label: `Step ${idx + 1}`, hex: toHex(...hslToRgb(h, s, l)) }));
        return {
          primaryLabel: 'Monochromatic Scale', primaryValue: swatches.map((x) => x.hex).join(' · '), subtitle: `Locked Hue ${h}°`, hex: swatches[2].hex,
          metrics: swatches.map((x) => [x.label, x.hex] as [string, string]),
          swatches,
          note: 'Guarantees zero hue clashing across dashboard UI widgets.',
        };
      },
      ex1: { hex: '#6366F1' }, ex2: { hex: '#EC4899' },
    },
    {
      id: 'pastel-color-generator', name: 'Soft Pastel Variant Generator', hiName: 'सॉफ्ट पेस्टल (Pastel) रंग जनरेटर', sub: 'Color Palettes',
      desc: 'Transform vivid saturated brand hues into soft, airy pastel tints ideal for badges and background banners.',
      hiDesc: 'चमकीले रंगों से सॉफ्ट पेस्टल रंग और उनके गहरे टेक्स्ट पेयर तैयार करें।',
      formula: 'Blend hue toward high lightness (88–94%) & moderate saturation (55%)',
      inputs: [{ name: 'hex', label: 'Vivid Source HEX', type: 'color', def: '#EF4444' }],
      run: (inp) => {
        const [r, g, b] = parseHex(String(inp.hex)); const [h] = rgbToHsl(r, g, b);
        const pastel = toHex(...hslToRgb(h, 68, 90));
        const softBorder = toHex(...hslToRgb(h, 58, 78));
        const inkText = toHex(...hslToRgb(h, 72, 28));
        return {
          primaryLabel: 'Pastel Background HEX', primaryValue: pastel, subtitle: `Pair with border ${softBorder} and readable text ${inkText}`, hex: pastel,
          metrics: [['Pastel Fill', pastel], ['Pastel Border', softBorder], ['Matching Dark Text', inkText]],
          swatches: [{ label: 'Fill', hex: pastel }, { label: 'Border', hex: softBorder }, { label: 'Text', hex: inkText }],
          note: 'Ensures accessible contrast between pastel backgrounds and matched text.',
        };
      },
      ex1: { hex: '#EF4444' }, ex2: { hex: '#3B82F6' },
    },
    {
      id: 'css-text-shadow-builder', name: 'CSS Text-Shadow Generator', hiName: 'CSS टेक्स्ट-शैडो (Text-Shadow) जनरेटर', sub: 'CSS Code Generators',
      desc: 'Create subtle drop-shadows for hero display headings over photography or gradients.',
      hiDesc: 'शीर्षकों और बैनर टेक्स्ट के लिए CSS text-shadow कोड तैयार करें।',
      formula: 'text-shadow: Xpx Ypx Blurpx rgba(0,0,0,Alpha)',
      inputs: [{ name: 'x', label: 'X Offset (px)', type: 'number', def: 0, min: -20, max: 20 }, { name: 'y', label: 'Y Offset (px)', type: 'number', def: 2, min: -20, max: 20 }, { name: 'blur', label: 'Blur (px)', type: 'number', def: 6, min: 0, max: 40 }, { name: 'alpha', label: 'Shadow Opacity (0–1)', type: 'number', def: 0.35, min: 0, max: 1 }],
      run: (inp) => {
        const css = `text-shadow: ${inp.x}px ${inp.y}px ${inp.blur}px rgba(0, 0, 0, ${inp.alpha});`;
        return {
          primaryLabel: 'CSS Text-Shadow Rule', primaryValue: css, subtitle: 'Ready for hero headings over imagery', hex: '#1E293B',
          metrics: [['CSS Rule', css]],
          note: 'Keep Y-offset small (1–3 px) for legible UI text.',
        };
      },
      ex1: { x: 0, y: 2, blur: 6, alpha: 0.35 }, ex2: { x: 1, y: 1, blur: 3, alpha: 0.2 },
    },
    {
      id: 'print-total-ink-coverage', name: 'Print CMYK Total Ink Coverage (TAC) Checker', hiName: 'प्रिंट CMYK कुल स्याही कवरेज (TAC) जांचक', sub: 'Print & Press',
      desc: 'Validate C + M + Y + K ink percentage sum against commercial offset/newsprint press limits (240%–320%).',
      hiDesc: 'कमर्शियल प्रिंटिंग के लिए C+M+Y+K स्याही का कुल प्रतिशत (TAC <= 300%) जांचें।',
      formula: 'TAC = C% + M% + Y% + K%',
      inputs: [{ name: 'c', label: 'C %', type: 'number', def: 75, min: 0, max: 100 }, { name: 'm', label: 'M %', type: 'number', def: 68, min: 0, max: 100 }, { name: 'y', label: 'Y %', type: 'number', def: 67, min: 0, max: 100 }, { name: 'k', label: 'K %', type: 'number', def: 85, min: 0, max: 100 }],
      run: (inp) => {
        const tac = Number(inp.c) + Number(inp.m) + Number(inp.y) + Number(inp.k);
        const status = tac <= 240 ? 'Safe for Newsprint & Uncoated (<=240%)' : tac <= 300 ? 'Safe for Coated Offset (<=300%)' : 'WARNING: Exceeds 300% Ink Limit (Smudge Risk)';
        return {
          primaryLabel: 'Total Ink Coverage (TAC)', primaryValue: `${tac}%`, subtitle: status, hex: '#1F2937',
          metrics: [['Press Verdict', status], ['Headroom vs 300%', `${300 - tac}%`]],
          note: 'Standard Photoshop Rich Black is ~60/40/40/100 (240%).',
        };
      },
      ex1: { c: 75, m: 68, y: 67, k: 85 }, ex2: { c: 60, m: 40, y: 40, k: 100 },
    },
  ];

  for (const d of DEFS) {
    const tool = buildTool({
      id: d.id,
      name: d.name,
      category: 'color-utilities',
      subcategory: d.sub,
      resultLayout: 'image-utilities',
      shortDescription: d.desc,
      fullDescription: `${d.name}: ${d.desc}`,
      purpose: d.desc,
      whatIsItUsedFor: `Precision ${d.sub.toLowerCase()} for UI designers, frontend developers, and print workflows.`,
      whyIsItUseful: 'Displays live color swatches alongside exact RGB/HSL/HEX/WCAG values.',
      whoShouldUseIt: 'UI/UX designers, CSS developers, accessibility auditors, and print technicians.',
      howItWorks: `Applies ${d.formula}.`,
      howToUseIt: 'Pick a color or adjust numeric parameters, then click Calculate.',
      formula: d.formula,
      calculationExplanation: d.formula,
      resultInterpretation: 'Copy hex or CSS output directly from the result card.',
      inputs: d.inputs.map((x) => ({
        name: x.name, label: x.label, type: x.type, defaultValue: x.def, min: x.min, max: x.max, step: 'any', required: true,
      })),
      outputDefinitions: [{ name: d.name, description: d.desc }],
      validate: (inp) => {
        for (const f of d.inputs) {
          if (f.type === 'number') {
            const n = Number(inp[f.name]);
            if (!Number.isFinite(n)) return { valid: false, errors: { [f.name]: `Enter valid number for ${f.label}.` } };
            if (f.min !== undefined && n < f.min) return { valid: false, errors: { [f.name]: `${f.label} must be >= ${f.min}.` } };
            if (f.max !== undefined && n > f.max) return { valid: false, errors: { [f.name]: `${f.label} must be <= ${f.max}.` } };
          }
        }
        return { valid: true, errors: {} };
      },
      calculate: (inp) => {
        const out = d.run(inp);
        const [r, g, b] = parseHex(out.hex);
        const [h, s, l] = rgbToHsl(r, g, b);
        return {
          layoutCategory: 'image-utilities',
          primary: { label: out.primaryLabel, value: out.primaryValue, subtitle: out.subtitle },
          secondaryMetrics: out.metrics.map(([label, value], i) => ({ label, value, highlight: i === 0 })),
          formula: d.formula,
          substitutedFormula: d.inputs.map((f) => `${f.name}=${inp[f.name]}`).join(', '),
          steps: [{ step: 1, title: 'Compute Color Transform', expression: d.formula, result: out.primaryValue }],
          intermediateValues: out.metrics.slice(0, 2).map(([label, value]) => ({ label, value })),
          interpretation: out.note,
          roundingNote: 'sRGB channel values rounded to integers.',
          assumptions: ['Standard sRGB D65 display gamut.'],
          limitations: ['CMYK print proofs depend on physical ink & paper ICC profiles.'],
          colorPayload: {
            hex: out.hex,
            rgb: `rgb(${r}, ${g}, ${b})`,
            hsl: `hsl(${h}, ${s}%, ${l}%)`,
            swatches: out.swatches ?? [{ label: 'Preview', hex: out.hex }],
          },
        };
      },
      exampleInputs: [
        { title: 'Worked Example 1', inputs: d.ex1, explanation: 'Standard UI brand color check.' },
        { title: 'Worked Example 2', inputs: d.ex2, explanation: 'Alternate palette verification.' },
      ],
      benefits: ['Live visual swatch preview', 'WCAG & CSS ready', '100% browser-local'],
      applications: [d.sub, 'Design systems and frontend CSS'],
      limitations: ['Uses standard sRGB color space.'],
      accuracyNotes: ['Exact integer 8-bit conversion & WCAG 2.1 math.'],
      commonMistakes: ['Testing contrast on bright monitors without checking ratio numbers.'],
      faqs: [{ question: `What color space does ${d.name} use?`, answer: 'Standard web sRGB (and HSL/CMYK conversions derived from it).' }],
      relatedTools: ['wcag-contrast-checker', 'hex-to-rgb-converter', 'color-tint-shade-scale'],
      keywords: [d.id.replace(/-/g, ' '), 'color converter', d.sub.toLowerCase()],
    });
    tools.push(tool);
    hiEntries[d.id] = {
      name: d.hiName,
      shortDescription: d.hiDesc,
      whatIsThisTool: d.hiDesc,
      howToUseIt: 'रंग चुनें या मान भरें और "गणना करें" दबाएँ।',
    };
  }

  return { tools, hiEntries };
}
