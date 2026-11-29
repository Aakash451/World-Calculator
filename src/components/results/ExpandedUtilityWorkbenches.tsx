import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { PDFDocument } from 'pdf-lib';
import { Archive, Check, Copy, Download, FileSignature, Music, Scissors, Shield, Sliders, Sparkles, Upload } from 'lucide-react';
import { encodePcm16Wav } from '../../core/phase2/mediaAndDocHelpers';
import { buildUncompressedZip } from '../../core/phase2/videoPart1Helpers';
import {
  buildIcsEventPayload,
  buildVCardPayload,
  buildWifiQrPayload,
  encodeCode128BSvg,
  encodeEan13Svg,
  ParsedZipEntry,
  parseZipCentralDirectory,
} from '../../core/phase2/expandedUtilityHelpers';

function downloadBytes(bytes: Uint8Array, filename: string, mime: string): void {
  const safeCopy = new Uint8Array(bytes);
  const blob = new Blob([safeCopy], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function downloadTextFile(text: string, filename: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function getAudioContextCtor(): typeof AudioContext {
  return window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
}

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        reject(new Error('Could not encode canvas PNG.'));
        return;
      }
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, 'image/png');
  });
}

// 1. Binaural / Noise / Metronome WAV Studio
const BinauralNoiseMetronomeStudio: React.FC = () => {
  const [mode, setMode] = useState<'binaural' | 'white' | 'pink' | 'metronome'>('binaural');
  const [carrierHz, setCarrierHz] = useState(220);
  const [beatHz, setBeatHz] = useState(10);
  const [bpm, setBpm] = useState(120);
  const [durationSec, setDurationSec] = useState(8);
  const [audioUrl, setAudioUrl] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  const generateTrack = () => {
    const sampleRate = 44100;
    const total = Math.max(4410, Math.min(30, durationSec) * sampleRate);
    const left = new Float32Array(total);
    const right = new Float32Array(total);

    if (mode === 'binaural') {
      const fL = Math.max(40, carrierHz);
      const fR = Math.max(40, carrierHz + beatHz);
      for (let i = 0; i < total; i++) {
        const t = i / sampleRate;
        const env = Math.min(1, i / (sampleRate * 0.03), (total - 1 - i) / (sampleRate * 0.03));
        left[i] = Math.sin(2 * Math.PI * fL * t) * 0.35 * env;
        right[i] = Math.sin(2 * Math.PI * fR * t) * 0.35 * env;
      }
      setStatus(`Synthesized ${durationSec}s stereo binaural track (${fL} Hz L / ${fR} Hz R, ${beatHz} Hz beat).`);
    } else if (mode === 'white') {
      for (let i = 0; i < total; i++) {
        const s = (Math.random() * 2 - 1) * 0.25;
        left[i] = s;
        right[i] = (Math.random() * 2 - 1) * 0.25;
      }
      setStatus(`Synthesized ${durationSec}s stereo white noise WAV.`);
    } else if (mode === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < total; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
        b6 = white * 0.115926;
        left[i] = Math.max(-1, Math.min(1, pink));
        right[i] = left[i];
      }
      setStatus(`Synthesized ${durationSec}s calibrated pink noise WAV.`);
    } else {
      const intervalSamples = Math.max(2000, Math.round((60 / Math.max(30, Math.min(240, bpm))) * sampleRate));
      const clickLen = Math.round(sampleRate * 0.035);
      for (let beatIdx = 0; beatIdx * intervalSamples < total; beatIdx++) {
        const start = beatIdx * intervalSamples;
        const isDownbeat = beatIdx % 4 === 0;
        const freq = isDownbeat ? 1320 : 880;
        for (let k = 0; k < clickLen && start + k < total; k++) {
          const decay = Math.exp((-k / clickLen) * 6);
          const v = Math.sin((2 * Math.PI * freq * k) / sampleRate) * 0.7 * decay;
          left[start + k] = v;
          right[start + k] = v;
        }
      }
      setStatus(`Synthesized ${durationSec}s metronome click track at ${bpm} BPM (4/4 accent).`);
    }

    const wav = encodePcm16Wav([left, right], sampleRate);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const nextUrl = URL.createObjectURL(new Blob([new Uint8Array(wav)], { type: 'audio/wav' }));
    setAudioUrl(nextUrl);
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Music className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Acoustic Synthesizer, Binaural Beat &amp; Metronome WAV Maker</span>
        </div>
        <span className="text-xs font-mono text-slate-600 dark:text-slate-400">44.1 kHz Stereo PCM</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Generator Mode</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as typeof mode)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-slate-100"
          >
            <option value="binaural">Stereo Binaural Beat</option>
            <option value="white">White Noise Masking</option>
            <option value="pink">Pink Noise (1/f Focus)</option>
            <option value="metronome">Metronome Click Track</option>
          </select>
        </div>

        {mode === 'binaural' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Carrier Pitch (Hz)</label>
              <input
                type="number"
                value={carrierHz}
                min={50}
                max={1200}
                onChange={(e) => setCarrierHz(Number(e.target.value) || 220)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Beat Offset (Hz)</label>
              <input
                type="number"
                value={beatHz}
                min={1}
                max={40}
                onChange={(e) => setBeatHz(Number(e.target.value) || 10)}
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
          </>
        )}

        {mode === 'metronome' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tempo (BPM)</label>
            <input
              type="number"
              value={bpm}
              min={30}
              max={240}
              onChange={(e) => setBpm(Number(e.target.value) || 120)}
              className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Duration (Seconds, max 30)</label>
          <input
            type="number"
            value={durationSec}
            min={1}
            max={30}
            onChange={(e) => setDurationSec(Math.max(1, Math.min(30, Number(e.target.value) || 8)))}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={generateTrack}
          className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>Synthesize WAV Track</span>
        </button>
        {audioUrl && (
          <a
            href={audioUrl}
            download={`world-calculator-${mode}.wav`}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download WAV</span>
          </a>
        )}
      </div>

      {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
      {audioUrl && <audio controls src={audioUrl} className="w-full" />}
    </div>
  );
};

// 2. Audio Reverse & Channel Splitter
const AudioTransformStudio: React.FC<{ mode: 'reverse' | 'channel-split' }> = ({ mode }) => {
  const [repeats, setRepeats] = useState(2);
  const [channelPick, setChannelPick] = useState<'left' | 'right' | 'mid' | 'side'>('left');
  const [status, setStatus] = useState('');
  const [audioUrl, setAudioUrl] = useState('');

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  const handleFile = async (file: File) => {
    if (file.size > 40 * 1024 * 1024) {
      setStatus('Select a local audio file under 40 MiB.');
      return;
    }
    const Ctor = getAudioContextCtor();
    const ctx = new Ctor();
    try {
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer());
      if (mode === 'reverse') {
        const loopCount = Math.max(1, Math.min(8, repeats));
        const len = decoded.length;
        const outChannels: Float32Array[] = [];
        for (let c = 0; c < decoded.numberOfChannels; c++) {
          const src = decoded.getChannelData(c);
          const dst = new Float32Array(len * loopCount);
          for (let r = 0; r < loopCount; r++) {
            for (let i = 0; i < len; i++) {
              dst[r * len + i] = src[len - 1 - i];
            }
          }
          outChannels.push(dst);
        }
        const wav = encodePcm16Wav(outChannels, decoded.sampleRate);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(new Blob([new Uint8Array(wav)], { type: 'audio/wav' })));
        setStatus(`Reversed "${file.name}" (${loopCount}× loop, ${decoded.sampleRate} Hz).`);
      } else {
        const left = decoded.getChannelData(0);
        const right = decoded.numberOfChannels > 1 ? decoded.getChannelData(1) : left;
        const out = new Float32Array(left.length);
        for (let i = 0; i < left.length; i++) {
          if (channelPick === 'left') out[i] = left[i];
          else if (channelPick === 'right') out[i] = right[i];
          else if (channelPick === 'mid') out[i] = (left[i] + right[i]) * 0.5;
          else out[i] = (left[i] - right[i]) * 0.5;
        }
        const wav = encodePcm16Wav([out], decoded.sampleRate);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(new Blob([new Uint8Array(wav)], { type: 'audio/wav' })));
        setStatus(`Extracted ${channelPick.toUpperCase()} mono track from "${file.name}".`);
      }
    } catch {
      setStatus('Browser could not decode this audio file format.');
    } finally {
      ctx.close().catch(() => {});
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
        <Scissors className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>{mode === 'reverse' ? 'Audio Reverse & Loop Studio' : 'Stereo Channel Splitter (L / R / Mid / Side)'}</span>
      </div>

      {mode === 'reverse' ? (
        <div className="max-w-xs">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Loop Repeats (1–8)</label>
          <input
            type="number"
            min={1}
            max={8}
            value={repeats}
            onChange={(e) => setRepeats(Math.max(1, Math.min(8, Number(e.target.value) || 1)))}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
          />
        </div>
      ) : (
        <div className="max-w-xs">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Channel</label>
          <select
            value={channelPick}
            onChange={(e) => setChannelPick(e.target.value as typeof channelPick)}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
          >
            <option value="left">Left Channel Only</option>
            <option value="right">Right Channel Only</option>
            <option value="mid">Mid Mono (L + R)</option>
            <option value="side">Side Difference (L − R)</option>
          </select>
        </div>
      )}

      <label className="min-h-[44px] px-4 py-2 rounded-lg border border-dashed border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 hover:border-blue-600 cursor-pointer inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
        <Upload className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Choose Local Audio File (MP3, WAV, M4A, OGG)</span>
        <input type="file" accept="audio/*" className="sr-only" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
      </label>

      {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
      {audioUrl && (
        <div className="space-y-2">
          <audio controls src={audioUrl} className="w-full" />
          <a
            href={audioUrl}
            download={mode === 'reverse' ? 'reversed-loop.wav' : `channel-${channelPick}.wav`}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Processed WAV</span>
          </a>
        </div>
      )}
    </div>
  );
};

// 3. Circle Avatar, Privacy Pixelate & Tile Grid Image Studios
const ImageExpandedStudio: React.FC<{ mode: 'circle-avatar' | 'privacy-pixelate' | 'tile-splitter' }> = ({ mode }) => {
  const [imgUrl, setImgUrl] = useState('');
  const [sizePx, setSizePx] = useState(512);
  const [shape, setShape] = useState<'circle' | 'squircle'>('circle');
  const [boxX, setBoxX] = useState(15);
  const [boxY, setBoxY] = useState(15);
  const [boxW, setBoxW] = useState(70);
  const [boxH, setBoxH] = useState(25);
  const [pixelSize, setPixelSize] = useState(16);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);
  const [outputUrl, setOutputUrl] = useState('');
  const [tileOutputs, setTileOutputs] = useState<{ name: string; url: string; bytes: Uint8Array }[]>([]);
  const [status, setStatus] = useState('');
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => () => {
    if (imgUrl) URL.revokeObjectURL(imgUrl);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
  }, [imgUrl, outputUrl]);

  const handleUpload = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setStatus('Select a valid PNG, JPEG, or WebP image.');
      return;
    }
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      imgRef.current = im;
      setImgUrl(url);
      renderEffect(im);
    };
    im.src = url;
  };

  const renderEffect = async (loadedImg?: HTMLImageElement) => {
    const im = loadedImg || imgRef.current;
    if (!im) return;

    if (mode === 'circle-avatar') {
      const canvas = document.createElement('canvas');
      canvas.width = sizePx;
      canvas.height = sizePx;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, sizePx, sizePx);
      ctx.save();
      ctx.beginPath();
      if (shape === 'circle') {
        ctx.arc(sizePx / 2, sizePx / 2, sizePx / 2, 0, Math.PI * 2);
      } else {
        const r = sizePx * 0.22;
        ctx.roundRect(0, 0, sizePx, sizePx, r);
      }
      ctx.clip();
      const side = Math.min(im.naturalWidth, im.naturalHeight);
      const sx = (im.naturalWidth - side) / 2;
      const sy = (im.naturalHeight - side) / 2;
      ctx.drawImage(im, sx, sy, side, side, 0, 0, sizePx, sizePx);
      ctx.restore();
      const png = await canvasToPngBytes(canvas);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(new Blob([new Uint8Array(png)], { type: 'image/png' })));
      setStatus(`Rendered transparent ${shape} PNG (${sizePx}×${sizePx}px).`);
    } else if (mode === 'privacy-pixelate') {
      const canvas = document.createElement('canvas');
      canvas.width = im.naturalWidth;
      canvas.height = im.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(im, 0, 0);
      const rx = Math.round((boxX / 100) * im.naturalWidth);
      const ry = Math.round((boxY / 100) * im.naturalHeight);
      const rw = Math.max(8, Math.round((boxW / 100) * im.naturalWidth));
      const rh = Math.max(8, Math.round((boxH / 100) * im.naturalHeight));
      const blk = Math.max(4, pixelSize);
      for (let py = ry; py < ry + rh && py < im.naturalHeight; py += blk) {
        for (let px = rx; px < rx + rw && px < im.naturalWidth; px += blk) {
          const sample = ctx.getImageData(Math.min(px + Math.floor(blk / 2), im.naturalWidth - 1), Math.min(py + Math.floor(blk / 2), im.naturalHeight - 1), 1, 1).data;
          ctx.fillStyle = `rgb(${sample[0]}, ${sample[1]}, ${sample[2]})`;
          ctx.fillRect(px, py, blk, blk);
        }
      }
      const png = await canvasToPngBytes(canvas);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(new Blob([new Uint8Array(png)], { type: 'image/png' })));
      setStatus(`Applied ${blk}px mosaic redaction box cleanly.`);
    } else {
      const rCnt = Math.max(1, Math.min(6, rows));
      const cCnt = Math.max(1, Math.min(6, cols));
      const tileW = Math.floor(im.naturalWidth / cCnt);
      const tileH = Math.floor(im.naturalHeight / rCnt);
      const list: { name: string; url: string; bytes: Uint8Array }[] = [];
      for (let r = 0; r < rCnt; r++) {
        for (let c = 0; c < cCnt; c++) {
          const tc = document.createElement('canvas');
          tc.width = tileW;
          tc.height = tileH;
          const tctx = tc.getContext('2d');
          if (!tctx) continue;
          tctx.drawImage(im, c * tileW, r * tileH, tileW, tileH, 0, 0, tileW, tileH);
          const png = await canvasToPngBytes(tc);
          const url = URL.createObjectURL(new Blob([new Uint8Array(png)], { type: 'image/png' }));
          list.push({ name: `tile-r${r + 1}-c${c + 1}.png`, url, bytes: png });
        }
      }
      setTileOutputs(list);
      setStatus(`Split into ${list.length} PNG tiles (${tileW}×${tileH}px each).`);
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
        <Sliders className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>
          {mode === 'circle-avatar'
            ? 'Circle & Squircle Transparent Avatar Cropper'
            : mode === 'privacy-pixelate'
            ? 'Privacy Mosaic Pixelation Redactor'
            : 'Grid Tile Splitter (Carousel / Instagram Puzzle)'}
        </span>
      </div>

      {mode === 'circle-avatar' && (
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mask Shape</label>
            <select value={shape} onChange={(e) => setShape(e.target.value as 'circle' | 'squircle')} className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
              <option value="circle">Circle (1:1 Alpha)</option>
              <option value="squircle">Rounded Squircle</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Output Size</label>
            <select value={sizePx} onChange={(e) => setSizePx(Number(e.target.value))} className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
              <option value={256}>256 × 256 px</option>
              <option value={512}>512 × 512 px</option>
              <option value={1024}>1024 × 1024 px</option>
            </select>
          </div>
        </div>
      )}

      {mode === 'privacy-pixelate' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            ['X (%)', boxX, setBoxX],
            ['Y (%)', boxY, setBoxY],
            ['Width (%)', boxW, setBoxW],
            ['Height (%)', boxH, setBoxH],
            ['Block (px)', pixelSize, setPixelSize],
          ].map(([lbl, val, setter]) => (
            <div key={String(lbl)}>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">{String(lbl)}</label>
              <input
                type="number"
                min={1}
                max={95}
                value={Number(val)}
                onChange={(e) => (setter as React.Dispatch<React.SetStateAction<number>>)(Number(e.target.value) || 10)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
              />
            </div>
          ))}
        </div>
      )}

      {mode === 'tile-splitter' && (
        <div className="grid grid-cols-2 gap-3 max-w-xs">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Rows (1–6)</label>
            <input type="number" min={1} max={6} value={rows} onChange={(e) => setRows(Math.max(1, Math.min(6, Number(e.target.value) || 2)))} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Columns (1–6)</label>
            <input type="number" min={1} max={6} value={cols} onChange={(e) => setCols(Math.max(1, Math.min(6, Number(e.target.value) || 2)))} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono" />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="min-h-[42px] px-4 py-2 rounded-lg border border-dashed border-slate-400 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 hover:border-blue-600 cursor-pointer inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
          <Upload className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Choose Local Image</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
        </label>
        {imgRef.current && (
          <button type="button" onClick={() => renderEffect()} className="min-h-[42px] px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold">
            Re-Apply Settings
          </button>
        )}
      </div>

      {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}

      {outputUrl && (
        <div className="space-y-2.5">
          <img src={outputUrl} alt="Processed studio result" className="max-h-72 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 object-contain" />
          <a href={outputUrl} download={`world-calculator-${mode}.png`} className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2">
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </a>
        </div>
      )}

      {tileOutputs.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => downloadBytes(buildUncompressedZip(tileOutputs.map((t) => ({ name: t.name, data: t.bytes }))), 'image-tiles.zip', 'application/zip')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <Archive className="w-4 h-4" />
            <span>Download All {tileOutputs.length} Tiles as ZIP</span>
          </button>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {tileOutputs.map((t) => (
              <a key={t.name} href={t.url} download={t.name} className="block p-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-blue-600 text-center">
                <img src={t.url} alt={t.name} className="w-full h-24 object-contain mb-1" />
                <span className="text-[11px] font-mono text-blue-700 dark:text-blue-400">{t.name}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// 4. SVG Animation Builder
const SvgAnimationBuilderStudio: React.FC = () => {
  const [animKind, setAnimKind] = useState<'spin' | 'pulse' | 'bars'>('spin');
  const [color, setColor] = useState('#1d4ed8');
  const [durationSec, setDurationSec] = useState(1.2);
  const [copied, setCopied] = useState(false);

  const svgMarkup =
    animKind === 'spin'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" fill="none" stroke="#e2e8f0" stroke-width="8"/><circle cx="40" cy="40" r="30" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="60 140"><animateTransform attributeName="transform" type="rotate" from="0 40 40" to="360 40 40" dur="${durationSec}s" repeatCount="indefinite"/></circle></svg>`
      : animKind === 'pulse'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="40" r="14" fill="${color}"><animate attributeName="r" values="12;32;12" dur="${durationSec}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0.2;1" dur="${durationSec}s" repeatCount="indefinite"/></circle></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect x="12" y="20" width="12" height="40" rx="4" fill="${color}"><animate attributeName="height" values="40;14;40" dur="${durationSec}s" repeatCount="indefinite"/><animate attributeName="y" values="20;33;20" dur="${durationSec}s" repeatCount="indefinite"/></rect><rect x="34" y="20" width="12" height="40" rx="4" fill="${color}"><animate attributeName="height" values="14;40;14" dur="${durationSec}s" repeatCount="indefinite"/><animate attributeName="y" values="33;20;33" dur="${durationSec}s" repeatCount="indefinite"/></rect><rect x="56" y="20" width="12" height="40" rx="4" fill="${color}"><animate attributeName="height" values="40;14;40" dur="${durationSec}s" repeatCount="indefinite"/><animate attributeName="y" values="20;33;20" dur="${durationSec}s" repeatCount="indefinite"/></rect></svg>`;

  const previewSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="text-sm font-semibold text-slate-900 dark:text-white">Interactive SVG &amp; CSS Animation Loader Studio</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Animation Preset</label>
          <select value={animKind} onChange={(e) => setAnimKind(e.target.value as typeof animKind)} className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
            <option value="spin">Spinner Ring</option>
            <option value="pulse">Pulse Beacon</option>
            <option value="bars">Equalizer Bars</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Accent Color</label>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full min-h-[40px] px-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Cycle Speed (Seconds)</label>
          <input type="number" step="0.1" min={0.2} max={5} value={durationSec} onChange={(e) => setDurationSec(Math.max(0.2, Number(e.target.value) || 1))} className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono" />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950">
          <img src={previewSrc} alt="Animated SVG loader preview" width={72} height={72} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadTextFile(svgMarkup, `animated-${animKind}.svg`, 'image/svg+xml')}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Download Animated SVG</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(svgMarkup).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied SVG' : 'Copy SVG Code'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// 5. PDF Signature Draw & Stamp Studio
const PdfSignatureStudio: React.FC = () => {
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(false);
  const [status, setStatus] = useState('');
  const [signedPdfBytes, setSignedPdfBytes] = useState<Uint8Array | null>(null);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width, y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height };
  };

  const handleClear = () => {
    const canvas = padRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handlePdfUpload = async (file: File) => {
    const canvas = padRef.current;
    if (!canvas || !hasStroke) {
      setStatus('Draw your signature inside the box first before uploading a PDF.');
      return;
    }
    try {
      const pdfBytes = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(pdfBytes);
      const sigPng = await canvasToPngBytes(canvas);
      const sigImg = await pdfDoc.embedPng(sigPng);
      const pages = pdfDoc.getPages();
      const targetPage = pages[pages.length - 1];
      const { width } = targetPage.getSize();
      targetPage.drawImage(sigImg, { x: Math.max(24, width - 190), y: 40, width: 150, height: 55 });
      const outBytes = await pdfDoc.save();
      setSignedPdfBytes(outBytes);
      setStatus(`Stamped transparent signature onto final page of "${file.name}" cleanly.`);
    } catch {
      setStatus('Could not load or stamp this PDF (encrypted or invalid PDF).');
    }
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
        <FileSignature className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Freehand Signature Pad &amp; Local PDF Signer</span>
      </div>
      <div className="space-y-2">
        <canvas
          ref={padRef}
          width={420}
          height={150}
          onPointerDown={(e) => {
            const ctx = padRef.current?.getContext('2d');
            if (!ctx) return;
            const { x, y } = getCoords(e);
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x, y);
            setDrawing(true);
            setHasStroke(true);
          }}
          onPointerMove={(e) => {
            if (!drawing) return;
            const ctx = padRef.current?.getContext('2d');
            if (!ctx) return;
            const { x, y } = getCoords(e);
            ctx.lineTo(x, y);
            ctx.stroke();
          }}
          onPointerUp={() => setDrawing(false)}
          onPointerLeave={() => setDrawing(false)}
          className="w-full max-w-md h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
        />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleClear} className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold">
            Clear Signature
          </button>
          <button
            type="button"
            disabled={!hasStroke}
            onClick={async () => {
              if (!padRef.current) return;
              downloadBytes(await canvasToPngBytes(padRef.current), 'signature.png', 'image/png');
            }}
            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40 text-xs font-semibold"
          >
            Download Signature PNG
          </button>
          <label className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" />
            <span>Stamp onto Local PDF</span>
            <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => e.target.files?.[0] && handlePdfUpload(e.target.files[0])} />
          </label>
        </div>
      </div>
      {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
      {signedPdfBytes && (
        <button type="button" onClick={() => downloadBytes(signedPdfBytes, 'signed-document.pdf', 'application/pdf')} className="min-h-[42px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2">
          <Download className="w-4 h-4" />
          <span>Download Signed PDF</span>
        </button>
      )}
    </div>
  );
};

// 6. ZIP Creator & Central-Directory Inspector
const ZipCreatorInspectorStudio: React.FC = () => {
  const [packFiles, setPackFiles] = useState<File[]>([]);
  const [inspectedEntries, setInspectedEntries] = useState<ParsedZipEntry[]>([]);
  const [status, setStatus] = useState('');

  const handleBuildZip = async () => {
    if (packFiles.length === 0) return;
    const entries = await Promise.all(
      packFiles.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))
    );
    const zipBytes = buildUncompressedZip(entries);
    downloadBytes(zipBytes, 'world-calculator-archive.zip', 'application/zip');
    setStatus(`Created PKZIP archive (${entries.length} files, ${zipBytes.length.toLocaleString('en-US')} bytes).`);
  };

  const handleInspectZip = async (file: File) => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const parsed = parseZipCentralDirectory(bytes);
    if (!parsed.valid) {
      setStatus(parsed.error || 'Invalid ZIP archive.');
      setInspectedEntries([]);
      return;
    }
    setInspectedEntries(parsed.entries);
    setStatus(`Parsed ${parsed.entries.length} central directory record(s) from "${file.name}" locally.`);
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-5">
      <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
        <Archive className="w-4 h-4 text-blue-700 dark:text-blue-400" />
        <span>Local PKZIP Archive Creator &amp; Contents Inspector</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs font-bold text-slate-900 dark:text-white">1. Pack Files into ZIP</div>
          <label className="min-h-[40px] px-3 py-2 rounded-lg border border-dashed border-slate-400 dark:border-slate-600 cursor-pointer inline-flex items-center gap-2 text-xs font-semibold">
            <Upload className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Select Files to Archive</span>
            <input type="file" multiple className="sr-only" onChange={(e) => setPackFiles(Array.from(e.target.files || []))} />
          </label>
          {packFiles.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-slate-600 dark:text-slate-300">{packFiles.length} file(s) staged</div>
              <button type="button" onClick={handleBuildZip} className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Download className="w-4 h-4" />
                <span>Build &amp; Download ZIP</span>
              </button>
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs font-bold text-slate-900 dark:text-white">2. Inspect Existing .zip Directory</div>
          <label className="min-h-[40px] px-3 py-2 rounded-lg border border-dashed border-slate-400 dark:border-slate-600 cursor-pointer inline-flex items-center gap-2 text-xs font-semibold">
            <Shield className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <span>Select .zip File to Inspect</span>
            <input type="file" accept=".zip,application/zip" className="sr-only" onChange={(e) => e.target.files?.[0] && handleInspectZip(e.target.files[0])} />
          </label>
        </div>
      </div>

      {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}

      {inspectedEntries.length > 0 && (
        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              <tr>
                <th className="py-2 px-3">Path / File</th>
                <th className="py-2 px-3 text-right">Uncompressed</th>
                <th className="py-2 px-3 text-right">Compressed</th>
                <th className="py-2 px-3 text-right">CRC32</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {inspectedEntries.map((ent, idx) => (
                <tr key={`${ent.name}-${idx}`}>
                  <td className="py-2 px-3 font-mono text-slate-900 dark:text-slate-100 break-all">{ent.name}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{ent.uncompressedSize.toLocaleString('en-US')} B</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{ent.compressedSize.toLocaleString('en-US')} B</td>
                  <td className="py-2 px-3 text-right font-mono">{ent.crc32Hex}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// 7. Barcode (Code 128 & EAN-13) Studio
const BarcodeGeneratorStudio: React.FC = () => {
  const [sym, setSym] = useState<'code128' | 'ean13'>('code128');
  const [text, setText] = useState('WORLD-2026');
  const [err, setErr] = useState('');

  const encoded = sym === 'code128' ? encodeCode128BSvg(text) : encodeEan13Svg(text);
  const svgStr = encoded.valid && encoded.svg ? encoded.svg : '';
  const dataUri = svgStr ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgStr)}` : '';

  const downloadPng = () => {
    if (!dataUri) return;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas');
      c.width = im.width * 2;
      c.height = im.height * 2;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(im, 0, 0, c.width, c.height);
      c.toBlob((b) => {
        if (!b) return;
        const u = URL.createObjectURL(b);
        const a = document.createElement('a');
        a.href = u;
        a.download = `barcode-${sym}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(u), 3000);
      }, 'image/png');
    };
    im.src = dataUri;
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="text-sm font-semibold text-slate-900 dark:text-white">Interactive Code 128-B &amp; EAN-13 Vector Barcode Studio</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Symbology</label>
          <select
            value={sym}
            onChange={(e) => {
              const next = e.target.value as 'code128' | 'ean13';
              setSym(next);
              setErr('');
              setText(next === 'ean13' ? '400638133393' : 'WORLD-2026');
            }}
            className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
          >
            <option value="code128">Code 128 Set B (Alphanumeric)</option>
            <option value="ean13">EAN-13 (12 or 13 Digits)</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Payload</label>
          <input
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setErr('');
            }}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono"
          />
        </div>
      </div>

      {(!encoded.valid || err) && (
        <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{err || encoded.error}</p>
      )}

      {encoded.valid && dataUri && (
        <div className="space-y-3">
          <div className="p-4 rounded-lg border border-slate-300 bg-white inline-block">
            <img src={dataUri} alt={`Generated ${sym} barcode`} className="max-w-full h-auto" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadPng} className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              <span>Download High-Res PNG</span>
            </button>
            <button type="button" onClick={() => downloadTextFile(svgStr, `barcode-${sym}.svg`, 'image/svg+xml')} className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              <span>Download Vector SVG</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// 8. Structured Wi-Fi / vCard / Calendar ICS QR Studio
const StructuredQrStudio: React.FC = () => {
  const [kind, setKind] = useState<'wifi' | 'vcard' | 'ics'>('wifi');
  const [ssid, setSsid] = useState('StudioGuestWiFi');
  const [pass, setPass] = useState('Welcome2026!');
  const [enc, setEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [fullName, setFullName] = useState('Aarav Sharma');
  const [phone, setPhone] = useState('+91-98111-00000');
  const [email, setEmail] = useState('aarav@example.org');
  const [org, setOrg] = useState('WORLD CALCULATOR');
  const [evTitle, setEvTitle] = useState('Quarterly Planning Review');
  const [evStart, setEvStart] = useState('2026-12-01T10:00');
  const [evDuration, setEvDuration] = useState(60);
  const [evLoc, setEvLoc] = useState('Conference Room B');
  const [qrPng, setQrPng] = useState('');
  const [qrSvg, setQrSvg] = useState('');

  const payloadResult =
    kind === 'wifi'
      ? buildWifiQrPayload({ ssid, password: pass, encryption: enc, hidden: false })
      : kind === 'vcard'
      ? buildVCardPayload({ fullName, phone, email, organization: org, title: '', url: '' })
      : buildIcsEventPayload({ summary: evTitle, startIsoLocal: evStart, durationMinutes: evDuration, location: evLoc, description: '' });

  useEffect(() => {
    let alive = true;
    if (!payloadResult.valid) {
      setQrPng('');
      setQrSvg('');
      return;
    }
    Promise.all([
      QRCode.toDataURL(payloadResult.payload, { width: 260, margin: 2 }),
      QRCode.toString(payloadResult.payload, { type: 'svg', margin: 2 }),
    ])
      .then(([p, s]) => {
        if (!alive) return;
        setQrPng(p);
        setQrSvg(s);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [payloadResult.valid, payloadResult.payload]);

  return (
    <div className="mt-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-slate-900 dark:text-white">Structured Wi-Fi, vCard &amp; Calendar Event QR Studio</div>
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-semibold">
          <option value="wifi">Wi-Fi Network QR</option>
          <option value="vcard">Contact Card (.vcf) QR</option>
          <option value="ics">Calendar Event (.ics) QR</option>
        </select>
      </div>

      {kind === 'wifi' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Network SSID</label>
            <input type="text" value={ssid} onChange={(e) => setSsid(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Password</label>
            <input type="text" value={pass} onChange={(e) => setPass(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Security</label>
            <select value={enc} onChange={(e) => setEnc(e.target.value as typeof enc)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">Open (No Password)</option>
            </select>
          </div>
        </div>
      )}

      {kind === 'vcard' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          <input type="text" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Organization" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
        </div>
      )}

      {kind === 'ics' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Event Title" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
          <input type="text" value={evStart} onChange={(e) => setEvStart(e.target.value)} placeholder="YYYY-MM-DDTHH:MM" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono" />
          <input type="number" min={5} value={evDuration} onChange={(e) => setEvDuration(Number(e.target.value) || 30)} placeholder="Minutes" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-mono" />
          <input type="text" value={evLoc} onChange={(e) => setEvLoc(e.target.value)} placeholder="Location" className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
        </div>
      )}

      {!payloadResult.valid && <p className="text-xs font-medium text-rose-700 dark:text-rose-400">{payloadResult.error}</p>}

      {payloadResult.valid && qrPng && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <img src={qrPng} alt="Structured QR Code" width={176} height={176} className="p-2 bg-white rounded-lg border border-slate-300 shrink-0" />
          <div className="space-y-2.5">
            <pre className="p-2.5 rounded-lg bg-slate-950 text-slate-100 text-[11px] font-mono max-w-md whitespace-pre-wrap break-all">{payloadResult.payload}</pre>
            <div className="flex flex-wrap gap-2">
              <a href={qrPng} download={`world-calculator-${kind}-qr.png`} className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>Download QR PNG</span>
              </a>
              {qrSvg && (
                <button type="button" onClick={() => downloadTextFile(qrSvg, `world-calculator-${kind}-qr.svg`, 'image/svg+xml')} className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              )}
              {kind !== 'wifi' && (
                <button type="button" onClick={() => downloadTextFile(payloadResult.payload, kind === 'vcard' ? 'contact.vcf' : 'event.ics', 'text/plain')} className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {kind === 'vcard' ? '.vcf' : '.ics'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// 9. Export Blob Helper Bar for Markdown HTML / CSV SQL / TOML Text outputs
const TextExportDownloadBar: React.FC<{ formattedText?: string; preset: string }> = ({ formattedText = '', preset }) => {
  if (!formattedText.trim()) return null;
  const meta =
    preset === 'export-html'
      ? { label: 'Download Clean HTML File', filename: 'document.html', mime: 'text/html' }
      : preset === 'export-sql-md'
      ? { label: 'Download .sql / Markdown', filename: 'table-export.sql', mime: 'text/plain' }
      : { label: 'Download Config File', filename: 'config.txt', mime: 'text/plain' };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={() => downloadTextFile(formattedText, meta.filename, meta.mime)}
        className="min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-2"
      >
        <Download className="w-4 h-4" />
        <span>{meta.label}</span>
      </button>
    </div>
  );
};

export const ExpandedUtilityStudioWidget: React.FC<{ preset?: string; exportText?: string }> = ({ preset = 'binaural-noise', exportText }) => {
  switch (preset) {
    case 'binaural-noise':
      return <BinauralNoiseMetronomeStudio />;
    case 'audio-reverse':
      return <AudioTransformStudio mode="reverse" />;
    case 'audio-channel-split':
      return <AudioTransformStudio mode="channel-split" />;
    case 'circle-avatar':
      return <ImageExpandedStudio mode="circle-avatar" />;
    case 'privacy-pixelate':
      return <ImageExpandedStudio mode="privacy-pixelate" />;
    case 'tile-splitter':
      return <ImageExpandedStudio mode="tile-splitter" />;
    case 'svg-anim':
      return <SvgAnimationBuilderStudio />;
    case 'pdf-sign':
      return <PdfSignatureStudio />;
    case 'zip-tool':
      return <ZipCreatorInspectorStudio />;
    case 'barcode-gen':
      return <BarcodeGeneratorStudio />;
    case 'structured-qr':
      return <StructuredQrStudio />;
    case 'export-html':
    case 'export-sql-md':
    case 'export-toml':
      return <TextExportDownloadBar formattedText={exportText} preset={preset} />;
    default:
      return <BinauralNoiseMetronomeStudio />;
  }
};
