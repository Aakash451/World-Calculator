// Pure, side-effect-free TypeScript helpers for Audio PCM WAV, Subtitles (SRT/VTT),
// PDF page range parsing, Document heading audit, Extractive NLP, PII redaction,
// Cron parsing, URL tracking cleanup, ATS matching, and JSON -> TypeScript inference.

export function encodePcm16Wav(channels: Float32Array[], sampleRate: number): Uint8Array {
  const numChannels = Math.max(1, channels.length);
  const numSamples = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format = 1
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i] ?? 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Uint8Array(buffer);
}

export function generateSynthToneSamples(
  waveform: 'sine' | 'square' | 'triangle' | 'sawtooth',
  freqHz: number,
  durationSec: number,
  sampleRate = 44100,
  amplitude = 0.5
): Float32Array {
  const safeFreq = Math.max(20, Math.min(20000, freqHz));
  const safeDur = Math.max(0.1, Math.min(30, durationSec));
  const safeAmp = Math.max(0.01, Math.min(1, amplitude));
  const total = Math.floor(safeDur * sampleRate);
  const out = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const t = i / sampleRate;
    const phase = (t * safeFreq) % 1;
    let v = 0;
    if (waveform === 'sine') v = Math.sin(2 * Math.PI * safeFreq * t);
    else if (waveform === 'square') v = phase < 0.5 ? 1 : -1;
    else if (waveform === 'sawtooth') v = 2 * phase - 1;
    else v = 1 - 4 * Math.abs(Math.round(phase - 0.25) - (phase - 0.25));
    // 10ms anti-click envelope at start & end
    const env = Math.min(1, i / (sampleRate * 0.01), (total - 1 - i) / (sampleRate * 0.01));
    out[i] = v * safeAmp * Math.max(0, env);
  }
  return out;
}

export function computeAudioStats(samples: Float32Array): {
  peakDb: number;
  rmsDb: number;
  clippingCount: number;
} {
  if (samples.length === 0) return { peakDb: -Infinity, rmsDb: -Infinity, clippingCount: 0 };
  let peak = 0;
  let sumSq = 0;
  let clips = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
    if (abs >= 0.999) clips++;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);
  return {
    peakDb: peak > 0 ? Number((20 * Math.log10(peak)).toFixed(2)) : -120,
    rmsDb: rms > 0 ? Number((20 * Math.log10(rms)).toFixed(2)) : -120,
    clippingCount: clips,
  };
}

function parseSrtTimeToMs(ts: string): number {
  const m = ts.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!m) return NaN;
  return (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000 + Number(m[4]);
}

function formatMsAsSrt(ms: number, sep: ',' | '.'): string {
  const clamped = Math.max(0, Math.round(ms));
  const h = Math.floor(clamped / 3_600_000);
  const m = Math.floor((clamped % 3_600_000) / 60_000);
  const s = Math.floor((clamped % 60_000) / 1000);
  const rem = clamped % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(rem).padStart(3, '0')}`;
}

export function convertAndShiftSubtitles(
  rawText: string,
  targetFormat: 'vtt' | 'srt',
  shiftMs = 0
): { output: string; cueCount: number; error?: string } {
  const cleaned = rawText.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n+/i, '').trim();
  if (!cleaned) return { output: '', cueCount: 0, error: 'Enter SRT or WebVTT subtitle cues.' };

  const blocks = cleaned.split(/\n{2,}/);
  const cues: { startMs: number; endMs: number; text: string }[] = [];

  for (const blk of blocks) {
    const lines = blk.split('\n').map((l) => l.trimEnd());
    const arrowIdx = lines.findIndex((l) => l.includes('-->'));
    if (arrowIdx === -1) continue;
    const [rawStart, rawEndRest] = lines[arrowIdx].split('-->');
    const rawEnd = (rawEndRest || '').trim().split(/\s+/)[0];
    const sMs = parseSrtTimeToMs(rawStart.trim());
    const eMs = parseSrtTimeToMs(rawEnd.trim());
    if (!Number.isFinite(sMs) || !Number.isFinite(eMs)) continue;
    const body = lines.slice(arrowIdx + 1).join('\n').trim();
    cues.push({ startMs: Math.max(0, sMs + shiftMs), endMs: Math.max(0, eMs + shiftMs), text: body });
  }

  if (cues.length === 0) {
    return { output: '', cueCount: 0, error: 'No valid timestamp cues (HH:MM:SS,mmm --> HH:MM:SS,mmm) found.' };
  }

  const sep = targetFormat === 'vtt' ? '.' : ',';
  const rendered = cues
    .map((c, idx) => `${targetFormat === 'srt' ? `${idx + 1}\n` : ''}${formatMsAsSrt(c.startMs, sep)} --> ${formatMsAsSrt(c.endMs, sep)}\n${c.text}`)
    .join('\n\n');

  return {
    output: targetFormat === 'vtt' ? `WEBVTT\n\n${rendered}` : rendered,
    cueCount: cues.length,
  };
}

export function parsePageRanges(rangeSpec: string, maxPages: number): { pages: number[]; error?: string } {
  if (!Number.isInteger(maxPages) || maxPages < 1) {
    return { pages: [], error: 'PDF must contain at least 1 page.' };
  }
  const clean = rangeSpec.trim();
  if (!clean) return { pages: [], error: 'Enter page numbers or ranges (e.g., 1-3, 5).' };

  const selected: number[] = [];
  const seen = new Set<number>();
  for (const part of clean.split(',')) {
    const p = part.trim();
    if (!p) continue;
    if (/^\d+$/.test(p)) {
      const n = Number(p);
      if (n < 1 || n > maxPages) return { pages: [], error: `Page ${n} is outside 1–${maxPages}.` };
      if (!seen.has(n)) {
        seen.add(n);
        selected.push(n - 1);
      }
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(p)) {
      const [, aStr, bStr] = p.match(/^(\d+)\s*-\s*(\d+)$/)!;
      const a = Number(aStr);
      const b = Number(bStr);
      if (a < 1 || b < 1 || a > maxPages || b > maxPages || a > b) {
        return { pages: [], error: `Range "${p}" is outside 1–${maxPages} or descending.` };
      }
      for (let i = a; i <= b; i++) {
        if (!seen.has(i)) {
          seen.add(i);
          selected.push(i - 1);
        }
      }
    } else {
      return { pages: [], error: `Invalid page syntax: "${p}". Use formats like 1-3, 5.` };
    }
  }
  return selected.length > 0 ? { pages: selected } : { pages: [], error: 'No pages selected.' };
}

export function extractiveSummarizeText(text: string, maxSentences = 3): {
  summarySentences: string[];
  keywords: string[];
  compressionPct: number;
} {
  const sentences = text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);

  if (sentences.length === 0) {
    return { summarySentences: [], keywords: [], compressionPct: 0 };
  }

  const stop = new Set([
    'the', 'is', 'in', 'at', 'of', 'and', 'a', 'to', 'for', 'on', 'with', 'as', 'by', 'that', 'this',
    'it', 'are', 'was', 'be', 'from', 'or', 'an', 'have', 'has', 'we', 'you', 'can', 'not', 'but',
  ]);
  const freq = new Map<string, number>();
  for (const s of sentences) {
    for (const w of s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/)) {
      if (w.length > 2 && !stop.has(w)) {
        freq.set(w, (freq.get(w) || 0) + 1);
      }
    }
  }

  const scored = sentences.map((s, idx) => {
    const words = s.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    const score =
      words.reduce((acc, w) => acc + (freq.get(w) || 0), 0) / Math.max(1, Math.sqrt(words.length)) +
      (idx === 0 ? 1.5 : 0);
    return { idx, s, score };
  });

  const keepCount = Math.max(1, Math.min(maxSentences, sentences.length));
  const picked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, keepCount)
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.s);

  const keywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k]) => k);

  const origLen = text.length || 1;
  const outLen = picked.join(' ').length;
  return {
    summarySentences: picked,
    keywords,
    compressionPct: Number(Math.max(0, (1 - outLen / origLen) * 100).toFixed(1)),
  };
}

export function redactPiiText(raw: string): {
  redacted: string;
  counts: { emails: number; phones: number; ips: number; cards: number; bearerTokens: number };
} {
  const counts = { emails: 0, phones: 0, ips: 0, cards: 0, bearerTokens: 0 };
  let out = raw;

  out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, () => {
    counts.emails++;
    return '[EMAIL_REDACTED]';
  });
  out = out.replace(/\b(?:sk|pk|ghp|xoxb|AIza)[A-Za-z0-9_\-]{12,}\b/g, () => {
    counts.bearerTokens++;
    return '[TOKEN_REDACTED]';
  });
  out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, () => {
    counts.ips++;
    return '[IP_REDACTED]';
  });
  out = out.replace(/\b(?:\d[ -]*?){13,19}\b/g, (m) => {
    const digits = m.replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19) {
      counts.cards++;
      return `[CARD_****${digits.slice(-4)}]`;
    }
    return m;
  });
  out = out.replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{4}/g, () => {
    counts.phones++;
    return '[PHONE_REDACTED]';
  });

  return { redacted: out, counts };
}

const TRACKING_PARAMS = new Set([
  'fbclid', 'gclid', 'dclid', 'msclkid', 'mc_cid', 'mc_eid', 'igshid', 'si', 'spm',
  '_hsenc', '_hsmi', 'mkt_tok', 'yclid', 'ref_src', 'ref_url', 'ved', 'ei',
]);

export function stripTrackingUrlParams(rawUrl: string): {
  cleanUrl: string;
  removedKeys: string[];
  error?: string;
} {
  try {
    const u = new URL(rawUrl.trim());
    const removedKeys: string[] = [];
    for (const key of Array.from(u.searchParams.keys())) {
      const lower = key.toLowerCase();
      if (lower.startsWith('utm_') || TRACKING_PARAMS.has(lower)) {
        removedKeys.push(key);
        u.searchParams.delete(key);
      }
    }
    return { cleanUrl: u.toString(), removedKeys };
  } catch {
    return { cleanUrl: '', removedKeys: [], error: 'Enter a valid full URL starting with https:// or http://' };
  }
}

export function inferTypeScriptFromJson(jsonStr: string, rootName = 'RootObject'): {
  code: string;
  error?: string;
} {
  try {
    const parsed = JSON.parse(jsonStr) as unknown;
    const interfaces: string[] = [];
    const seen = new Set<string>();

    const toPascal = (s: string) =>
      s
        .replace(/[^a-zA-Z0-9]+/g, ' ')
        .trim()
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join('') || 'Item';

    const infer = (val: unknown, name: string): string => {
      if (val === null) return 'null';
      if (Array.isArray(val)) {
        if (val.length === 0) return 'unknown[]';
        const first = infer(val[0], `${name}Item`);
        return `${first}[]`;
      }
      if (typeof val === 'object') {
        const ifaceName = toPascal(name);
        if (!seen.has(ifaceName)) {
          seen.add(ifaceName);
          const entries = Object.entries(val as Record<string, unknown>)
            .slice(0, 40)
            .map(([k, v]) => {
              const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
              return `  ${safeKey}: ${infer(v, k)};`;
            });
          interfaces.push(`export interface ${ifaceName} {\n${entries.join('\n')}\n}`);
        }
        return ifaceName;
      }
      return typeof val;
    };

    const rootType = infer(parsed, rootName);
    if (interfaces.length === 0) {
      return { code: `export type ${toPascal(rootName)} = ${rootType};` };
    }
    return { code: interfaces.reverse().join('\n\n') };
  } catch (e) {
    return { code: '', error: e instanceof Error ? e.message : 'Invalid JSON input.' };
  }
}

export function explainCronExpression(expr: string): { summary: string; valid: boolean; fields: string[] } {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return { summary: 'Cron must have exactly 5 fields: minute hour day-of-month month day-of-week.', valid: false, fields: parts };
  }
  const [min, hr, dom, mon, dow] = parts;
  const fieldRe = /^(\*|\d{1,2}|\*\/\d{1,2}|\d{1,2}-\d{1,2}(?:\/\d{1,2})?)(,(\*|\d{1,2}|\*\/\d{1,2}|\d{1,2}-\d{1,2}))*$/;
  if (!parts.every((p) => fieldRe.test(p))) {
    return { summary: 'Contains unsupported or malformed cron syntax.', valid: false, fields: parts };
  }

  const descPart = (val: string, unit: string) => {
    if (val === '*') return `every ${unit}`;
    if (val.startsWith('*/')) return `every ${val.slice(2)} ${unit}(s)`;
    return `at ${unit} ${val}`;
  };

  const summary = `Runs ${descPart(min, 'minute')}, ${descPart(hr, 'hour')}, ${dom === '*' ? 'every day of month' : `on day ${dom}`}, ${mon === '*' ? 'every month' : `in month ${mon}`}, ${dow === '*' ? 'every weekday' : `on weekday(s) ${dow}`}.`;
  return { summary, valid: true, fields: parts };
}

// ============================================================================
// Animated GIF89a Multi-Frame Encoder (Fixed 256-Color Table + Uncompressed LZW)
// ============================================================================
export interface GifFrameInput {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  delayCs?: number; // centiseconds (1/100s), default 10 (=100ms)
}

export function encodeAnimatedGif89a(frames: GifFrameInput[], loopCount = 0): Uint8Array {
  if (!frames.length) throw new Error('At least one RGBA frame is required.');
  const width = Math.max(1, Math.min(2048, Math.round(frames[0].width)));
  const height = Math.max(1, Math.min(2048, Math.round(frames[0].height)));

  // Build 256-entry RGB palette: indices 0..215 = 6x6x6 RGB cube, 216..255 = 40 grayscale ramp
  const palette = new Uint8Array(256 * 3);
  let pIdx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[pIdx++] = Math.round((r * 255) / 5);
        palette[pIdx++] = Math.round((g * 255) / 5);
        palette[pIdx++] = Math.round((b * 255) / 5);
      }
    }
  }
  for (let k = 0; k < 40; k++) {
    const v = Math.round((k * 255) / 39);
    palette[pIdx++] = v;
    palette[pIdx++] = v;
    palette[pIdx++] = v;
  }

  const out: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
  };
  const pushU16 = (v: number) => {
    out.push(v & 0xff, (v >> 8) & 0xff);
  };

  // GIF89a Header + Logical Screen Descriptor (Global Color Table = 256 colors -> packed 0xF7)
  pushStr('GIF89a');
  pushU16(width);
  pushU16(height);
  out.push(0xf7, 0x00, 0x00);
  for (let i = 0; i < palette.length; i++) out.push(palette[i]);

  // NETSCAPE2.0 Looping Application Extension
  out.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  out.push(0x03, 0x01);
  pushU16(Math.max(0, loopCount));
  out.push(0x00);

  for (const frame of frames) {
    const delay = Math.max(2, Math.min(6000, Math.round(frame.delayCs ?? 10)));
    // Graphic Control Extension
    out.push(0x21, 0xf9, 0x04, 0x04);
    pushU16(delay);
    out.push(0x00, 0x00);

    // Image Descriptor
    out.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    out.push(0x00);

    // LZW Minimum Code Size = 8 -> Clear = 256, EOI = 257, 9-bit codes
    out.push(0x08);
    const compressedBytes: number[] = [];
    let bitAcc = 0;
    let bitCount = 0;
    const writeCode9 = (code: number) => {
      bitAcc |= (code & 0x1ff) << bitCount;
      bitCount += 9;
      while (bitCount >= 8) {
        compressedBytes.push(bitAcc & 0xff);
        bitAcc >>= 8;
        bitCount -= 8;
      }
    };

    const totalPixels = width * height;
    const rgba = frame.rgba;
    writeCode9(256); // Initial Clear Code
    let sinceClear = 0;

    for (let px = 0; px < totalPixels; px++) {
      const off = px * 4;
      const a = rgba[off + 3] ?? 255;
      const r = a < 128 ? 255 : (rgba[off] ?? 0);
      const g = a < 128 ? 255 : (rgba[off + 1] ?? 0);
      const b = a < 128 ? 255 : (rgba[off + 2] ?? 0);

      let colorIndex: number;
      if (Math.abs(r - g) <= 8 && Math.abs(g - b) <= 8 && Math.abs(r - b) <= 8) {
        const lum = Math.round((r + g + b) / 3);
        colorIndex = 216 + Math.min(39, Math.max(0, Math.round((lum * 39) / 255)));
      } else {
        const ri = Math.round((r * 5) / 255);
        const gi = Math.round((g * 5) / 255);
        const bi = Math.round((b * 5) / 255);
        colorIndex = ri * 36 + gi * 6 + bi;
      }

      writeCode9(colorIndex);
      sinceClear++;
      // Reset dictionary cleanly before 9-bit table reaches 512
      if (sinceClear >= 120) {
        writeCode9(256);
        sinceClear = 0;
      }
    }
    writeCode9(257); // End of Information
    if (bitCount > 0) compressedBytes.push(bitAcc & 0xff);

    // Emit GIF sub-blocks (max 255 bytes each)
    for (let i = 0; i < compressedBytes.length; i += 255) {
      const chunkLen = Math.min(255, compressedBytes.length - i);
      out.push(chunkLen);
      for (let j = 0; j < chunkLen; j++) out.push(compressedBytes[i + j]);
    }
    out.push(0x00); // Block terminator
  }

  out.push(0x3b); // GIF Trailer
  return new Uint8Array(out);
}

// ============================================================================
// Pure Binary Audio & Image Container / Metadata Inspectors
// ============================================================================
function readAscii(bytes: Uint8Array, start: number, len: number): string {
  let s = '';
  const end = Math.min(bytes.length, start + len);
  for (let i = start; i < end; i++) s += String.fromCharCode(bytes[i]);
  return s;
}

export interface AudioHeaderInspection {
  format: string;
  sampleRateHz?: number;
  channels?: number;
  bitsPerSample?: number;
  hasId3Tags: boolean;
  tags: { frame: string; value: string }[];
  privacyNote: string;
}

export function inspectAudioFileHeaders(bytes: Uint8Array, fileName = ''): AudioHeaderInspection {
  if (bytes.length < 12) {
    return { format: 'Unknown / Too Small', hasId3Tags: false, tags: [], privacyNote: 'File shorter than 12 bytes.' };
  }
  const head4 = readAscii(bytes, 0, 4);
  if (head4 === 'RIFF' && readAscii(bytes, 8, 4) === 'WAVE') {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let pos = 12;
    let sr: number | undefined;
    let ch: number | undefined;
    let bps: number | undefined;
    const chunks: string[] = [];
    while (pos + 8 <= bytes.length && chunks.length < 24) {
      const cid = readAscii(bytes, pos, 4);
      const clen = view.getUint32(pos + 4, true);
      chunks.push(cid);
      if (cid === 'fmt ' && pos + 24 <= bytes.length) {
        ch = view.getUint16(pos + 10, true);
        sr = view.getUint32(pos + 12, true);
        bps = view.getUint16(pos + 22, true);
      }
      pos += 8 + clen + (clen % 2);
      if (clen === 0) break;
    }
    const extraInfo = chunks.some((c) => c === 'LIST' || c === 'INFO' || c === 'bext');
    return {
      format: 'RIFF WAV',
      sampleRateHz: sr,
      channels: ch,
      bitsPerSample: bps,
      hasId3Tags: extraInfo,
      tags: [{ frame: 'RIFF Chunks', value: chunks.join(', ') }],
      privacyNote: extraInfo
        ? 'Contains INFO/LIST/Broadcast metadata chunks. Re-exporting clean PCM WAV strips them.'
        : 'Clean RIFF/fmt/data PCM structure with no extra metadata chunks detected.',
    };
  }

  if (head4.startsWith('ID3')) {
    const verMajor = bytes[3];
    const tagSize =
      ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f);
    const tags: { frame: string; value: string }[] = [];
    let pos = 10;
    const limit = Math.min(bytes.length, 10 + tagSize);
    while (pos + 10 <= limit && tags.length < 12) {
      const fid = readAscii(bytes, pos, 4);
      if (!/^[A-Z0-9]{4}$/.test(fid)) break;
      const fsize =
        verMajor === 4
          ? ((bytes[pos + 4] & 0x7f) << 21) | ((bytes[pos + 5] & 0x7f) << 14) | ((bytes[pos + 6] & 0x7f) << 7) | (bytes[pos + 7] & 0x7f)
          : (bytes[pos + 4] << 24) | (bytes[pos + 5] << 16) | (bytes[pos + 6] << 8) | bytes[pos + 7];
      if (fsize <= 1 || pos + 10 + fsize > limit) break;
      const rawText = readAscii(bytes, pos + 11, Math.min(120, fsize - 1)).replace(/[^\x20-\x7E]+/g, ' ').trim();
      if (rawText) tags.push({ frame: fid, value: rawText });
      pos += 10 + fsize;
    }
    return {
      format: `MP3 (ID3v2.${verMajor})`,
      hasId3Tags: true,
      tags,
      privacyNote: 'ID3v2 header contains embedded text tags. Re-encoding to clean PCM WAV removes all ID3 headers.',
    };
  }

  if (head4 === 'OggS') {
    return { format: 'OGG Vorbis / Opus', hasId3Tags: false, tags: [{ frame: 'Container', value: 'OggS bitstream' }], privacyNote: 'Container headers inspected locally.' };
  }
  if (head4 === 'fLaC') {
    return { format: 'FLAC Lossless', hasId3Tags: false, tags: [{ frame: 'Container', value: 'fLaC stream' }], privacyNote: 'Re-exporting to PCM WAV removes Vorbis comments.' };
  }
  if (readAscii(bytes, 4, 4) === 'ftyp') {
    return { format: `MP4 / M4A (${readAscii(bytes, 8, 4).trim()})`, hasId3Tags: false, tags: [], privacyNote: 'ISO Base Media container.' };
  }
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    return { format: 'MP3 (Raw MPEG Frame Sync)', hasId3Tags: false, tags: [], privacyNote: 'No leading ID3v2 metadata header detected.' };
  }
  return {
    format: fileName ? `Unrecognized (${fileName.split('.').pop()?.toUpperCase() || 'BIN'})` : 'Unrecognized Audio Binary',
    hasId3Tags: false,
    tags: [],
    privacyNote: 'Load into Audio Studio to attempt browser decoding.',
  };
}

export interface ImageHeaderInspection {
  format: string;
  width?: number;
  height?: number;
  hasMetadata: boolean;
  details: string[];
  privacyAdvice: string;
}

export function inspectImageFileHeaders(bytes: Uint8Array): ImageHeaderInspection {
  if (bytes.length < 12) {
    return { format: 'Unknown', hasMetadata: false, details: [], privacyAdvice: 'File shorter than 12 bytes.' };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const chunks: string[] = [];
    let pos = 8;
    let w: number | undefined;
    let h: number | undefined;
    while (pos + 8 <= bytes.length && chunks.length < 30) {
      const len = view.getUint32(pos, false);
      const type = readAscii(bytes, pos + 4, 4);
      chunks.push(type);
      if (type === 'IHDR' && pos + 16 <= bytes.length) {
        w = view.getUint32(pos + 8, false);
        h = view.getUint32(pos + 12, false);
      }
      pos += 12 + len;
      if (type === 'IEND' || len > bytes.length) break;
    }
    const metaChunks = chunks.filter((c) => ['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'].includes(c));
    return {
      format: 'PNG',
      width: w,
      height: h,
      hasMetadata: metaChunks.length > 0,
      details: [`Chunks: ${chunks.join(', ')}`],
      privacyAdvice: metaChunks.length > 0 ? `Detected ${metaChunks.join(', ')} metadata chunks. Export clean PNG to strip them.` : 'No EXIF or text chunks detected.',
    };
  }

  // JPEG: FF D8
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let pos = 2;
    let w: number | undefined;
    let h: number | undefined;
    let hasExif = false;
    let hasXmpOrIcc = false;
    while (pos + 4 <= bytes.length) {
      if (bytes[pos] !== 0xff) break;
      const marker = bytes[pos + 1];
      if (marker === 0xda || marker === 0xd9) break; // SOS or EOI
      const segLen = view.getUint16(pos + 2, false);
      if (segLen < 2) break;
      if (marker === 0xe1) {
        const sig = readAscii(bytes, pos + 4, 4);
        if (sig === 'Exif') hasExif = true;
        else hasXmpOrIcc = true;
      } else if (marker === 0xe2 || marker === 0xed) {
        hasXmpOrIcc = true;
      } else if ((marker === 0xc0 || marker === 0xc2) && pos + 9 <= bytes.length) {
        h = view.getUint16(pos + 5, false);
        w = view.getUint16(pos + 7, false);
      }
      pos += 2 + segLen;
    }
    const details = [
      hasExif ? 'APP1 Exif present (camera/GPS risk)' : 'No APP1 Exif header',
      hasXmpOrIcc ? 'APP2/APP13 XMP or ICC profile present' : 'No XMP/IPTC block detected',
    ];
    return {
      format: 'JPEG',
      width: w,
      height: h,
      hasMetadata: hasExif || hasXmpOrIcc,
      details,
      privacyAdvice: hasExif ? 'EXIF metadata found! Re-encode via Canvas to erase GPS coordinates and camera serial tags.' : 'No APP1 EXIF block detected.',
    };
  }

  // WebP
  if (readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 4) === 'WEBP') {
    const chunk = readAscii(bytes, 12, 4);
    const hasMeta = bytes.length > 20 && (readAscii(bytes, 12, Math.min(200, bytes.length - 12)).includes('EXIF') || readAscii(bytes, 12, Math.min(200, bytes.length - 12)).includes('XMP'));
    return {
      format: `WebP (${chunk.trim()})`,
      hasMetadata: hasMeta,
      details: [`Primary Chunk: ${chunk.trim()}`],
      privacyAdvice: hasMeta ? 'Contains embedded EXIF/XMP chunk.' : 'No embedded EXIF/XMP marker found near header.',
    };
  }

  // GIF
  const gSig = readAscii(bytes, 0, 6);
  if (gSig === 'GIF87a' || gSig === 'GIF89a') {
    return {
      format: gSig,
      width: view.getUint16(6, true),
      height: view.getUint16(8, true),
      hasMetadata: false,
      details: ['Global Color Table header parsed'],
      privacyAdvice: 'GIF headers do not carry camera GPS EXIF.',
    };
  }

  // AVIF
  if (readAscii(bytes, 4, 4) === 'ftyp' && readAscii(bytes, 8, 4).startsWith('avif')) {
    return {
      format: 'AVIF (ISOBMFF)',
      hasMetadata: false,
      details: [`Brand: ${readAscii(bytes, 8, 4)}`],
      privacyAdvice: 'Use clean Canvas PNG/WebP export to strip container boxes if needed.',
    };
  }

  return { format: 'Other Image Format', hasMetadata: false, details: [], privacyAdvice: 'Re-encode in Studio to guarantee clean output.' };
}

// ============================================================================
// Legally Compliant Video & Media URL Evaluator
// ============================================================================
export interface PlatformComplianceAssessment {
  allowedDirectDownload: boolean;
  platformName: string;
  statusLabel: string;
  explanation: string;
  officialGuide: string;
  cleanUrl?: string;
}

export function evaluateVideoPlatformDownload(
  rawUrl: string,
  ownershipConfirmed: boolean
): PlatformComplianceAssessment {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      allowedDirectDownload: false,
      platformName: 'No URL Entered',
      statusLabel: 'Enter a public https:// media URL',
      explanation: 'Paste a direct public-domain media URL (.mp4, .webm, .png, .jpg, .pdf) or a platform link to check legal download options.',
      officialGuide: 'Always respect creator copyrights and platform Terms of Service.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      allowedDirectDownload: false,
      platformName: 'Invalid URL',
      statusLabel: 'Malformed URL',
      explanation: 'Enter a valid full URL beginning with https:// or http://.',
      officialGuide: 'Ensure the URL has no spaces or missing protocol.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      allowedDirectDownload: false,
      platformName: 'Blocked Scheme',
      statusLabel: 'Unsupported Protocol',
      explanation: 'Only public http:// and https:// URLs are permitted.',
      officialGuide: 'Local file:// and javascript: URIs are blocked for browser security.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isPrivateHost =
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host) ||
    host === '[::1]';
  if (isPrivateHost) {
    return {
      allowedDirectDownload: false,
      platformName: 'Blocked Local/Private Host',
      statusLabel: 'Security Blocked (SSRF Guard)',
      explanation: 'Private LAN, loopback, and cloud metadata IP addresses are strictly blocked.',
      officialGuide: 'Provide only public internet URLs.',
    };
  }

  const pathLower = parsed.pathname.toLowerCase();
  const directMediaExt = /\.(mp4|webm|mov|m4v|mp3|wav|ogg|png|jpe?g|webp|avif|gif|svg|pdf)$/i.test(pathLower);

  const platforms: { match: RegExp; name: string; guide: string }[] = [
    {
      match: /(^|\.)(youtube\.com|youtu\.be)$/i,
      name: 'YouTube',
      guide: 'Use YouTube Studio -> Content -> Options -> Download for your own uploads, or Google Takeout for personal archives. Third-party stream ripping bypasses YouTube ToS and DRM.',
    },
    {
      match: /(^|\.)(tiktok\.com)$/i,
      name: 'TikTok',
      guide: 'Creators can enable official "Save video" in TikTok Privacy settings or export personal uploads via TikTok Settings -> Privacy -> Download your data.',
    },
    {
      match: /(^|\.)(instagram\.com|instagr\.am)$/i,
      name: 'Instagram',
      guide: 'Export your own Reels, Stories, and Photos natively via Instagram Accounts Center -> Your Information and Permissions -> Download Your Information.',
    },
    {
      match: /(^|\.)(facebook\.com|fb\.watch|fb\.com)$/i,
      name: 'Facebook',
      guide: 'Download your own Facebook videos directly from the three-dot menu on your uploaded video or via Facebook Accounts Center -> Download Your Information.',
    },
    {
      match: /(^|\.)(x\.com|twitter\.com)$/i,
      name: 'X (Twitter)',
      guide: 'Request your full personal X Archive (including all media you posted) in X Settings -> Your Account -> Download an archive of your data.',
    },
    {
      match: /(^|\.)(reddit\.com|redd\.it)$/i,
      name: 'Reddit',
      guide: 'Use Reddit’s official mobile Share -> Save or Reddit Data Request archive for your own posts. Embedded DASH streams without permission are not scraped.',
    },
    {
      match: /(^|\.)(pinterest\.com|pin\.it)$/i,
      name: 'Pinterest',
      guide: 'Original creators can download their own Idea Pins/Pins natively inside Pinterest Business Hub or account data export.',
    },
  ];

  const matchedPlatform = platforms.find((p) => p.match.test(host));
  if (matchedPlatform && !directMediaExt) {
    return {
      allowedDirectDownload: false,
      platformName: matchedPlatform.name,
      statusLabel: `${matchedPlatform.name} Webpage Link (No Stream Scraping / No DRM Bypass)`,
      explanation: `${matchedPlatform.name} page URLs require authentication/ToS-protected playback streams. World Calculator never bypasses DRM, logins, or platform restrictions.`,
      officialGuide: matchedPlatform.guide,
      cleanUrl: parsed.toString(),
    };
  }

  if (!ownershipConfirmed) {
    return {
      allowedDirectDownload: false,
      platformName: directMediaExt ? 'Direct Media File' : host,
      statusLabel: 'Rights Confirmation Required',
      explanation: 'Confirm you own the media, hold creator authorization, or that the asset is Public Domain / Creative Commons before inspecting or downloading.',
      officialGuide: 'Check the authorization confirmation box to proceed.',
      cleanUrl: parsed.toString(),
    };
  }

  return {
    allowedDirectDownload: true,
    platformName: /wikimedia\.org|archive\.org/i.test(host) ? 'Open / Public-Domain Archive' : directMediaExt ? 'Direct Public Media URL' : host,
    statusLabel: 'Permitted Direct Inspection & Authorized Save Ready',
    explanation: 'Non-DRM direct public URL passed SSRF and authorization checks. Inspect HTTP headers and save directly if the origin permits browser CORS (or open direct link in a new tab).',
    officialGuide: 'Retain Creative Commons / author attribution whenever applicable.',
    cleanUrl: parsed.toString(),
  };
}
