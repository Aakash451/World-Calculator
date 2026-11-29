// Pure, side-effect-free TypeScript helpers for WORLD CALCULATOR Video Tools:
// Uncompressed PKZIP multi-clip packer, clip segmentation, chapter parsing,
// Web Audio RMS energy peak & silence detection, SRT/VTT burn-in cue matcher,
// pure RIFF MJPEG+PCM AVI binary muxer, transcript/timestamp formatters,
// and legally compliant platform URL inspection across 25 video platforms.

export interface ClipSegmentSpec {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  source?: 'manual' | 'fixed' | 'energy-peak' | 'chapter' | 'silence-split';
  scoreDb?: number;
}

export interface SubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

export function sanitizeFileSlug(name: string, fallback = 'clip'): string {
  const cleaned = String(name || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function formatSecToTimecode(sec: number, includeHours = false): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const totalSec = Math.floor(safe);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (includeHours || h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseTimecodeToSec(raw: string): number {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return NaN;
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
  const parts = trimmed.split(':').map((p) => Number(p.replace(',', '.')));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return NaN;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return NaN;
}

// ============================================================================
// 1. IEEE CRC32 + Uncompressed PKZIP Store Builder (Batch Clip Downloader)
// ============================================================================
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32Bytes(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildUncompressedZip(entries: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (let i = 0; i < entries.length; i++) {
    const safeName = entries[i].name.replace(/^\/+/, '') || `clip-${i + 1}.webm`;
    const nameBytes = encoder.encode(safeName);
    const data = entries[i].data;
    const crc = computeCrc32Bytes(data);

    // Local File Header (30 bytes + filename)
    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // compression 0 (STORE)
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    // Central Directory Header (46 bytes + filename)
    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);

    localParts.push(lh, data);
    centralParts.push(ch);
    offset += lh.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalBytes = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalBytes);
  let cursor = 0;
  for (const part of localParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    out.set(part, cursor);
    cursor += part.length;
  }
  out.set(eocd, cursor);
  return out;
}

// ============================================================================
// 2. Long Video Clipping Planners & DSP Signal Analyzers
// ============================================================================
export function buildFixedDurationClips(
  totalDurationSec: number,
  chunkSec: number,
  baseTitle = 'Clip',
  maxClips = 40
): ClipSegmentSpec[] {
  if (!Number.isFinite(totalDurationSec) || totalDurationSec <= 0.2) return [];
  const safeChunk = Math.max(1, Math.min(totalDurationSec, Number.isFinite(chunkSec) ? chunkSec : 30));
  const clips: ClipSegmentSpec[] = [];
  let cursor = 0;
  let index = 1;
  while (cursor < totalDurationSec - 0.15 && clips.length < maxClips) {
    const end = Math.min(totalDurationSec, Number((cursor + safeChunk).toFixed(2)));
    if (end - cursor >= 0.2) {
      clips.push({
        id: `fixed-${index}-${Math.round(cursor * 100)}`,
        title: `${baseTitle} ${String(index).padStart(2, '0')} (${formatSecToTimecode(cursor)}-${formatSecToTimecode(end)})`,
        startSec: Number(cursor.toFixed(2)),
        endSec: end,
        source: 'fixed',
      });
    }
    cursor = end;
    index++;
  }
  return clips;
}

export function validateClipRanges(
  ranges: ClipSegmentSpec[],
  totalDurationSec: number
): { valid: boolean; normalized: ClipSegmentSpec[]; errors: string[] } {
  const errors: string[] = [];
  const normalized: ClipSegmentSpec[] = [];
  if (!Number.isFinite(totalDurationSec) || totalDurationSec <= 0) {
    return { valid: false, normalized: [], errors: ['Source video duration must be greater than 0 seconds.'] };
  }
  if (!ranges.length) {
    return { valid: false, normalized: [], errors: ['Add at least one clip start/end range.'] };
  }

  ranges.forEach((r, idx) => {
    const s = Number(r.startSec);
    const e = Number(r.endSec);
    if (!Number.isFinite(s) || !Number.isFinite(e)) {
      errors.push(`Clip #${idx + 1} has an invalid numeric timestamp.`);
      return;
    }
    if (s < 0 || e > totalDurationSec + 0.05) {
      errors.push(`Clip #${idx + 1} (${s.toFixed(1)}s–${e.toFixed(1)}s) is outside video length (${totalDurationSec.toFixed(1)}s).`);
      return;
    }
    if (e - s < 0.2) {
      errors.push(`Clip #${idx + 1} must be at least 0.2 seconds long.`);
      return;
    }
    normalized.push({
      ...r,
      title: String(r.title || '').trim() || `Clip ${idx + 1}`,
      startSec: Number(Math.max(0, s).toFixed(2)),
      endSec: Number(Math.min(totalDurationSec, e).toFixed(2)),
    });
  });

  return { valid: errors.length === 0 && normalized.length > 0, normalized, errors };
}

export function parseChapterTimestamps(
  rawText: string,
  totalDurationSec: number
): { clips: ClipSegmentSpec[]; errors: string[] } {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) {
    return { clips: [], errors: ['Enter at least one chapter line such as "00:00 Intro".'] };
  }

  const anchors: { timeSec: number; title: string }[] = [];
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—|]?\s*(.*)$/);
    if (!m) {
      errors.push(`Line ${i + 1} needs a leading timestamp like "01:15 Topic Title".`);
      continue;
    }
    const t = parseTimecodeToSec(m[1]);
    if (!Number.isFinite(t) || t >= totalDurationSec) {
      errors.push(`Timestamp "${m[1]}" on line ${i + 1} exceeds video duration.`);
      continue;
    }
    anchors.push({ timeSec: t, title: (m[2] || `Chapter ${anchors.length + 1}`).trim() });
  }

  anchors.sort((a, b) => a.timeSec - b.timeSec);
  const clips: ClipSegmentSpec[] = [];
  for (let i = 0; i < anchors.length; i++) {
    const startSec = anchors[i].timeSec;
    const endSec = i + 1 < anchors.length ? anchors[i + 1].timeSec : totalDurationSec;
    if (endSec - startSec >= 0.3) {
      clips.push({
        id: `chapter-${i + 1}-${Math.round(startSec * 10)}`,
        title: anchors[i].title,
        startSec: Number(startSec.toFixed(2)),
        endSec: Number(endSec.toFixed(2)),
        source: 'chapter',
      });
    }
  }
  return { clips, errors };
}

export function detectAudioEnergyPeaks(
  samples: Float32Array,
  sampleRate: number,
  clipDurationSec = 15,
  maxClips = 5
): ClipSegmentSpec[] {
  if (!samples.length || sampleRate <= 0) return [];
  const totalDur = samples.length / sampleRate;
  const winSec = Math.max(3, Math.min(totalDur, clipDurationSec));
  const stepSec = Math.max(1, winSec / 3);
  const winSamples = Math.floor(winSec * sampleRate);
  const stepSamples = Math.floor(stepSec * sampleRate);

  const windows: { startSec: number; endSec: number; rms: number }[] = [];
  for (let pos = 0; pos + Math.min(samples.length, Math.floor(sampleRate * 0.5)) <= samples.length; pos += stepSamples) {
    const endIdx = Math.min(samples.length, pos + winSamples);
    const count = Math.max(1, endIdx - pos);
    let sumSq = 0;
    const stride = Math.max(1, Math.floor(count / 2000));
    let sampled = 0;
    for (let i = pos; i < endIdx; i += stride) {
      sumSq += samples[i] * samples[i];
      sampled++;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, sampled));
    windows.push({
      startSec: Number((pos / sampleRate).toFixed(2)),
      endSec: Number((endIdx / sampleRate).toFixed(2)),
      rms,
    });
    if (endIdx >= samples.length) break;
  }

  windows.sort((a, b) => b.rms - a.rms);
  const picked: ClipSegmentSpec[] = [];
  for (const w of windows) {
    if (picked.length >= maxClips) break;
    const overlaps = picked.some((p) => Math.max(p.startSec, w.startSec) < Math.min(p.endSec, w.endSec) - 1);
    if (overlaps) continue;
    const db = w.rms > 0 ? Number((20 * Math.log10(w.rms)).toFixed(1)) : -90;
    picked.push({
      id: `peak-${picked.length + 1}-${Math.round(w.startSec * 10)}`,
      title: `Peak ${picked.length + 1} (${formatSecToTimecode(w.startSec)})`,
      startSec: w.startSec,
      endSec: w.endSec,
      source: 'energy-peak',
      scoreDb: db,
    });
  }
  return picked.sort((a, b) => a.startSec - b.startSec);
}

export function detectSilenceSplitRanges(
  samples: Float32Array,
  sampleRate: number,
  minSilenceSec = 0.8,
  thresholdLinear = 0.015
): ClipSegmentSpec[] {
  if (!samples.length || sampleRate <= 0) return [];
  const blockSec = 0.1;
  const blockSize = Math.max(1, Math.floor(sampleRate * blockSec));
  const totalDur = samples.length / sampleRate;
  const minSilentBlocks = Math.max(2, Math.round(minSilenceSec / blockSec));

  const cuts: number[] = [0];
  let silentRun = 0;
  for (let b = 0; b * blockSize < samples.length; b++) {
    const start = b * blockSize;
    const end = Math.min(samples.length, start + blockSize);
    let peak = 0;
    for (let i = start; i < end; i += 4) {
      const a = Math.abs(samples[i]);
      if (a > peak) peak = a;
    }
    if (peak < thresholdLinear) {
      silentRun++;
    } else {
      if (silentRun >= minSilentBlocks) {
        const cutSec = Number(((b - silentRun / 2) * blockSec).toFixed(2));
        if (cutSec - cuts[cuts.length - 1] >= 1.5 && totalDur - cutSec >= 1.0) {
          cuts.push(cutSec);
        }
      }
      silentRun = 0;
    }
  }
  cuts.push(Number(totalDur.toFixed(2)));

  const clips: ClipSegmentSpec[] = [];
  for (let i = 0; i < cuts.length - 1 && clips.length < 30; i++) {
    if (cuts[i + 1] - cuts[i] >= 0.4) {
      clips.push({
        id: `speech-${i + 1}`,
        title: `Segment ${String(i + 1).padStart(2, '0')} (${formatSecToTimecode(cuts[i])})`,
        startSec: cuts[i],
        endSec: cuts[i + 1],
        source: 'silence-split',
      });
    }
  }
  return clips;
}

// ============================================================================
// 3. Subtitle Cue Matcher for Live Canvas Burn-In
// ============================================================================
export function parseSubtitleCues(rawText: string): SubtitleCue[] {
  const cleaned = String(rawText || '').replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n+/i, '').trim();
  if (!cleaned) return [];
  const cues: SubtitleCue[] = [];
  for (const blk of cleaned.split(/\n{2,}/)) {
    const lines = blk.split('\n').map((l) => l.trimEnd());
    const idx = lines.findIndex((l) => l.includes('-->'));
    if (idx === -1) continue;
    const [a, bRest] = lines[idx].split('-->');
    const b = (bRest || '').trim().split(/\s+/)[0];
    const startSec = parseTimecodeToSec(a.trim());
    const endSec = parseTimecodeToSec(b.trim());
    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) continue;
    const text = lines.slice(idx + 1).join('\n').trim();
    if (text) cues.push({ startSec, endSec, text });
  }
  return cues;
}

export function getActiveSubtitleText(cues: SubtitleCue[], timeSec: number): string {
  for (const c of cues) {
    if (timeSec >= c.startSec && timeSec <= c.endSec) return c.text;
  }
  return '';
}

// ============================================================================
// 4. Pure TypeScript RIFF MJPEG + PCM AVI Binary Muxer (Playable .AVI Export)
// ============================================================================
export function encodeMjpegAvi(
  jpegFrames: Uint8Array[],
  width: number,
  height: number,
  fps = 12
): Uint8Array {
  if (!jpegFrames.length) throw new Error('At least one JPEG frame is required for AVI encoding.');
  const safeFps = Math.max(1, Math.min(60, Math.round(fps)));
  const usPerFrame = Math.round(1_000_000 / safeFps);
  const frameCount = jpegFrames.length;
  const maxFrameSize = Math.max(...jpegFrames.map((f) => f.length));

  const encStr = (s: string) => {
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  };
  const fourccChunk = (tag: string, payload: Uint8Array): Uint8Array => {
    const pad = payload.length % 2;
    const out = new Uint8Array(8 + payload.length + pad);
    out.set(encStr(tag), 0);
    new DataView(out.buffer).setUint32(4, payload.length, true);
    out.set(payload, 8);
    return out;
  };
  const concat = (parts: Uint8Array[]): Uint8Array => {
    const total = parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const p of parts) {
      out.set(p, pos);
      pos += p.length;
    }
    return out;
  };
  const listChunk = (listType: string, innerParts: Uint8Array[]): Uint8Array => {
    const body = concat([encStr(listType), ...innerParts]);
    const out = new Uint8Array(8 + body.length);
    out.set(encStr('LIST'), 0);
    new DataView(out.buffer).setUint32(4, body.length, true);
    out.set(body, 8);
    return out;
  };

  // avih (56 bytes)
  const avih = new Uint8Array(56);
  const av = new DataView(avih.buffer);
  av.setUint32(0, usPerFrame, true);
  av.setUint32(4, maxFrameSize * safeFps, true);
  av.setUint32(12, 0x10, true); // AVIF_HASINDEX
  av.setUint32(16, frameCount, true);
  av.setUint32(24, 1, true); // 1 video stream
  av.setUint32(28, maxFrameSize, true);
  av.setUint32(32, width, true);
  av.setUint32(36, height, true);

  // strh (56 bytes)
  const strh = new Uint8Array(56);
  strh.set(encStr('vids'), 0);
  strh.set(encStr('MJPG'), 4);
  const shv = new DataView(strh.buffer);
  shv.setUint32(20, 1, true); // scale
  shv.setUint32(24, safeFps, true); // rate
  shv.setUint32(32, frameCount, true);
  shv.setUint32(36, maxFrameSize, true);
  shv.setUint32(40, 10000, true);

  // strf BITMAPINFOHEADER (40 bytes)
  const strf = new Uint8Array(40);
  const sfv = new DataView(strf.buffer);
  sfv.setUint32(0, 40, true);
  sfv.setInt32(4, width, true);
  sfv.setInt32(8, height, true);
  sfv.setUint16(12, 1, true); // planes
  sfv.setUint16(14, 24, true); // bit count
  strf.set(encStr('MJPG'), 16);
  sfv.setUint32(20, width * height * 3, true);

  const strl = listChunk('strl', [fourccChunk('strh', strh), fourccChunk('strf', strf)]);
  const hdrl = listChunk('hdrl', [fourccChunk('avih', avih), strl]);

  // movi + idx1
  const moviInner: Uint8Array[] = [];
  const idxBuf = new Uint8Array(frameCount * 16);
  const idxView = new DataView(idxBuf.buffer);
  let moviOffset = 4; // relative to 'movi' start

  for (let i = 0; i < frameCount; i++) {
    const chunk = fourccChunk('00dc', jpegFrames[i]);
    moviInner.push(chunk);
    idxBuf.set(encStr('00dc'), i * 16);
    idxView.setUint32(i * 16 + 4, 0x10, true); // keyframe
    idxView.setUint32(i * 16 + 8, moviOffset, true);
    idxView.setUint32(i * 16 + 12, jpegFrames[i].length, true);
    moviOffset += chunk.length;
  }

  const movi = listChunk('movi', moviInner);
  const idx1 = fourccChunk('idx1', idxBuf);
  const riffBody = concat([encStr('AVI '), hdrl, movi, idx1]);

  const out = new Uint8Array(8 + riffBody.length);
  out.set(encStr('RIFF'), 0);
  new DataView(out.buffer).setUint32(4, riffBody.length, true);
  out.set(riffBody, 8);
  return out;
}

// ============================================================================
// 5. Video Transcript & Timestamp Formatters (#95 & #96)
// ============================================================================
export function formatVideoTranscript(
  rawText: string,
  mode: 'paragraphs' | 'bullets' | 'clean-lines',
  stripTimestamps = true
): { output: string; wordCount: number; lineCount: number } {
  let lines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/^WEBVTT[^\n]*\n?/i, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^\d+$/.test(l) && !/^\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(l));

  if (stripTimestamps) {
    lines = lines
      .map((l) => l.replace(/^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*[-–—]?\s*/, '').trim())
      .filter(Boolean);
  }

  // Deduplicate adjacent identical caption lines
  const deduped: string[] = [];
  for (const l of lines) {
    if (deduped[deduped.length - 1] !== l) deduped.push(l);
  }

  let output = '';
  if (mode === 'bullets') {
    output = deduped.map((l) => `- ${l}`).join('\n');
  } else if (mode === 'clean-lines') {
    output = deduped.join('\n');
  } else {
    const groups: string[] = [];
    for (let i = 0; i < deduped.length; i += 4) {
      groups.push(deduped.slice(i, i + 4).join(' '));
    }
    output = groups.join('\n\n');
  }

  const wordCount = output ? output.trim().split(/\s+/).length : 0;
  return { output, wordCount, lineCount: deduped.length };
}

export function formatAndOffsetTimestamps(
  rawText: string,
  offsetSec = 0,
  targetFormat: 'youtube' | 'markdown' | 'csv' = 'youtube'
): { output: string; chapterCount: number; error?: string } {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) {
    return { output: '', chapterCount: 0, error: 'Enter lines such as "00:00 Intro".' };
  }

  const entries: { sec: number; title: string }[] = [];
  for (const l of lines) {
    const m = l.match(/^(\d{1,2}:\d{2}(?::\d{2})?|\d+(?:\.\d+)?)\s*[-–—|,]?\s*(.*)$/);
    if (!m) continue;
    const base = parseTimecodeToSec(m[1]);
    if (!Number.isFinite(base)) continue;
    entries.push({ sec: Math.max(0, Math.round(base + offsetSec)), title: (m[2] || 'Chapter').trim() });
  }

  if (!entries.length) {
    return { output: '', chapterCount: 0, error: 'No valid timestamps found (expected mm:ss or hh:mm:ss).' };
  }

  entries.sort((a, b) => a.sec - b.sec);
  const useHours = entries.some((e) => e.sec >= 3600);
  if (targetFormat === 'csv') {
    const rows = entries.map((e) => `"${formatSecToTimecode(e.sec, useHours)}",${e.sec},"${e.title.replace(/"/g, '""')}"`);
    return { output: `timecode,seconds,title\n${rows.join('\n')}`, chapterCount: entries.length };
  }
  if (targetFormat === 'markdown') {
    return {
      output: entries.map((e) => `- **${formatSecToTimecode(e.sec, useHours)}** — ${e.title}`).join('\n'),
      chapterCount: entries.length,
    };
  }
  return {
    output: entries.map((e) => `${formatSecToTimecode(e.sec, useHours)} ${e.title}`).join('\n'),
    chapterCount: entries.length,
  };
}

// ============================================================================
// 6. 25 Platform Legal Video Download & Export Compliance Profiles (#1–#25)
// ============================================================================
export interface PlatformDownloadProfile {
  id: string;
  platformName: string;
  hostRegex: RegExp;
  sampleUrl: string;
  officialExportGuide: string;
  supportedFormatsNote: string;
}

export const PLATFORM_DOWNLOAD_PROFILES: PlatformDownloadProfile[] = [
  {
    id: 'youtube-video-downloader',
    platformName: 'YouTube',
    hostRegex: /(^|\.)(youtube\.com|youtu\.be)$/i,
    sampleUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    officialExportGuide: 'Use YouTube Studio -> Content -> Options -> Download MP4 for your own uploads, or Google Takeout for your full archive. Authorized Creative Commons / direct public-domain files also work below.',
    supportedFormatsNote: 'User-owned Studio MP4, Google Takeout, or direct authorized MP4/WebM.',
  },
  {
    id: 'youtube-shorts-downloader',
    platformName: 'YouTube Shorts',
    hostRegex: /(^|\.)(youtube\.com|youtu\.be)$/i,
    sampleUrl: 'https://www.youtube.com/shorts/abcdefghijk',
    officialExportGuide: 'Download your own Shorts in YouTube Studio -> Content -> Shorts -> Download MP4, or clip local long videos to 9:16 in our Shorts Clip Maker.',
    supportedFormatsNote: 'Creator-owned MP4 (9:16 vertical up to 60s) via YouTube Studio.',
  },
  {
    id: 'tiktok-video-downloader',
    platformName: 'TikTok',
    hostRegex: /(^|\.)tiktok\.com$/i,
    sampleUrl: 'https://www.tiktok.com/@creator/video/7000000000000',
    officialExportGuide: 'Use TikTok’s native "Save video" button when enabled by the creator, or export your own uploads via TikTok Settings -> Privacy -> Download your data.',
    supportedFormatsNote: 'Native creator-permitted Save Video MP4 or personal archive export.',
  },
  {
    id: 'instagram-video-downloader',
    platformName: 'Instagram Video',
    hostRegex: /(^|\.)(instagram\.com|instagr\.am)$/i,
    sampleUrl: 'https://www.instagram.com/p/C0000000000/',
    officialExportGuide: 'Download your own Instagram videos via Accounts Center -> Your Information and Permissions -> Download Your Information.',
    supportedFormatsNote: 'Personal Instagram archive MP4 or creator-shared direct media URLs.',
  },
  {
    id: 'instagram-reels-downloader',
    platformName: 'Instagram Reels',
    hostRegex: /(^|\.)(instagram\.com|instagr\.am)$/i,
    sampleUrl: 'https://www.instagram.com/reel/C0000000000/',
    officialExportGuide: 'Creators can save their own Reels directly in the Instagram app (three-dot menu -> Save to Camera Roll) or via Download Your Information.',
    supportedFormatsNote: 'Creator-enabled Reels download or Meta Accounts Center export.',
  },
  {
    id: 'instagram-story-downloader',
    platformName: 'Instagram Story',
    hostRegex: /(^|\.)(instagram\.com|instagr\.am)$/i,
    sampleUrl: 'https://www.instagram.com/stories/creator/',
    officialExportGuide: 'Open your own Story Archive in Instagram -> Archive -> Save Video, or download via Meta Accounts Center. Private stories are never scraped.',
    supportedFormatsNote: 'Account-owner Story Archive export only (zero private bypassing).',
  },
  {
    id: 'facebook-video-downloader',
    platformName: 'Facebook Video',
    hostRegex: /(^|\.)(facebook\.com|fb\.watch|fb\.com)$/i,
    sampleUrl: 'https://www.facebook.com/watch/?v=1015000000000',
    officialExportGuide: 'Download your own Facebook videos from the three-dot menu -> Download video, or export via Facebook Accounts Center -> Download Your Information.',
    supportedFormatsNote: 'Owner uploaded HD/SD MP4 or authorized public CDN assets.',
  },
  {
    id: 'facebook-reels-downloader',
    platformName: 'Facebook Reels',
    hostRegex: /(^|\.)(facebook\.com|fb\.watch|fb\.com)$/i,
    sampleUrl: 'https://www.facebook.com/reel/1000000000000',
    officialExportGuide: 'Use Facebook Creator Studio / Meta Business Suite to download your published Reels cleanly without watermarks.',
    supportedFormatsNote: 'Meta Business Suite creator export or authorized direct MP4.',
  },
  {
    id: 'x-twitter-video-downloader',
    platformName: 'X (Twitter)',
    hostRegex: /(^|\.)(x\.com|twitter\.com)$/i,
    sampleUrl: 'https://x.com/creator/status/1700000000000000000',
    officialExportGuide: 'Creators can export all uploaded videos via X Settings -> Your Account -> Download an archive of your data, or enable Media Studio MP4 downloads.',
    supportedFormatsNote: 'X Archive media folder or X Media Studio MP4.',
  },
  {
    id: 'reddit-video-downloader',
    platformName: 'Reddit',
    hostRegex: /(^|\.)(reddit\.com|redd\.it|v\.redd\.it)$/i,
    sampleUrl: 'https://www.reddit.com/r/opensource/comments/abc123/demo/',
    officialExportGuide: 'Use Reddit’s official mobile Share -> Download action on eligible posts or request your post archive via Reddit Privacy -> Data Request.',
    supportedFormatsNote: 'Official app save or direct user-owned MP4 assets.',
  },
  {
    id: 'pinterest-video-downloader',
    platformName: 'Pinterest',
    hostRegex: /(^|\.)(pinterest\.com|pin\.it)$/i,
    sampleUrl: 'https://www.pinterest.com/pin/1000000000000/',
    officialExportGuide: 'Original creators can export uploaded Video Pins from Pinterest Business Hub or Settings -> Privacy and Data -> Request your data.',
    supportedFormatsNote: 'Creator Pin asset download or authorized public-domain pin media.',
  },
  {
    id: 'snapchat-video-downloader',
    platformName: 'Snapchat',
    hostRegex: /(^|\.)snapchat\.com$/i,
    sampleUrl: 'https://www.snapchat.com/spotlight/W7_example',
    officialExportGuide: 'Export your own Memories and Spotlight posts safely via accounts.snapchat.com -> My Data.',
    supportedFormatsNote: 'Personal Snapchat My Data MP4/ZIP archive.',
  },
  {
    id: 'vimeo-video-downloader',
    platformName: 'Vimeo',
    hostRegex: /(^|\.)vimeo\.com$/i,
    sampleUrl: 'https://vimeo.com/76979871',
    officialExportGuide: 'Vimeo natively displays a Download button beneath videos whenever the creator enables public downloading; creators also manage files in Vimeo Library.',
    supportedFormatsNote: 'Creator-enabled Vimeo Download MP4 or direct authorized file links.',
  },
  {
    id: 'dailymotion-video-downloader',
    platformName: 'Dailymotion',
    hostRegex: /(^|\.)dailymotion\.com$/i,
    sampleUrl: 'https://www.dailymotion.com/video/x800000',
    officialExportGuide: 'Download your own uploads inside Dailymotion Studio -> Media -> Export original video.',
    supportedFormatsNote: 'Dailymotion Studio owner export or licensed direct media links.',
  },
  {
    id: 'twitch-clip-downloader',
    platformName: 'Twitch Clips',
    hostRegex: /(^|\.)(twitch\.tv|clips\.twitch\.tv)$/i,
    sampleUrl: 'https://clips.twitch.tv/ExampleClipSlug',
    officialExportGuide: 'Channel owners and clip creators can download clips directly from Twitch Creator Dashboard -> Content -> Clips -> Download.',
    supportedFormatsNote: 'Twitch Creator Dashboard MP4 clip export.',
  },
  {
    id: 'twitch-vod-downloader',
    platformName: 'Twitch VODs',
    hostRegex: /(^|\.)twitch\.tv$/i,
    sampleUrl: 'https://www.twitch.tv/videos/1900000000',
    officialExportGuide: 'Streamers can download full Past Broadcasts/Highlights inside Twitch Video Producer -> three-dot menu -> Download.',
    supportedFormatsNote: 'Streamer Video Producer full VOD MP4 export.',
  },
  {
    id: 'linkedin-video-downloader',
    platformName: 'LinkedIn',
    hostRegex: /(^|\.)linkedin\.com$/i,
    sampleUrl: 'https://www.linkedin.com/posts/creator_example-activity-7000000/',
    officialExportGuide: 'Request your own uploaded videos and media archive via LinkedIn Settings & Privacy -> Data privacy -> Get a copy of your data.',
    supportedFormatsNote: 'LinkedIn personal data archive or authorized CDN MP4.',
  },
  {
    id: 'tumblr-video-downloader',
    platformName: 'Tumblr',
    hostRegex: /(^|\.)tumblr\.com$/i,
    sampleUrl: 'https://www.tumblr.com/blog/view/example/70000000',
    officialExportGuide: 'Export your entire Tumblr blog media library in Account Settings -> Privacy -> Export blog.',
    supportedFormatsNote: 'Tumblr blog backup export or direct public-domain media links.',
  },
  {
    id: 'threads-video-downloader',
    platformName: 'Threads',
    hostRegex: /(^|\.)threads\.net$/i,
    sampleUrl: 'https://www.threads.net/@creator/post/C0000000000',
    officialExportGuide: 'Download your Threads posts and uploaded videos through Instagram Accounts Center -> Download Your Information -> Threads.',
    supportedFormatsNote: 'Account-owner Meta Threads archive export.',
  },
  {
    id: 'rumble-video-downloader',
    platformName: 'Rumble',
    hostRegex: /(^|\.)rumble\.com$/i,
    sampleUrl: 'https://rumble.com/v100000-example.html',
    officialExportGuide: 'Manage and download your original video uploads directly from your Rumble Creator Dashboard -> My Content.',
    supportedFormatsNote: 'Creator-owned Rumble My Content export or direct public file URL.',
  },
  {
    id: 'streamable-video-downloader',
    platformName: 'Streamable',
    hostRegex: /(^|\.)streamable\.com$/i,
    sampleUrl: 'https://streamable.com/example',
    officialExportGuide: 'Log into your Streamable dashboard to download original MP4 files for videos you uploaded, or inspect a direct authorized CDN MP4 URL below.',
    supportedFormatsNote: 'Owner dashboard MP4 or direct authorized MP4 link.',
  },
  {
    id: 'likee-video-downloader',
    platformName: 'Likee',
    hostRegex: /(^|\.)likee\.video$/i,
    sampleUrl: 'https://likee.video/@creator/video/700000000',
    officialExportGuide: 'Use Likee’s in-app Share -> Save button when enabled by the creator or save your own drafts directly on mobile.',
    supportedFormatsNote: 'In-app permitted creator save or personal device drafts.',
  },
  {
    id: 'moj-video-downloader',
    platformName: 'Moj',
    hostRegex: /(^|\.)mojapp\.in$/i,
    sampleUrl: 'https://mojapp.in/@creator/video/100000000',
    officialExportGuide: 'Use Moj’s built-in Save/Download action on creator-permitted posts or export your own original vertical clips before uploading.',
    supportedFormatsNote: 'Official in-app Save when creator downloads are enabled.',
  },
  {
    id: 'josh-video-downloader',
    platformName: 'Josh',
    hostRegex: /(^|\.)myjosh\.in$/i,
    sampleUrl: 'https://share.myjosh.in/video/example',
    officialExportGuide: 'Save your own Josh creations in-app if creator saving is enabled, and keep master MP4 copies backed up locally.',
    supportedFormatsNote: 'In-app permitted save or local creator master files.',
  },
  {
    id: 'sharechat-video-downloader',
    platformName: 'ShareChat',
    hostRegex: /(^|\.)sharechat\.com$/i,
    sampleUrl: 'https://sharechat.com/post/example',
    officialExportGuide: 'ShareChat provides an official Share / Download option directly on creator-permitted posts inside the mobile app.',
    supportedFormatsNote: 'Official in-app download on authorized public posts.',
  },
];

export function evaluatePlatformToolUrl(
  rawUrl: string,
  profileId: string,
  rightsConfirmed: boolean
): {
  allowedDirectDownload: boolean;
  platformName: string;
  statusLabel: string;
  explanation: string;
  officialGuide: string;
  cleanUrl?: string;
} {
  const profile = PLATFORM_DOWNLOAD_PROFILES.find((p) => p.id === profileId);
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      allowedDirectDownload: false,
      platformName: profile?.platformName || 'Media URL',
      statusLabel: 'Awaiting Public URL',
      explanation: `Paste a direct public-domain media file URL (.mp4/.webm) or ${profile?.platformName || 'platform'} link to check legal download options.`,
      officialGuide: profile?.officialExportGuide || 'Use official creator export tools or authorized direct media URLs.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      allowedDirectDownload: false,
      platformName: profile?.platformName || 'Invalid URL',
      statusLabel: 'Malformed URL',
      explanation: 'Enter a valid full URL beginning with https:// or http://.',
      officialGuide: profile?.officialExportGuide || 'Verify the URL includes https://.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      allowedDirectDownload: false,
      platformName: 'Blocked Scheme',
      statusLabel: 'Unsupported Protocol',
      explanation: 'Only public http:// and https:// URLs are permitted.',
      officialGuide: 'Local file:// and javascript: URIs are blocked.',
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
      platformName: 'Blocked Private Host',
      statusLabel: 'Security Blocked (SSRF Guard)',
      explanation: 'Private LAN, loopback, and cloud metadata IP addresses are strictly blocked.',
      officialGuide: 'Provide only public internet URLs.',
    };
  }

  const directMediaExt = /\.(mp4|webm|mov|m4v|mp3|wav|ogg|png|jpe?g|webp|avif|gif|svg|pdf)$/i.test(parsed.pathname.toLowerCase());
  const matchedKnown = PLATFORM_DOWNLOAD_PROFILES.find((p) => p.hostRegex.test(host));
  if (matchedKnown && !directMediaExt) {
    return {
      allowedDirectDownload: false,
      platformName: matchedKnown.platformName,
      statusLabel: `${matchedKnown.platformName} Webpage Link (No DRM/Login Bypass)`,
      explanation: `${matchedKnown.platformName} watch pages are protected by platform Terms of Service and authenticated media streams. WORLD CALCULATOR never scrapes protected pages or bypasses DRM/logins.`,
      officialGuide: matchedKnown.officialExportGuide,
      cleanUrl: parsed.toString(),
    };
  }

  if (!rightsConfirmed) {
    return {
      allowedDirectDownload: false,
      platformName: profile?.platformName || host,
      statusLabel: 'Rights Confirmation Required',
      explanation: 'Confirm you own the media, hold creator authorization, or that it is Public Domain / Creative Commons.',
      officialGuide: profile?.officialExportGuide || 'Check the authorization confirmation box to proceed.',
      cleanUrl: parsed.toString(),
    };
  }

  return {
    allowedDirectDownload: true,
    platformName: /wikimedia\.org|archive\.org|commondatastorage/i.test(host) ? 'Authorized Public Media' : host,
    statusLabel: 'Permitted Direct Inspection & Save Ready',
    explanation: 'Public non-DRM direct media URL passed SSRF and authorization checks. Inspect HTTP headers or download directly.',
    officialGuide: profile?.officialExportGuide || 'Retain author attribution where applicable.',
    cleanUrl: parsed.toString(),
  };
}
