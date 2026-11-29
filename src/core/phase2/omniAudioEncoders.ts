// Multi-format browser audio encoders for World Calculator Audio Studio
// Zero external APIs or paid services:
// - WAV: 16-bit PCM RIFF
// - MP3: Pure JS MPEG-1 Layer III via @breezystack/lamejs (LGPL-3.0)
// - FLAC: Pure TypeScript Xiph/RFC-9639 lossless VERBATIM frame stream
// - OGG Opus / WebM Opus / M4A AAC: Browser-native MediaRecorder when supported

import { Mp3Encoder } from '@breezystack/lamejs';
import { encodePcm16Wav } from './mediaAndDocHelpers';

export type AudioExportFormatId =
  | 'wav'
  | 'mp3-320'
  | 'mp3-192'
  | 'flac'
  | 'webm-opus'
  | 'ogg-opus'
  | 'm4a-aac';

export interface AudioFormatDescriptor {
  id: AudioExportFormatId;
  label: string;
  extension: string;
  mimeType: string;
  alwaysOfflineSupported: boolean;
}

export const AUDIO_EXPORT_FORMATS: AudioFormatDescriptor[] = [
  { id: 'wav', label: 'WAV (Lossless 16-bit PCM)', extension: 'wav', mimeType: 'audio/wav', alwaysOfflineSupported: true },
  { id: 'mp3-320', label: 'MP3 (320 kbps High Quality)', extension: 'mp3', mimeType: 'audio/mpeg', alwaysOfflineSupported: true },
  { id: 'mp3-192', label: 'MP3 (192 kbps Standard)', extension: 'mp3', mimeType: 'audio/mpeg', alwaysOfflineSupported: true },
  { id: 'flac', label: 'FLAC (Lossless Xiph Audio)', extension: 'flac', mimeType: 'audio/flac', alwaysOfflineSupported: true },
  { id: 'webm-opus', label: 'WebM Opus (Browser Native)', extension: 'webm', mimeType: 'audio/webm;codecs=opus', alwaysOfflineSupported: false },
  { id: 'ogg-opus', label: 'OGG Opus (Browser Codec)', extension: 'ogg', mimeType: 'audio/ogg;codecs=opus', alwaysOfflineSupported: false },
  { id: 'm4a-aac', label: 'M4A / AAC (Browser MP4 Muxer)', extension: 'm4a', mimeType: 'audio/mp4', alwaysOfflineSupported: false },
];

function floatToInt16(samples: Float32Array): Int16Array {
  const out = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    out[i] = s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff);
  }
  return out;
}

/**
 * Encodes stereo Float32Array buffers to real playable MPEG-1 Layer III (.mp3) bytes via @breezystack/lamejs.
 */
export function encodeMp3Lame(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  kbps: 128 | 192 | 320 = 320
): Uint8Array {
  const sr = Math.max(8000, Math.min(48000, Math.round(sampleRate)));
  const len = Math.min(left.length, right.length);
  const leftI16 = floatToInt16(left.subarray(0, len));
  const rightI16 = floatToInt16(right.subarray(0, len));

  const encoder = new Mp3Encoder(2, sr, kbps);
  const blockSize = 1152;
  const chunks: Uint8Array[] = [];

  for (let i = 0; i < len; i += blockSize) {
    const lSlice = leftI16.subarray(i, Math.min(len, i + blockSize));
    const rSlice = rightI16.subarray(i, Math.min(len, i + blockSize));
    const encoded = encoder.encodeBuffer(lSlice, rSlice);
    if (encoded.length > 0) chunks.push(encoded);
  }
  const flushed = encoder.flush();
  if (flushed.length > 0) chunks.push(flushed);

  const totalBytes = chunks.reduce((acc, c) => acc + c.length, 0);
  const result = new Uint8Array(totalBytes);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.length;
  }
  return result;
}

// CRC-8 (polynomial 0x07) & CRC-16 (polynomial 0x8005) tables for standard FLAC frames
const CRC8_TABLE = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let b = 0; b < 8; b++) {
      c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff;
    }
    t[i] = c;
  }
  return t;
})();

const CRC16_TABLE = (() => {
  const t = new Uint16Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i << 8;
    for (let b = 0; b < 8; b++) {
      c = c & 0x8000 ? ((c << 1) ^ 0x8005) & 0xffff : (c << 1) & 0xffff;
    }
    t[i] = c;
  }
  return t;
})();

function crc8(bytes: Uint8Array): number {
  let c = 0;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC8_TABLE[(c ^ bytes[i]) & 0xff];
  }
  return c;
}

function crc16(bytes: Uint8Array): number {
  let c = 0;
  for (let i = 0; i < bytes.length; i++) {
    c = ((c << 8) ^ CRC16_TABLE[((c >>> 8) ^ bytes[i]) & 0xff]) & 0xffff;
  }
  return c;
}

function encodeUtf8Uint(val: number): number[] {
  if (val < 0x80) return [val];
  if (val < 0x800) return [0xc0 | (val >> 6), 0x80 | (val & 0x3f)];
  if (val < 0x10000) return [0xe0 | (val >> 12), 0x80 | ((val >> 6) & 0x3f), 0x80 | (val & 0x3f)];
  if (val < 0x200000) {
    return [
      0xf0 | (val >> 18),
      0x80 | ((val >> 12) & 0x3f),
      0x80 | ((val >> 6) & 0x3f),
      0x80 | (val & 0x3f),
    ];
  }
  return [
    0xf8 | (val >> 24),
    0x80 | ((val >> 18) & 0x3f),
    0x80 | ((val >> 12) & 0x3f),
    0x80 | ((val >> 6) & 0x3f),
    0x80 | (val & 0x3f),
  ];
}

class BitWriter {
  private buf: number[] = [];
  private curr = 0;
  private bitPos = 0;

  writeBits(value: number, bits: number) {
    for (let i = bits - 1; i >= 0; i--) {
      const bit = (value >>> i) & 1;
      this.curr = (this.curr << 1) | bit;
      this.bitPos++;
      if (this.bitPos === 8) {
        this.buf.push(this.curr & 0xff);
        this.curr = 0;
        this.bitPos = 0;
      }
    }
  }

  writeSigned16(val: number) {
    const clamped = Math.max(-32768, Math.min(32767, Math.round(val)));
    this.writeBits(clamped & 0xffff, 16);
  }

  alignToByte() {
    if (this.bitPos > 0) {
      this.curr <<= 8 - this.bitPos;
      this.buf.push(this.curr & 0xff);
      this.curr = 0;
      this.bitPos = 0;
    }
  }

  toUint8Array(): Uint8Array {
    this.alignToByte();
    return new Uint8Array(this.buf);
  }
}

/**
 * Pure TypeScript Xiph/RFC-9639 lossless native FLAC encoder using VERBATIM 16-bit frames.
 * Produces valid playable .flac files decodable natively in Chrome, Firefox, VLC, and FFmpeg.
 */
export function encodePcm16Flac(channels: Float32Array[], sampleRate: number): Uint8Array {
  const numChannels = Math.min(2, Math.max(1, channels.length));
  const totalSamples = channels[0]?.length ?? 0;
  const sr = Math.max(8000, Math.min(96000, Math.round(sampleRate)));
  const blockSize = 4096;

  // Map standard sample rate code or custom 20-bit fallback in frame header
  const srCodeMap: Record<number, number> = {
    88200: 1,
    176400: 2,
    192000: 3,
    8000: 4,
    16000: 5,
    22050: 6,
    24000: 7,
    32000: 8,
    44100: 9,
    48000: 10,
    96000: 11,
  };
  const srCode = srCodeMap[sr] ?? 0;

  const chunks: Uint8Array[] = [];

  // 1. Magic "fLaC" + Metadata Block Header (last block=1, type=0 STREAMINFO, len=34)
  const header = new Uint8Array(4 + 4 + 34);
  header[0] = 0x66; // f
  header[1] = 0x4c; // L
  header[2] = 0x61; // a
  header[3] = 0x43; // C
  header[4] = 0x80; // Last-metadata-block flag (1) + type 0 (STREAMINFO)
  header[5] = 0;
  header[6] = 0;
  header[7] = 34;

  // STREAMINFO (34 bytes starting at offset 8)
  const si = 8;
  // min blocksize = 4096 (16-bit), max blocksize = 4096 (16-bit)
  header[si + 0] = (blockSize >> 8) & 0xff;
  header[si + 1] = blockSize & 0xff;
  header[si + 2] = (blockSize >> 8) & 0xff;
  header[si + 3] = blockSize & 0xff;
  // min/max frame size = 0 (unknown, 24-bit each -> 6 bytes zero)
  // Sample rate (20 bits), channels-1 (3 bits), bps-1 (5 bits), totalSamples (36 bits)
  const bpsMinus1 = 15; // 16-bit PCM
  const chMinus1 = numChannels - 1;
  header[si + 10] = (sr >> 12) & 0xff;
  header[si + 11] = (sr >> 4) & 0xff;
  header[si + 12] = ((sr & 0x0f) << 4) | ((chMinus1 & 0x07) << 1) | ((bpsMinus1 >> 4) & 0x01);
  header[si + 13] = ((bpsMinus1 & 0x0f) << 4) | (Math.floor(totalSamples / 0x100000000) & 0x0f);
  const totLow = totalSamples >>> 0;
  header[si + 14] = (totLow >>> 24) & 0xff;
  header[si + 15] = (totLow >>> 16) & 0xff;
  header[si + 16] = (totLow >>> 8) & 0xff;
  header[si + 17] = totLow & 0xff;
  // MD5 signature bytes [si+18 .. si+33] left as 0 (allowed per FLAC spec when unset)

  chunks.push(header);

  // 2. Encode Audio Frames (VERBATIM lossless PCM subframes)
  const int16Channels = Array.from({ length: numChannels }, (_, c) => floatToInt16(channels[c]));
  let frameIndex = 0;

  for (let samplePos = 0; samplePos < totalSamples; samplePos += blockSize) {
    const n = Math.min(blockSize, totalSamples - samplePos);
    const frameWriter = new BitWriter();

    // Frame header sync code (14 bits: 0x3ffe) + reserved (1 bit: 0) + blocking strategy (1 bit: 1 variable or 0 fixed -> use 1 if last short block differs? Actually fixed 0 allows short final block in FLAC!)
    frameWriter.writeBits(0x3ffe, 14);
    frameWriter.writeBits(0, 1); // reserved
    frameWriter.writeBits(0, 1); // fixed blocksize strategy

    // Block size code
    const bsCode = n === 4096 ? 12 : 7; // 7 => read 16-bit (blocksize - 1) at end of frame header
    frameWriter.writeBits(bsCode, 4);

    // Sample rate code (0 => read from STREAMINFO)
    frameWriter.writeBits(srCode, 4);

    // Channel assignment (0 = mono, 1 = stereo L/R)
    frameWriter.writeBits(numChannels === 2 ? 1 : 0, 4);

    // Sample size (4 => 16 bps)
    frameWriter.writeBits(4, 3);
    frameWriter.writeBits(0, 1); // reserved zero

    // UTF-8 coded frame number
    const utf8Bytes = encodeUtf8Uint(frameIndex);
    for (const b of utf8Bytes) frameWriter.writeBits(b, 8);

    // Extra blocksize if bsCode == 7
    if (bsCode === 7) {
      frameWriter.writeBits(n - 1, 16);
    }

    // CRC-8 over frame header bytes so far
    const hdrBytes = frameWriter.toUint8Array();
    const hCrc = crc8(hdrBytes);
    frameWriter.writeBits(hCrc, 8);

    // Subframes (1 per channel)
    for (let ch = 0; ch < numChannels; ch++) {
      // Subframe header: 1-bit pad(0) + 6-bit type(000001 = VERBATIM) + 1-bit wasted-bits(0)
      frameWriter.writeBits(0x02, 8); // 0b0_000001_0
      const chArr = int16Channels[ch];
      for (let i = 0; i < n; i++) {
        frameWriter.writeSigned16(chArr[samplePos + i]);
      }
    }

    frameWriter.alignToByte();
    const preFooter = frameWriter.toUint8Array();
    const fCrc = crc16(preFooter);

    const fullFrame = new Uint8Array(preFooter.length + 2);
    fullFrame.set(preFooter, 0);
    fullFrame[preFooter.length] = (fCrc >>> 8) & 0xff;
    fullFrame[preFooter.length + 1] = fCrc & 0xff;
    chunks.push(fullFrame);

    frameIndex++;
  }

  const totalLen = chunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(totalLen);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

export function isLiveCodecSupported(mimeType: string): boolean {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') return false;
  if (mimeType === 'audio/mp4') {
    return (
      MediaRecorder.isTypeSupported('audio/mp4;codecs=mp4a.40.2') ||
      MediaRecorder.isTypeSupported('audio/mp4')
    );
  }
  return MediaRecorder.isTypeSupported(mimeType);
}

/**
 * Encodes stereo PCM buffers via MediaRecorder + AudioContext when the browser supports OGG Opus, WebM Opus, or MP4 AAC.
 */
export async function encodeViaMediaRecorder(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  preferredMime: string
): Promise<Blob> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const mime =
    preferredMime === 'audio/mp4' && MediaRecorder.isTypeSupported('audio/mp4;codecs=mp4a.40.2')
      ? 'audio/mp4;codecs=mp4a.40.2'
      : preferredMime;

  if (!MediaRecorder.isTypeSupported(mime)) {
    throw new Error(`This browser engine does not support native ${preferredMime} encoding.`);
  }

  const ctx = new AudioCtx({ sampleRate });
  try {
    const audioBuf = ctx.createBuffer(2, Math.min(left.length, right.length), sampleRate);
    audioBuf.copyToChannel(new Float32Array(left), 0);
    audioBuf.copyToChannel(new Float32Array(right), 1);

    const dest = ctx.createMediaStreamDestination();
    const src = ctx.createBufferSource();
    src.buffer = audioBuf;
    src.connect(dest);

    const recorder = new MediaRecorder(dest.stream, { mimeType: mime, audioBitsPerSecond: 192000 });
    const chunks: BlobPart[] = [];
    const done = new Promise<Blob>((resolve, reject) => {
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onerror = () => reject(new Error('MediaRecorder encoding failed.'));
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    });

    recorder.start(100);
    src.start();
    src.onended = () => {
      if (recorder.state !== 'inactive') {
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 80);
      }
    };
    return await done;
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * Unified export dispatcher for WAV, MP3 (192/320), FLAC, WebM Opus, OGG Opus, and M4A/AAC.
 */
export async function encodeAudioMasterBlob(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  formatId: AudioExportFormatId
): Promise<{ blob: Blob; descriptor: AudioFormatDescriptor }> {
  const descriptor =
    AUDIO_EXPORT_FORMATS.find((f) => f.id === formatId) ?? AUDIO_EXPORT_FORMATS[0];

  if (formatId === 'wav') {
    const wavBytes = encodePcm16Wav([left, right], sampleRate);
    return {
      blob: new Blob([wavBytes as BlobPart], { type: 'audio/wav' }),
      descriptor,
    };
  }
  if (formatId === 'mp3-320' || formatId === 'mp3-192') {
    const kbps = formatId === 'mp3-320' ? 320 : 192;
    const mp3Bytes = encodeMp3Lame(left, right, sampleRate, kbps);
    return {
      blob: new Blob([mp3Bytes as BlobPart], { type: 'audio/mpeg' }),
      descriptor,
    };
  }
  if (formatId === 'flac') {
    const flacBytes = encodePcm16Flac([left, right], sampleRate);
    return {
      blob: new Blob([flacBytes as BlobPart], { type: 'audio/flac' }),
      descriptor,
    };
  }

  const blob = await encodeViaMediaRecorder(left, right, sampleRate, descriptor.mimeType);
  return { blob, descriptor };
}
