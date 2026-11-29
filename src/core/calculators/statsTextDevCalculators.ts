import { cleanFloat, formatMathNumber } from '../mathParser';
import { DetailedCalculationResult, ToolInputs, ValidationResult } from '../types';

export function parseNumberList(raw: string): number[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number(s));
}

// 15. Average Calculator
export function validateAverageCalc(inputs: ToolInputs): ValidationResult {
  const raw = String(inputs.numbers ?? '').trim();
  const errors: Record<string, string> = {};
  if (!raw) {
    errors.numbers = 'Enter at least one number separated by commas or spaces.';
    return { valid: false, errors };
  }
  const nums = parseNumberList(raw);
  if (nums.length === 0 || nums.some((n) => Number.isNaN(n))) {
    errors.numbers = 'All entries must be valid numbers separated by commas, spaces, or newlines.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateAverageCalc(inputs: ToolInputs): DetailedCalculationResult {
  const nums = parseNumberList(String(inputs.numbers ?? '10, 20, 30, 40, 50'));
  const count = nums.length;
  const sum = nums.reduce((acc, v) => acc + v, 0);
  const mean = cleanFloat(sum / count, 10);
  const sorted = [...nums].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[count - 1];
  const range = cleanFloat(max - min, 10);
  const median =
    count % 2 === 1
      ? sorted[(count - 1) / 2]
      : cleanFloat((sorted[count / 2 - 1] + sorted[count / 2]) / 2, 10);

  // Mode calculation
  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const n of nums) {
    const f = (freq.get(n) ?? 0) + 1;
    freq.set(n, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = maxFreq > 1 ? [...freq.entries()].filter(([, f]) => f === maxFreq).map(([v]) => v) : [];
  const modeDisplay = modes.length > 0 ? modes.map((m) => formatMathNumber(m)).join(', ') : 'No repeating mode';

  const variancePop = nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / count;
  const stdDevPop = cleanFloat(Math.sqrt(variancePop), 8);
  const stdDevSample = count > 1 ? cleanFloat(Math.sqrt(nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (count - 1)), 8) : 0;

  return {
    layoutCategory: 'statistics',
    primary: {
      label: 'Arithmetic Mean (Average)',
      value: formatMathNumber(mean),
      subtitle: `Computed across ${count} values (Sum: ${formatMathNumber(cleanFloat(sum, 10))})`,
    },
    secondaryMetrics: [
      { label: 'Sum (Σx)', value: formatMathNumber(cleanFloat(sum, 10)) },
      { label: 'Count (n)', value: String(count) },
      { label: 'Median', value: formatMathNumber(median), highlight: true },
      { label: 'Mode', value: modeDisplay },
      { label: 'Minimum / Maximum', value: `${formatMathNumber(min)} / ${formatMathNumber(max)}` },
      { label: 'Range (Max − Min)', value: formatMathNumber(range) },
      { label: 'Population Std. Dev. (σ)', value: formatMathNumber(stdDevPop) },
      { label: 'Sample Std. Dev. (s)', value: count > 1 ? formatMathNumber(stdDevSample) : 'N/A (n=1)' },
    ],
    formula: 'Mean (x̄) = (Σ xᵢ) / n',
    substitutedFormula: `(${nums.slice(0, 6).join(' + ')}${count > 6 ? ' + ...' : ''}) / ${count}`,
    steps: [
      { step: 1, title: 'Sum all observations', expression: `Σx across ${count} values`, result: formatMathNumber(cleanFloat(sum, 10)) },
      { step: 2, title: 'Divide by sample count n', expression: `${formatMathNumber(cleanFloat(sum, 10))} ÷ ${count}`, result: formatMathNumber(mean) },
      { step: 3, title: 'Sort values for median & range', expression: `[${sorted.slice(0, 6).join(', ')}${count > 6 ? ', ...' : ''}]`, result: `Median = ${formatMathNumber(median)}` },
    ],
    intermediateValues: [
      { label: 'Sorted Dataset', value: sorted.map((n) => formatMathNumber(n)).join(', ') },
      { label: 'Population Variance (σ²)', value: formatMathNumber(cleanFloat(variancePop, 8)) },
    ],
    interpretation: `Across ${count} values ranging from ${formatMathNumber(min)} to ${formatMathNumber(max)}, the arithmetic mean is ${formatMathNumber(mean)} and the median is ${formatMathNumber(median)}.`,
    roundingNote: 'Mean and dispersion metrics are cleaned to 8–10 significant digits.',
    assumptions: ['Equal weight assigned to every observation in the dataset.'],
    limitations: ['Arithmetic mean can be skewed by extreme outliers; compare against Median for skewed distributions.'],
  };
}

// 25. Word Counter
export function validateWordCounter(inputs: ToolInputs): ValidationResult {
  const text = String(inputs.text ?? '');
  if (!text.trim()) return { valid: false, errors: { text: 'Enter or paste some text to analyze.' } };
  return { valid: true, errors: {} };
}

export function calculateWordCounter(inputs: ToolInputs): DetailedCalculationResult {
  const text = String(inputs.text ?? '');
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const charWithSpaces = text.length;
  const charNoSpaces = text.replace(/\s/g, '').length;
  const sentences = trimmed ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length : 0;
  const avgWordLen = wordCount > 0 ? charNoSpaces / wordCount : 0;
  const readingMinutes = wordCount / 200;
  const speakingMinutes = wordCount / 130;

  // Top keywords
  const freq = new Map<string, number>();
  for (const w of words) {
    const clean = w.toLowerCase().replace(/^[^a-z0-9\u0900-\u097F]+|[^a-z0-9\u0900-\u097F]+$/gi, '');
    if (clean.length > 0) freq.set(clean, (freq.get(clean) ?? 0) + 1);
  }
  const topWords = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, count]) => ({ label, count }));

  const fmtTime = (mins: number) => {
    const totalSec = Math.max(1, Math.round(mins * 60));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  return {
    layoutCategory: 'text-utilities',
    primary: {
      label: 'Total Words',
      value: wordCount.toLocaleString(),
      subtitle: `${charWithSpaces.toLocaleString()} characters · ${sentences} sentence(s) · ${paragraphs} paragraph(s)`,
    },
    secondaryMetrics: [
      { label: 'Characters (with spaces)', value: charWithSpaces.toLocaleString() },
      { label: 'Characters (no spaces)', value: charNoSpaces.toLocaleString(), highlight: true },
      { label: 'Sentences', value: sentences.toLocaleString() },
      { label: 'Paragraphs', value: paragraphs.toLocaleString() },
      { label: 'Unique Words', value: freq.size.toLocaleString() },
      { label: 'Avg. Word Length', value: `${avgWordLen.toFixed(2)} chars` },
      { label: 'Reading Time (200 wpm)', value: fmtTime(readingMinutes) },
      { label: 'Speaking Time (130 wpm)', value: fmtTime(speakingMinutes) },
    ],
    formula: 'Words = whitespace-delimited tokens; Reading Time = Words / 200 wpm',
    substitutedFormula: `${wordCount} words ÷ 200 wpm = ${readingMinutes.toFixed(2)} min`,
    steps: [
      { step: 1, title: 'Tokenize text by whitespace', expression: 'Split on /\\s+/', result: `${wordCount} words` },
      { step: 2, title: 'Count total & non-whitespace characters', expression: 'Length with & without /\\s/', result: `${charWithSpaces} / ${charNoSpaces}` },
      { step: 3, title: 'Estimate reading & speaking duration', expression: '200 wpm read / 130 wpm speak', result: `${fmtTime(readingMinutes)} / ${fmtTime(speakingMinutes)}` },
    ],
    intermediateValues: [{ label: 'Lines', value: String(text.split(/\r?\n/).length) }],
    textPayload: {
      primaryText: text,
      frequencies: topWords,
    },
    interpretation: `Your text contains ${wordCount.toLocaleString()} words and ${charWithSpaces.toLocaleString()} characters across ${sentences} sentence(s), taking roughly ${fmtTime(readingMinutes)} to read silently.`,
    roundingNote: 'Reading and speaking times are rounded to the nearest second.',
    assumptions: ['Average silent reading speed of 200 WPM and clear presentation speaking speed of 130 WPM.'],
    limitations: ['Hyphenated compounds (e.g., "well-known") count as a single whitespace-delimited word.'],
  };
}

// 26. Character Counter
export function validateCharacterCounter(inputs: ToolInputs): ValidationResult {
  const text = String(inputs.text ?? '');
  if (text.length === 0) return { valid: false, errors: { text: 'Enter text to inspect character counts.' } };
  return { valid: true, errors: {} };
}

export function calculateCharacterCounter(inputs: ToolInputs): DetailedCalculationResult {
  const text = String(inputs.text ?? '');
  const totalChars = text.length;
  const withoutSpaces = text.replace(/\s/g, '').length;
  const spaces = (text.match(/ /g) ?? []).length;
  const letters = (text.match(/[a-zA-Z]/g) ?? []).length;
  const digits = (text.match(/[0-9]/g) ?? []).length;
  const lines = text.split(/\r?\n/).length;
  const utf8Bytes = new TextEncoder().encode(text).length;

  return {
    layoutCategory: 'text-utilities',
    primary: {
      label: 'Total Characters',
      value: totalChars.toLocaleString(),
      subtitle: `${withoutSpaces.toLocaleString()} without spaces · ${utf8Bytes.toLocaleString()} UTF-8 bytes`,
    },
    secondaryMetrics: [
      { label: 'Without Whitespace', value: withoutSpaces.toLocaleString(), highlight: true },
      { label: 'UTF-8 Byte Size', value: `${utf8Bytes.toLocaleString()} bytes` },
      { label: 'Alphabetic Letters', value: letters.toLocaleString() },
      { label: 'Numeric Digits', value: digits.toLocaleString() },
      { label: 'Space Characters', value: spaces.toLocaleString() },
      { label: 'Lines', value: lines.toLocaleString() },
      { label: 'SMS Segments (160 chars)', value: String(Math.max(1, Math.ceil(totalChars / 160))) },
      { label: 'SEO Meta Limit (160 chars)', value: `${totalChars <= 160 ? 'Within limit' : `+${totalChars - 160} over`}` },
    ],
    formula: 'Total = UTF-16 code units; Bytes = UTF-8 encoded octet count',
    substitutedFormula: `Length = ${totalChars}, Non-whitespace = ${withoutSpaces}, UTF-8 = ${utf8Bytes} B`,
    steps: [
      { step: 1, title: 'Measure character code units', expression: 'text.length', result: String(totalChars) },
      { step: 2, title: 'Strip whitespace & classify glyphs', expression: 'Regex character classes', result: `${letters} letters, ${digits} digits` },
      { step: 3, title: 'Encode UTF-8 byte payload', expression: 'TextEncoder().encode(text).length', result: `${utf8Bytes} bytes` },
    ],
    intermediateValues: [{ label: 'Punctuation & Symbols', value: String(Math.max(0, withoutSpaces - letters - digits)) }],
    textPayload: { primaryText: text },
    interpretation: `The input contains ${totalChars} characters (${withoutSpaces} excluding whitespace) and occupies ${utf8Bytes} bytes in UTF-8 encoding.`,
    roundingNote: 'Exact integer character and byte counts.',
    assumptions: ['Standard GSM-7 160-character baseline shown for SMS segment reference.'],
    limitations: ['Emoji or surrogate-pair Unicode characters occupy 2 UTF-16 code units and 4 UTF-8 bytes.'],
  };
}

// 27. JSON Formatter and Validator
export function validateJsonFormatter(inputs: ToolInputs): ValidationResult {
  const raw = String(inputs.jsonInput ?? '').trim();
  if (!raw) return { valid: false, errors: { jsonInput: 'Paste JSON data to validate and format.' } };
  return { valid: true, errors: {} };
}

function countJsonStats(val: unknown): { keys: number; objects: number; arrays: number; maxDepth: number } {
  if (val === null || typeof val !== 'object') return { keys: 0, objects: 0, arrays: 0, maxDepth: 1 };
  if (Array.isArray(val)) {
    let keys = 0, objects = 0, arrays = 1, maxDepth = 1;
    for (const item of val) {
      const s = countJsonStats(item);
      keys += s.keys; objects += s.objects; arrays += s.arrays;
      if (s.maxDepth + 1 > maxDepth) maxDepth = s.maxDepth + 1;
    }
    return { keys, objects, arrays, maxDepth };
  }
  const entries = Object.entries(val as Record<string, unknown>);
  let keys = entries.length, objects = 1, arrays = 0, maxDepth = 1;
  for (const [, v] of entries) {
    const s = countJsonStats(v);
    keys += s.keys; objects += s.objects; arrays += s.arrays;
    if (s.maxDepth + 1 > maxDepth) maxDepth = s.maxDepth + 1;
  }
  return { keys, objects, arrays, maxDepth };
}

function sortJsonKeys(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortJsonKeys);
  if (val !== null && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      out[k] = sortJsonKeys((val as Record<string, unknown>)[k]);
    }
    return out;
  }
  return val;
}

export function calculateJsonFormatter(inputs: ToolInputs): DetailedCalculationResult {
  const raw = String(inputs.jsonInput ?? '');
  const mode = String(inputs.mode ?? 'pretty2');
  const sortKeys = Boolean(inputs.sortKeys);

  try {
    const parsed = JSON.parse(raw);
    const normalized = sortKeys ? sortJsonKeys(parsed) : parsed;
    const indent = mode === 'minify' ? 0 : mode === 'pretty4' ? 4 : 2;
    const formatted = JSON.stringify(normalized, null, indent);
    const stats = countJsonStats(normalized);
    const rawBytes = new TextEncoder().encode(raw).length;
    const outBytes = new TextEncoder().encode(formatted).length;

    return {
      layoutCategory: 'developer-utilities',
      primary: {
        label: 'JSON Validation Status',
        value: 'Valid JSON (RFC 8259)',
        subtitle: `${stats.keys} keys · Depth ${stats.maxDepth} · ${outBytes.toLocaleString()} bytes`,
      },
      secondaryMetrics: [
        { label: 'Total Keys', value: String(stats.keys) },
        { label: 'Objects / Arrays', value: `${stats.objects} / ${stats.arrays}` },
        { label: 'Max Nesting Depth', value: String(stats.maxDepth) },
        { label: 'Input Size', value: `${rawBytes.toLocaleString()} bytes` },
        { label: 'Output Size', value: `${outBytes.toLocaleString()} bytes`, highlight: true },
        { label: 'Size Delta', value: `${outBytes - rawBytes >= 0 ? '+' : ''}${outBytes - rawBytes} bytes` },
      ],
      formula: 'RFC 8259 Strict JSON Grammar Validation + AST Serialization',
      substitutedFormula: `Mode: ${mode}, Sort Keys: ${sortKeys ? 'Yes' : 'No'}`,
      steps: [
        { step: 1, title: 'Parse JSON token stream', expression: 'JSON.parse(input)', result: 'Valid syntax' },
        { step: 2, title: 'Traverse AST statistics', expression: 'Count keys, objects, arrays, depth', result: `${stats.keys} keys, depth ${stats.maxDepth}` },
        { step: 3, title: 'Serialize output', expression: indent === 0 ? 'Minified' : `${indent}-space indentation`, result: `${outBytes} bytes` },
      ],
      intermediateValues: [{ label: 'Root Type', value: Array.isArray(parsed) ? 'Array' : typeof parsed }],
      developerPayload: {
        formattedOutput: formatted,
        isValid: true,
        stats: [
          { label: 'Validity', value: 'PASS' },
          { label: 'Format', value: mode === 'minify' ? 'Minified' : `${indent}-Space Pretty` },
        ],
      },
      interpretation: `Valid RFC 8259 JSON containing ${stats.keys} key(s) across ${stats.objects} object(s) and ${stats.arrays} array(s) with maximum nesting depth ${stats.maxDepth}.`,
      roundingNote: 'Exact lossless structural serialization.',
      assumptions: ['Follows strict RFC 8259 JSON (double quotes required, no trailing commas or comments).'],
      limitations: ['Numbers exceeding IEEE-754 safe integer bounds (2^53−1) are parsed as standard JS numbers.'],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax.';
    return {
      layoutCategory: 'developer-utilities',
      primary: {
        label: 'JSON Validation Status',
        value: 'Invalid JSON',
        subtitle: msg,
      },
      secondaryMetrics: [{ label: 'Parser Error', value: msg, highlight: true }],
      formula: 'RFC 8259 Strict JSON Parser',
      substitutedFormula: 'Parse failed',
      steps: [{ step: 1, title: 'Syntax check', expression: 'JSON.parse(input)', result: msg }],
      intermediateValues: [],
      developerPayload: {
        formattedOutput: raw,
        isValid: false,
        syntaxError: msg,
        stats: [{ label: 'Validity', value: 'FAIL' }],
      },
      interpretation: `Syntax validation failed: ${msg}`,
      roundingNote: 'N/A',
      assumptions: ['Strict RFC 8259 syntax required.'],
      limitations: ['Only the first syntax error encountered by the parser is reported.'],
    };
  }
}

// 28. Password Generator
export function validatePasswordGenerator(inputs: ToolInputs): ValidationResult {
  const len = Number(inputs.length ?? 16);
  const upper = Boolean(inputs.includeUpper);
  const lower = Boolean(inputs.includeLower);
  const digits = Boolean(inputs.includeDigits);
  const symbols = Boolean(inputs.includeSymbols);
  const errors: Record<string, string> = {};
  if (!Number.isInteger(len) || len < 6 || len > 128) errors.length = 'Length must be a whole number between 6 and 128.';
  if (!upper && !lower && !digits && !symbols) errors.includeLower = 'Select at least one character set.';
  return { valid: Object.keys(errors).length === 0, errors };
}

function getCryptoRandomInt(max: number): number {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / max) * max;
    let r = 0;
    do {
      globalThis.crypto.getRandomValues(arr);
      r = arr[0];
    } while (r >= limit);
    return r % max;
  }
  return Math.floor(Math.random() * max);
}

export function calculatePasswordGenerator(inputs: ToolInputs): DetailedCalculationResult {
  const length = Math.min(128, Math.max(6, Math.round(Number(inputs.length ?? 16))));
  const upper = Boolean(inputs.includeUpper ?? true);
  const lower = Boolean(inputs.includeLower ?? true);
  const digits = Boolean(inputs.includeDigits ?? true);
  const symbols = Boolean(inputs.includeSymbols ?? true);
  const excludeAmbiguous = Boolean(inputs.excludeAmbiguous ?? false);

  const filterAmbiguous = (s: string) => (excludeAmbiguous ? s.replace(/[Il1O0]/g, '') : s);
  const sets: string[] = [];
  if (upper) sets.push(filterAmbiguous('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
  if (lower) sets.push(filterAmbiguous('abcdefghijklmnopqrstuvwxyz'));
  if (digits) sets.push(filterAmbiguous('0123456789'));
  if (symbols) sets.push('!@#$%^&*()-_=+[]{}:;,.?');

  const pool = sets.join('');
  const chars: string[] = [];
  // Guarantee at least 1 char from each selected set
  for (const s of sets) {
    chars.push(s[getCryptoRandomInt(s.length)]);
  }
  while (chars.length < length) {
    chars.push(pool[getCryptoRandomInt(pool.length)]);
  }
  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = getCryptoRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  const password = chars.join('');
  const entropyBits = cleanFloat(length * Math.log2(pool.length), 4);
  const strength =
    entropyBits >= 100 ? 'Very Strong' : entropyBits >= 72 ? 'Strong' : entropyBits >= 50 ? 'Moderate' : 'Weak';

  return {
    layoutCategory: 'developer-utilities',
    primary: {
      label: 'Generated Password',
      value: password,
      subtitle: `Entropy: ${entropyBits.toFixed(1)} bits · Strength: ${strength}`,
    },
    secondaryMetrics: [
      { label: 'Length', value: `${length} characters` },
      { label: 'Character Pool Size', value: `${pool.length} unique characters` },
      { label: 'Information Entropy', value: `${entropyBits.toFixed(1)} bits`, highlight: true },
      { label: 'Strength Rating', value: strength },
      { label: 'Randomness Source', value: 'Web Crypto CSPRNG (local browser)' },
    ],
    formula: 'Entropy (bits) = Length × log₂(Pool Size)',
    substitutedFormula: `${length} × log₂(${pool.length}) = ${entropyBits.toFixed(2)} bits`,
    steps: [
      { step: 1, title: 'Assemble character pool', expression: `${sets.length} character classes`, result: `${pool.length} symbols` },
      { step: 2, title: 'Sample unbiased indices via CSPRNG', expression: 'crypto.getRandomValues() + Fisher-Yates shuffle', result: `${length} chars` },
      { step: 3, title: 'Compute Shannon entropy', expression: `${length} × log₂(${pool.length})`, result: `${entropyBits.toFixed(1)} bits` },
    ],
    intermediateValues: [{ label: 'Possible Combinations', value: `~10^${(length * Math.log10(pool.length)).toFixed(1)}` }],
    developerPayload: {
      formattedOutput: password,
      isValid: true,
      stats: [
        { label: 'Entropy', value: `${entropyBits.toFixed(1)} bits` },
        { label: 'Strength', value: strength },
      ],
    },
    interpretation: `Generated a ${length}-character password locally in your browser with ${entropyBits.toFixed(1)} bits of entropy (${strength}). Nothing is transmitted to any server.`,
    roundingNote: 'Entropy bits rounded to 1 decimal place.',
    assumptions: ['Uses rejection sampling over crypto.getRandomValues() to eliminate modulo bias.'],
    limitations: ['Passwords are not stored; copy and save to a trusted password manager immediately.'],
  };
}

// 29. QR Code Generator
export function validateQrGenerator(inputs: ToolInputs): ValidationResult {
  const content = String(inputs.content ?? '').trim();
  const size = Number(inputs.size ?? 256);
  const errors: Record<string, string> = {};
  if (!content) errors.content = 'Enter a URL, text, or payload to encode as a QR code.';
  if (content.length > 2000) errors.content = 'Payload exceeds 2,000 characters.';
  if (Number.isNaN(size) || size < 128 || size > 512) errors.size = 'Size must be between 128 and 512 px.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateQrGenerator(inputs: ToolInputs): DetailedCalculationResult {
  const content = String(inputs.content ?? 'https://worldcalculator.org').trim();
  const ecl = (String(inputs.errorCorrection ?? 'M') as 'L' | 'M' | 'Q' | 'H') || 'M';
  const size = Math.round(Number(inputs.size ?? 256));

  const recoveryPct = ecl === 'L' ? '7%' : ecl === 'M' ? '15%' : ecl === 'Q' ? '25%' : '30%';
  const byteLength = new TextEncoder().encode(content).length;

  return {
    layoutCategory: 'developer-utilities',
    primary: {
      label: 'QR Code Generated',
      value: `${size} × ${size} px`,
      subtitle: `ECC Level ${ecl} (${recoveryPct} damage tolerance) · ${byteLength} bytes`,
    },
    secondaryMetrics: [
      { label: 'Payload Length', value: `${content.length} chars (${byteLength} bytes)` },
      { label: 'Error Correction', value: `Level ${ecl} (${recoveryPct} recovery)`, highlight: true },
      { label: 'Render Resolution', value: `${size} × ${size} px` },
      { label: 'Encoding Mode', value: /^[0-9]+$/.test(content) ? 'Numeric' : /^[0-9A-Z $%*+\-./:]+$/.test(content) ? 'Alphanumeric' : 'UTF-8 Byte' },
    ],
    formula: 'ISO/IEC 18004 QR Matrix + Reed-Solomon Error Correction',
    substitutedFormula: `Payload (${byteLength} B), ECC=${ecl}, Size=${size}px`,
    steps: [
      { step: 1, title: 'Analyze payload encoding mode', expression: `${byteLength} UTF-8 bytes`, result: 'Mode selected' },
      { step: 2, title: 'Append Reed-Solomon ECC codewords', expression: `Level ${ecl} (${recoveryPct})`, result: 'Matrix encoded' },
      { step: 3, title: 'Render scannable PNG & SVG', expression: `${size}×${size}px quiet zone`, result: 'Ready to scan or download' },
    ],
    intermediateValues: [{ label: 'Payload Preview', value: content.slice(0, 60) + (content.length > 60 ? '...' : '') }],
    qrPayload: {
      text: content,
      errorCorrection: ecl,
      size,
    },
    interpretation: `Your QR code encodes ${byteLength} bytes with Level ${ecl} Reed-Solomon error correction, allowing up to ${recoveryPct} of the symbol to remain readable if obscured.`,
    roundingNote: 'Vector SVG scales losslessly; PNG renders at exact pixel dimensions.',
    assumptions: ['High-contrast dark-on-light foreground/background ensures universal smartphone camera scanning.'],
    limitations: ['Larger payloads require higher QR versions and denser modules; keep URLs concise for small print sizes.'],
  };
}

// 30. Text Case Converter
export function validateTextCaseConverter(inputs: ToolInputs): ValidationResult {
  const text = String(inputs.text ?? '');
  if (!text.trim()) return { valid: false, errors: { text: 'Enter text to convert.' } };
  return { valid: true, errors: {} };
}

function splitWordsForCase(str: string): string[] {
  return str
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function calculateTextCaseConverter(inputs: ToolInputs): DetailedCalculationResult {
  const text = String(inputs.text ?? 'world calculator phase one');
  const targetCase = String(inputs.targetCase ?? 'title');

  const upper = text.toUpperCase();
  const lower = text.toLowerCase();
  const title = text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  const sentence = text
    .toLowerCase()
    .replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());

  const words = splitWordsForCase(text);
  const camel = words
    .map((w, i) => (i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join('');
  const pascal = words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  const snake = words.map((w) => w.toLowerCase()).join('_');
  const kebab = words.map((w) => w.toLowerCase()).join('-');
  const constant = words.map((w) => w.toUpperCase()).join('_');

  const map: Record<string, { label: string; value: string }> = {
    upper: { label: 'UPPERCASE', value: upper },
    lower: { label: 'lowercase', value: lower },
    title: { label: 'Title Case', value: title },
    sentence: { label: 'Sentence case', value: sentence },
    camel: { label: 'camelCase', value: camel },
    pascal: { label: 'PascalCase', value: pascal },
    snake: { label: 'snake_case', value: snake },
    kebab: { label: 'kebab-case', value: kebab },
    constant: { label: 'CONSTANT_CASE', value: constant },
  };
  const chosen = map[targetCase] ?? map.title;

  return {
    layoutCategory: 'text-utilities',
    primary: {
      label: chosen.label,
      value: chosen.value,
      subtitle: `${words.length} identifier word(s) · ${chosen.value.length} characters`,
    },
    secondaryMetrics: [
      { label: 'Target Style', value: chosen.label, highlight: true },
      { label: 'Words Detected', value: String(words.length) },
      { label: 'Output Characters', value: String(chosen.value.length) },
    ],
    formula: 'Tokenize camel/snake/kebab/whitespace boundaries → Rejoin in target casing format',
    substitutedFormula: `"${text.slice(0, 40)}" → ${chosen.label}`,
    steps: [
      { step: 1, title: 'Normalize word boundaries', expression: 'Split camelCase, underscores, hyphens, spaces', result: `${words.length} tokens` },
      { step: 2, title: `Format as ${chosen.label}`, expression: 'Apply capitalization & delimiter rule', result: chosen.value.slice(0, 50) },
    ],
    intermediateValues: [{ label: 'Extracted Tokens', value: words.join(' | ') }],
    textPayload: {
      primaryText: chosen.value,
      variants: Object.values(map),
    },
    interpretation: `Converted input into ${chosen.label} and generated all 9 standard prose and programming case variants for quick one-click copying.`,
    roundingNote: 'Exact character-preserving transformation.',
    assumptions: ['Programming identifiers strip non-word separators when building camelCase/snake_case/kebab-case.'],
    limitations: ['Title Case capitalizes every word boundary rather than applying style-guide-specific minor-word exceptions.'],
  };
}
