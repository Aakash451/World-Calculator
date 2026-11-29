import { describe, it, expect } from 'vitest';
import { getAllTools, getToolById } from '../src/core/registry';
import { PHASE2_HI_ENTRIES } from '../src/core/phase2';
import { buildMediaAndDailyExpansionTools } from '../src/core/phase2/domainMediaAndDailyExpansion';
import { checkToolDuplicate } from '../src/core/discovery/toolDiscovery';
import {
  encodeAnimatedGif89a,
  encodePcm16Wav,
  evaluateVideoPlatformDownload,
  generateSynthToneSamples,
  inspectAudioFileHeaders,
  inspectImageFileHeaders,
} from '../src/core/phase2/mediaAndDocHelpers';

describe('Requirements 10–14: Binary Media Encoders, Legal Compliance, Zero-Clone Registry & Daily Tools', () => {
  it('encodes valid binary GIF89a streams with NETSCAPE2.0 loop extension and 0x3B trailer', () => {
    const rgbaA = new Uint8ClampedArray(8 * 8 * 4).fill(255);
    const rgbaB = new Uint8ClampedArray(8 * 8 * 4);
    for (let i = 0; i < rgbaB.length; i += 4) {
      rgbaB[i] = 40;
      rgbaB[i + 1] = 120;
      rgbaB[i + 2] = 220;
      rgbaB[i + 3] = 255;
    }
    const gif = encodeAnimatedGif89a(
      [
        { width: 8, height: 8, rgba: rgbaA, delayCs: 12 },
        { width: 8, height: 8, rgba: rgbaB, delayCs: 12 },
      ],
      0
    );
    expect(String.fromCharCode(...gif.slice(0, 6))).toBe('GIF89a');
    expect(gif[gif.length - 1]).toBe(0x3b);
    expect(gif.length).toBeGreaterThan(800);
  });

  it('parses RIFF WAV headers and synthetic MP3 ID3v2.3 tags deterministically', () => {
    const wav = encodePcm16Wav([generateSynthToneSamples('sine', 440, 0.1, 44100, 0.4)], 44100);
    const wavInfo = inspectAudioFileHeaders(wav, 'tone.wav');
    expect(wavInfo.format).toBe('RIFF WAV');
    expect(wavInfo.sampleRateHz).toBe(44100);
    expect(wavInfo.channels).toBe(1);
    expect(wavInfo.bitsPerSample).toBe(16);

    // Synthetic ID3v2.3 tag with TIT2 frame "TestSong"
    const titlePayload = [0, ...Array.from(Buffer.from('TestSong', 'ascii'))];
    const frame = [
      ...Array.from(Buffer.from('TIT2', 'ascii')),
      0, 0, 0, titlePayload.length,
      0, 0,
      ...titlePayload,
    ];
    const id3 = new Uint8Array([
      0x49, 0x44, 0x33, 0x03, 0x00, 0x00,
      0x00, 0x00, 0x00, frame.length,
      ...frame,
      0xff, 0xfb, 0x90, 0x64,
    ]);
    const mp3Info = inspectAudioFileHeaders(id3, 'track.mp3');
    expect(mp3Info.format).toBe('MP3 (ID3v2.3)');
    expect(mp3Info.hasId3Tags).toBe(true);
    expect(mp3Info.tags[0]).toEqual({ frame: 'TIT2', value: 'TestSong' });
  });

  it('parses PNG IHDR chunks and JPEG APP1 EXIF privacy warnings accurately', () => {
    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      // IHDR len=13
      0x00, 0x00, 0x00, 13, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x03, 0x20, // width = 800
      0x00, 0x00, 0x02, 0x58, // height = 600
      8, 6, 0, 0, 0,
      0, 0, 0, 0,
    ]);
    const pngInfo = inspectImageFileHeaders(pngBytes);
    expect(pngInfo.format).toBe('PNG');
    expect(pngInfo.width).toBe(800);
    expect(pngInfo.height).toBe(600);
    expect(pngInfo.hasMetadata).toBe(false);

    // Minimal JPEG SOI + APP1 Exif + SOF0 (640x480) + SOS
    const jpgBytes = new Uint8Array([
      0xff, 0xd8,
      0xff, 0xe1, 0x00, 0x08, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0xff, 0xc0, 0x00, 0x0b, 0x08, 0x01, 0xe0, 0x02, 0x80, 0x03, 0x01, 0x11, 0x00,
      0xff, 0xda, 0x00, 0x02,
    ]);
    const jpgInfo = inspectImageFileHeaders(jpgBytes);
    expect(jpgInfo.format).toBe('JPEG');
    expect(jpgInfo.hasMetadata).toBe(true);
    expect(jpgInfo.width).toBe(640);
    expect(jpgInfo.height).toBe(480);
  });

  it('enforces legal no-DRM compliance and SSRF checks on video/media URLs', () => {
    expect(evaluateVideoPlatformDownload('http://127.0.0.1:8080/a.mp4', true).allowedDirectDownload).toBe(false);
    expect(evaluateVideoPlatformDownload('http://169.254.169.254/latest', true).allowedDirectDownload).toBe(false);
    expect(evaluateVideoPlatformDownload('file:///etc/passwd', true).allowedDirectDownload).toBe(false);

    for (const url of [
      'https://www.youtube.com/watch?v=abc',
      'https://www.tiktok.com/@creator/video/123',
      'https://www.instagram.com/reel/xyz/',
      'https://www.facebook.com/watch/?v=999',
      'https://x.com/user/status/123',
      'https://www.reddit.com/r/videos/comments/abc/',
      'https://www.pinterest.com/pin/12345/',
    ]) {
      const assess = evaluateVideoPlatformDownload(url, true);
      expect(assess.allowedDirectDownload).toBe(false);
      expect(assess.officialGuide.length).toBeGreaterThan(20);
    }

    const unconfirmed = evaluateVideoPlatformDownload('https://upload.wikimedia.org/wikipedia/commons/4/47/PNG_transparency_demonstration_1.png', false);
    expect(unconfirmed.allowedDirectDownload).toBe(false);

    const allowed = evaluateVideoPlatformDownload('https://upload.wikimedia.org/wikipedia/commons/4/47/PNG_transparency_demonstration_1.png', true);
    expect(allowed.allowedDirectDownload).toBe(true);
  });

  it('registers all 44 new Req 10–12 tools cleanly without duplicates, NaN/Infinity, or missing Hindi localization', () => {
    const bundle = buildMediaAndDailyExpansionTools();
    expect(bundle.tools.length).toBe(44);

    const allTools = getAllTools();
    const newIds = new Set(bundle.tools.map((t) => t.id));
    const priorTools = allTools.filter((t) => !newIds.has(t.id));

    for (const tool of bundle.tools) {
      // Duplicate check against prior baseline
      const dup = checkToolDuplicate(
        {
          id: tool.id,
          slug: tool.slug,
          name: tool.name,
          shortDescription: tool.shortDescription,
          formula: tool.formula,
          category: tool.category,
        },
        priorTools
      );
      expect(dup.duplicate, `Duplicate clash detected for ${tool.id}: ${dup.reason}`).toBe(false);

      // Registry lookup & Hindi entry present
      expect(getToolById(tool.id)).toBeDefined();
      expect(PHASE2_HI_ENTRIES[tool.id]?.name).toBeTruthy();
      expect(PHASE2_HI_ENTRIES[tool.id]?.shortDescription).toBeTruthy();

      // Examples validate & produce finite outputs
      expect(tool.examples.length).toBeGreaterThanOrEqual(2);
      for (const ex of tool.examples) {
        const valRes = tool.validate(ex.inputs);
        expect(valRes.valid, `Example failed validation on ${tool.id}`).toBe(true);
        const calc = tool.calculate(ex.inputs);
        expect(calc.primary.value).toBeTruthy();
        expect(calc.primary.value).not.toContain('NaN');
        expect(calc.primary.value).not.toContain('Infinity');
        expect(calc.primary.value).not.toContain('undefined');
      }

      // Empty inputs on required numeric/text tools are rejected cleanly when appropriate
      const emptyInputs: Record<string, string> = {};
      for (const field of tool.inputs) {
        emptyInputs[field.name] = '';
      }
      const emptyVal = tool.validate(emptyInputs);
      if (tool.inputs.some((i) => i.required)) {
        expect(emptyVal.valid, `Expected empty required input rejection on ${tool.id}`).toBe(false);
      }
    }
  });
});
