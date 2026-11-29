import { describe, it, expect } from 'vitest';
import { getAllTools, getToolById } from '../src/core/registry';
import { classifyToolKind } from '../src/core/discovery/toolDiscovery';
import {
  PLATFORM_DOWNLOAD_PROFILES,
  buildFixedDurationClips,
  buildUncompressedZip,
  computeCrc32Bytes,
  detectAudioEnergyPeaks,
  detectSilenceSplitRanges,
  encodeMjpegAvi,
  evaluatePlatformToolUrl,
  formatAndOffsetTimestamps,
  formatVideoTranscript,
  getActiveSubtitleText,
  parseChapterTimestamps,
  parseSubtitleCues,
  validateClipRanges,
} from '../src/core/phase2/videoPart1Helpers';
import { buildVideoPart1Tools } from '../src/core/phase2/domainVideoPart1Tools';

describe('World Calculator Part 1 — 100 Video Tools, Long-Video Clipper, DSP, Containers & Compliance', () => {
  it('adds 82 unique non-duplicate video utilities with zero calculators added', () => {
    const { tools, hiEntries } = buildVideoPart1Tools();
    expect(tools.length).toBe(82);

    for (const tool of tools) {
      expect(classifyToolKind(tool)).toBe('utility');
      expect(hiEntries[tool.id]?.name.length).toBeGreaterThan(2);
      expect(hiEntries[tool.id]?.shortDescription.length).toBeGreaterThan(5);

      const defRes = tool.calculate(
        Object.fromEntries(tool.inputs.map((inp) => [inp.name, inp.defaultValue]))
      );
      expect(defRes.primary.value).toBeTruthy();
      expect(JSON.stringify(defRes)).not.toContain('NaN');
    }

    const all = getAllTools();
    expect(all.length).toBeGreaterThanOrEqual(1249);
    const ids = new Set(all.map((t) => t.id));
    const slugs = new Set(all.map((t) => t.slug));
    expect(ids.size).toBe(all.length);
    expect(slugs.size).toBe(all.length);

    // Key flagship Part 1 video tools must resolve in registry
    for (const id of [
      'long-video-to-short-clips',
      'youtube-shorts-clip-maker',
      'instagram-reels-clip-maker',
      'tiktok-clip-maker',
      'video-to-avi-converter',
      'video-subtitle-burn-in-editor',
      'video-transcript-formatter',
      'video-timestamp-formatter',
      'online-screen-recorder',
      'webcam-video-recorder',
    ]) {
      expect(getToolById(id), `Missing ${id}`).toBeDefined();
    }
  });

  it('builds valid PKZIP STORE archives with IEEE CRC-32 checksums for multi-clip ZIP downloads', () => {
    const payloadA = new TextEncoder().encode('clip-one-binary-sample');
    const payloadB = new TextEncoder().encode('clip-two-binary-sample-2');
    const zip = buildUncompressedZip([
      { name: 'clip-01.webm', data: payloadA },
      { name: 'clip-02.webm', data: payloadB },
    ]);

    // Local File Header signature PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);

    // EOCD signature PK\x05\x06 at end - 22
    const eocdOffset = zip.length - 22;
    const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(dv.getUint32(eocdOffset, true)).toBe(0x06054b50);
    expect(dv.getUint16(eocdOffset + 8, true)).toBe(2);
    expect(dv.getUint32(14, true)).toBe(computeCrc32Bytes(payloadA));
  });

  it('plans fixed duration clips, validates bounds, and parses chapter timestamps accurately', () => {
    const fixed = buildFixedDurationClips(75, 30, 'Reel');
    expect(fixed.length).toBe(3);
    expect(fixed[0].startSec).toBe(0);
    expect(fixed[0].endSec).toBe(30);
    expect(fixed[2].startSec).toBe(60);
    expect(fixed[2].endSec).toBe(75);

    const invalid = validateClipRanges([{ id: 'x', title: 'Bad', startSec: 10, endSec: 5 }], 60);
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBe(1);

    const chapters = parseChapterTimestamps('00:00 Hook\n00:20 Deep Dive\n01:05 Recap', 90);
    expect(chapters.errors).toEqual([]);
    expect(chapters.clips.length).toBe(3);
    expect(chapters.clips[1].title).toBe('Deep Dive');
    expect(chapters.clips[1].endSec).toBe(65);
  });

  it('detects audio RMS energy peaks and silence speech boundaries deterministically', () => {
    const sr = 8000;
    const pcm = new Float32Array(sr * 12); // 12 seconds
    // Burst at 2s..4s (quiet 0..2s) and 7s..9s (quiet 4..7s, 9..12s)
    for (let i = sr * 2; i < sr * 4; i++) pcm[i] = 0.8 * Math.sin(i * 0.2);
    for (let i = sr * 7; i < sr * 9; i++) pcm[i] = 0.4 * Math.sin(i * 0.2);

    const peaks = detectAudioEnergyPeaks(pcm, sr, 3, 2);
    expect(peaks.length).toBe(2);
    expect(peaks[0].scoreDb).toBeDefined();

    const splits = detectSilenceSplitRanges(pcm, sr, 0.8, 0.02);
    expect(splits.length).toBeGreaterThanOrEqual(2);
  });

  it('parses SRT/VTT subtitles, muxes binary RIFF MJPEG .AVI, and formats transcripts & timestamps', () => {
    const cues = parseSubtitleCues('1\n00:00:01,000 --> 00:00:03,500\nFirst caption\n\n2\n00:00:05,000 --> 00:00:07,000\nSecond');
    expect(cues.length).toBe(2);
    expect(getActiveSubtitleText(cues, 2.0)).toBe('First caption');
    expect(getActiveSubtitleText(cues, 4.0)).toBe('');

    const avi = encodeMjpegAvi([new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], 320, 240, 12);
    expect(String.fromCharCode(avi[0], avi[1], avi[2], avi[3])).toBe('RIFF');
    expect(String.fromCharCode(avi[8], avi[9], avi[10], avi[11])).toBe('AVI ');

    const tr = formatVideoTranscript('00:00 Hello world\n00:03 Hello world\n00:06 Next line', 'bullets', true);
    expect(tr.lineCount).toBe(2);
    expect(tr.output).toContain('- Hello world\n- Next line');

    const ch = formatAndOffsetTimestamps('00:00 Intro\n01:00 Demo', 15, 'youtube');
    expect(ch.chapterCount).toBe(2);
    expect(ch.output).toContain('00:15 Intro\n01:15 Demo');
  });

  it('enforces SSRF guards and zero DRM/login bypass across all 25 platform downloader helpers', () => {
    expect(PLATFORM_DOWNLOAD_PROFILES.length).toBe(25);

    const ssrf = evaluatePlatformToolUrl('http://127.0.0.1:8080/secret.mp4', 'youtube-video-downloader', true);
    expect(ssrf.allowedDirectDownload).toBe(false);
    expect(ssrf.statusLabel).toContain('SSRF Guard');

    const ytPage = evaluatePlatformToolUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube-video-downloader', true);
    expect(ytPage.allowedDirectDownload).toBe(false);
    expect(ytPage.officialGuide).toContain('YouTube Studio');

    const directCc = evaluatePlatformToolUrl(
      'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm',
      'vimeo-video-downloader',
      true
    );
    expect(directCc.allowedDirectDownload).toBe(true);
  });
});
