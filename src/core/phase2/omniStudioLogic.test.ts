import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAuthorizedProxyUrl,
  classifyOmniVideoUrl,
  formatByteSize,
  OMNI_VIDEO_PROFILES,
  suggestDownloadFilename,
} from './omniVideoEngine';
import {
  applyMidSideVocalProcess,
  applyNoiseGateAndNormalize,
  applySpatialTrajectoryStereo,
  computeEqualPowerSpatialPan,
  computeEqualSplitRanges,
  generateImpulseResponseArrays,
} from './omniAudioDsp';
import {
  adjustColorBrightnessContrast,
  applySharpenEnhanceKernel,
  clampCropRect,
  compositeOntoSolidColor,
  computeTargetDimensions,
  parseHexColor,
  removeBackgroundByChroma,
} from './omniImageHelpers';

test('omniVideoEngine: enforces compliance rules, blocks private IPs, and allows direct public streams', () => {
  assert.equal(OMNI_VIDEO_PROFILES.length, 10);

  const empty = classifyOmniVideoUrl('', true);
  assert.equal(empty.classification, 'invalid-or-private');
  assert.equal(empty.canAttemptStreamInspect, false);

  const loopback = classifyOmniVideoUrl('http://127.0.0.1:8080/video.mp4', true);
  assert.equal(loopback.classification, 'invalid-or-private');
  assert.equal(loopback.canAttemptStreamInspect, false);

  const metadataIp = classifyOmniVideoUrl('http://169.254.169.254/latest/meta-data', true);
  assert.equal(metadataIp.classification, 'invalid-or-private');

  const ytPage = classifyOmniVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ', true);
  assert.equal(ytPage.classification, 'protected-platform');
  assert.equal(ytPage.canAttemptStreamInspect, false);
  assert.match(ytPage.message, /DRM|protected|official/i);

  const noRights = classifyOmniVideoUrl('https://example.com/public.mp4', false);
  assert.equal(noRights.classification, 'direct-media');
  assert.equal(noRights.canAttemptStreamInspect, false);

  const authorized = classifyOmniVideoUrl('https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4', true);
  assert.equal(authorized.classification, 'direct-media');
  assert.equal(authorized.canAttemptStreamInspect, true);
  assert.equal(authorized.detectedExtension, 'mp4');
  assert.equal(
    buildAuthorizedProxyUrl(authorized.cleanUrl!),
    '/api/media/proxy-download?url=https%3A%2F%2Fcommondatastorage.googleapis.com%2Fgtv-videos-bucket%2Fsample%2FForBiggerBlazes.mp4'
  );
  assert.equal(suggestDownloadFilename(authorized.cleanUrl!, 'mp4', '720p'), 'ForBiggerBlazes-720p.mp4');
  assert.equal(formatByteSize(1536), '1.5 KB');
});

test('omniAudioDsp: spatial equal-power pan, vocal Mid/Side cancellation, reverb IR, and normalization work deterministically', () => {
  const leftPan = computeEqualPowerSpatialPan(-90, 1);
  assert.ok(leftPan.leftGain > 0.95 && leftPan.rightGain < 0.05);

  const rightPan = computeEqualPowerSpatialPan(90, 1);
  assert.ok(rightPan.rightGain > 0.95 && rightPan.leftGain < 0.05);

  const ir = generateImpulseResponseArrays(44100, 0.5, 2.5, 0.25);
  assert.equal(ir.left.length, 22050);
  assert.ok(Math.abs(ir.left[0]) > Math.abs(ir.left[ir.left.length - 1]));

  // Identical L=R mono-center high-frequency signal should cancel strongly in remove-vocals mode
  const sr = 44100;
  const n = 2048;
  const monoCenter = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    monoCenter[i] = 0.6 * Math.sin((2 * Math.PI * 1200 * i) / sr);
  }
  const vocalRemoved = applyMidSideVocalProcess(monoCenter, monoCenter, sr, 'remove-vocals', 1.0, 120);
  let rmsCenterOut = 0;
  for (let i = 512; i < n; i++) rmsCenterOut += vocalRemoved.leftOut[i] ** 2;
  rmsCenterOut = Math.sqrt(rmsCenterOut / (n - 512));
  assert.ok(rmsCenterOut < 0.12, `Expected center 1.2kHz vocal attenuated, got RMS=${rmsCenterOut}`);

  // 8D & 120D-simulated trajectory produces valid bounded stereo samples
  const spatial = applySpatialTrajectoryStereo(monoCenter, monoCenter, sr, '120d-simulated', 6);
  assert.equal(spatial.leftOut.length, n);
  for (let i = 0; i < n; i++) {
    assert.ok(Math.abs(spatial.leftOut[i]) <= 1 && Math.abs(spatial.rightOut[i]) <= 1);
  }

  // Noise gate + peak normalize keeps samples bounded <= 0.94
  const hot = new Float32Array([0.001, 2.0, -2.0, 0.5]);
  const normed = applyNoiseGateAndNormalize(hot, 0.02, 0.94, 1.0);
  assert.ok(Math.max(...Array.from(normed).map(Math.abs)) <= 0.941);

  const splits = computeEqualSplitRanges(90, 3);
  assert.equal(splits.length, 3);
  assert.deepEqual(splits[0], { part: 1, startSec: 0, endSec: 30 });
  assert.deepEqual(splits[2], { part: 3, startSec: 60, endSec: 90 });
});

test('omniImageHelpers: chroma background removal, compositing, clamping, resizing, and sharpen enhance', () => {
  // 2x2 RGBA buffer: pixel 0 is green-screen (0,255,0), pixel 1 is red subject (240,20,20)
  const buf = new Uint8ClampedArray([
    0, 255, 0, 255,
    240, 20, 20, 255,
    0, 250, 5, 255,
    20, 40, 230, 255,
  ]);
  const keyed = removeBackgroundByChroma(buf, { r: 0, g: 255, b: 0 }, 40, 15);
  assert.equal(keyed[3], 0, 'Pure green background pixel should become transparent');
  assert.equal(keyed[7], 255, 'Red foreground pixel must remain opaque');

  const blueBg = parseHexColor('#102030');
  const comp = compositeOntoSolidColor(keyed, blueBg);
  assert.equal(comp[0], 0x10);
  assert.equal(comp[1], 0x20);
  assert.equal(comp[2], 0x30);
  assert.equal(comp[3], 255);
  assert.equal(comp[4], 240);

  const clamped = clampCropRect({ x: -10, y: 15, width: 500, height: 100 }, 120, 80);
  assert.deepEqual(clamped, { x: 0, y: 15, width: 120, height: 65 });

  const scaled = computeTargetDimensions(1920, 1080, 1280, 999, true);
  assert.deepEqual(scaled, { width: 1280, height: 720 });

  const brightened = adjustColorBrightnessContrast(new Uint8ClampedArray([100, 100, 100, 255]), 50, 0, 0);
  assert.ok(brightened[0] > 100);

  const enhanced = applySharpenEnhanceKernel(buf, 2, 2, 0.7, false);
  assert.equal(enhanced.length, 16);
});
