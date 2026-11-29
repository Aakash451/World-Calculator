import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Captions,
  Download,
  Film,
  Mic,
  Monitor,
  Pause,
  Play,
  Square,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { formatSecToTimecode, sanitizeFileSlug } from '../../core/phase2/videoPart1Helpers';
import { pickSupportedVideoMime } from './LongVideoClipperWorkbench';

type CreationMode =
  | 'screen-recorder'
  | 'webcam-recorder'
  | 'voiceover-recorder'
  | 'gif-to-video'
  | 'image-slideshow'
  | 'motion-graphics'
  | 'multi-video'
  | 'caption-generator';

function inferMode(preset?: string): CreationMode {
  if (preset === 'online-screen-recorder') return 'screen-recorder';
  if (preset === 'webcam-recorder') return 'webcam-recorder';
  if (preset === 'voiceover-recorder') return 'voiceover-recorder';
  if (preset === 'gif-to-video') return 'gif-to-video';
  if (preset === 'image-slideshow') return 'image-slideshow';
  if (preset === 'caption-generator') return 'caption-generator';
  if (preset === 'split-screen' || preset === 'pip-maker' || preset === 'video-montage') return 'multi-video';
  return 'motion-graphics';
}

function formatSrtTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000) % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export const VideoCreationAndRecorderWorkbench: React.FC<{ preset?: string }> = ({ preset = 'intro-maker' }) => {
  const [mode, setMode] = useState<CreationMode>(() => inferMode(preset));

  // Screen & Webcam Recording State
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [recordSec, setRecordSec] = useState(0);
  const [includeMicWithScreen, setIncludeMicWithScreen] = useState(true);
  const [mirrorWebcam, setMirrorWebcam] = useState(true);
  const [webcamRes, setWebcamRes] = useState<'1280x720' | '1920x1080' | '640x480'>('1280x720');
  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  // Voiceover + Video
  const [voVideoUrl, setVoVideoUrl] = useState('');
  const [voVideoName, setVoVideoName] = useState('');
  const [voOrigVol, setVoOrigVol] = useState(0.25);

  // GIF to Video
  const [gifUrl, setGifUrl] = useState('');
  const [gifName, setGifName] = useState('');
  const [gifDurationSec, setGifDurationSec] = useState(5);

  // Image Slideshow
  const [slides, setSlides] = useState<{ id: string; name: string; url: string }[]>([]);
  const [slideSecEach, setSlideSecEach] = useState(2.5);
  const [slideAudioUrl, setSlideAudioUrl] = useState('');
  const [slideAudioName, setSlideAudioName] = useState('');

  // Motion Graphics / Intro / Outro / Kinetic Text / Video Meme
  const [gfxVariant, setGfxVariant] = useState<'intro' | 'outro' | 'kinetic' | 'meme'>(() => {
    if (preset === 'outro-maker') return 'outro';
    if (preset === 'animated-text') return 'kinetic';
    if (preset === 'video-meme') return 'meme';
    return 'intro';
  });
  const [headlineText, setHeadlineText] = useState(
    preset === 'outro-maker'
      ? 'Thanks for Watching!'
      : preset === 'video-meme'
        ? 'WHEN THE CODE COMPILES ON FIRST TRY'
        : 'WORLD CALCULATOR'
  );
  const [sublineText, setSublineText] = useState(
    preset === 'outro-maker'
      ? 'Subscribe & Share Your Feedback'
      : preset === 'video-meme'
        ? 'NO ERRORS FOUND IN CONSOLE'
        : 'Precision Tools · Zero Cost'
  );
  const [gfxTheme, setGfxTheme] = useState<'cobalt' | 'slate' | 'emerald' | 'sunset'>('cobalt');
  const [gfxAspect, setGfxAspect] = useState<'16:9' | '9:16' | '1:1'>('16:9');
  const [gfxDurationSec, setGfxDurationSec] = useState(4);
  const gfxPreviewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Multi-video Split Screen / PiP / Montage
  const [layoutVariant, setLayoutVariant] = useState<'split-screen' | 'pip' | 'montage'>(() => {
    if (preset === 'pip-maker') return 'pip';
    if (preset === 'video-montage') return 'montage';
    return 'split-screen';
  });
  const [clipAUrl, setClipAUrl] = useState('');
  const [clipAName, setClipAName] = useState('');
  const [clipBUrl, setClipBUrl] = useState('');
  const [clipBName, setClipBName] = useState('');
  const [pipCorner, setPipCorner] = useState<'bottom-right' | 'top-right' | 'bottom-left'>('bottom-right');

  // Speech Caption Generator (.SRT / .VTT)
  const [captionLang, setCaptionLang] = useState<'en-US' | 'en-IN' | 'hi-IN'>('en-US');
  const [dictating, setDictating] = useState(false);
  const [captionRows, setCaptionRows] = useState<{ startSec: number; endSec: number; text: string }[]>([
    { startSec: 0, endSec: 3.2, text: 'Click Start Live Speech Capture or type timed cues below.' },
  ]);
  const [manualCueText, setManualCueText] = useState('');
  const [manualStartSec, setManualStartSec] = useState(3.5);
  const [manualEndSec, setManualEndSec] = useState(6.5);
  const recognitionRef = useRef<unknown>(null);

  // Shared Export Output
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [outUrl, setOutUrl] = useState('');
  const [outName, setOutName] = useState('');
  const [outSizeKb, setOutSizeKb] = useState(0);

  useEffect(() => {
    setMode(inferMode(preset));
    if (preset === 'outro-maker') setGfxVariant('outro');
    if (preset === 'animated-text') setGfxVariant('kinetic');
    if (preset === 'video-meme') setGfxVariant('meme');
    if (preset === 'pip-maker') setLayoutVariant('pip');
    if (preset === 'video-montage') setLayoutVariant('montage');
    if (preset === 'split-screen') setLayoutVariant('split-screen');
  }, [preset]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (activeStreamRef.current) activeStreamRef.current.getTracks().forEach((t) => t.stop());
      if (outUrl) URL.revokeObjectURL(outUrl);
      if (voVideoUrl) URL.revokeObjectURL(voVideoUrl);
      if (gifUrl) URL.revokeObjectURL(gifUrl);
      if (slideAudioUrl) URL.revokeObjectURL(slideAudioUrl);
      if (clipAUrl) URL.revokeObjectURL(clipAUrl);
      if (clipBUrl) URL.revokeObjectURL(clipBUrl);
      slides.forEach((s) => URL.revokeObjectURL(s.url));
    };
  }, [outUrl, voVideoUrl, gifUrl, slideAudioUrl, clipAUrl, clipBUrl, slides]);

  const setFinalBlob = (blob: Blob, name: string) => {
    const next = URL.createObjectURL(blob);
    setOutUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return next;
    });
    setOutName(name);
    setOutSizeKb(Number((blob.size / 1024).toFixed(1)));
  };

  // Helper to draw a Motion Graphics frame
  const drawMotionFrame = (ctx: CanvasRenderingContext2D, w: number, h: number, progress: number) => {
    const palettes: Record<typeof gfxTheme, [string, string, string]> = {
      cobalt: ['#0f172a', '#1d4ed8', '#38bdf8'],
      slate: ['#020617', '#334155', '#e2e8f0'],
      emerald: ['#064e3b', '#059669', '#a7f3d0'],
      sunset: ['#4c0519', '#be123c', '#fda4af'],
    };
    const [bg1, bg2, accent] = palettes[gfxTheme];
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg1);
    grad.addColorStop(1, bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric accent bar
    const eased = Math.min(1, progress * 2.2);
    ctx.fillStyle = accent;
    if (gfxVariant === 'meme') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, Math.round(h * 0.18));
      ctx.fillRect(0, Math.round(h * 0.82), w, Math.round(h * 0.18));
    } else {
      ctx.fillRect(Math.round(w * 0.12), Math.round(h * 0.49), Math.round(w * 0.76 * eased), 4);
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, progress * 3);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const titleSize = gfxVariant === 'meme' ? Math.round(h * 0.055) : Math.round(h * 0.075);
    ctx.font = `700 ${titleSize}px sans-serif`;

    if (gfxVariant === 'meme') {
      ctx.fillText(headlineText.slice(0, 60), w / 2, h * 0.09);
      ctx.fillText(sublineText.slice(0, 60), w / 2, h * 0.91);
      ctx.font = `600 ${Math.round(h * 0.045)}px sans-serif`;
      ctx.fillStyle = accent;
      ctx.fillText('Animated Video Meme Canvas', w / 2, h * 0.5);
    } else {
      const yOffset = gfxVariant === 'kinetic' ? (1 - eased) * 28 : 0;
      ctx.fillText(headlineText.slice(0, 50), w / 2, h * 0.41 + yOffset);
      ctx.font = `500 ${Math.round(h * 0.042)}px sans-serif`;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(sublineText.slice(0, 70), w / 2, h * 0.57 + yOffset);
    }
    ctx.restore();
  };

  // Render static mid-frame preview whenever motion settings change
  useEffect(() => {
    if (mode !== 'motion-graphics' || !gfxPreviewCanvasRef.current) return;
    const c = gfxPreviewCanvasRef.current;
    const dims = gfxAspect === '9:16' ? { w: 360, h: 640 } : gfxAspect === '1:1' ? { w: 480, h: 480 } : { w: 640, h: 360 };
    c.width = dims.w;
    c.height = dims.h;
    const ctx = c.getContext('2d');
    if (ctx) drawMotionFrame(ctx, dims.w, dims.h, 0.5);
  });

  const stopActiveCapture = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((t) => t.stop());
      activeStreamRef.current = null;
    }
    if (liveVideoRef.current) liveVideoRef.current.srcObject = null;
    setRecordingState('idle');
  };

  const startLiveRecording = async (kind: 'screen' | 'webcam') => {
    setError('');
    setStatus('');
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
      setError('Media capture APIs are unavailable in this browser or context.');
      return;
    }
    try {
      let mainStream: MediaStream;
      if (kind === 'screen') {
        if (!navigator.mediaDevices.getDisplayMedia) {
          setError('Screen sharing (getDisplayMedia) is blocked in this browser environment or iframe.');
          return;
        }
        mainStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
        if (includeMicWithScreen && navigator.mediaDevices.getUserMedia) {
          try {
            const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
            mic.getAudioTracks().forEach((t) => mainStream.addTrack(t));
          } catch {
            // Mic denied or absent; continue cleanly with screen video + tab audio
          }
        }
      } else {
        const [rw, rh] = webcamRes.split('x').map(Number);
        mainStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: rw }, height: { ideal: rh } },
          audio: true,
        });
      }

      activeStreamRef.current = mainStream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = mainStream;
        await liveVideoRef.current.play().catch(() => {});
      }

      const { mime, ext } = pickSupportedVideoMime('auto');
      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(mainStream, { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      recorderRef.current = rec;

      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: mime });
        setFinalBlob(blob, `${kind}-recording-${Date.now()}.${ext}`);
        setStatus(`Saved ${kind} recording (${(blob.size / 1024).toFixed(0)} KB .${ext.toUpperCase()}).`);
        stopActiveCapture();
      };

      mainStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      });

      setRecordSec(0);
      setRecordingState('recording');
      rec.start(250);
      timerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
      setStatus(`${kind === 'screen' ? 'Screen' : 'Webcam'} recording active...`);
    } catch {
      setError(
        kind === 'screen'
          ? 'Screen capture permission was cancelled or blocked by browser permissions policy.'
          : 'Camera/Microphone access was denied or no webcam device was detected.'
      );
      stopActiveCapture();
    }
  };

  const togglePauseRecording = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setRecordingState('paused');
    } else if (rec.state === 'paused') {
      rec.resume();
      setRecordingState('recording');
    }
  };

  const renderMotionGraphicsVideo = async () => {
    setError('');
    setBusy(true);
    try {
      const dims = gfxAspect === '9:16' ? { w: 720, h: 1280 } : gfxAspect === '1:1' ? { w: 720, h: 720 } : { w: 1280, h: 720 };
      const canvas = document.createElement('canvas');
      canvas.width = dims.w;
      canvas.height = dims.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const { mime, ext } = pickSupportedVideoMime('auto');
      const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        rec.onstop = () => res();
      });

      setStatus(`Generating ${gfxDurationSec}s ${gfxVariant} video (${dims.w}×${dims.h})...`);
      rec.start(150);
      const startMs = performance.now();
      const totalMs = gfxDurationSec * 1000;

      await new Promise<void>((resolve) => {
        const step = () => {
          const elapsed = performance.now() - startMs;
          const progress = Math.min(1, elapsed / totalMs);
          drawMotionFrame(ctx, dims.w, dims.h, progress);
          if (elapsed < totalMs) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });

      rec.stop();
      await done;
      const blob = new Blob(chunks, { type: mime });
      setFinalBlob(blob, `${sanitizeFileSlug(headlineText, gfxVariant)}-${gfxVariant}.${ext}`);
      setStatus(`Generated ${gfxDurationSec}s ${gfxVariant} video.`);
    } catch {
      setError('Failed to render animated Canvas video.');
    } finally {
      setBusy(false);
    }
  };

  const renderGifToVideo = async () => {
    if (!gifUrl) return;
    setError('');
    setBusy(true);
    try {
      const img = new Image();
      img.src = gifUrl;
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('load'));
      });
      const w = Math.max(320, Math.min(1280, img.naturalWidth || 640));
      const h = Math.max(240, Math.min(1280, img.naturalHeight || 480));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas');

      const { mime, ext } = pickSupportedVideoMime('auto');
      const rec = new MediaRecorder(canvas.captureStream(24), { mimeType: mime, videoBitsPerSecond: 2_500_000 });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        rec.onstop = () => res();
      });

      rec.start(150);
      const endMs = performance.now() + gifDurationSec * 1000;
      await new Promise<void>((resolve) => {
        const loop = () => {
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          if (performance.now() < endMs) requestAnimationFrame(loop);
          else resolve();
        };
        requestAnimationFrame(loop);
      });
      rec.stop();
      await done;
      const blob = new Blob(chunks, { type: mime });
      setFinalBlob(blob, `${sanitizeFileSlug(gifName.replace(/\.[^.]+$/, ''), 'gif-video')}.${ext}`);
      setStatus(`Converted GIF into ${gifDurationSec}s .${ext.toUpperCase()} video.`);
    } catch {
      setError('Could not render GIF frames in this browser.');
    } finally {
      setBusy(false);
    }
  };

  const renderImageSlideshow = async () => {
    if (!slides.length) return;
    setError('');
    setBusy(true);
    try {
      const w = 1280;
      const h = 720;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas');

      const loadedImgs = await Promise.all(
        slides.map(
          (s) =>
            new Promise<HTMLImageElement>((res, rej) => {
              const im = new Image();
              im.onload = () => res(im);
              im.onerror = () => rej(new Error('img'));
              im.src = s.url;
            })
        )
      );

      const tracks = [...canvas.captureStream(24).getVideoTracks()];
      let actx: AudioContext | null = null;
      let bgAudio: HTMLAudioElement | null = null;
      if (slideAudioUrl) {
        try {
          bgAudio = new Audio(slideAudioUrl);
          await new Promise<void>((r) => {
            if (!bgAudio) return r();
            bgAudio.onloadeddata = () => r();
            bgAudio.onerror = () => r();
          });
          actx = new AudioContext();
          const dest = actx.createMediaStreamDestination();
          actx.createMediaElementSource(bgAudio).connect(dest);
          dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
          await bgAudio.play().catch(() => {});
        } catch {}
      }

      const { mime, ext } = pickSupportedVideoMime('auto');
      const rec = new MediaRecorder(new MediaStream(tracks), { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        rec.onstop = () => res();
      });

      rec.start(200);
      for (let i = 0; i < loadedImgs.length; i++) {
        setStatus(`Rendering slide ${i + 1}/${loadedImgs.length}...`);
        const im = loadedImgs[i];
        const scale = Math.min(w / im.naturalWidth, h / im.naturalHeight);
        const dw = im.naturalWidth * scale;
        const dh = im.naturalHeight * scale;
        const endSlide = performance.now() + slideSecEach * 1000;
        await new Promise<void>((resolve) => {
          const draw = () => {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
            if (performance.now() < endSlide) requestAnimationFrame(draw);
            else resolve();
          };
          requestAnimationFrame(draw);
        });
      }

      rec.stop();
      await done;
      if (bgAudio) bgAudio.pause();
      if (actx) await actx.close().catch(() => {});
      tracks.forEach((t) => t.stop());

      const blob = new Blob(chunks, { type: mime });
      setFinalBlob(blob, `slideshow-${slides.length}-photos.${ext}`);
      setStatus(`Exported ${slides.length}-slide photo video (.${ext.toUpperCase()}).`);
    } catch {
      setError('Slideshow rendering failed.');
    } finally {
      setBusy(false);
    }
  };

  const renderMultiVideoComposite = async () => {
    if (!clipAUrl || !clipBUrl) {
      setError('Upload both Clip A and Clip B.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const va = document.createElement('video');
      const vb = document.createElement('video');
      va.src = clipAUrl;
      vb.src = clipBUrl;
      va.muted = true;
      vb.muted = true;
      await Promise.all([
        new Promise<void>((res, rej) => {
          va.onloadeddata = () => res();
          va.onerror = () => rej(new Error('va'));
        }),
        new Promise<void>((res, rej) => {
          vb.onloadeddata = () => res();
          vb.onerror = () => rej(new Error('vb'));
        }),
      ]);

      const w = 1280;
      const h = 720;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas');

      const { mime, ext } = pickSupportedVideoMime('auto');
      const rec = new MediaRecorder(canvas.captureStream(24), { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        rec.onstop = () => res();
      });

      rec.start(200);
      if (layoutVariant === 'montage') {
        for (const [idx, v] of [va, vb].entries()) {
          setStatus(`Recording montage clip ${idx + 1}/2...`);
          const limit = Math.min(v.duration || 5, 10);
          v.currentTime = 0;
          await v.play();
          let raf = 0;
          const drawOne = () => {
            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, w, h);
            const scale = Math.min(w / Math.max(1, v.videoWidth), h / Math.max(1, v.videoHeight));
            const dw = v.videoWidth * scale;
            const dh = v.videoHeight * scale;
            ctx.drawImage(v, (w - dw) / 2, (h - dh) / 2, dw, dh);
            if (!v.paused && !v.ended && v.currentTime < limit) raf = requestAnimationFrame(drawOne);
          };
          drawOne();
          await new Promise<void>((resolve) => {
            const t = window.setInterval(() => {
              if (v.ended || v.currentTime >= limit) {
                window.clearInterval(t);
                v.pause();
                cancelAnimationFrame(raf);
                resolve();
              }
            }, 80);
          });
        }
      } else {
        const limit = Math.min(va.duration || 6, vb.duration || 6, 12);
        va.currentTime = 0;
        vb.currentTime = 0;
        await Promise.all([va.play(), vb.play()]);
        let raf = 0;
        const drawBoth = () => {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, w, h);
          if (layoutVariant === 'split-screen') {
            ctx.drawImage(va, 0, 0, w / 2 - 2, h);
            ctx.drawImage(vb, w / 2 + 2, 0, w / 2 - 2, h);
          } else {
            ctx.drawImage(va, 0, 0, w, h);
            const pw = 360;
            const ph = 202;
            const px = pipCorner === 'bottom-left' ? 24 : w - pw - 24;
            const py = pipCorner === 'top-right' ? 24 : h - ph - 24;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(px - 3, py - 3, pw + 6, ph + 6);
            ctx.drawImage(vb, px, py, pw, ph);
          }
          if (!va.paused && va.currentTime < limit) raf = requestAnimationFrame(drawBoth);
        };
        drawBoth();
        await new Promise<void>((resolve) => {
          const t = window.setInterval(() => {
            if (va.ended || vb.ended || va.currentTime >= limit) {
              window.clearInterval(t);
              va.pause();
              vb.pause();
              cancelAnimationFrame(raf);
              resolve();
            }
          }, 80);
        });
      }

      rec.stop();
      await done;
      const blob = new Blob(chunks, { type: mime });
      setFinalBlob(blob, `${layoutVariant}-composite.${ext}`);
      setStatus(`Exported ${layoutVariant} video (.${ext.toUpperCase()}).`);
    } catch {
      setError('Multi-video compositing failed.');
    } finally {
      setBusy(false);
    }
  };

  const renderVoiceoverVideo = async () => {
    if (!voVideoUrl) return;
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is unavailable in this browser.');
      return;
    }
    setBusy(true);
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      const v = document.createElement('video');
      v.src = voVideoUrl;
      await new Promise<void>((res, rej) => {
        v.onloadeddata = () => res();
        v.onerror = () => rej(new Error('video'));
      });

      const w = Math.min(1280, v.videoWidth || 1280);
      const h = Math.round((w * (v.videoHeight || 720)) / Math.max(1, v.videoWidth || 1280));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('Canvas');

      const actx = new AudioContext();
      const dest = actx.createMediaStreamDestination();
      const micSrc = actx.createMediaStreamSource(mic);
      micSrc.connect(dest);

      try {
        const vSrc = actx.createMediaElementSource(v);
        const vg = actx.createGain();
        vg.gain.value = voOrigVol;
        vSrc.connect(vg);
        vg.connect(dest);
      } catch {}

      const { mime, ext } = pickSupportedVideoMime('auto');
      const stream = new MediaStream([...c.captureStream(24).getVideoTracks(), ...dest.stream.getAudioTracks()]);
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      const done = new Promise<void>((res) => {
        rec.onstop = () => res();
      });

      const dur = Math.min(v.duration || 10, 20);
      v.currentTime = 0;
      rec.start(200);
      setStatus(`Recording voiceover over video (${dur.toFixed(1)}s)...`);
      await v.play();
      let raf = 0;
      const draw = () => {
        ctx.drawImage(v, 0, 0, w, h);
        if (!v.paused && !v.ended && v.currentTime < dur) raf = requestAnimationFrame(draw);
      };
      draw();

      await new Promise<void>((resolve) => {
        const t = window.setInterval(() => {
          if (v.ended || v.currentTime >= dur) {
            window.clearInterval(t);
            v.pause();
            cancelAnimationFrame(raf);
            resolve();
          }
        }, 80);
      });

      rec.stop();
      await done;
      mic.getTracks().forEach((t) => t.stop());
      await actx.close().catch(() => {});
      const blob = new Blob(chunks, { type: mime });
      setFinalBlob(blob, `${sanitizeFileSlug(voVideoName.replace(/\.[^.]+$/, ''), 'voiceover')}-vo.${ext}`);
      setStatus('Saved video with mixed microphone voiceover.');
    } catch {
      setError('Microphone permission denied or video decode failed.');
    } finally {
      setBusy(false);
    }
  };

  // Live Speech Recognition Caption Generator
  const speechSupported = useMemo(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const toggleCaptionSpeech = () => {
    setError('');
    if (dictating && recognitionRef.current) {
      (recognitionRef.current as { stop: () => void }).stop();
      setDictating(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => Record<string, unknown>;
      webkitSpeechRecognition?: new () => Record<string, unknown>;
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setError('Web SpeechRecognition API is unavailable in this browser. Add timed caption lines below.');
      return;
    }
    const rec = new SR();
    rec.lang = captionLang;
    rec.continuous = true;
    rec.interimResults = false;
    const t0 = performance.now();
    rec.onresult = (ev: unknown) => {
      const event = ev as { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> };
      const last = event.results[event.results.length - 1];
      if (last && last.isFinal) {
        const nowSec = Number(((performance.now() - t0) / 1000).toFixed(2));
        const startSec = Math.max(0, Number((nowSec - 2.5).toFixed(2)));
        setCaptionRows((prev) => [...prev, { startSec, endSec: nowSec, text: last[0].transcript.trim() }]);
      }
    };
    rec.onerror = () => setDictating(false);
    rec.onend = () => setDictating(false);
    (rec.start as () => void)();
    recognitionRef.current = rec;
    setDictating(true);
  };

  const srtOutput = useMemo(
    () =>
      captionRows
        .map((c, idx) => `${idx + 1}\n${formatSrtTimestamp(c.startSec)} --> ${formatSrtTimestamp(c.endSec)}\n${c.text}`)
        .join('\n\n'),
    [captionRows]
  );

  const downloadCaptionFile = (fmt: 'srt' | 'vtt') => {
    const body = fmt === 'vtt' ? `WEBVTT\n\n${srtOutput.replace(/,/g, '.')}` : srtOutput;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `captions.${fmt}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Video className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <span>Browser Video Creation & Recorder Studio</span>
        </div>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">Zero Server Uploads</span>
      </div>

      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
        {(
          [
            ['screen-recorder', 'Screen Recorder'],
            ['webcam-recorder', 'Webcam Recorder'],
            ['motion-graphics', 'Intro / Outro / Meme'],
            ['image-slideshow', 'Slideshow Maker'],
            ['gif-to-video', 'GIF to Video'],
            ['multi-video', 'Split / PiP / Montage'],
            ['voiceover-recorder', 'Voiceover'],
            ['caption-generator', 'Captions (.SRT/.VTT)'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setMode(k)}
            className={`px-2.5 py-1.5 rounded-md font-medium whitespace-nowrap ${
              mode === k ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Screen & Webcam Live Recorders */}
      {(mode === 'screen-recorder' || mode === 'webcam-recorder') && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {mode === 'screen-recorder' ? (
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={includeMicWithScreen} onChange={(e) => setIncludeMicWithScreen(e.target.checked)} />
                <span>Include Microphone Narration alongside Screen Video</span>
              </label>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={webcamRes}
                  onChange={(e) => setWebcamRes(e.target.value as typeof webcamRes)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="1280x720">720p HD (1280×720)</option>
                  <option value="1920x1080">1080p Full HD (1920×1080)</option>
                  <option value="640x480">480p Fast (640×480)</option>
                </select>
                <label className="inline-flex items-center gap-2">
                  <input type="checkbox" checked={mirrorWebcam} onChange={(e) => setMirrorWebcam(e.target.checked)} />
                  <span>Mirror Preview</span>
                </label>
              </div>
            )}
            <span className="font-mono text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
              {formatSecToTimecode(recordSec, true)}
            </span>
          </div>

          <video
            ref={liveVideoRef}
            muted
            playsInline
            className={`w-full max-h-64 rounded-lg bg-slate-950 border border-slate-200 dark:border-slate-800 ${
              mode === 'webcam-recorder' && mirrorWebcam ? '-scale-x-100' : ''
            }`}
          />

          <div className="flex flex-wrap gap-2">
            {recordingState === 'idle' ? (
              <button
                type="button"
                onClick={() => void startLiveRecording(mode === 'screen-recorder' ? 'screen' : 'webcam')}
                className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold inline-flex items-center gap-2"
              >
                {mode === 'screen-recorder' ? <Monitor className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <span>{mode === 'screen-recorder' ? 'Start Screen Recording' : 'Start Webcam Recording'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={togglePauseRecording}
                  className="min-h-[42px] px-4 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold inline-flex items-center gap-2"
                >
                  {recordingState === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  <span>{recordingState === 'paused' ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={stopActiveCapture}
                  className="min-h-[42px] px-5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold inline-flex items-center gap-2"
                >
                  <Square className="w-4 h-4" />
                  <span>Stop & Save Recording</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Motion Graphics / Intro / Outro / Kinetic Text / Meme */}
      {mode === 'motion-graphics' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-medium mb-1">Template Style</label>
              <select
                value={gfxVariant}
                onChange={(e) => setGfxVariant(e.target.value as typeof gfxVariant)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="intro">Video Intro Card</option>
                <option value="outro">End Screen / Outro</option>
                <option value="kinetic">Animated Kinetic Text</option>
                <option value="meme">Top/Bottom Video Meme</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Color Theme</label>
              <select
                value={gfxTheme}
                onChange={(e) => setGfxTheme(e.target.value as typeof gfxTheme)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="cobalt">Cobalt Blue</option>
                <option value="slate">Dark Slate Minimal</option>
                <option value="emerald">Emerald Clean</option>
                <option value="sunset">Crimson Gradient</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Aspect Ratio</label>
              <select
                value={gfxAspect}
                onChange={(e) => setGfxAspect(e.target.value as typeof gfxAspect)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="16:9">16:9 Widescreen</option>
                <option value="9:16">9:16 Shorts / Reels</option>
                <option value="1:1">1:1 Square</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Duration (sec)</label>
              <input
                type="number"
                min={2}
                max={12}
                value={gfxDurationSec}
                onChange={(e) => setGfxDurationSec(Math.min(12, Math.max(2, Number(e.target.value) || 4)))}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={headlineText}
              onChange={(e) => setHeadlineText(e.target.value)}
              placeholder="Primary headline / Top meme text"
              className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <input
              type="text"
              value={sublineText}
              onChange={(e) => setSublineText(e.target.value)}
              placeholder="Subtitle / Bottom meme caption"
              className="w-full min-h-[38px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>

          <canvas ref={gfxPreviewCanvasRef} className="max-h-56 w-auto rounded-lg border border-slate-200 dark:border-slate-800 mx-auto" />

          <button
            type="button"
            disabled={busy}
            onClick={() => void renderMotionGraphicsVideo()}
            className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
          >
            {busy ? 'Rendering Video...' : `Generate ${gfxDurationSec}s Animated Video`}
          </button>
        </div>
      )}

      {/* Image Slideshow Maker */}
      {mode === 'image-slideshow' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-3 items-center">
            <label className="min-h-[40px] px-4 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer inline-flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-400">
              <Upload className="w-4 h-4" />
              <span>Add Images ({slides.length} selected)</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setSlides((prev) => [
                    ...prev,
                    ...files.map((f, idx) => ({ id: `${Date.now()}-${idx}`, name: f.name, url: URL.createObjectURL(f) })),
                  ]);
                }}
              />
            </label>
            <label className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer inline-flex items-center gap-2">
              <Mic className="w-3.5 h-3.5" />
              <span>{slideAudioName || 'Optional Background Music'}</span>
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setSlideAudioName(f.name);
                    setSlideAudioUrl(URL.createObjectURL(f));
                  }
                }}
              />
            </label>
            <label className="inline-flex items-center gap-2">
              <span>Sec / slide:</span>
              <input
                type="number"
                min={1}
                max={8}
                step={0.5}
                value={slideSecEach}
                onChange={(e) => setSlideSecEach(Math.max(1, Number(e.target.value) || 2.5))}
                className="w-16 min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </label>
          </div>
          {slides.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {slides.map((s) => (
                <div key={s.id} className="relative rounded border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <img src={s.url} alt={s.name} className="h-20 w-full object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove slide ${s.name}`}
                    onClick={() => setSlides((prev) => prev.filter((x) => x.id !== s.id))}
                    className="absolute top-1 right-1 p-1 rounded bg-slate-900/80 text-white"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <button
            type="button"
            disabled={!slides.length || busy}
            onClick={() => void renderImageSlideshow()}
            className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
          >
            {busy ? 'Rendering Slideshow...' : `Create ${slides.length}-Slide Video`}
          </button>
        </div>
      )}

      {/* GIF to Video */}
      {mode === 'gif-to-video' && (
        <div className="space-y-4 text-xs">
          <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer font-semibold text-blue-700 dark:text-blue-400">
            <Upload className="w-4 h-4" />
            <span>{gifName || 'Upload Local Animated .GIF'}</span>
            <input
              type="file"
              accept="image/gif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setGifName(f.name);
                  setGifUrl(URL.createObjectURL(f));
                }
              }}
            />
          </label>
          {gifUrl && <img src={gifUrl} alt={gifName} className="max-h-48 mx-auto rounded-lg border border-slate-200 dark:border-slate-800" />}
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2">
              <span>Output Duration (sec):</span>
              <input
                type="number"
                min={2}
                max={20}
                value={gifDurationSec}
                onChange={(e) => setGifDurationSec(Math.min(20, Math.max(2, Number(e.target.value) || 5)))}
                className="w-20 min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
              />
            </label>
            <button
              type="button"
              disabled={!gifUrl || busy}
              onClick={() => void renderGifToVideo()}
              className="min-h-[40px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
            >
              {busy ? 'Converting GIF...' : 'Convert GIF to Video'}
            </button>
          </div>
        </div>
      )}

      {/* Multi-Video Split-Screen / Picture-in-Picture / Montage */}
      {mode === 'multi-video' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium mb-1">Composition Mode</label>
              <select
                value={layoutVariant}
                onChange={(e) => setLayoutVariant(e.target.value as typeof layoutVariant)}
                className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="split-screen">Side-by-Side Split Screen</option>
                <option value="pip">Picture-in-Picture Overlay</option>
                <option value="montage">Sequential Video Montage</option>
              </select>
            </div>
            {layoutVariant === 'pip' && (
              <div>
                <label className="block font-medium mb-1">Overlay Corner</label>
                <select
                  value={pipCorner}
                  onChange={(e) => setPipCorner(e.target.value as typeof pipCorner)}
                  className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="bottom-right">Bottom Right</option>
                  <option value="top-right">Top Right</option>
                  <option value="bottom-left">Bottom Left</option>
                </select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="min-h-[46px] px-3 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-2 font-medium text-blue-700 dark:text-blue-400">
              <Film className="w-4 h-4" />
              <span className="truncate">{clipAName || 'Upload Video A (Primary / Left)'}</span>
              <input
                type="file"
                accept="video/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setClipAName(f.name);
                    setClipAUrl(URL.createObjectURL(f));
                  }
                }}
              />
            </label>
            <label className="min-h-[46px] px-3 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-2 font-medium text-blue-700 dark:text-blue-400">
              <Film className="w-4 h-4" />
              <span className="truncate">{clipBName || 'Upload Video B (Secondary / Overlay)'}</span>
              <input
                type="file"
                accept="video/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setClipBName(f.name);
                    setClipBUrl(URL.createObjectURL(f));
                  }
                }}
              />
            </label>
          </div>
          <button
            type="button"
            disabled={!clipAUrl || !clipBUrl || busy}
            onClick={() => void renderMultiVideoComposite()}
            className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold"
          >
            {busy ? 'Compositing Clips...' : 'Render Composite Video'}
          </button>
        </div>
      )}

      {/* Voiceover Recorder */}
      {mode === 'voiceover-recorder' && (
        <div className="space-y-4 text-xs">
          <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 cursor-pointer font-semibold text-blue-700 dark:text-blue-400">
            <Upload className="w-4 h-4" />
            <span>{voVideoName || 'Upload Video to Narrate Over'}</span>
            <input
              type="file"
              accept="video/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setVoVideoName(f.name);
                  setVoVideoUrl(URL.createObjectURL(f));
                }
              }}
            />
          </label>
          <label className="inline-flex items-center gap-3">
            <span>Original Video Volume ({Math.round(voOrigVol * 100)}%)</span>
            <input type="range" min={0} max={1} step={0.05} value={voOrigVol} onChange={(e) => setVoOrigVol(Number(e.target.value))} />
          </label>
          <div>
            <button
              type="button"
              disabled={!voVideoUrl || busy}
              onClick={() => void renderVoiceoverVideo()}
              className="min-h-[42px] px-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-2"
            >
              <Mic className="w-4 h-4" />
              <span>{busy ? 'Recording Mic Voiceover...' : 'Play Video & Record Mic Voiceover'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Caption Generator */}
      {mode === 'caption-generator' && (
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={captionLang}
                onChange={(e) => setCaptionLang(e.target.value as typeof captionLang)}
                className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <option value="en-US">English (US)</option>
                <option value="en-IN">English (India)</option>
                <option value="hi-IN">Hindi (hi-IN)</option>
              </select>
              <button
                type="button"
                onClick={toggleCaptionSpeech}
                className={`min-h-[36px] px-4 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
                  dictating ? 'bg-rose-700 text-white' : 'bg-blue-700 text-white'
                }`}
              >
                <Captions className="w-4 h-4" />
                <span>{dictating ? 'Stop Live Dictation' : 'Start Live Speech Capture'}</span>
              </button>
            </div>
            <span className="text-slate-500">Speech API: {speechSupported ? 'Available' : 'Fallback Manual Cue Builder'}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-6 gap-2">
            <input
              type="number"
              step={0.1}
              value={manualStartSec}
              onChange={(e) => setManualStartSec(Number(e.target.value) || 0)}
              placeholder="Start s"
              className="min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
            <input
              type="number"
              step={0.1}
              value={manualEndSec}
              onChange={(e) => setManualEndSec(Number(e.target.value) || 3)}
              placeholder="End s"
              className="min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
            <input
              type="text"
              value={manualCueText}
              onChange={(e) => setManualCueText(e.target.value)}
              placeholder="Type caption line..."
              className="sm:col-span-3 min-h-[36px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={() => {
                if (!manualCueText.trim()) return;
                setCaptionRows((prev) => [...prev, { startSec: manualStartSec, endSec: manualEndSec, text: manualCueText.trim() }]);
                setManualCueText('');
                setManualStartSec(manualEndSec);
                setManualEndSec(manualEndSec + 3);
              }}
              className="min-h-[36px] px-3 rounded border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Add Cue
            </button>
          </div>

          <textarea
            rows={5}
            readOnly
            value={srtOutput}
            className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadCaptionFile('srt')}
              className="min-h-[38px] px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
            >
              Download .SRT
            </button>
            <button
              type="button"
              onClick={() => downloadCaptionFile('vtt')}
              className="min-h-[38px] px-4 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
            >
              Download .VTT
            </button>
          </div>
        </div>
      )}

      {status && <p className="text-xs font-mono text-blue-700 dark:text-blue-300">{status}</p>}
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 font-medium">{error}</p>}

      {outUrl && (
        <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-2.5">
          <video controls src={outUrl} className="w-full max-h-56 rounded bg-black" />
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold">{outName} ({outSizeKb} KB)</span>
            <a
              href={outUrl}
              download={outName}
              className="min-h-[38px] px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download {outName}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
