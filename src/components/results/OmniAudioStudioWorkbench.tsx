import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Headphones,
  Info,
  Mic,
  Music,
  Scissors,
  Sliders,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { encodePcm16Wav, generateSynthToneSamples } from '../../core/phase2/mediaAndDocHelpers';
import {
  AUDIO_EXPORT_FORMATS,
  AudioExportFormatId,
  encodeAudioMasterBlob,
  isLiveCodecSupported,
} from '../../core/phase2/omniAudioEncoders';
import {
  applyMidSideVocalProcess,
  applyNoiseGateAndNormalize,
  applySpatialTrajectoryStereo,
  AudioPresetMode,
  computeEqualSplitRanges,
  EQ_BAND_FREQUENCIES,
  generateImpulseResponseArrays,
} from '../../core/phase2/omniAudioDsp';
import { formatByteSize } from '../../core/phase2/omniVideoEngine';

export const OmniAudioStudioWorkbench: React.FC<{ preset?: string }> = ({
  preset = 'hd-master',
}) => {
  const mode = (preset || 'hd-master') as AudioPresetMode;

  const [trackName, setTrackName] = useState<string>('No track loaded');
  const [durationSec, setDurationSec] = useState<number>(0);
  const [sampleRate, setSampleRate] = useState<number>(44100);
  const [channelsCount, setChannelsCount] = useState<number>(2);

  // Primary decoded PCM stereo buffers in RAM
  const leftBufRef = useRef<Float32Array | null>(null);
  const rightBufRef = useRef<Float32Array | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // DSP Controls
  const [eqGains, setEqGains] = useState<number[]>(() => {
    if (mode === 'bass-eq') return [7, 6, 4, 1, 0, 0, 1, 2, 2, 1];
    if (mode === 'audio-enhancer') return [3, 2, 0, -1, -2, 0, 3, 4, 3, 2];
    return Array(10).fill(0);
  });
  const [spatialMode, setSpatialMode] = useState<
    'off' | '3d-spatial' | '6d-spatial' | '8d-orbit' | '120d-simulated'
  >(
    mode === '3d-spatial' ||
      mode === '6d-spatial' ||
      mode === '8d-orbit' ||
      mode === '120d-simulated'
      ? mode
      : 'off'
  );
  const [orbitCycleSec, setOrbitCycleSec] = useState<number>(8);
  const [reverbWet, setReverbWet] = useState<number>(
    mode === 'reverb-echo' ? 0.42 : mode === '3d-spatial' ? 0.18 : mode === '8d-orbit' || mode === '120d-simulated' ? 0.25 : 0
  );
  const [reverbDecaySec, setReverbDecaySec] = useState<number>(2.0);
  const [echoDelayMs, setEchoDelayMs] = useState<number>(mode === 'reverb-echo' ? 240 : 0);

  const [vocalMode, setVocalMode] = useState<'none' | 'remove-vocals' | 'isolate-vocals'>(
    mode === 'vocal-remover' ? 'remove-vocals' : 'none'
  );
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(mode === 'pitch-speed' ? 0.85 : 1.0);
  const [voicePreset, setVoicePreset] = useState<'natural' | 'deep' | 'high' | 'radio' | 'robot'>('natural');
  const [noiseGateDb, setNoiseGateDb] = useState<number>(mode === 'noise-reduction' ? -38 : -80);
  const [gainPct, setGainPct] = useState<number>(mode === 'volume-control' ? 140 : 100);
  const [normalizePeak, setNormalizePeak] = useState<boolean>(
    mode === 'hd-master' || mode === 'audio-enhancer' || mode === 'volume-control'
  );

  // Trim & Fade
  const [trimStartSec, setTrimStartSec] = useState<number>(0);
  const [trimEndSec, setTrimEndSec] = useState<number>(0);
  const [fadeInSec, setFadeInSec] = useState<number>(mode === 'fade-in-out' ? 1.5 : 0);
  const [fadeOutSec, setFadeOutSec] = useState<number>(mode === 'fade-in-out' ? 2.0 : 0);

  // Split / Merge / 3-Track Mixer
  const [splitPartsCount, setSplitPartsCount] = useState<number>(2);
  const [splitDownloads, setSplitDownloads] = useState<{ part: number; label: string; url: string; size: number }[]>([]);
  const [extraTrackFiles, setExtraTrackFiles] = useState<File[]>([]);
  const [stemBVol, setStemBVol] = useState<number>(80);

  // Live Mic Recorder
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  // Export state
  const [exportFormat, setExportFormat] = useState<AudioExportFormatId>(
    mode === 'converter' ? 'mp3-320' : 'wav'
  );
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [outAudioUrl, setOutAudioUrl] = useState<string>('');
  const [outSize, setOutSize] = useState<number>(0);
  const [outDuration, setOutDuration] = useState<number>(0);
  const [outFormatExt, setOutFormatExt] = useState<string>('wav');
  const [outFormatLabel, setOutFormatLabel] = useState<string>('WAV (Lossless 16-bit PCM)');
  const [statusMsg, setStatusMsg] = useState<string>('Upload any MP3/WAV/FLAC/AAC/OGG/M4A file or click "Load Demo Song" below.');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (mode === '3d-spatial' || mode === '6d-spatial' || mode === '8d-orbit' || mode === '120d-simulated') {
      setSpatialMode(mode);
      setReverbWet(mode === '3d-spatial' ? 0.18 : 0.28);
    } else if (mode === 'vocal-remover') {
      setVocalMode('remove-vocals');
    } else if (mode === 'bass-eq') {
      setEqGains([7, 6, 4, 1, 0, 0, 1, 2, 2, 1]);
    } else if (mode === 'reverb-echo') {
      setReverbWet(0.45);
      setEchoDelayMs(240);
    } else if (mode === 'pitch-speed') {
      setPlaybackSpeed(0.85);
    } else if (mode === 'noise-reduction') {
      setNoiseGateDb(-38);
    } else if (mode === 'fade-in-out') {
      setFadeInSec(1.5);
      setFadeOutSec(2.0);
    } else if (mode === 'volume-control') {
      setGainPct(145);
      setNormalizePeak(true);
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      if (outAudioUrl) URL.revokeObjectURL(outAudioUrl);
      splitDownloads.forEach((s) => URL.revokeObjectURL(s.url));
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [outAudioUrl, splitDownloads]);

  const drawWaveform = (left: Float32Array, sr: number) => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#06070a';
    ctx.fillRect(0, 0, w, h);

    // Subtle centerline
    ctx.strokeStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    const step = Math.max(1, Math.floor(left.length / w));
    ctx.fillStyle = '#38bdf8';
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const start = x * step;
      for (let j = 0; j < step && start + j < left.length; j++) {
        const v = left[start + j];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const yTop = ((1 - max) * 0.5) * h;
      const yBot = ((1 - min) * 0.5) * h;
      ctx.fillRect(x, yTop, 1, Math.max(1, yBot - yTop));
    }

    // Trim highlight overlay
    const dur = left.length / sr;
    if (dur > 0 && trimEndSec > trimStartSec) {
      const x1 = Math.max(0, (trimStartSec / dur) * w);
      const x2 = Math.min(w, (trimEndSec / dur) * w);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
      ctx.fillRect(x1, 0, Math.max(2, x2 - x1), h);
    }
  };

  const loadDecodedChannels = (left: Float32Array, right: Float32Array, sr: number, label: string, chCount: number) => {
    leftBufRef.current = left;
    rightBufRef.current = right;
    setSampleRate(sr);
    setChannelsCount(chCount);
    const dur = Number((left.length / sr).toFixed(2));
    setDurationSec(dur);
    setTrimStartSec(0);
    setTrimEndSec(dur);
    setTrackName(label);
    setErrorMsg('');
    setStatusMsg(`Loaded "${label}" (${dur}s · ${sr} Hz · ${chCount}ch)`);
    drawWaveform(left, sr);
  };

  const handleAudioFileUpload = async (file: File) => {
    setErrorMsg('');
    setStatusMsg(`Decoding "${file.name}"...`);
    try {
      const buf = await file.arrayBuffer();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const audio = await ctx.decodeAudioData(buf);
      const left = audio.getChannelData(0).slice();
      const right = audio.numberOfChannels > 1 ? audio.getChannelData(1).slice() : left.slice();
      loadDecodedChannels(left, right, audio.sampleRate, file.name, audio.numberOfChannels);
      await ctx.close().catch(() => {});
    } catch {
      setErrorMsg('Browser could not decode this audio container. Verify the file is a valid MP3, WAV, FLAC, AAC, OGG, M4A, or MP4/WebM.');
      setStatusMsg('Decode failed');
    }
  };

  const loadDemoSynthSong = () => {
    const sr = 44100;
    const dur = 5.0;
    const n = Math.round(sr * dur);
    const left = new Float32Array(n);
    const right = new Float32Array(n);

    // Synthesize a clean multi-chord progression + center vocal lead + percussion pulse
    const chords = [220, 261.63, 329.63, 392.0];
    const lead = generateSynthToneSamples('sine', 440, dur, sr, 0.32);

    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const bass = 0.25 * Math.sin(2 * Math.PI * 110 * t);
      const padL = 0.16 * Math.sin(2 * Math.PI * chords[0] * t) + 0.14 * Math.sin(2 * Math.PI * chords[1] * t);
      const padR = 0.16 * Math.sin(2 * Math.PI * chords[2] * t) + 0.14 * Math.sin(2 * Math.PI * chords[3] * t);
      const beat = Math.exp(-((t % 0.5) * 14)) * 0.25 * Math.sin(2 * Math.PI * 65 * t);
      const env = Math.min(1, t / 0.05) * Math.min(1, (dur - t) / 0.1);
      left[i] = (bass + padL + lead[i] + beat) * env;
      right[i] = (bass + padR + lead[i] + beat) * env;
    }
    loadDecodedChannels(left, right, sr, 'Studio-Synth-Demo.wav', 2);
  };

  const toggleMicRecording = async () => {
    setErrorMsg('');
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('Browser Microphone API is unavailable in this environment. Use "Load Demo Song" or upload a file.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        const file = new File([blob], 'mic-recording.webm', { type: blob.type });
        await handleAudioFileUpload(file);
      };
      rec.start();
      setIsRecording(true);
      setStatusMsg('Recording from microphone... click Stop Recording when done.');
    } catch {
      setErrorMsg('Microphone permission denied or no mic hardware found.');
    }
  };

  const processAndRenderAudio = async () => {
    if (!leftBufRef.current || !rightBufRef.current) {
      setErrorMsg('Load an audio file or click "Load Demo Song" first.');
      return;
    }
    setErrorMsg('');
    setIsRendering(true);
    setStatusMsg('Processing DSP pipeline & rendering WAV master...');

    try {
      const sr = sampleRate;
      const rawL = leftBufRef.current;
      const rawR = rightBufRef.current;

      // 1. Apply Trim range
      const startSample = Math.max(0, Math.min(rawL.length - 1, Math.round(trimStartSec * sr)));
      const endSample =
        trimEndSec > trimStartSec
          ? Math.max(startSample + 100, Math.min(rawL.length, Math.round(trimEndSec * sr)))
          : rawL.length;

      let procL = rawL.slice(startSample, endSample);
      let procR = rawR.slice(startSample, endSample);

      // 2. Append merged tracks or layer Track 2 if Merger/Mixer active
      if (mode === 'merger-splitter' && extraTrackFiles.length > 0) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const extraBuffers: { l: Float32Array; r: Float32Array }[] = [{ l: procL, r: procR }];
        for (const f of extraTrackFiles) {
          const decoded = await ctx.decodeAudioData(await f.arrayBuffer());
          const fl = decoded.getChannelData(0);
          const fr = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : fl;
          extraBuffers.push({ l: fl, r: fr });
        }
        await ctx.close().catch(() => {});
        const totalLen = extraBuffers.reduce((s, b) => s + b.l.length, 0);
        const mergedL = new Float32Array(totalLen);
        const mergedR = new Float32Array(totalLen);
        let offset = 0;
        for (const b of extraBuffers) {
          mergedL.set(b.l, offset);
          mergedR.set(b.r, offset);
          offset += b.l.length;
        }
        procL = mergedL;
        procR = mergedR;
      } else if (mode === 'multitrack-mixer' && extraTrackFiles.length > 0) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(await extraTrackFiles[0].arrayBuffer());
        await ctx.close().catch(() => {});
        const stemL = decoded.getChannelData(0);
        const stemR = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : stemL;
        const mixLen = Math.max(procL.length, stemL.length);
        const mixedL = new Float32Array(mixLen);
        const mixedR = new Float32Array(mixLen);
        const stemGain = stemBVol / 100;
        for (let i = 0; i < mixLen; i++) {
          const aL = i < procL.length ? procL[i] : 0;
          const aR = i < procR.length ? procR[i] : 0;
          const bL = i < stemL.length ? stemL[i] * stemGain : 0;
          const bR = i < stemR.length ? stemR[i] * stemGain : 0;
          mixedL[i] = Math.max(-0.98, Math.min(0.98, aL + bL));
          mixedR[i] = Math.max(-0.98, Math.min(0.98, aR + bR));
        }
        procL = mixedL;
        procR = mixedR;
      }

      // 3. Mid/Side Vocal Removal or Isolation
      if (vocalMode !== 'none') {
        const res = applyMidSideVocalProcess(procL, procR, sr, vocalMode, 1.0, 140);
        procL = res.leftOut;
        procR = res.rightOut;
      }

      // 4. Spatial 3D / 6D / 8D / 120D-Simulated trajectory
      if (spatialMode !== 'off') {
        const res = applySpatialTrajectoryStereo(procL, procR, sr, spatialMode, orbitCycleSec);
        procL = res.leftOut;
        procR = res.rightOut;
      }

      // 5. Fade-In & Fade-Out
      const fadeInSamples = Math.min(Math.floor(procL.length / 2), Math.round(fadeInSec * sr));
      const fadeOutSamples = Math.min(Math.floor(procL.length / 2), Math.round(fadeOutSec * sr));
      for (let i = 0; i < fadeInSamples; i++) {
        const k = i / Math.max(1, fadeInSamples);
        procL[i] *= k;
        procR[i] *= k;
      }
      for (let i = 0; i < fadeOutSamples; i++) {
        const idx = procL.length - 1 - i;
        const k = i / Math.max(1, fadeOutSamples);
        procL[idx] *= k;
        procR[idx] *= k;
      }

      // 6. Web Audio OfflineAudioContext for 10-band EQ, Voice Preset, Pitch/Speed, Reverb, Echo
      let effectiveSpeed = playbackSpeed;
      if (mode === 'voice-changer') {
        if (voicePreset === 'deep') effectiveSpeed = 0.76;
        else if (voicePreset === 'high') effectiveSpeed = 1.38;
        else if (voicePreset === 'robot') effectiveSpeed = 0.94;
      }
      const renderedLen = Math.max(1, Math.round(procL.length / Math.max(0.25, effectiveSpeed)));
      const tailLen = Math.round((reverbWet > 0 ? reverbDecaySec : 0) * sr + (echoDelayMs / 1000) * sr);
      const offline = new OfflineAudioContext(2, renderedLen + tailLen, sr);

      const audioBuf = offline.createBuffer(2, procL.length, sr);
      audioBuf.copyToChannel(procL, 0);
      audioBuf.copyToChannel(procR, 1);

      const srcNode = offline.createBufferSource();
      srcNode.buffer = audioBuf;
      srcNode.playbackRate.value = effectiveSpeed;

      let tailNode: AudioNode = srcNode;

      // Rumble cut if noise reduction or enhancer
      if (mode === 'noise-reduction' || mode === 'audio-enhancer') {
        const hp = offline.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 80;
        tailNode.connect(hp);
        tailNode = hp;
      }

      // Voice changer Radio/Telephone bandpass
      if (mode === 'voice-changer' && voicePreset === 'radio') {
        const bp = offline.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400;
        bp.Q.value = 1.8;
        tailNode.connect(bp);
        tailNode = bp;
      }

      // 10-Band EQ chain
      for (let b = 0; b < EQ_BAND_FREQUENCIES.length; b++) {
        const gainDb = eqGains[b] || 0;
        if (gainDb !== 0) {
          const filter = offline.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.value = EQ_BAND_FREQUENCIES[b];
          filter.Q.value = 1.4;
          filter.gain.value = gainDb;
          tailNode.connect(filter);
          tailNode = filter;
        }
      }

      // Dry + Reverb + Echo routing
      const masterGain = offline.createGain();
      const dryGain = offline.createGain();
      dryGain.gain.value = 1 - reverbWet * 0.35;
      tailNode.connect(dryGain);
      dryGain.connect(masterGain);

      if (reverbWet > 0.01) {
        const irData = generateImpulseResponseArrays(sr, reverbDecaySec, 2.5, 0.28);
        const irBuf = offline.createBuffer(2, irData.left.length, sr);
        irBuf.copyToChannel(irData.left, 0);
        irBuf.copyToChannel(irData.right, 1);

        const conv = offline.createConvolver();
        conv.buffer = irBuf;
        const wetGain = offline.createGain();
        wetGain.gain.value = reverbWet;
        tailNode.connect(conv);
        conv.connect(wetGain);
        wetGain.connect(masterGain);
      }

      if (echoDelayMs > 10) {
        const dly = offline.createDelay(2.0);
        dly.delayTime.value = echoDelayMs / 1000;
        const dlyGain = offline.createGain();
        dlyGain.gain.value = 0.38;
        tailNode.connect(dly);
        dly.connect(dlyGain);
        dlyGain.connect(masterGain);
      }

      masterGain.connect(offline.destination);
      srcNode.start(0);

      const rendered = await offline.startRendering();
      const gateLinear = noiseGateDb > -75 ? Math.pow(10, noiseGateDb / 20) : 0;
      const finalGain = gainPct / 100;
      const targetPeak = normalizePeak ? 0.94 : 0.99;

      const outL = applyNoiseGateAndNormalize(rendered.getChannelData(0), gateLinear, targetPeak, finalGain);
      const outR = applyNoiseGateAndNormalize(rendered.getChannelData(1), gateLinear, targetPeak, finalGain);

      setStatusMsg(`Encoding ${exportFormat.toUpperCase()} output...`);
      const { blob: masterBlob, descriptor } = await encodeAudioMasterBlob(outL, outR, sr, exportFormat);

      setOutSize(masterBlob.size);
      setOutDuration(Number((outL.length / sr).toFixed(2)));
      setOutFormatExt(descriptor.extension);
      setOutFormatLabel(descriptor.label);
      setOutAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(masterBlob);
      });

      // Handle Equal Splitter individual segment exports if on merger-splitter
      if (mode === 'merger-splitter') {
        const ranges = computeEqualSplitRanges(outL.length / sr, splitPartsCount);
        const created = await Promise.all(
          ranges.map(async (r) => {
            const s0 = Math.round(r.startSec * sr);
            const s1 = Math.min(outL.length, Math.round(r.endSec * sr));
            const partFormat: AudioExportFormatId =
              exportFormat === 'mp3-320' || exportFormat === 'mp3-192' || exportFormat === 'flac'
                ? exportFormat
                : 'wav';
            const { blob: partBlob, descriptor: pDesc } = await encodeAudioMasterBlob(
              outL.slice(s0, s1),
              outR.slice(s0, s1),
              sr,
              partFormat
            );
            return {
              part: r.part,
              label: `Part ${r.part} (${r.startSec}s–${r.endSec}s · .${pDesc.extension})`,
              url: URL.createObjectURL(partBlob),
              size: partBlob.size,
              ext: pDesc.extension,
            };
          })
        );
        setSplitDownloads((prev) => {
          prev.forEach((p) => URL.revokeObjectURL(p.url));
          return created;
        });
      }

      setStatusMsg(`Master rendered (${(outL.length / sr).toFixed(2)}s · ${formatByteSize(masterBlob.size)} ${descriptor.extension.toUpperCase()})`);
    } catch (err) {
      setErrorMsg(`Audio processing error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsRendering(false);
    }
  };

  return (
    <div
      data-testid="omni-audio-studio-workbench"
      className="mt-5 rounded-xl border border-zinc-800 bg-[#0d1017] text-zinc-100 p-4 sm:p-5 space-y-4"
    >
      {/* Header & Input Loader */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Headphones className="w-4 h-4 text-sky-400" />
          <span>Omni Audio &amp; Song Studio — Web Audio API DSP</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={loadDemoSynthSong}
            data-testid="omni-audio-load-demo"
            className="min-h-[36px] px-3 py-1 rounded-lg border border-sky-700 bg-sky-950/40 hover:bg-sky-900/50 text-sky-200 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Load Demo Song</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleMicRecording()}
            className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
              isRecording
                ? 'border-rose-600 bg-rose-700 text-white'
                : 'border-zinc-700 bg-[#06070a] hover:border-sky-500 text-zinc-200'
            }`}
          >
            {isRecording ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-sky-400" />}
            <span>{isRecording ? 'Stop Recording' : 'Record Mic'}</span>
          </button>

          <label className="min-h-[36px] px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Audio / Video</span>
            <input
              type="file"
              accept="audio/*,video/*,.mp3,.wav,.flac,.aac,.ogg,.m4a"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleAudioFileUpload(f);
              }}
            />
          </label>
        </div>
      </div>

      {/* Honest technical disclosures for 3D/6D/8D/120D & Vocal Remover */}
      {(spatialMode === '120d-simulated' || spatialMode !== 'off' || vocalMode !== 'none') && (
        <div className="rounded-lg border border-sky-900/70 bg-sky-950/25 px-3.5 py-2.5 text-xs text-sky-100 flex items-start gap-2">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <span>
            {spatialMode === '120d-simulated'
              ? 'Simulated Creative Spatial Effect: Combines layered dual-axis stereo panning modulation, 16ms Haas width, sub-bass lock, and hall convolution reverb over stereo headphones.'
              : spatialMode !== 'off'
              ? `${spatialMode.toUpperCase()} Spatial DSP uses binaural equal-power stereo panning orbits, short Haas delay, and algorithmic reverb tailored for headphones.`
              : 'Vocal Mid/Side DSP cancels center-panned mono frequencies above 140 Hz; wide stereo echoes remain intact.'}
          </span>
        </div>
      )}

      {/* Interactive Waveform Display */}
      <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
          <span className="font-medium text-zinc-200">{trackName}</span>
          <span className="font-mono tabular-nums">
            {durationSec > 0 ? `${durationSec}s · ${sampleRate} Hz · ${channelsCount}ch` : 'MP3 · WAV · FLAC · AAC · OGG · M4A'}
          </span>
        </div>
        <canvas
          ref={waveCanvasRef}
          width={760}
          height={96}
          data-testid="omni-audio-waveform"
          className="w-full h-24 rounded border border-zinc-800 bg-[#06070a]"
        />
      </div>

      {/* DSP Effect Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs bg-[#06070a] border border-zinc-800 rounded-lg p-3.5">
        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Spatial Mode (3D / 6D / 8D / 120D Sim)</label>
          <select
            value={spatialMode}
            onChange={(e) => setSpatialMode(e.target.value as typeof spatialMode)}
            className="w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-700 bg-[#0d1017] text-zinc-100"
          >
            <option value="off">Off (Clean Stereo)</option>
            <option value="3d-spatial">3D Song Spatializer (Wide Haas + Room)</option>
            <option value="6d-spatial">6D Spatial Audio (Dual-Axis + Elevation)</option>
            <option value="8d-orbit">8D Audio (360° Headphone Orbit)</option>
            <option value="120d-simulated">120D Simulated Spatial Effect</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Spatial Orbit Speed ({orbitCycleSec}s/turn)</label>
          <input type="range" min={2} max={20} step={0.5} value={orbitCycleSec} onChange={(e) => setOrbitCycleSec(Number(e.target.value))} className="w-full" />
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Vocal Remover / Isolator</label>
          <select
            value={vocalMode}
            onChange={(e) => setVocalMode(e.target.value as typeof vocalMode)}
            className="w-full min-h-[38px] px-2.5 rounded-lg border border-zinc-700 bg-[#0d1017] text-zinc-100"
          >
            <option value="none">Standard (Keep Vocals + Music)</option>
            <option value="remove-vocals">Remove Center Vocals (Karaoke)</option>
            <option value="isolate-vocals">Isolate Center Vocals</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Hall Reverb ({Math.round(reverbWet * 100)}%) &amp; Delay ({echoDelayMs} ms)</label>
          <input type="range" min={0} max={0.85} step={0.05} value={reverbWet} onChange={(e) => setReverbWet(Number(e.target.value))} className="w-full" />
          <input type="range" min={0} max={500} step={10} value={echoDelayMs} onChange={(e) => setEchoDelayMs(Number(e.target.value))} className="w-full" />
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Tempo &amp; Pitch Speed ({playbackSpeed.toFixed(2)}×)</label>
          <input type="range" min={0.5} max={2.0} step={0.05} value={playbackSpeed} onChange={(e) => setPlaybackSpeed(Number(e.target.value))} className="w-full" />
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Volume Gain ({gainPct}%) &amp; Noise Gate ({noiseGateDb < -70 ? 'Off' : `${noiseGateDb}dB`})</label>
          <input type="range" min={20} max={300} step={5} value={gainPct} onChange={(e) => setGainPct(Number(e.target.value))} className="w-full" />
          <input type="range" min={-80} max={-15} step={1} value={noiseGateDb} onChange={(e) => setNoiseGateDb(Number(e.target.value))} className="w-full" />
        </div>

        {mode === 'voice-changer' && (
          <div className="space-y-1">
            <label className="font-semibold text-zinc-300">Voice Character Preset</label>
            <select value={voicePreset} onChange={(e) => setVoicePreset(e.target.value as typeof voicePreset)} className="w-full min-h-[38px] px-2.5 rounded border border-zinc-700 bg-[#0d1017]">
              <option value="natural">Natural Studio</option>
              <option value="deep">Deep Baritone (0.76×)</option>
              <option value="high">Helium High (1.38×)</option>
              <option value="radio">Radio / Megaphone Bandpass</option>
              <option value="robot">Cyber Delay Echo</option>
            </select>
          </div>
        )}

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300 flex items-center gap-1">
            <Scissors className="w-3.5 h-3.5 text-sky-400" />
            <span>Trim Start / End (sec)</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min={0} step={0.1} value={trimStartSec} onChange={(e) => setTrimStartSec(Math.max(0, Number(e.target.value) || 0))} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
            <input type="number" min={0} step={0.1} value={trimEndSec} onChange={(e) => setTrimEndSec(Math.max(0, Number(e.target.value) || 0))} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
          </div>
        </div>

        <div className="space-y-1">
          <label className="font-semibold text-zinc-300">Fade-In / Fade-Out (sec)</label>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" min={0} max={15} step={0.2} value={fadeInSec} onChange={(e) => setFadeInSec(Math.max(0, Number(e.target.value) || 0))} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
            <input type="number" min={0} max={15} step={0.2} value={fadeOutSec} onChange={(e) => setFadeOutSec(Math.max(0, Number(e.target.value) || 0))} className="min-h-[36px] px-2 rounded border border-zinc-700 bg-[#0d1017] font-mono tabular-nums" />
          </div>
        </div>

        <div className="flex items-end pb-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={normalizePeak} onChange={(e) => setNormalizePeak(e.target.checked)} />
            <span>Auto Anti-Clip Peak Normalizer</span>
          </label>
        </div>
      </div>

      {/* Merger / Splitter / Multitrack Extra Inputs */}
      {(mode === 'merger-splitter' || mode === 'multitrack-mixer') && (
        <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-3.5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-zinc-300 mb-1">
              {mode === 'merger-splitter' ? 'Additional Tracks to Append (Merge)' : 'Stem Track 2 to Layer Over Primary'}
            </label>
            <input
              type="file"
              accept="audio/*"
              multiple={mode === 'merger-splitter'}
              onChange={(e) => setExtraTrackFiles(Array.from(e.target.files || []))}
              className="text-zinc-300"
            />
          </div>
          {mode === 'merger-splitter' ? (
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Equal Split Parts ({splitPartsCount})</label>
              <input type="range" min={2} max={10} value={splitPartsCount} onChange={(e) => setSplitPartsCount(Number(e.target.value))} className="w-full" />
            </div>
          ) : (
            <div>
              <label className="block font-semibold text-zinc-300 mb-1">Track 2 Mix Volume ({stemBVol}%)</label>
              <input type="range" min={10} max={150} value={stemBVol} onChange={(e) => setStemBVol(Number(e.target.value))} className="w-full" />
            </div>
          )}
        </div>
      )}

      {/* 10-Band Parametric Equalizer */}
      <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-3.5 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-zinc-200 inline-flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-sky-400" />
            <span>10-Band Master Equalizer (dB)</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => setEqGains(Array(10).fill(0))} className="px-2.5 py-1 rounded border border-zinc-700 hover:border-sky-500">Flat</button>
            <button type="button" onClick={() => setEqGains([7, 6, 4, 1, 0, 0, 1, 2, 2, 1])} className="px-2.5 py-1 rounded border border-zinc-700 hover:border-sky-500">Bass Boost</button>
            <button type="button" onClick={() => setEqGains([3, 2, 0, -1, -2, 0, 3, 4, 3, 2])} className="px-2.5 py-1 rounded border border-zinc-700 hover:border-sky-500">HD Clarity</button>
            <button type="button" onClick={() => setEqGains([-2, -1, 0, 2, 3, 4, 3, 2, 1, 0])} className="px-2.5 py-1 rounded border border-zinc-700 hover:border-sky-500">Vocal Lift</button>
          </div>
        </div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-1">
          {EQ_BAND_FREQUENCIES.map((freq, idx) => (
            <div key={freq} className="flex flex-col items-center gap-1">
              <span className="font-mono text-[10px] text-sky-300 tabular-nums">
                {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}
              </span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                aria-label={`${freq} Hz EQ band`}
                value={eqGains[idx]}
                onChange={(e) => {
                  const next = [...eqGains];
                  next[idx] = Number(e.target.value);
                  setEqGains(next);
                }}
                className="w-full accent-sky-500"
              />
              <span className="font-mono text-[10px] text-zinc-400">
                {freq >= 1000 ? `${freq / 1000}k` : freq}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Export Format + Render Action + Player + Download */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label htmlFor="omni-audio-format-select" className="text-xs font-semibold text-zinc-300">
              Export Format:
            </label>
            <select
              id="omni-audio-format-select"
              data-testid="omni-audio-format-select"
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as AudioExportFormatId)}
              className="min-h-[40px] px-2.5 rounded-lg border border-zinc-700 bg-[#06070a] text-xs font-semibold text-zinc-100"
            >
              {AUDIO_EXPORT_FORMATS.map((fmt) => {
                const supported = fmt.alwaysOfflineSupported || isLiveCodecSupported(fmt.mimeType);
                return (
                  <option key={fmt.id} value={fmt.id} disabled={!supported}>
                    {fmt.label}{!supported ? ' (Browser Codec Unsupported)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            disabled={isRendering}
            onClick={() => void processAndRenderAudio()}
            data-testid="omni-audio-render-btn"
            className="min-h-[42px] px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <Music className="w-4 h-4" />
            <span>{isRendering ? 'Rendering DSP...' : 'Process DSP & Render Audio Master'}</span>
          </button>
        </div>

        <span className="text-xs text-zinc-400" data-testid="omni-audio-status">
          {statusMsg}
        </span>
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs text-rose-300 bg-rose-950/30 border border-rose-800/70 rounded-lg px-3 py-2">
          {errorMsg}
        </p>
      )}

      {outAudioUrl && (
        <div className="rounded-lg border border-zinc-800 bg-[#06070a] p-4 space-y-3">
          <audio src={outAudioUrl} controls className="w-full" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-zinc-300 tabular-nums">
              Output: {outDuration}s · {outFormatLabel} · {formatByteSize(outSize)}
            </span>
            <a
              href={outAudioUrl}
              download={`${trackName.replace(/\.[^.]+$/, '')}-${mode}.${outFormatExt}`}
              data-testid="omni-audio-download-link"
              className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>Download Processed .{outFormatExt.toUpperCase()} ({formatByteSize(outSize)})</span>
            </a>
          </div>

          {splitDownloads.length > 0 && (
            <div className="pt-2 border-t border-zinc-800 space-y-1.5">
              <div className="text-xs font-semibold text-zinc-300">Individual Split Segments:</div>
              <div className="flex flex-wrap gap-2">
                {splitDownloads.map((seg) => (
                  <a
                    key={seg.part}
                    href={seg.url}
                    download={`split-part-${seg.part}.${outFormatExt === 'mp3' || outFormatExt === 'flac' ? outFormatExt : 'wav'}`}
                    className="px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#0d1017] hover:border-emerald-500 text-xs font-mono text-zinc-200 inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3 h-3 text-emerald-400" />
                    <span>{seg.label} ({formatByteSize(seg.size)})</span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
