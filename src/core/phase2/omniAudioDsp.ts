// Pure deterministic DSP helpers for World Calculator Audio & Song Editing Studio
// Shared by unit tests (node:test) and Web Audio API browser workbenches.

export const EQ_BAND_FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export type AudioPresetMode =
  | 'hd-master'
  | '3d-spatial'
  | '6d-spatial'
  | '8d-orbit'
  | '120d-simulated'
  | 'cutter-trimmer'
  | 'merger-splitter'
  | 'converter'
  | 'vocal-remover'
  | 'bass-eq'
  | 'reverb-echo'
  | 'pitch-speed'
  | 'noise-reduction'
  | 'voice-changer'
  | 'audio-enhancer'
  | 'multitrack-mixer'
  | 'music-recorder'
  | 'fade-in-out'
  | 'volume-control'
  | 'video-to-audio';

export interface SpatialPanSample {
  leftGain: number;
  rightGain: number;
  azimuthDeg: number;
}

/**
 * Computes equal-power stereo panning gains at a given spatial azimuth (-180..+180 deg)
 * with distance attenuation factor for realistic 3D/6D/8D/120D binaural trajectories.
 */
export function computeEqualPowerSpatialPan(azimuthDeg: number, depth = 1.0): SpatialPanSample {
  const rad = (azimuthDeg * Math.PI) / 180;
  // sin(rad) maps -1 (left) .. +1 (right) smoothly around the full 360-degree orbit
  const pan = Math.max(-1, Math.min(1, Math.sin(rad) * Math.max(0, Math.min(1, depth))));
  // Normalized angle in [0, pi/2]
  const theta = ((pan + 1) * 0.5) * (Math.PI / 2);
  // Subtle front/back elevation attenuation when behind the listener (cos(rad) < 0)
  const rearFactor = Math.cos(rad) < 0 ? 0.86 + 0.14 * (1 + Math.cos(rad)) : 1.0;
  const leftGain = Number((Math.cos(theta) * rearFactor).toFixed(6));
  const rightGain = Number((Math.sin(theta) * rearFactor).toFixed(6));
  return { leftGain, rightGain, azimuthDeg };
}

/**
 * Generates an exponential decay stereo impulse response buffer for algorithmic Hall/Room Reverb.
 */
export function generateImpulseResponseArrays(
  sampleRate: number,
  durationSec: number,
  decayRate = 2.6,
  stereoDecorrelation = 0.25
): { left: Float32Array<ArrayBuffer>; right: Float32Array<ArrayBuffer> } {
  const safeSr = Math.max(8000, Math.min(96000, Math.round(sampleRate)));
  const safeDur = Math.max(0.1, Math.min(6.0, durationSec));
  const len = Math.max(1, Math.round(safeSr * safeDur));
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  // Deterministic LCG PRNG so impulse responses are clean and reproducible
  let seed = 0x517cc1b7;
  const nextRand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };

  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.pow(1 - t, decayRate);
    const baseL = nextRand();
    const baseR = nextRand();
    const shared = baseL * (1 - stereoDecorrelation) + baseR * stereoDecorrelation;
    left[i] = baseL * env;
    right[i] = shared * env;
  }
  return { left, right };
}

/**
 * Mid/Side Vocal Remover or Center Vocal Isolator with low-frequency bass lock
 * so sub-bass (< crossoverHz) remains intact instead of cancelling kick drums.
 */
export function applyMidSideVocalProcess(
  leftIn: Float32Array,
  rightIn: Float32Array,
  sampleRate: number,
  mode: 'remove-vocals' | 'isolate-vocals',
  strength = 1.0,
  bassKeepHz = 140
): { leftOut: Float32Array<ArrayBuffer>; rightOut: Float32Array<ArrayBuffer> } {
  const len = Math.min(leftIn.length, rightIn.length);
  const leftOut = new Float32Array(len);
  const rightOut = new Float32Array(len);
  const k = Math.max(0, Math.min(1.2, strength));

  // Simple 1-pole IIR low-pass filter on Mid signal to preserve bass punch (< bassKeepHz)
  const dt = 1 / Math.max(8000, sampleRate);
  const rc = 1 / (2 * Math.PI * Math.max(40, Math.min(400, bassKeepHz)));
  const alpha = dt / (rc + dt);
  let lowMid = 0;

  for (let i = 0; i < len; i++) {
    const l = leftIn[i];
    const r = rightIn[i];
    const mid = 0.5 * (l + r);
    const side = 0.5 * (l - r);

    lowMid = lowMid + alpha * (mid - lowMid);
    const highMid = mid - lowMid;

    if (mode === 'remove-vocals') {
      // Attenuate high-mid center vocal energy while preserving stereo sides and sub-bass
      const residualMid = lowMid + highMid * Math.max(0, 1 - k);
      leftOut[i] = Math.max(-1, Math.min(1, residualMid + side));
      rightOut[i] = Math.max(-1, Math.min(1, residualMid - side));
    } else {
      // Isolate center vocals (attenuate wide stereo side energy)
      const keepSide = side * Math.max(0, 1 - k);
      leftOut[i] = Math.max(-1, Math.min(1, mid + keepSide));
      rightOut[i] = Math.max(-1, Math.min(1, mid - keepSide));
    }
  }
  return { leftOut, rightOut };
}

/**
 * Downward Noise Gate + Optional Peak Normalization + Soft Limiter
 */
export function applyNoiseGateAndNormalize(
  samples: Float32Array,
  gateThresholdLinear: number,
  targetPeakLinear = 0.94,
  gainMultiplier = 1.0
): Float32Array<ArrayBuffer> {
  const out = new Float32Array(samples.length);
  let maxAbs = 0;
  let env = 0;
  const attack = 0.15;
  const release = 0.005;

  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    env = abs > env ? env + attack * (abs - env) : env + release * (abs - env);
    const gateGain = gateThresholdLinear > 0 && env < gateThresholdLinear
      ? Math.max(0.05, env / Math.max(1e-6, gateThresholdLinear))
      : 1.0;
    const v = samples[i] * gateGain * gainMultiplier;
    out[i] = v;
    if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
  }

  if (targetPeakLinear > 0 && maxAbs > 1e-6) {
    const normScale = maxAbs > targetPeakLinear ? targetPeakLinear / maxAbs : 1.0;
    if (normScale !== 1.0) {
      for (let i = 0; i < out.length; i++) {
        out[i] *= normScale;
      }
    }
  }
  return out;
}

/**
 * Applies smooth spatial trajectory across an entire stereo buffer in-place or copy
 * for 3D, 6D, 8D, or simulated 120D effects (deterministic, Offline-capable).
 */
export function applySpatialTrajectoryStereo(
  leftIn: Float32Array,
  rightIn: Float32Array,
  sampleRate: number,
  effect: '3d-spatial' | '6d-spatial' | '8d-orbit' | '120d-simulated',
  cycleSeconds = 8
): { leftOut: Float32Array<ArrayBuffer>; rightOut: Float32Array<ArrayBuffer> } {
  const len = Math.min(leftIn.length, rightIn.length);
  const leftOut = new Float32Array(len);
  const rightOut = new Float32Array(len);
  const safeSr = Math.max(8000, sampleRate);
  const safeCycle = Math.max(1.5, Math.min(30, cycleSeconds));

  // Haas short stereo delay (12ms for 3D width, modulated up to 22ms for 6D/120D)
  const delaySamples = Math.round(safeSr * (effect === '3d-spatial' ? 0.011 : 0.016));
  const depth = effect === '3d-spatial' ? 0.55 : effect === '6d-spatial' ? 0.85 : 1.0;

  // Low-pass filter for keeping sub-bass centered on 6D / 120D
  const dt = 1 / safeSr;
  const rc = 1 / (2 * Math.PI * 135);
  const lpAlpha = dt / (rc + dt);
  let bassMid = 0;

  for (let i = 0; i < len; i++) {
    const l = leftIn[i];
    const r = rightIn[i];
    const mid = 0.5 * (l + r);
    bassMid = bassMid + lpAlpha * (mid - bassMid);
    const highL = l - bassMid;
    const highR = r - bassMid;

    const t = i / safeSr;
    const primaryAzimuth =
      effect === '3d-spatial'
        ? 38 * Math.sin((2 * Math.PI * t) / (safeCycle * 1.5))
        : (t / safeCycle) * 360;

    const modAzimuth =
      effect === '120d-simulated'
        ? primaryAzimuth + 45 * Math.sin((2 * Math.PI * t) / 1.75)
        : effect === '6d-spatial'
        ? primaryAzimuth + 20 * Math.cos((2 * Math.PI * t) / 2.5)
        : primaryAzimuth;

    const pan = computeEqualPowerSpatialPan(modAzimuth, depth);
    const delayedR = i >= delaySamples ? rightIn[i - delaySamples] - bassMid : 0;
    const haasWet = effect === '3d-spatial' ? 0.14 : effect === '120d-simulated' ? 0.24 : 0.18;

    const monoHi = 0.5 * (highL + highR);
    const outL = bassMid * 0.88 + monoHi * pan.leftGain * 1.25 + highL * 0.22 + delayedR * haasWet * 0.4;
    const outR = bassMid * 0.88 + monoHi * pan.rightGain * 1.25 + highR * 0.22 + (i >= delaySamples ? (leftIn[i - delaySamples] - bassMid) * haasWet : 0);

    leftOut[i] = Math.max(-0.99, Math.min(0.99, outL));
    rightOut[i] = Math.max(-0.99, Math.min(0.99, outR));
  }
  return { leftOut, rightOut };
}

/**
 * Splits a duration cleanly into N equal segments [startSec, endSec].
 */
export function computeEqualSplitRanges(
  totalDurationSec: number,
  parts: number
): { part: number; startSec: number; endSec: number }[] {
  const safeDur = Math.max(0.1, totalDurationSec);
  const safeParts = Math.max(2, Math.min(20, Math.round(parts)));
  const step = safeDur / safeParts;
  return Array.from({ length: safeParts }, (_, idx) => ({
    part: idx + 1,
    startSec: Number((idx * step).toFixed(3)),
    endSec: Number(Math.min(safeDur, (idx + 1) * step).toFixed(3)),
  }));
}
