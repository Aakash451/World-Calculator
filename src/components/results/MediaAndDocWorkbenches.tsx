import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  Download,
  Film,
  FileText,
  Image as ImageIcon,
  Mic,
  Music,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-react';
import {
  AudioHeaderInspection,
  ImageHeaderInspection,
  computeAudioStats,
  encodeAnimatedGif89a,
  encodePcm16Wav,
  generateSynthToneSamples,
  inspectAudioFileHeaders,
  inspectImageFileHeaders,
  parsePageRanges,
} from '../../core/phase2/mediaAndDocHelpers';

const MAX_AUDIO_BYTES = 50 * 1024 * 1024;
const MAX_VIDEO_BYTES = 120 * 1024 * 1024;
const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_PDF_BYTES = 50 * 1024 * 1024;

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

// ============================================================================
// 1. Upgraded Real Web Audio API Studio Workbench
// ============================================================================
export const AudioStudioWidget: React.FC<{ preset?: string }> = ({ preset = 'trim' }) => {
  const [fileName, setFileName] = useState('');
  const [decodedBuffer, setDecodedBuffer] = useState<AudioBuffer | null>(null);
  const [secondBuffer, setSecondBuffer] = useState<AudioBuffer | null>(null);
  const [secondFileName, setSecondFileName] = useState('');
  const [mergeMode, setMergeMode] = useState<'concat' | 'mix'>('concat');
  const [audioHeader, setAudioHeader] = useState<AudioHeaderInspection | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [gainFactor, setGainFactor] = useState(1.0);
  const [fadeInSec, setFadeInSec] = useState(1.0);
  const [fadeOutSec, setFadeOutSec] = useState(1.0);
  const [speedRate, setSpeedRate] = useState(1.0);
  const [monoDownmix, setMonoDownmix] = useState(preset === 'mono');
  const [voiceHpHz, setVoiceHpHz] = useState(preset === 'eq' ? 85 : 0);
  const [useCompressor, setUseCompressor] = useState(preset === 'compressor');
  const [noiseGateThresh, setNoiseGateThresh] = useState(preset === 'compressor' ? 0.015 : 0);
  const [toneFreq, setToneFreq] = useState(440);
  const [toneWave, setToneWave] = useState<'sine' | 'square' | 'triangle' | 'sawtooth'>('sine');
  const [toneDur, setToneDur] = useState(3);
  const [outUrl, setOutUrl] = useState('');
  const [stats, setStats] = useState<{ peakDb: number; rmsDb: number; clippingCount: number; duration: number } | null>(null);

  // Microphone recording & Web Speech dictation state
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [speechActive, setSpeechActive] = useState(false);
  const [speechLang, setSpeechLang] = useState('en-US');
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const speechRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      if (micStreamRef.current) micStreamRef.current.getTracks().forEach((t) => t.stop());
      try {
        speechRef.current?.stop();
      } catch {}
    };
  }, [outUrl]);

  // Draw crisp PCM Waveform Canvas whenever decodedBuffer changes
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas || !decodedBuffer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const data = decodedBuffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const mid = h / 2;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      const base = x * step;
      for (let j = 0; j < step && base + j < data.length; j++) {
        const v = data[base + j];
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.moveTo(x, mid + min * (mid - 4));
      ctx.lineTo(x, mid + max * (mid - 4));
    }
    ctx.stroke();
  }, [decodedBuffer]);

  const decodeLocalFile = async (file: File): Promise<{ buf: AudioBuffer; bytes: Uint8Array }> => {
    const ctx = new AudioContext();
    const arr = await file.arrayBuffer();
    const copy = new Uint8Array(arr.slice(0));
    const buf = await ctx.decodeAudioData(arr);
    await ctx.close();
    return { buf, bytes: copy };
  };

  const handleLoadAudio = async (file: File) => {
    setError('');
    if (file.size > MAX_AUDIO_BYTES) {
      setError('Audio exceeds the 50 MiB browser memory cap.');
      return;
    }
    setBusy(true);
    try {
      const rawBytes = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
      setAudioHeader(inspectAudioFileHeaders(rawBytes, file.name));
      const { buf } = await decodeLocalFile(file);
      setFileName(file.name);
      setDecodedBuffer(buf);
      setStartSec(0);
      setEndSec(Number(buf.duration.toFixed(2)));
      const st = computeAudioStats(buf.getChannelData(0));
      setStats({ ...st, duration: buf.duration });
    } catch {
      setError('Could not decode audio format in this browser. Try MP3, WAV, OGG, or M4A.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadSecondAudio = async (file: File) => {
    setError('');
    if (file.size > MAX_AUDIO_BYTES) {
      setError('Second audio track exceeds 50 MiB cap.');
      return;
    }
    setBusy(true);
    try {
      const { buf } = await decodeLocalFile(file);
      setSecondFileName(file.name);
      setSecondBuffer(buf);
    } catch {
      setError('Could not decode second audio track.');
    } finally {
      setBusy(false);
    }
  };

  const toggleMicRecording = async () => {
    setError('');
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
      if (recTimerRef.current) {
        window.clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is unavailable in this browser or context.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream);
      mediaRecRef.current = rec;
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
        try {
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
          const arr = await blob.arrayBuffer();
          const ctx = new AudioContext();
          const buf = await ctx.decodeAudioData(arr);
          await ctx.close();
          setFileName(`mic-recording-${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.wav`);
          setDecodedBuffer(buf);
          setStartSec(0);
          setEndSec(Number(buf.duration.toFixed(2)));
          setStats({ ...computeAudioStats(buf.getChannelData(0)), duration: buf.duration });
          const wav = encodePcm16Wav([buf.getChannelData(0)], buf.sampleRate);
          const wavBlob = new Blob([wav.slice().buffer], { type: 'audio/wav' });
          setOutUrl((p) => {
            if (p) URL.revokeObjectURL(p);
            return URL.createObjectURL(wavBlob);
          });
        } catch {
          setError('Microphone capture completed, but browser audio decode failed.');
        }
      };
      setRecSec(0);
      recTimerRef.current = window.setInterval(() => setRecSec((s) => s + 1), 1000);
      rec.start(250);
      setRecording(true);
    } catch {
      setError('Microphone permission denied or no audio input device detected.');
    }
  };

  const toggleSpeechDictation = () => {
    setError('');
    if (speechActive) {
      speechRef.current?.stop();
      setSpeechActive(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setError('Web Speech API dictation is not supported in this browser (try Chromium/Chrome/Edge or Safari).');
      return;
    }
    try {
      const recog = new Ctor();
      recog.continuous = true;
      recog.interimResults = true;
      recog.lang = speechLang;
      recog.onresult = (ev) => {
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) {
          txt += `${ev.results[i][0].transcript} `;
        }
        setTranscript(txt.trim());
      };
      recog.onerror = () => {
        setError('Speech recognition interrupted or microphone blocked.');
        setSpeechActive(false);
      };
      recog.onend = () => setSpeechActive(false);
      speechRef.current = recog;
      recog.start();
      setSpeechActive(true);
    } catch {
      setError('Could not start browser voice dictation.');
    }
  };

  const renderProcessedWav = async () => {
    setError('');
    setBusy(true);
    try {
      if (preset === 'tone' && !decodedBuffer) {
        const sr = 44100;
        const samples = generateSynthToneSamples(toneWave, toneFreq, toneDur, sr, 0.5);
        const wav = encodePcm16Wav([samples], sr);
        const blob = new Blob([wav.slice().buffer], { type: 'audio/wav' });
        setOutUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        setStats({ ...computeAudioStats(samples), duration: toneDur });
        return;
      }

      if (!decodedBuffer) {
        setError('Upload or record a local audio clip first.');
        return;
      }

      if (preset === 'merge' && secondBuffer) {
        const sr = decodedBuffer.sampleRate;
        const aData = decodedBuffer.getChannelData(0);
        const bData = secondBuffer.getChannelData(0);
        let merged: Float32Array;
        if (mergeMode === 'concat') {
          merged = new Float32Array(aData.length + bData.length);
          merged.set(aData, 0);
          merged.set(bData, aData.length);
        } else {
          const len = Math.max(aData.length, bData.length);
          merged = new Float32Array(len);
          for (let i = 0; i < len; i++) {
            merged[i] = Math.max(-1, Math.min(1, ((aData[i] ?? 0) + (bData[i] ?? 0)) * 0.6));
          }
        }
        const wav = encodePcm16Wav([merged], sr);
        const blob = new Blob([wav.slice().buffer], { type: 'audio/wav' });
        setOutUrl((p) => {
          if (p) URL.revokeObjectURL(p);
          return URL.createObjectURL(blob);
        });
        setStats({ ...computeAudioStats(merged), duration: merged.length / sr });
        return;
      }

      const sr = decodedBuffer.sampleRate;
      const safeStart = Math.max(0, Math.min(decodedBuffer.duration - 0.05, startSec));
      const safeEnd = Math.max(safeStart + 0.05, Math.min(decodedBuffer.duration, endSec));
      const startSample = Math.floor(safeStart * sr);
      const endSample = Math.floor(safeEnd * sr);
      const sliceLen = Math.max(1, endSample - startSample);
      const outChannelsCount = monoDownmix ? 1 : decodedBuffer.numberOfChannels;

      const rate = Math.max(0.25, Math.min(3.0, speedRate));
      const outFrames = Math.max(1, Math.floor(sliceLen / rate));
      const offline = new OfflineAudioContext(outChannelsCount, outFrames, sr);
      const tempBuf = offline.createBuffer(decodedBuffer.numberOfChannels, sliceLen, sr);

      for (let ch = 0; ch < decodedBuffer.numberOfChannels; ch++) {
        const src = new Float32Array(decodedBuffer.getChannelData(ch).subarray(startSample, endSample));
        if (noiseGateThresh > 0) {
          for (let i = 0; i < src.length; i++) {
            if (Math.abs(src[i]) < noiseGateThresh) src[i] *= 0.15;
          }
        }
        tempBuf.copyToChannel(src, ch);
      }

      const srcNode = offline.createBufferSource();
      srcNode.buffer = tempBuf;
      srcNode.playbackRate.value = rate;

      let tailNode: AudioNode = srcNode;
      if (voiceHpHz > 0) {
        const hpf = offline.createBiquadFilter();
        hpf.type = 'highpass';
        hpf.frequency.value = voiceHpHz;
        tailNode.connect(hpf);
        tailNode = hpf;
      }

      if (useCompressor) {
        const comp = offline.createDynamicsCompressor();
        comp.threshold.value = -24;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.2;
        tailNode.connect(comp);
        tailNode = comp;
      }

      const gainNode = offline.createGain();
      let peak = 0;
      if (preset === 'normalize') {
        for (let ch = 0; ch < tempBuf.numberOfChannels; ch++) {
          const d = tempBuf.getChannelData(ch);
          for (let i = 0; i < d.length; i++) {
            const a = Math.abs(d[i]);
            if (a > peak) peak = a;
          }
        }
      }
      const normGain = preset === 'normalize' && peak > 0 ? Math.min(4, 0.95 / peak) : gainFactor;
      const renderedSec = outFrames / sr;
      if (preset === 'fade') {
        gainNode.gain.setValueAtTime(0.001, 0);
        gainNode.gain.linearRampToValueAtTime(normGain, Math.min(renderedSec * 0.5, Math.max(0.05, fadeInSec)));
        const fadeOutStart = Math.max(0.05, renderedSec - fadeOutSec);
        gainNode.gain.setValueAtTime(normGain, fadeOutStart);
        gainNode.gain.linearRampToValueAtTime(0.001, renderedSec);
      } else {
        gainNode.gain.value = normGain;
      }

      tailNode.connect(gainNode);
      gainNode.connect(offline.destination);
      srcNode.start(0);

      const rendered = await offline.startRendering();
      const channels: Float32Array[] = [];
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        channels.push(rendered.getChannelData(ch));
      }
      const wav = encodePcm16Wav(channels, sr);
      const blob = new Blob([wav.slice().buffer], { type: 'audio/wav' });
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      setStats({ ...computeAudioStats(channels[0]), duration: rendered.duration });
    } catch {
      setError('Audio rendering failed in this browser.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <Music className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Local Web Audio Studio (Zero Uploads · PCM WAV Export)</span>
      </div>

      {preset === 'speech' ? (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <select value={speechLang} onChange={(e) => setSpeechLang(e.target.value)} className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="en-US">English (US)</option>
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">Hindi (हिन्दी)</option>
            </select>
            <button type="button" onClick={toggleSpeechDictation} className={`min-h-[40px] px-4 rounded-xl text-white font-semibold inline-flex items-center gap-2 ${speechActive ? 'bg-rose-700' : 'bg-blue-700'}`}>
              {speechActive ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{speechActive ? 'Stop Dictation' : 'Start Browser Voice Dictation'}</span>
            </button>
          </div>
          <textarea rows={4} value={transcript} onChange={(e) => setTranscript(e.target.value)} placeholder="Spoken words appear here locally using your browser's SpeechRecognition engine..." className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs" />
          {transcript.trim() && (
            <a
              href={`data:text/plain;charset=utf-8,${encodeURIComponent(transcript)}`}
              download="worldcalc-transcript.txt"
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Transcript .TXT</span>
            </a>
          )}
        </div>
      ) : preset === 'tone' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Waveform</label>
            <select value={toneWave} onChange={(e) => setToneWave(e.target.value as typeof toneWave)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="sine">Sine (Pure Tone)</option>
              <option value="square">Square</option>
              <option value="triangle">Triangle</option>
              <option value="sawtooth">Sawtooth</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Frequency (Hz)</label>
            <input type="number" min={20} max={20000} value={toneFreq} onChange={(e) => setToneFreq(Number(e.target.value) || 440)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Duration (sec)</label>
            <input type="number" min={0.2} max={30} step={0.1} value={toneDur} onChange={(e) => setToneDur(Number(e.target.value) || 3)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <label className="flex-1 min-w-[220px] flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <Upload className="w-4 h-4" />
              <span>{fileName ? `Track 1: ${fileName}` : 'Choose MP3 / WAV / OGG / M4A (max 50 MiB)'}</span>
              <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleLoadAudio(f); }} />
            </label>
            <button type="button" onClick={() => void toggleMicRecording()} className={`min-h-[48px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 text-white ${recording ? 'bg-rose-700' : 'bg-slate-800 hover:bg-slate-900'}`}>
              {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>{recording ? `Stop Recording (${recSec}s)` : 'Record Mic Voice'}</span>
            </button>
          </div>

          {preset === 'merge' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer font-semibold">
                <Upload className="w-4 h-4" />
                <span>{secondFileName ? `Track 2: ${secondFileName}` : 'Select Track 2 to Merge / Mix'}</span>
                <input type="file" accept="audio/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleLoadSecondAudio(f); }} />
              </label>
              <select value={mergeMode} onChange={(e) => setMergeMode(e.target.value as typeof mergeMode)} className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
                <option value="concat">Join Sequentially (Track 1 then Track 2)</option>
                <option value="mix">Overlay Stereo Mix (Track 1 + Track 2)</option>
              </select>
            </div>
          )}

          {decodedBuffer && (
            <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 p-2 space-y-1">
              <canvas ref={waveCanvasRef} width={720} height={88} className="w-full h-20 rounded" />
              <div className="text-[11px] font-mono text-slate-400 flex justify-between px-1">
                <span>{decodedBuffer.sampleRate} Hz · {decodedBuffer.numberOfChannels} ch</span>
                <span>{decodedBuffer.duration.toFixed(2)}s</span>
              </div>
            </div>
          )}

          {audioHeader && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs space-y-1">
              <div className="font-semibold text-slate-900 dark:text-white">
                Binary Format: {audioHeader.format} {audioHeader.sampleRateHz ? `· ${audioHeader.sampleRateHz} Hz · ${audioHeader.bitsPerSample}-bit` : ''}
              </div>
              <p className="text-slate-600 dark:text-slate-400">{audioHeader.privacyNote}</p>
              {audioHeader.tags.length > 0 && (
                <div className="font-mono text-[11px] text-slate-500">
                  {audioHeader.tags.map((t, i) => (
                    <span key={i} className="mr-3">{t.frame}: {t.value}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-medium mb-1">Trim Start (s)</label>
              <input type="number" min={0} step={0.1} value={startSec} onChange={(e) => setStartSec(Number(e.target.value) || 0)} className="w-full min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium mb-1">Trim End (s)</label>
              <input type="number" min={0.1} step={0.1} value={endSec} onChange={(e) => setEndSec(Number(e.target.value) || 1)} className="w-full min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium mb-1">Gain ({gainFactor.toFixed(1)}×)</label>
              <input type="range" min={0.2} max={2.5} step={0.1} value={gainFactor} onChange={(e) => setGainFactor(Number(e.target.value))} className="w-full mt-2" />
            </div>
            <div>
              <label className="block font-medium mb-1">Speed ({speedRate.toFixed(2)}×)</label>
              <input type="range" min={0.5} max={2.0} step={0.05} value={speedRate} onChange={(e) => setSpeedRate(Number(e.target.value))} className="w-full mt-2" />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={monoDownmix} onChange={(e) => setMonoDownmix(e.target.checked)} />
              <span>Downmix Mono</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input type="checkbox" checked={useCompressor} onChange={(e) => setUseCompressor(e.target.checked)} />
              <span>Broadcast Voice Compressor</span>
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Noise Gate ({noiseGateThresh.toFixed(3)}):</span>
              <input type="range" min={0} max={0.06} step={0.005} value={noiseGateThresh} onChange={(e) => setNoiseGateThresh(Number(e.target.value))} className="w-24" />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>HPF (Hz):</span>
              <input type="number" min={0} max={300} value={voiceHpHz} onChange={(e) => setVoiceHpHz(Number(e.target.value) || 0)} className="w-16 min-h-[30px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
            </label>
            {preset === 'fade' && (
              <>
                <label className="inline-flex items-center gap-1.5">
                  <span>Fade In (s):</span>
                  <input type="number" min={0} step={0.2} value={fadeInSec} onChange={(e) => setFadeInSec(Number(e.target.value) || 0)} className="w-14 min-h-[30px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span>Fade Out (s):</span>
                  <input type="number" min={0} step={0.2} value={fadeOutSec} onChange={(e) => setFadeOutSec(Number(e.target.value) || 0)} className="w-14 min-h-[30px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
                </label>
              </>
            )}
          </div>
        </>
      )}

      {preset !== 'speech' && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy} onClick={() => void renderProcessedWav()} className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold">
            {busy ? 'Rendering Audio...' : preset === 'tone' ? 'Generate & Preview WAV Tone' : preset === 'metadata' ? 'Export Clean Tag-Free WAV' : 'Process & Render WAV'}
          </button>
          {stats && (
            <div className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              Duration: {stats.duration.toFixed(2)}s · Peak: {stats.peakDb} dBFS · RMS: {stats.rmsDb} dBFS · Clips: {stats.clippingCount}
            </div>
          )}
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {outUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <audio controls src={outUrl} className="w-full" />
          <a href={outUrl} download={`worldcalc-audio-${preset}.wav`} className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download Processed .WAV</span>
          </a>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. Upgraded Legal User-Owned Video Studio Workbench
// ============================================================================
export const VideoStudioWidget: React.FC<{ preset?: string }> = ({ preset = 'snapshot' }) => {
  const [videoUrl, setVideoUrl] = useState('');
  const [extraVideoUrls, setExtraVideoUrls] = useState<string[]>([]);
  const [snapshotUrl, setSnapshotUrl] = useState('');
  const [gifUrl, setGifUrl] = useState('');
  const [wavUrl, setWavUrl] = useState('');
  const [recordedUrl, setRecordedUrl] = useState('');
  const [meta, setMeta] = useState<{ name: string; w: number; h: number; dur: number; sizeMb: number; mime: string } | null>(null);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(preset === 'rotate' ? 90 : 0);
  const [mirrorH, setMirrorH] = useState(false);
  const [mirrorV, setMirrorV] = useState(false);
  const [aspectTarget, setAspectTarget] = useState<'native' | '16:9' | '9:16' | '1:1'>(preset === 'crop' ? '1:1' : 'native');
  const [muteExport, setMuteExport] = useState(preset === 'mute');
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [bitrateMbps, setBitrateMbps] = useState(2.5);
  const [seekSec, setSeekSec] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      extraVideoUrls.forEach((u) => URL.revokeObjectURL(u));
      if (snapshotUrl) URL.revokeObjectURL(snapshotUrl);
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      if (wavUrl) URL.revokeObjectURL(wavUrl);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [videoUrl, extraVideoUrls, snapshotUrl, gifUrl, wavUrl, recordedUrl]);

  const handleVideoFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError('');
    const files = Array.from(fileList);
    if (files.reduce((s, f) => s + f.size, 0) > MAX_VIDEO_BYTES) {
      setError('Total video files exceed 120 MiB browser memory safety limit.');
      return;
    }
    const primary = files[0];
    const url = URL.createObjectURL(primary);
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => {
      setMeta({
        name: primary.name,
        w: v.videoWidth,
        h: v.videoHeight,
        dur: v.duration,
        sizeMb: Number((primary.size / (1024 * 1024)).toFixed(2)),
        mime: primary.type || 'video/*',
      });
      setVideoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      const extras = files.slice(1).map((f) => URL.createObjectURL(f));
      setExtraVideoUrls((prev) => {
        prev.forEach((u) => URL.revokeObjectURL(u));
        return extras;
      });
    };
    v.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Browser cannot decode this video container/codec. Try MP4 (H.264) or WebM.');
    };
    v.src = url;
  };

  const extractAudioTrackWav = async () => {
    if (!videoUrl) return;
    setBusy(true);
    setError('');
    try {
      const resp = await fetch(videoUrl);
      const arr = await resp.arrayBuffer();
      const ctx = new AudioContext();
      const decoded = await ctx.decodeAudioData(arr);
      await ctx.close();
      const channels: Float32Array[] = [];
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        channels.push(decoded.getChannelData(c));
      }
      const wav = encodePcm16Wav(channels, decoded.sampleRate);
      const blob = new Blob([wav.slice().buffer], { type: 'audio/wav' });
      setWavUrl((p) => {
        if (p) URL.revokeObjectURL(p);
        return URL.createObjectURL(blob);
      });
    } catch {
      setError('Could not decode audio track from this video container in browser.');
    } finally {
      setBusy(false);
    }
  };

  const exportAnimatedGif = async () => {
    if (!videoUrl || !meta) return;
    setBusy(true);
    setError('');
    try {
      const v = document.createElement('video');
      v.src = videoUrl;
      v.muted = true;
      await new Promise<void>((res, rej) => {
        v.onloadeddata = () => res();
        v.onerror = () => rej(new Error('Load error'));
      });
      const targetW = Math.min(360, meta.w);
      const targetH = Math.max(80, Math.round((meta.h / Math.max(1, meta.w)) * targetW));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas error');

      const clipDur = Math.min(4, Math.max(0.5, meta.dur - seekSec));
      const frameCount = Math.min(28, Math.max(4, Math.round(clipDur * 7)));
      const delayCs = Math.round((clipDur * 100) / frameCount);
      const frames: { width: number; height: number; rgba: Uint8ClampedArray; delayCs: number }[] = [];

      for (let i = 0; i < frameCount; i++) {
        v.currentTime = Math.min(meta.dur, seekSec + (i / frameCount) * clipDur);
        await new Promise<void>((r) => {
          v.onseeked = () => r();
        });
        ctx.drawImage(v, 0, 0, targetW, targetH);
        frames.push({
          width: targetW,
          height: targetH,
          rgba: ctx.getImageData(0, 0, targetW, targetH).data,
          delayCs,
        });
      }

      const gifBytes = encodeAnimatedGif89a(frames, 0);
      const blob = new Blob([gifBytes.slice().buffer], { type: 'image/gif' });
      setGifUrl((p) => {
        if (p) URL.revokeObjectURL(p);
        return URL.createObjectURL(blob);
      });
    } catch {
      setError('Animated GIF export failed for this video.');
    } finally {
      setBusy(false);
    }
  };

  const captureFrameOrStoryboard = async (storyboard: boolean) => {
    if (!videoUrl || !meta) return;
    setBusy(true);
    setError('');
    try {
      const v = document.createElement('video');
      v.src = videoUrl;
      v.muted = true;
      await new Promise<void>((resolve, reject) => {
        v.onloadeddata = () => resolve();
        v.onerror = () => reject(new Error('Load error'));
      });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      if (!storyboard) {
        v.currentTime = Math.min(meta.dur, Math.max(0, seekSec));
        await new Promise<void>((r) => {
          v.onseeked = () => r();
        });
        const swap = rotateDeg === 90 || rotateDeg === 270;
        canvas.width = swap ? meta.h : meta.w;
        canvas.height = swap ? meta.w : meta.h;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotateDeg * Math.PI) / 180);
        ctx.scale(mirrorH ? -1 : 1, mirrorV ? -1 : 1);
        ctx.drawImage(v, -meta.w / 2, -meta.h / 2);
      } else {
        const cols = 3;
        const rows = 2;
        const thumbW = 320;
        const thumbH = Math.max(120, Math.round((meta.h / Math.max(1, meta.w)) * thumbW));
        canvas.width = cols * thumbW;
        canvas.height = rows * thumbH;
        for (let i = 0; i < cols * rows; i++) {
          const t = ((i + 0.5) / (cols * rows)) * meta.dur;
          v.currentTime = t;
          await new Promise<void>((r) => {
            v.onseeked = () => r();
          });
          const cx = (i % cols) * thumbW;
          const cy = Math.floor(i / cols) * thumbH;
          ctx.drawImage(v, cx, cy, thumbW, thumbH);
        }
      }

      canvas.toBlob((blob) => {
        if (!blob) return;
        setSnapshotUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      }, 'image/png');
    } catch {
      setError('Frame extraction failed.');
    } finally {
      setBusy(false);
    }
  };

  const reencodeWebM = async () => {
    if (!videoUrl || !meta) return;
    if (typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder API is not supported in this browser.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const sources = [videoUrl, ...extraVideoUrls];
      const canvas = document.createElement('canvas');
      let outW = meta.w;
      let outH = meta.h;
      if (aspectTarget === '1:1') outW = outH = Math.min(meta.w, meta.h);
      else if (aspectTarget === '16:9') outH = Math.min(meta.h, Math.round((meta.w * 9) / 16));
      else if (aspectTarget === '9:16') outW = Math.min(meta.w, Math.round((meta.h * 9) / 16));
      const swap = rotateDeg === 90 || rotateDeg === 270;
      canvas.width = Math.min(1280, swap ? outH : outW);
      canvas.height = Math.min(1280, swap ? outW : outH);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const stream = canvas.captureStream(24);
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream, {
        mimeType: 'video/webm',
        videoBitsPerSecond: Math.round(bitrateMbps * 1_000_000),
      });
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const donePromise = new Promise<void>((resolve) => {
        rec.onstop = () => resolve();
      });
      rec.start(250);

      for (let sIdx = 0; sIdx < sources.length; sIdx++) {
        const v = document.createElement('video');
        v.src = sources[sIdx];
        v.muted = muteExport || true;
        v.playbackRate = playbackSpeed;
        await new Promise<void>((r) => {
          v.onloadeddata = () => r();
        });
        if (sIdx === 0 && seekSec > 0 && seekSec < v.duration) {
          v.currentTime = seekSec;
          await new Promise<void>((r) => {
            v.onseeked = () => r();
          });
        }

        let raf = 0;
        const drawLoop = () => {
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((rotateDeg * Math.PI) / 180);
          ctx.scale(mirrorH ? -1 : 1, mirrorV ? -1 : 1);
          ctx.drawImage(v, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
          ctx.restore();
          if (!v.paused && !v.ended) raf = requestAnimationFrame(drawLoop);
        };

        await v.play();
        drawLoop();
        const maxMs = Math.min(12000, Math.max(1000, ((v.duration - (sIdx === 0 ? seekSec : 0)) / playbackSpeed) * 1000));
        await new Promise<void>((resolve) => {
          const t = setTimeout(() => {
            v.pause();
            cancelAnimationFrame(raf);
            resolve();
          }, maxMs);
          v.onended = () => {
            clearTimeout(t);
            cancelAnimationFrame(raf);
            resolve();
          };
        });
      }

      if (rec.state !== 'inactive') rec.stop();
      await donePromise;
      const blob = new Blob(chunks, { type: 'video/webm' });
      setRecordedUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch {
      setError('Local WebM encoding failed in this browser.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <Film className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Local User-Owned Video Workbench (No DRM Bypass · Zero Uploads)</span>
      </div>

      <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
        <Upload className="w-4 h-4" />
        <span>
          {meta
            ? `${meta.name}${extraVideoUrls.length ? ` + ${extraVideoUrls.length} clip(s)` : ''} (${meta.w}×${meta.h} · ${meta.dur.toFixed(1)}s · ${meta.sizeMb} MB)`
            : preset === 'merge'
            ? 'Select 2 or more MP4 / WebM clips to merge (max 120 MiB total)'
            : 'Select local MP4 / WebM / MOV video (max 120 MiB)'}
        </span>
        <input
          type="file"
          multiple={preset === 'merge'}
          accept="video/mp4,video/webm,video/quicktime,video/*"
          className="sr-only"
          onChange={(e) => handleVideoFiles(e.target.files)}
        />
      </label>

      {meta && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block font-medium mb-1">Start (sec)</label>
            <input type="number" min={0} max={meta.dur} step={0.1} value={seekSec} onChange={(e) => setSeekSec(Number(e.target.value) || 0)} className="w-full min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Rotate</label>
            <select value={rotateDeg} onChange={(e) => setRotateDeg(Number(e.target.value) as typeof rotateDeg)} className="w-full min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value={0}>0 deg</option>
              <option value={90}>90 deg</option>
              <option value={180}>180 deg</option>
              <option value={270}>270 deg</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Aspect</label>
            <select value={aspectTarget} onChange={(e) => setAspectTarget(e.target.value as typeof aspectTarget)} className="w-full min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value="native">Original</option>
              <option value="16:9">16:9 Landscape</option>
              <option value="9:16">9:16 Vertical</option>
              <option value="1:1">1:1 Square</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Speed ({playbackSpeed.toFixed(2)}×)</label>
            <input type="range" min={0.5} max={2.0} step={0.25} value={playbackSpeed} onChange={(e) => setPlaybackSpeed(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div>
            <label className="block font-medium mb-1">Bitrate ({bitrateMbps} Mbps)</label>
            <input type="range" min={0.5} max={5.0} step={0.5} value={bitrateMbps} onChange={(e) => setBitrateMbps(Number(e.target.value))} className="w-full mt-2" />
          </div>
          <div className="flex flex-wrap items-center gap-4 pt-3">
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={mirrorH} onChange={(e) => setMirrorH(e.target.checked)} />
              <span>Flip Horizontal</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={mirrorV} onChange={(e) => setMirrorV(e.target.checked)} />
              <span>Flip Vertical</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input type="checkbox" checked={muteExport} onChange={(e) => setMuteExport(e.target.checked)} />
              <span>Mute Audio</span>
            </label>
          </div>
        </div>
      )}

      {meta && preset === 'inspect' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div><span className="text-slate-500 block">Resolution</span>{meta.w} × {meta.h} px</div>
          <div><span className="text-slate-500 block">Duration</span>{meta.dur.toFixed(2)} sec</div>
          <div><span className="text-slate-500 block">File Size</span>{meta.sizeMb} MiB</div>
          <div><span className="text-slate-500 block">Est. Bitrate</span>{((meta.sizeMb * 8) / Math.max(0.1, meta.dur)).toFixed(2)} Mbps</div>
        </div>
      )}

      {meta && (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => void captureFrameOrStoryboard(preset === 'storyboard')} className="min-h-[38px] px-3.5 rounded-lg bg-blue-700 text-white text-xs font-semibold">
            {preset === 'storyboard' ? 'Generate 6-Frame Storyboard PNG' : 'Capture Frame PNG'}
          </button>
          <button type="button" disabled={busy} onClick={() => void extractAudioTrackWav()} className="min-h-[38px] px-3.5 rounded-lg bg-slate-800 text-white text-xs font-semibold">
            {busy ? 'Working...' : 'Extract Audio -> .WAV'}
          </button>
          <button type="button" disabled={busy} onClick={() => void exportAnimatedGif()} className="min-h-[38px] px-3.5 rounded-lg bg-indigo-700 text-white text-xs font-semibold">
            {busy ? 'Encoding GIF...' : 'Create Animated .GIF (up to 4s)'}
          </button>
          <button type="button" disabled={busy} onClick={() => void reencodeWebM()} className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold">
            {busy ? 'Encoding WebM...' : preset === 'merge' ? 'Merge Clips -> .WebM' : 'Export Edited .WebM'}
          </button>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {wavUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <audio controls src={wavUrl} className="w-full" />
          <a href={wavUrl} download="worldcalc-video-audio.wav" className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download Extracted Audio .WAV</span>
          </a>
        </div>
      )}

      {gifUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <img src={gifUrl} alt="Animated GIF preview" className="max-h-60 rounded border border-slate-200 dark:border-slate-800" />
          <a href={gifUrl} download="worldcalc-clip.gif" className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download Animated .GIF</span>
          </a>
        </div>
      )}

      {snapshotUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <img src={snapshotUrl} alt="Extracted video frame" className="max-h-60 rounded border border-slate-200 dark:border-slate-800" />
          <a href={snapshotUrl} download="worldcalc-video-frame.png" className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download Frame PNG</span>
          </a>
        </div>
      )}

      {recordedUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <video controls src={recordedUrl} className="max-h-60 w-full rounded" />
          <a href={recordedUrl} download="worldcalc-edited-clip.webm" className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download .WebM Clip</span>
          </a>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. Upgraded Canvas 2D Image Studio Workbench
// ============================================================================
export const ImageStudioWidget: React.FC<{ preset?: string }> = ({ preset = 'crop-rotate' }) => {
  const [imgSrc, setImgSrc] = useState('');
  const [fileName, setFileName] = useState('');
  const [origBytes, setOrigBytes] = useState(0);
  const [headerInfo, setHeaderInfo] = useState<ImageHeaderInspection | null>(null);
  const [rotateDeg, setRotateDeg] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [blurPx, setBlurPx] = useState(0);
  const [sharpenAmount, setSharpenAmount] = useState(preset === 'sharpen-blur' ? 0.5 : 0);
  const [cropAspect, setCropAspect] = useState<'none' | '1:1' | '4:3' | '16:9'>(preset === 'pixel-crop' ? '1:1' : 'none');
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp' | 'image/avif'>(
    preset === 'format-export' ? 'image/webp' : 'image/png'
  );
  const [exportQuality, setExportQuality] = useState(0.86);
  const [watermarkText, setWatermarkText] = useState(preset === 'watermark' ? 'WORLD CALCULATOR' : '');
  const [chromaTolerance, setChromaTolerance] = useState(preset === 'chroma-bg' || preset === 'replace-bg' ? 35 : 0);
  const [fillBgMode, setFillBgMode] = useState<'transparent' | 'solid'>(preset === 'replace-bg' ? 'solid' : 'transparent');
  const [replaceColor, setReplaceColor] = useState('#ffffff');
  const [svgInput, setSvgInput] = useState(
    preset === 'svg-raster'
      ? '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" rx="32" fill="#06070a"/><text x="128" y="144" font-size="72" text-anchor="middle" fill="#38bdf8" font-family="sans-serif">WC</text></svg>'
      : ''
  );
  const [rasterScale, setRasterScale] = useState(2);
  const [outUrl, setOutUrl] = useState('');
  const [outBytes, setOutBytes] = useState(0);
  const [base64Out, setBase64Out] = useState('');
  const [palette, setPalette] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (outUrl) URL.revokeObjectURL(outUrl);
    };
  }, [outUrl]);

  const handleFile = async (file: File) => {
    setError('');
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Image exceeds 25 MiB limit.');
      return;
    }
    setFileName(file.name);
    setOrigBytes(file.size);
    const bytes = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
    setHeaderInfo(inspectImageFileHeaders(bytes));
    const reader = new FileReader();
    reader.onload = () => setImgSrc(String(reader.result));
    reader.readAsDataURL(file);
  };

  const renderStudio = () => {
    setError('');
    const source =
      preset === 'svg-raster' && svgInput.trim()
        ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgInput.trim())}`
        : imgSrc;
    if (!source) {
      setError('Select a local image or provide SVG markup first.');
      return;
    }

    const img = new window.Image();
    img.onload = () => {
      const swap = rotateDeg === 90 || rotateDeg === 270;
      const scale = preset === 'svg-raster' ? rasterScale : 1;
      let w = Math.max(1, Math.round((swap ? img.height : img.width) * scale));
      let h = Math.max(1, Math.round((swap ? img.width : img.height) * scale));

      // Center crop aspect computation
      let cropW = img.width;
      let cropH = img.height;
      if (cropAspect !== 'none') {
        const targetRatio = cropAspect === '1:1' ? 1 : cropAspect === '4:3' ? 4 / 3 : 16 / 9;
        if (img.width / img.height > targetRatio) {
          cropW = Math.round(img.height * targetRatio);
        } else {
          cropH = Math.round(img.width / targetRatio);
        }
        w = Math.max(1, Math.round((swap ? cropH : cropW) * scale));
        h = Math.max(1, Math.round((swap ? cropW : cropH) * scale));
      }
      const sx = Math.round((img.width - cropW) / 2);
      const sy = Math.round((img.height - cropH) / 2);

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) grayscale(${grayscale}%) blur(${blurPx}px)`;
      ctx.translate(w / 2, h / 2);
      ctx.rotate((rotateDeg * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, 1);
      ctx.drawImage(
        img,
        sx,
        sy,
        cropW,
        cropH,
        (-cropW * scale) / 2,
        (-cropH * scale) / 2,
        cropW * scale,
        cropH * scale
      );
      ctx.restore();

      // Optional 3x3 sharpening convolution kernel
      if (sharpenAmount > 0 && w * h <= 4_000_000) {
        const srcData = ctx.getImageData(0, 0, w, h);
        const dstData = ctx.createImageData(w, h);
        const s = srcData.data;
        const d = dstData.data;
        const a = sharpenAmount;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
              d[idx] = s[idx];
              d[idx + 1] = s[idx + 1];
              d[idx + 2] = s[idx + 2];
              d[idx + 3] = s[idx + 3];
              continue;
            }
            for (let c = 0; c < 3; c++) {
              const center = s[idx + c];
              const neighbors =
                s[((y - 1) * w + x) * 4 + c] +
                s[((y + 1) * w + x) * 4 + c] +
                s[(y * w + (x - 1)) * 4 + c] +
                s[(y * w + (x + 1)) * 4 + c];
              const sharp = center * (1 + 4 * a) - neighbors * a;
              d[idx + c] = Math.max(0, Math.min(255, Math.round(sharp)));
            }
            d[idx + 3] = s[idx + 3];
          }
        }
        ctx.putImageData(dstData, 0, 0);
      }

      if (chromaTolerance > 0) {
        const imgData = ctx.getImageData(0, 0, w, h);
        const d = imgData.data;
        const r0 = d[0], g0 = d[1], b0 = d[2];
        const hexFill = replaceColor.replace('#', '');
        const fr = parseInt(hexFill.slice(0, 2), 16) || 255;
        const fg = parseInt(hexFill.slice(2, 4), 16) || 255;
        const fb = parseInt(hexFill.slice(4, 6), 16) || 255;

        for (let i = 0; i < d.length; i += 4) {
          const dist = Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0);
          if (dist < chromaTolerance * 3) {
            if (fillBgMode === 'solid') {
              d[i] = fr;
              d[i + 1] = fg;
              d[i + 2] = fb;
              d[i + 3] = 255;
            } else {
              d[i + 3] = 0;
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      if (watermarkText.trim()) {
        ctx.save();
        ctx.font = `bold ${Math.max(16, Math.round(w / 22))}px sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 2;
        ctx.textAlign = 'right';
        ctx.strokeText(watermarkText.trim(), w - 20, h - 20);
        ctx.fillText(watermarkText.trim(), w - 20, h - 20);
        ctx.restore();
      }

      // Extract 6 quantized dominant palette swatches
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = 24;
      sampleCanvas.height = 24;
      const sctx = sampleCanvas.getContext('2d');
      if (sctx) {
        sctx.drawImage(canvas, 0, 0, 24, 24);
        const px = sctx.getImageData(0, 0, 24, 24).data;
        const buckets = new Map<string, number>();
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 128) continue;
          const r = (px[i] >> 4) << 4;
          const g = (px[i + 1] >> 4) << 4;
          const b = (px[i + 2] >> 4) << 4;
          const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
          buckets.set(hex, (buckets.get(hex) || 0) + 1);
        }
        setPalette(
          Array.from(buckets.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([hHex]) => hHex)
        );
      }

      if (preset === 'base64') {
        setBase64Out(canvas.toDataURL(exportFormat, exportQuality));
      }

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            setError(`Browser does not support encoding ${exportFormat}. Try WebP or PNG.`);
            return;
          }
          setOutBytes(blob.size);
          setOutUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
        },
        exportFormat,
        exportQuality
      );
    };
    img.onerror = () => setError('Could not render image or SVG input.');
    img.src = source;
  };

  const outExt = exportFormat.split('/')[1] === 'jpeg' ? 'jpg' : exportFormat.split('/')[1] || 'png';

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <ImageIcon className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Canvas 2D Image Studio (EXIF-Free Export · Zero Uploads)</span>
      </div>

      {preset === 'svg-raster' ? (
        <div className="space-y-2 text-xs">
          <label className="block font-medium">SVG Markup</label>
          <textarea rows={4} value={svgInput} onChange={(e) => setSvgInput(e.target.value)} className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs" />
          <label className="inline-flex items-center gap-2">
            <span>Scale Factor:</span>
            <select value={rasterScale} onChange={(e) => setRasterScale(Number(e.target.value))} className="min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
              <option value={1}>1×</option>
              <option value={2}>2× Retina</option>
              <option value={4}>4× Print</option>
            </select>
          </label>
        </div>
      ) : (
        <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
          <Upload className="w-4 h-4" />
          <span>{fileName ? `Replace "${fileName}"` : 'Select PNG / JPEG / WebP / AVIF image (max 25 MiB)'}</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); }} />
        </label>
      )}

      {headerInfo && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs space-y-1">
          <div className="font-semibold text-slate-900 dark:text-white">
            Header Format: {headerInfo.format} {headerInfo.width ? `· ${headerInfo.width}×${headerInfo.height} px` : ''}
          </div>
          <p className="text-slate-600 dark:text-slate-400">{headerInfo.privacyAdvice}</p>
          {headerInfo.details.length > 0 && (
            <div className="font-mono text-[11px] text-slate-500">{headerInfo.details.join(' · ')}</div>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block font-medium mb-1">Crop Aspect</label>
          <select value={cropAspect} onChange={(e) => setCropAspect(e.target.value as typeof cropAspect)} className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="none">Full Original</option>
            <option value="1:1">1:1 Square</option>
            <option value="4:3">4:3 Photo</option>
            <option value="16:9">16:9 Widescreen</option>
          </select>
        </div>
        <div>
          <label className="block font-medium mb-1">Rotate</label>
          <select value={rotateDeg} onChange={(e) => setRotateDeg(Number(e.target.value) as typeof rotateDeg)} className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value={0}>0 deg</option>
            <option value={90}>90 deg</option>
            <option value={180}>180 deg</option>
            <option value={270}>270 deg</option>
          </select>
        </div>
        <div>
          <label className="block font-medium mb-1">Output Format</label>
          <select value={exportFormat} onChange={(e) => setExportFormat(e.target.value as typeof exportFormat)} className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="image/png">PNG (Lossless)</option>
            <option value="image/webp">WebP (Compact)</option>
            <option value="image/jpeg">JPEG (Photo)</option>
            <option value="image/avif">AVIF (Modern)</option>
          </select>
        </div>
        <div>
          <label className="block font-medium mb-1">Quality ({Math.round(exportQuality * 100)}%)</label>
          <input type="range" min={0.2} max={1} step={0.05} value={exportQuality} onChange={(e) => setExportQuality(Number(e.target.value))} className="w-full mt-2" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div>
          <label className="block font-medium mb-1">Brightness ({brightness}%)</label>
          <input type="range" min={50} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full mt-1" />
        </div>
        <div>
          <label className="block font-medium mb-1">Contrast ({contrast}%)</label>
          <input type="range" min={50} max={180} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full mt-1" />
        </div>
        <div>
          <label className="block font-medium mb-1">Saturation ({saturation}%)</label>
          <input type="range" min={0} max={200} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full mt-1" />
        </div>
        <div>
          <label className="block font-medium mb-1">Grayscale ({grayscale}%)</label>
          <input type="range" min={0} max={100} value={grayscale} onChange={(e) => setGrayscale(Number(e.target.value))} className="w-full mt-1" />
        </div>
        <div>
          <label className="block font-medium mb-1">Blur ({blurPx}px)</label>
          <input type="range" min={0} max={12} value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} className="w-full mt-1" />
        </div>
        <div>
          <label className="block font-medium mb-1">Sharpen ({sharpenAmount.toFixed(1)})</label>
          <input type="range" min={0} max={1} step={0.1} value={sharpenAmount} onChange={(e) => setSharpenAmount(Number(e.target.value))} className="w-full mt-1" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <input value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} placeholder="Optional Watermark Stamp" className="min-h-[36px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
        <div className="flex items-center gap-2">
          <span>Backdrop Tol ({chromaTolerance}):</span>
          <input type="range" min={0} max={90} value={chromaTolerance} onChange={(e) => setChromaTolerance(Number(e.target.value))} className="flex-1" />
          <select value={fillBgMode} onChange={(e) => setFillBgMode(e.target.value as typeof fillBgMode)} className="min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value="transparent">Transparent</option>
            <option value="solid">Solid Fill</option>
          </select>
          {fillBgMode === 'solid' && (
            <input type="color" value={replaceColor} onChange={(e) => setReplaceColor(e.target.value)} aria-label="Replacement backdrop color" className="h-[34px] w-10 rounded border border-slate-300" />
          )}
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} />
          <span>Mirror Horizontal</span>
        </label>
      </div>

      <button type="button" onClick={renderStudio} className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold">
        Render Clean Output (.{outExt.toUpperCase()})
      </button>

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {palette.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {palette.map((hex) => (
            <div key={hex} className="flex items-center gap-1.5 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono">
              <span className="w-3.5 h-3.5 rounded-xs border border-slate-300" style={{ backgroundColor: hex }} />
              <span>{hex}</span>
            </div>
          ))}
        </div>
      )}

      {outUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
          <img src={outUrl} alt="Processed studio preview" className="max-h-56 rounded border border-slate-200 dark:border-slate-800" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-slate-600 dark:text-slate-400">
              Output: {(outBytes / 1024).toFixed(1)} KB
              {origBytes > 0 ? ` (vs ${(origBytes / 1024).toFixed(1)} KB original · ${(((origBytes - outBytes) / origBytes) * 100).toFixed(1)}% delta)` : ''}
            </span>
            <a href={outUrl} download={`worldcalc-${preset}.${outExt}`} className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" />
              <span>Download .{outExt.toUpperCase()} (EXIF Stripped)</span>
            </a>
          </div>
        </div>
      )}

      {base64Out && (
        <textarea readOnly rows={3} value={base64Out} className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]" />
      )}
    </div>
  );
};

// ============================================================================
// 4. Real Client-Side PDF Studio Workbench (Powered by pdf-lib)
// ============================================================================
export const PdfStudioWidget: React.FC<{ preset?: string }> = ({ preset = 'merge' }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageRange, setPageRange] = useState('1-2');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [metaTitle, setMetaTitle] = useState('WORLD CALCULATOR Document');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [plainText, setPlainText] = useState('WORLD CALCULATOR Offline PDF Export\n\nWrite notes or plain text here to compile into a clean A4 PDF directly in your browser.');
  const [pdfUrl, setPdfUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const runPdfAction = async () => {
    setError('');
    setSummary('');
    setBusy(true);
    try {
      const totalBytes = files.reduce((s, f) => s + f.size, 0);
      if (totalBytes > MAX_PDF_BYTES) {
        setError('Total files exceed the 50 MiB browser memory limit.');
        return;
      }

      let outDoc: PDFDocument;

      if (preset === 'text-to-pdf') {
        outDoc = await PDFDocument.create();
        const font = await outDoc.embedFont(StandardFonts.Helvetica);
        const lines = plainText.split('\n');
        let page = outDoc.addPage([595.28, 841.89]); // A4
        let y = 790;
        for (const rawLine of lines) {
          const wrapped = rawLine.match(/.{1,82}/g) ?? [''];
          for (const seg of wrapped) {
            if (y < 60) {
              page = outDoc.addPage([595.28, 841.89]);
              y = 790;
            }
            page.drawText(seg, { x: 48, y, size: 11, font, color: rgb(0.1, 0.12, 0.18) });
            y -= 17;
          }
        }
        setSummary(`Generated ${outDoc.getPageCount()} A4 page(s) locally.`);
      } else if (preset === 'images-to-pdf') {
        if (files.length === 0) {
          setError('Select one or more PNG/JPEG images.');
          return;
        }
        outDoc = await PDFDocument.create();
        for (const f of files) {
          const bytes = await f.arrayBuffer();
          const img = f.type.includes('png') ? await outDoc.embedPng(bytes) : await outDoc.embedJpg(bytes);
          const page = outDoc.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        setSummary(`Compiled ${files.length} image(s) into a ${outDoc.getPageCount()}-page PDF.`);
      } else if (preset === 'merge') {
        if (files.length < 2) {
          setError('Select at least 2 PDF files to merge.');
          return;
        }
        outDoc = await PDFDocument.create();
        for (const f of files) {
          const src = await PDFDocument.load(await f.arrayBuffer());
          const copied = await outDoc.copyPages(src, src.getPageIndices());
          copied.forEach((p) => outDoc.addPage(p));
        }
        setSummary(`Merged ${files.length} PDF files (${outDoc.getPageCount()} total pages).`);
      } else {
        if (files.length === 0) {
          setError('Select a local PDF file first.');
          return;
        }
        const src = await PDFDocument.load(await files[0].arrayBuffer());
        const pageCount = src.getPageCount();

        if (preset === 'split' || preset === 'reorder') {
          const parsed = parsePageRanges(pageRange, pageCount);
          if (parsed.error) {
            setError(parsed.error);
            return;
          }
          outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(src, parsed.pages);
          copied.forEach((p) => outDoc.addPage(p));
          setSummary(`Extracted ${copied.length} of ${pageCount} pages.`);
        } else {
          outDoc = src;
          const pages = outDoc.getPages();
          if (preset === 'rotate') {
            pages.forEach((p) => p.setRotation(degrees((p.getRotation().angle + rotateAngle) % 360)));
            setSummary(`Rotated all ${pages.length} page(s) by ${rotateAngle} deg.`);
          } else if (preset === 'watermark') {
            const font = await outDoc.embedFont(StandardFonts.HelveticaBold);
            pages.forEach((p) => {
              const { width, height } = p.getSize();
              p.drawText(watermarkText.trim() || 'DRAFT', {
                x: width * 0.22,
                y: height * 0.48,
                size: 38,
                font,
                color: rgb(0.55, 0.6, 0.7),
                opacity: 0.3,
                rotate: degrees(35),
              });
            });
            setSummary(`Stamped watermark across ${pages.length} page(s).`);
          } else if (preset === 'page-numbers') {
            const font = await outDoc.embedFont(StandardFonts.Helvetica);
            pages.forEach((p, idx) => {
              const { width } = p.getSize();
              p.drawText(`Page ${idx + 1} of ${pages.length}`, {
                x: width / 2 - 34,
                y: 22,
                size: 10,
                font,
                color: rgb(0.3, 0.35, 0.45),
              });
            });
            setSummary(`Added footers across ${pages.length} page(s).`);
          } else if (preset === 'metadata') {
            outDoc.setTitle(metaTitle.trim());
            outDoc.setAuthor(metaAuthor.trim());
            outDoc.setCreator('WORLD CALCULATOR Local PDF Studio');
            outDoc.setProducer('pdf-lib (Client Browser)');
            setSummary(`Updated/cleaned PDF metadata (${pages.length} pages).`);
          }
        }
      }

      const outBytes = await outDoc.save();
      const blob = new Blob([outBytes.slice().buffer], { type: 'application/pdf' });
      setPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    } catch {
      setError('Could not read or process PDF. Encrypted or password-protected PDFs require decryption first.');
    } finally {
      setBusy(false);
    }
  };

  const acceptAttr = preset === 'images-to-pdf' ? 'image/png,image/jpeg' : 'application/pdf,.pdf';
  const multiAttr = preset === 'merge' || preset === 'images-to-pdf';

  return (
    <div className="mt-5 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
        <FileText className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Real Browser PDF Workbench (pdf-lib · 0 KB Uploaded)</span>
      </div>

      {preset === 'text-to-pdf' ? (
        <textarea rows={5} value={plainText} onChange={(e) => setPlainText(e.target.value)} className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
      ) : (
        <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 border-dashed border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 cursor-pointer hover:border-blue-600 text-xs font-semibold text-blue-700 dark:text-blue-400">
          <Upload className="w-4 h-4" />
          <span>{files.length > 0 ? `${files.length} file(s) ready: ${files.map((f) => f.name).join(', ')}` : `Choose ${preset === 'images-to-pdf' ? 'PNG / JPEG images' : 'PDF file(s)'} (max 50 MiB)`}</span>
          <input type="file" multiple={multiAttr} accept={acceptAttr} className="sr-only" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        </label>
      )}

      {(preset === 'split' || preset === 'reorder') && (
        <div className="text-xs space-y-1">
          <label className="block font-medium">Page Ranges to Keep / Order (e.g., 1-3, 5)</label>
          <input value={pageRange} onChange={(e) => setPageRange(e.target.value)} className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono" />
        </div>
      )}

      {preset === 'rotate' && (
        <div className="text-xs space-y-1">
          <label className="block font-medium">Rotation Angle</label>
          <select value={rotateAngle} onChange={(e) => setRotateAngle(Number(e.target.value) as typeof rotateAngle)} className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900">
            <option value={90}>90 deg Clockwise</option>
            <option value={180}>180 deg</option>
            <option value={270}>270 deg (90 Counter-Clockwise)</option>
          </select>
        </div>
      )}

      {preset === 'watermark' && (
        <div className="text-xs space-y-1">
          <label className="block font-medium">Watermark Stamp Text</label>
          <input value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
        </div>
      )}

      {preset === 'metadata' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="PDF Title" className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
          <input value={metaAuthor} onChange={(e) => setMetaAuthor(e.target.value)} placeholder="PDF Author (leave blank to scrub)" className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
        </div>
      )}

      <button type="button" disabled={busy} onClick={() => void runPdfAction()} className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold">
        {busy ? 'Building PDF...' : 'Process & Build Downloadable PDF'}
      </button>

      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}

      {pdfUrl && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            {summary || 'PDF ready.'}
          </span>
          <a href={pdfUrl} download={`worldcalc-${preset}.pdf`} className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Download .PDF</span>
          </a>
        </div>
      )}
    </div>
  );
};
