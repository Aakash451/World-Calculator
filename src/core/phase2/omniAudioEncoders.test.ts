import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUDIO_EXPORT_FORMATS,
  encodeMp3Lame,
  encodePcm16Flac,
} from './omniAudioEncoders';

function makeSine(hz: number, sec: number, sr = 44100): Float32Array {
  const n = Math.round(sec * sr);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = 0.5 * Math.sin((2 * Math.PI * hz * i) / sr);
  }
  return out;
}

test('encodeMp3Lame produces valid non-empty MPEG Layer III sync bytes', () => {
  const l = makeSine(440, 0.4, 44100);
  const r = makeSine(554.37, 0.4, 44100);
  const mp3 = encodeMp3Lame(l, r, 44100, 192);
  assert.ok(mp3.length > 2000, `Expected real MP3 frames, got ${mp3.length} bytes`);
  // Standard MPEG-1 Layer III frame header sync word 0xFF 0xFB (or 0xFA / 0xF3 / 0xF2)
  assert.equal(mp3[0], 0xff);
  assert.ok((mp3[1] & 0xe0) === 0xe0, 'Expected MPEG frame sync bits');
});

test('encodePcm16Flac writes valid fLaC magic, STREAMINFO block, and VERBATIM frames', () => {
  const l = makeSine(330, 0.25, 44100);
  const r = makeSine(330, 0.25, 44100);
  const flac = encodePcm16Flac([l, r], 44100);
  // Magic header "fLaC"
  assert.equal(String.fromCharCode(flac[0], flac[1], flac[2], flac[3]), 'fLaC');
  // Last metadata block flag (0x80) + STREAMINFO length 34
  assert.equal(flac[4], 0x80);
  assert.equal(flac[7], 34);
  // First audio frame sync (0xFF 0xF8 at offset 42)
  assert.equal(flac[42], 0xff);
  assert.equal(flac[43], 0xf8);
  // Exact 16-bit lossless PCM payload > 44KB for 0.25s stereo 44.1kHz
  assert.ok(flac.length > 44000, `Expected full lossless FLAC stream, got ${flac.length} bytes`);
});

test('AUDIO_EXPORT_FORMATS covers WAV, MP3, FLAC, WebM Opus, OGG, and M4A/AAC', () => {
  const ids = AUDIO_EXPORT_FORMATS.map((f) => f.id);
  assert.ok(ids.includes('wav'));
  assert.ok(ids.includes('mp3-320'));
  assert.ok(ids.includes('mp3-192'));
  assert.ok(ids.includes('flac'));
  assert.ok(ids.includes('ogg-opus'));
  assert.ok(ids.includes('m4a-aac'));
});
