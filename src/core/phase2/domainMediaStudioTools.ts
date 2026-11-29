import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';
import { convertAndShiftSubtitles, generateSynthToneSamples, computeAudioStats } from './mediaAndDocHelpers';

export function buildMediaStudioTools(): { tools: ToolDefinition[]; hiEntries: Record<string, { name: string; shortDescription: string }> } {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  const addStudioSpec = (cfg: {
    id: string;
    name: string;
    hiName: string;
    category: 'image-utilities' | 'color-utilities' | 'developer-utilities' | 'everyday-lifestyle';
    subcategory: string;
    shortDescription: string;
    hiShort: string;
    widget: 'audio-studio' | 'video-studio' | 'image-studio';
    preset: string;
    defaultUnitNote: string;
    relatedTools: string[];
    keywords: string[];
  }) => {
    hiEntries[cfg.id] = { name: cfg.hiName, shortDescription: cfg.hiShort };
    const t = buildTool({
      id: cfg.id,
      name: cfg.name,
      category: cfg.category,
      subcategory: cfg.subcategory,
      resultLayout: 'image-utilities',
      shortDescription: cfg.shortDescription,
      fullDescription: `${cfg.name} runs 100% locally in your web browser at ₹0 cost. ${cfg.shortDescription} No media files leave your device.`,
      purpose: cfg.shortDescription,
      whatIsItUsedFor: `${cfg.subcategory} workflows executed privately offline without server queues or uploads.`,
      whyIsItUseful: 'Eliminates watermarked cloud SaaS paywalls and preserves private media confidentiality on mobile and desktop.',
      whoShouldUseIt: 'Creators, podcasters, teachers, students, and web developers.',
      howItWorks: `Uses browser-native Web Audio API, HTML5 Canvas 2D, and MediaRecorder engines to execute "${cfg.preset}" cleanly on local files.`,
      howToUseIt: 'Configure optional target profile parameters below, then load your local file inside the interactive browser workbench.',
      formula: `Browser Engine: ${cfg.widget} (${cfg.preset})`,
      calculationExplanation: `Client-side local processing pipeline (${cfg.defaultUnitNote}).`,
      resultInterpretation: 'Use the interactive workbench preview and download button below to export your processed file locally.',
      inputs: [
        {
          name: 'presetLabel',
          label: 'Active Workbench Profile',
          type: 'text',
          defaultValue: cfg.defaultUnitNote,
          required: true,
          helpText: 'Documented reference profile shown alongside the live browser workbench.',
        },
        {
          name: 'privacyConfirm',
          label: 'User-Owned / Authorized Media Confirmation',
          type: 'checkbox',
          defaultValue: true,
          helpText: 'Confirm you hold rights or permission to process the selected local media.',
        },
      ],
      outputDefinitions: [{ name: 'Workbench Status', description: 'Ready status for local browser processing.' }],
      validate: (inp) => {
        const errors: Record<string, string> = {};
        if (!String(inp.presetLabel || '').trim()) errors.presetLabel = 'Enter a profile note.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const note = String(inp.presetLabel || cfg.defaultUnitNote).trim();
        const auth = Boolean(inp.privacyConfirm);
        return {
          layoutCategory: 'image-utilities',
          primary: {
            label: 'Browser Studio Ready',
            value: auth ? 'Local Processing Active' : 'Confirmation Recommended',
            subtitle: `${cfg.name} · Profile: ${note}`,
          },
          secondaryMetrics: [
            { label: 'Execution Engine', value: cfg.widget },
            { label: 'Operation Mode', value: cfg.preset },
            { label: 'Server Upload', value: '0 Bytes (Local Only)' },
          ],
          formula: `Client Pipeline: ${cfg.widget} -> ${cfg.preset}`,
          substitutedFormula: `profile="${note}", localOnly=true`,
          steps: [{ step: 1, title: 'Initialize Local Workbench', expression: cfg.widget, result: 'Interactive controls loaded below' }],
          intermediateValues: [{ label: 'Privacy Boundary', value: 'Memory purged on tab close' }],
          interpretation: 'Select a local file inside the interactive studio card directly below to preview and download your export.',
          roundingNote: 'Lossless PCM WAV / PNG or browser WebM export.',
          assumptions: ['Modern Chromium, Firefox, or Safari Web Audio / Canvas 2D support.'],
          limitations: ['Large raw files are bounded (25–120 MiB) to avoid Android mobile browser tab crashes.'],
          interactiveWidget: cfg.widget,
          interactivePreset: cfg.preset,
        };
      },
      exampleInputs: [
        { title: 'Default Local Studio Profile', inputs: { presetLabel: cfg.defaultUnitNote, privacyConfirm: true }, explanation: 'Initializes interactive browser studio with local-only privacy.' },
        { title: 'Mobile Quick Export Profile', inputs: { presetLabel: `${cfg.defaultUnitNote} (Mobile)`, privacyConfirm: true }, explanation: 'Runs inside Android/iOS mobile browsers without external upload.' },
      ],
      benefits: ['₹0 free unlimited processing', 'Zero server file uploads', 'Instant browser preview'],
      applications: [cfg.subcategory, 'Content creation', 'Mobile media prep'],
      limitations: ['Files larger than 25–120 MiB should be split first on low-RAM devices.'],
      accuracyNotes: ['Uses uncompressed PCM WAV audio and lossless Canvas PNG frames where applicable.'],
      commonMistakes: ['Attempting to process DRM-protected streams rather than local user-owned files.'],
      faqs: [{ question: `Does ${cfg.name} upload my media?`, answer: 'No. Every byte is processed locally inside your browser tab memory.' }],
      relatedTools: cfg.relatedTools,
      keywords: cfg.keywords,
    });
    t.toolKind = 'utility';
    tools.push(t);
  };

  // --- AUDIO (7 workbench tools + 1 algorithmic tone test tool) ---
  addStudioSpec({
    id: 'audio-wav-trimmer',
    name: 'Audio Trimmer & WAV Exporter',
    hiName: 'ऑडियो ट्रिमर और WAV एक्सपोर्टर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Trim start and end timestamps of local MP3/WAV/OGG audio and export PCM WAV offline.',
    hiShort: 'स्थानीय ऑडियो को ट्रिम करें और बिना अपलोड किए PCM WAV डाउनलोड करें।',
    widget: 'audio-studio',
    preset: 'trim',
    defaultUnitNote: 'Trim Clip -> 16-bit PCM WAV',
    relatedTools: ['audio-wav-mp3-size-calculator', 'client-file-hash-inspector'],
    keywords: ['audio trimmer', 'cut audio online', 'wav exporter', 'offline audio cutter'],
  });
  addStudioSpec({
    id: 'audio-volume-normalizer',
    name: 'Audio Volume & Gain Normalizer',
    hiName: 'ऑडियो वॉल्यूम और गेन नॉर्मलाइज़र',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Normalize peak loudness to -0.5 dBFS or adjust audio gain directly in Web Audio API.',
    hiShort: 'Web Audio API द्वारा ऑडियो वॉल्यूम और पीक लाउडनेस को बैलेंस करें।',
    widget: 'audio-studio',
    preset: 'normalize',
    defaultUnitNote: 'Peak Normalize (-0.5 dBFS)',
    relatedTools: ['audio-wav-trimmer', 'audio-wav-mp3-size-calculator'],
    keywords: ['audio normalizer', 'volume booster', 'loudness normalizer'],
  });
  addStudioSpec({
    id: 'audio-fade-in-out-editor',
    name: 'Audio Fade-In & Fade-Out Studio',
    hiName: 'ऑडियो फ़ेड-इन और फ़ेड-आउट स्टूडियो',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Apply smooth fade-in intros and fade-out outros onto local voice or music clips.',
    hiShort: 'लोकल ऑडियो क्लिप पर स्मूथ फ़ेड-इन और फ़ेड-आउट प्रभाव लागू करें।',
    widget: 'audio-studio',
    preset: 'fade',
    defaultUnitNote: '1s Fade-In + 1s Fade-Out',
    relatedTools: ['audio-wav-trimmer', 'audio-volume-normalizer'],
    keywords: ['audio fade in', 'audio fade out', 'podcast intro fade'],
  });
  addStudioSpec({
    id: 'audio-speed-pitch-changer',
    name: 'Audio Playback Speed & Pitch Controller',
    hiName: 'ऑडियो स्पीड और पिच कंट्रोलर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Resample audio clips from 0.5x slow motion up to 2.0x speed inside your browser.',
    hiShort: 'ब्राउज़र के भीतर 0.5x से 2.0x गति पर ऑडियो रीसैंपल और एक्सपोर्ट करें।',
    widget: 'audio-studio',
    preset: 'speed',
    defaultUnitNote: '0.5x – 2.0x Speed Resampler',
    relatedTools: ['audio-wav-trimmer', 'audio-wav-mp3-size-calculator'],
    keywords: ['audio speed changer', 'slow down audio', 'resample wav'],
  });
  addStudioSpec({
    id: 'audio-stereo-to-mono-converter',
    name: 'Stereo to Mono Audio Downmixer',
    hiName: 'स्टीरियो से मोनो ऑडियो कन्वर्टर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Fold dual-channel stereo recordings into clean single-channel mono WAV tracks.',
    hiShort: 'दो-चैनल स्टीरियो ऑडियो को स्वच्छ सिंगल-चैनल मोनो WAV में बदलें।',
    widget: 'audio-studio',
    preset: 'mono',
    defaultUnitNote: '2ch Stereo -> 1ch Mono WAV',
    relatedTools: ['audio-wav-mp3-size-calculator', 'audio-volume-normalizer'],
    keywords: ['stereo to mono', 'audio downmix', 'podcast mono wav'],
  });
  addStudioSpec({
    id: 'audio-silence-detector',
    name: 'Audio Silence & Loudness Inspector',
    hiName: 'ऑडियो लाउडनेस और क्लिपिंग इंस्पेक्टर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Analyze peak dBFS, RMS average loudness, and sample clipping count offline.',
    hiShort: 'लोकल ऑडियो का पीक dBFS, RMS लाउडनेस और क्लिपिंग सैंपल जांचें।',
    widget: 'audio-studio',
    preset: 'silence',
    defaultUnitNote: 'Peak dBFS + RMS Inspector',
    relatedTools: ['audio-volume-normalizer', 'audio-wav-mp3-size-calculator'],
    keywords: ['audio loudness meter', 'dbfs analyzer', 'clipping detector'],
  });
  addStudioSpec({
    id: 'audio-voice-eq-filter',
    name: 'Podcast Voice Low-Cut & Presence Filter',
    hiName: 'पॉडकास्ट वॉइस लो-कट फ़िल्टर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Remove 80 Hz microphone handling rumble with a browser Biquad high-pass filter.',
    hiShort: 'माइक रम्बल हटाने के लिए 80 Hz हाई-पास फ़िल्टर लागू करें।',
    widget: 'audio-studio',
    preset: 'eq',
    defaultUnitNote: '85 Hz Rumble High-Pass EQ',
    relatedTools: ['audio-volume-normalizer', 'audio-stereo-to-mono-converter'],
    keywords: ['podcast eq filter', 'voice high pass filter', 'remove rumble audio'],
  });

  // Calibrated Audio Test Tone Tool (also computes real math stats in calculate() + WAV tone studio)
  hiEntries['audio-tone-sine-generator'] = {
    name: 'ऑडियो टेस्ट टोन और फ्रीक्वेंसी जनरेटर',
    shortDescription: '440 Hz साइन, स्क्वायर, ट्राएंगल और सॉ-टूथ टेस्ट वेवफॉर्म WAV उत्पन्न करें।',
  };
  const toneTool = buildTool({
    id: 'audio-tone-sine-generator',
    name: 'Audio Test Tone & Frequency Generator',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Generate calibrated sine, square, triangle, and sawtooth WAV audio test tones.',
    fullDescription: 'Synthesizes pure mathematical waveforms (20 Hz – 20 kHz) in 44.1 kHz PCM WAV format directly in browser memory.',
    purpose: 'Test speakers, headphones, room acoustics, and A=440 Hz musical tuning locally.',
    whatIsItUsedFor: 'Speaker polarity testing, hearing frequency checks, and A440 tuning.',
    whyIsItUseful: 'Produces exact phase-clean WAV files with 10 ms anti-click ramps at zero cost.',
    whoShouldUseIt: 'Sound engineers, musicians, electronics hobbyists, and educators.',
    howItWorks: 'Computes deterministic phase samples for sine/square/triangle/sawtooth oscillators and measures RMS/peak levels.',
    howToUseIt: 'Set frequency in Hz, waveform shape, and duration, then preview or download inside the Audio Studio below.',
    formula: 'y(t) = A · waveform(2π · f · t)',
    calculationExplanation: 'Synthesizes 44,100 samples per second with anti-click fade envelopes.',
    resultInterpretation: 'Lower volume on headphones before testing high-amplitude square or high-frequency tones.',
    inputs: [
      { name: 'waveform', label: 'Waveform', type: 'select', defaultValue: 'sine', options: [{ label: 'Sine', value: 'sine' }, { label: 'Square', value: 'square' }, { label: 'Triangle', value: 'triangle' }, { label: 'Sawtooth', value: 'sawtooth' }] },
      { name: 'freqHz', label: 'Frequency', type: 'number', defaultValue: 440, min: 20, max: 20000, unit: 'Hz', required: true },
      { name: 'durationSec', label: 'Duration', type: 'number', defaultValue: 2, min: 0.2, max: 30, step: 0.1, unit: 'sec', required: true },
    ],
    outputDefinitions: [{ name: 'Synthesized Tone', description: 'RMS & peak loudness and WAV buffer metrics.' }],
    validate: (inp) => {
      const f = Number(inp.freqHz);
      const d = Number(inp.durationSec);
      const errors: Record<string, string> = {};
      if (!Number.isFinite(f) || f < 20 || f > 20000) errors.freqHz = 'Frequency must be between 20 and 20,000 Hz.';
      if (!Number.isFinite(d) || d < 0.2 || d > 30) errors.durationSec = 'Duration must be between 0.2 and 30 seconds.';
      return { valid: Object.keys(errors).length === 0, errors };
    },
    calculate: (inp) => {
      const wf = (['sine', 'square', 'triangle', 'sawtooth'].includes(String(inp.waveform)) ? String(inp.waveform) : 'sine') as 'sine' | 'square' | 'triangle' | 'sawtooth';
      const f = Number(inp.freqHz);
      const d = Number(inp.durationSec);
      const samples = generateSynthToneSamples(wf, f, Math.min(2, d), 44100, 0.5);
      const st = computeAudioStats(samples);
      const totalBytes = 44 + Math.floor(d * 44100) * 2;
      return {
        layoutCategory: 'image-utilities',
        primary: { label: 'Test Tone Profile', value: `${f} Hz (${wf})`, subtitle: `Period: ${(1000 / f).toFixed(3)} ms · 44.1 kHz 16-bit PCM` },
        secondaryMetrics: [
          { label: 'RMS Level', value: `${st.rmsDb} dBFS` },
          { label: 'Peak Level', value: `${st.peakDb} dBFS` },
          { label: 'Estimated WAV Size', value: `${(totalBytes / 1024).toFixed(1)} KB` },
        ],
        formula: 'y(t) = 0.5 · wave(2π · f · t)',
        substitutedFormula: `f = ${f} Hz, duration = ${d} s, shape = ${wf}`,
        steps: [{ step: 1, title: 'Compute Period & Wavelength', expression: `T = 1 / ${f}`, result: `${(1000 / f).toFixed(3)} ms` }],
        intermediateValues: [{ label: 'Sample Count', value: String(Math.floor(d * 44100)) }],
        interpretation: 'Use the Tone Studio card below to listen or download the generated .WAV file.',
        roundingNote: '44,100 Hz 16-bit signed PCM WAV.',
        assumptions: ['Speed of sound ~343 m/s in air at 20 °C for acoustic reference.'],
        limitations: ['Output capped at 30 seconds per render to stay memory-light.'],
        interactiveWidget: 'audio-studio',
        interactivePreset: 'tone',
      };
    },
    exampleInputs: [
      { title: 'Standard Tuning A4 (440 Hz)', inputs: { waveform: 'sine', freqHz: 440, durationSec: 2 }, explanation: 'Reference concert pitch sine tone.' },
      { title: 'Sub-Bass 60 Hz Check', inputs: { waveform: 'triangle', freqHz: 60, durationSec: 3 }, explanation: 'Tests low-frequency woofer response cleanly.' },
    ],
    benefits: ['Zero external audio download', 'Accurate phase synthesis'],
    applications: ['Speaker calibration', 'Music tuning'],
    limitations: ['Browser speakers cannot physically reproduce sub-30 Hz frequencies loudly.'],
    accuracyNotes: ['Sample-accurate IEEE float synthesis quantized to 16-bit PCM.'],
    commonMistakes: ['Playing full-volume high frequencies directly into earphones.'],
    faqs: [{ question: 'Is 440 Hz safe to preview?', answer: 'Yes, at moderate device speaker volume.' }],
    relatedTools: ['audio-wav-trimmer', 'audio-wav-mp3-size-calculator'],
    keywords: ['tone generator', 'frequency generator', '440 hz sine wave'],
  });
  toneTool.toolKind = 'utility';
  tools.push(toneTool);

  // --- VIDEO & SUBTITLES (6 studio tools + SRT/VTT converter + Legal Media Checker) ---
  addStudioSpec({
    id: 'video-frame-snapshot-extractor',
    name: 'Video Frame PNG/JPEG Snapshot Extractor',
    hiName: 'वीडियो फ्रेम PNG स्नैपशॉट एक्सट्रैक्टर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Extract full-resolution PNG stills from your own local MP4, WebM, or MOV recordings.',
    hiShort: 'अपनी लोकल वीडियो फ़ाइलों से उच्च-गुणवत्ता वाले PNG फ़्रेम निकालें।',
    widget: 'video-studio',
    preset: 'snapshot',
    defaultUnitNote: 'Seek Timestamp -> Lossless Frame PNG',
    relatedTools: ['video-bitrate-file-size', 'client-image-compressor'],
    keywords: ['video frame extractor', 'video to png', 'capture video still'],
  });
  addStudioSpec({
    id: 'video-clip-trimmer-recorder',
    name: 'Local Video Trimmer & WebM Re-Exporter',
    hiName: 'लोकल वीडियो ट्रिमर और WebM एक्सपोर्टर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Trim user-owned video clips locally via Canvas + MediaRecorder into WebM format.',
    hiShort: 'बिना सर्वर अपलोड के लोकल वीडियो क्लिप को ट्रिम और WebM में एक्सपोर्ट करें।',
    widget: 'video-studio',
    preset: 'trim',
    defaultUnitNote: 'Local Clip Trim (up to 15s WebM)',
    relatedTools: ['video-frame-snapshot-extractor', 'video-bitrate-file-size'],
    keywords: ['video trimmer', 'cut video offline', 'webm exporter'],
  });
  addStudioSpec({
    id: 'video-crop-aspect-converter',
    name: 'Video Aspect Ratio & Canvas Cropper',
    hiName: 'वीडियो आस्पेक्ट रेशियो क्रॉपर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Reframe user-owned video files into 16:9, 9:16 vertical, or 1:1 square WebM.',
    hiShort: 'वीडियो को 16:9, 9:16 या 1:1 अनुपात में ब्राउज़र के भीतर क्रॉप करें।',
    widget: 'video-studio',
    preset: 'crop',
    defaultUnitNote: '16:9 / 9:16 / 1:1 Video Reframe',
    relatedTools: ['video-clip-trimmer-recorder', 'aspect-ratio-calculator'],
    keywords: ['video cropper', 'vertical video converter', '9:16 video crop'],
  });
  addStudioSpec({
    id: 'video-rotate-mirror-tool',
    name: 'Video Rotate & Orientation Fixer',
    hiName: 'वीडियो रोटेट और ओरिएंटेशन टूल',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Rotate sideways phone recordings by 90, 180, or 270 degrees directly in browser.',
    hiShort: 'टेढ़े रिकॉर्ड किए गए मोबाइल वीडियो को 90/180/270 डिग्री पर घुमाएँ।',
    widget: 'video-studio',
    preset: 'rotate',
    defaultUnitNote: '90 / 180 / 270 deg Rotation',
    relatedTools: ['video-crop-aspect-converter', 'video-frame-snapshot-extractor'],
    keywords: ['rotate video', 'fix sideways video', 'video orientation'],
  });
  addStudioSpec({
    id: 'video-mute-audio-stripper',
    name: 'Video Audio Track Remover (Mute Export)',
    hiName: 'वीडियो ऑडियो रिमूवर (म्यूट एक्सपोर्ट)',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Export silent WebM video tracks without background mic noise or chatter.',
    hiShort: 'बिना किसी बैकग्राउंड शोर के साइलेंट WebM वीडियो एक्सपोर्ट करें।',
    widget: 'video-studio',
    preset: 'mute',
    defaultUnitNote: 'Silent Video Track Export',
    relatedTools: ['video-clip-trimmer-recorder', 'audio-wav-trimmer'],
    keywords: ['mute video', 'remove audio from video', 'silent video export'],
  });
  addStudioSpec({
    id: 'video-storyboard-contact-sheet',
    name: 'Video Storyboard Grid & Thumbnail Sheet',
    hiName: 'वीडियो स्टोरीबोर्ड ग्रिड जनरेटर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Auto-sample 6 evenly spaced thumbnails from local video into a contact sheet PNG.',
    hiShort: 'वीडियो के 6 प्रमुख दृश्यों से एक कॉन्टैक्ट शीट PNG बनाएँ।',
    widget: 'video-studio',
    preset: 'storyboard',
    defaultUnitNote: '3×2 Frame Storyboard PNG',
    relatedTools: ['video-frame-snapshot-extractor', 'video-bitrate-file-size'],
    keywords: ['video contact sheet', 'video storyboard generator', 'thumbnail grid'],
  });

  // Real SRT/WebVTT Subtitle Converter & Time Shifter
  hiEntries['subtitle-srt-vtt-converter'] = {
    name: 'सबटाइटल SRT / WebVTT कन्वर्टर और टाइम शिफ्टर',
    shortDescription: 'SRT और WebVTT सबटाइटल बदलें और टाइमस्टैम्प को मिलीसेकंड में आगे/पीछे शिफ्ट करें।',
  };
  const srtTool = buildTool({
    id: 'subtitle-srt-vtt-converter',
    name: 'Subtitle SRT / WebVTT Converter & Time Shifter',
    category: 'developer-utilities',
    subcategory: 'Video & Subtitles',
    resultLayout: 'developer-utilities',
    shortDescription: 'Convert between .srt and .vtt subtitle formats and shift cue timestamps cleanly.',
    fullDescription: 'Parses SubRip (.srt) and WebVTT (.vtt) blocks, adjusts synchronization offsets in milliseconds, and outputs ready-to-save text.',
    purpose: 'Fix out-of-sync captions or convert SRT subtitles for HTML5 <video> WebVTT tracks.',
    whatIsItUsedFor: 'Video captioning, YouTube/HTML5 subtitle sync correction, and accessibility compliance.',
    whyIsItUseful: 'Handles comma/dot timestamp delimiters and cue renumbering without manual regex errors.',
    whoShouldUseIt: 'Video editors, educators, accessibility teams, and web developers.',
    howItWorks: 'Parses HH:MM:SS,mmm blocks into integer milliseconds, applies offset clamping at 0, and formats target specification.',
    howToUseIt: 'Paste SRT or WebVTT subtitles, pick target output format and offset (ms), and copy formatted output.',
    formula: 't_new = max(0, t_orig + offsetMs)',
    calculationExplanation: 'Every start/end cue is shifted uniformly by offsetMs.',
    resultInterpretation: 'Save .vtt output with UTF-8 encoding for HTML5 <track> tags.',
    inputs: [
      {
        name: 'subtitleText',
        label: 'SRT or WebVTT Content',
        type: 'textarea',
        defaultValue: '1\n00:00:01,500 --> 00:00:04,200\nWelcome to World Calculator.\n\n2\n00:00:05,000 --> 00:00:08,500\nLocal precision tools in your browser.',
        required: true,
      },
      { name: 'targetFormat', label: 'Target Format', type: 'select', defaultValue: 'vtt', options: [{ label: 'WebVTT (.vtt)', value: 'vtt' }, { label: 'SubRip (.srt)', value: 'srt' }] },
      { name: 'shiftMs', label: 'Time Shift Offset (ms)', type: 'number', defaultValue: 500, min: -3600000, max: 3600000, step: 50 },
    ],
    outputDefinitions: [{ name: 'Converted Subtitles', description: 'Valid SRT or WebVTT text.' }],
    validate: (inp) => {
      const res = convertAndShiftSubtitles(String(inp.subtitleText || ''), 'vtt', Number(inp.shiftMs) || 0);
      return res.error ? { valid: false, errors: { subtitleText: res.error } } : { valid: true, errors: {} };
    },
    calculate: (inp) => {
      const fmt = String(inp.targetFormat) === 'srt' ? 'srt' : 'vtt';
      const shift = Number(inp.shiftMs) || 0;
      const res = convertAndShiftSubtitles(String(inp.subtitleText || ''), fmt, shift);
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Converted Subtitle Cues', value: `${res.cueCount} cue(s) -> .${fmt.toUpperCase()}`, subtitle: `Time offset: ${shift >= 0 ? '+' : ''}${shift} ms` },
        secondaryMetrics: [
          { label: 'Cue Count', value: String(res.cueCount) },
          { label: 'Output Format', value: fmt.toUpperCase() },
          { label: 'Offset Applied', value: `${shift} ms` },
        ],
        formula: 't_out = max(0, t_in + shiftMs)',
        substitutedFormula: `cues=${res.cueCount}, target=${fmt}, shift=${shift}ms`,
        steps: [{ step: 1, title: 'Parse & Shift Cues', expression: `shift=${shift}ms`, result: `${res.cueCount} cues formatted` }],
        intermediateValues: [{ label: 'Delimiter', value: fmt === 'vtt' ? 'Dot (.) + WEBVTT header' : 'Comma (,) + 1-indexed cues' }],
        interpretation: 'Copy the formatted subtitle block directly into a .vtt or .srt file.',
        roundingNote: 'Clamped at 00:00:00,000 minimum.',
        assumptions: ['UTF-8 subtitle text without binary styling tags.'],
        limitations: ['Strips non-cue metadata headers when converting VTT -> SRT.'],
        developerPayload: {
          formattedOutput: res.output,
          isValid: !res.error,
          syntaxError: res.error,
          stats: [{ label: 'Cues', value: String(res.cueCount) }],
        },
      };
    },
    exampleInputs: [
      { title: 'SRT to WebVTT (+500ms)', inputs: { subtitleText: '1\n00:00:01,000 --> 00:00:03,000\nHello World', targetFormat: 'vtt', shiftMs: 500 }, explanation: 'Adds WEBVTT header and shifts cue +0.5s.' },
      { title: 'WebVTT to SRT (-200ms)', inputs: { subtitleText: 'WEBVTT\n\n00:00:02.500 --> 00:00:05.000\nSample Line', targetFormat: 'srt', shiftMs: -200 }, explanation: 'Adds numeric cue index and comma milliseconds.' },
    ],
    benefits: ['Zero upload', 'Fixes audio-caption lip-sync drift cleanly'],
    applications: ['HTML5 video', 'Course subtitles'],
    limitations: ['Requires HH:MM:SS,mmm timestamps.'],
    accuracyNotes: ['Exact integer millisecond math.'],
    commonMistakes: ['Entering seconds instead of milliseconds (1000 ms = 1 s).'],
    faqs: [{ question: 'Can I shift subtitles earlier?', answer: 'Yes, use negative milliseconds such as -500.' }],
    relatedTools: ['video-frame-snapshot-extractor', 'word-counter'],
    keywords: ['srt to vtt', 'subtitle shifter', 'webvtt converter'],
  });
  srtTool.toolKind = 'utility';
  tools.push(srtTool);

  // Legal Media License & Copyright Reuse Checker (Replaces any illegal DRM/platform-downloader idea cleanly)
  hiEntries['media-legal-copyright-checker'] = {
    name: 'मीडिया लाइसेंस और कॉपीराइट पुन: उपयोग चेकर',
    shortDescription: 'क्रिएटिव कॉमन्स, पब्लिक डोमेन और कानूनी वीडियो/ऑडियो उपयोग नियमों की जाँच करें।',
  };
  const legalMediaTool = buildTool({
    id: 'media-legal-copyright-checker',
    name: 'Media Reuse License & Creative Commons Checker',
    category: 'everyday-lifestyle',
    subcategory: 'Legal Media Guidance',
    resultLayout: 'text-utilities',
    shortDescription: 'Check attribution, commercial use, and DRM/ToS boundaries before reusing media.',
    fullDescription: 'Structured decision utility to verify attribution, ShareAlike, NonCommercial, and legal authorization obligations for Creative Commons and user-owned media.',
    purpose: 'Help creators stay compliant with copyright law and platform Terms of Service.',
    whatIsItUsedFor: 'Verifying Creative Commons license obligations before publishing videos, audio, or images.',
    whyIsItUseful: 'Prevents accidental copyright strikes and clarifies when owner permission is required.',
    whoShouldUseIt: 'Educators, YouTubers, podcasters, bloggers, and designers.',
    howItWorks: 'Maps license code (CC0, CC-BY, CC-BY-SA, CC-BY-NC, CC-BY-ND, All Rights Reserved) and intended use into explicit compliance duties.',
    howToUseIt: 'Select the media license type, whether you plan commercial use, and whether you edit/remix the media.',
    formula: 'Compliance Check(license, commercial, derivative)',
    calculationExplanation: 'Evaluates CC clause rules and platform Terms of Service boundaries.',
    resultInterpretation: 'Always retain creator credit URLs when using CC-BY licenses; never bypass DRM or platform download restrictions.',
    inputs: [
      { name: 'licenseType', label: 'Source License', type: 'select', defaultValue: 'cc-by', options: [{ label: 'CC0 / Public Domain', value: 'cc0' }, { label: 'CC BY (Attribution)', value: 'cc-by' }, { label: 'CC BY-SA (ShareAlike)', value: 'cc-by-sa' }, { label: 'CC BY-NC (Non-Commercial)', value: 'cc-by-nc' }, { label: 'CC BY-ND (No Derivatives)', value: 'cc-by-nd' }, { label: 'All Rights Reserved / Standard Copyright', value: 'copyright' }] },
      { name: 'isCommercial', label: 'Commercial / Monetized Project', type: 'checkbox', defaultValue: false },
      { name: 'isModified', label: 'Modifying / Cropping / Remixing Media', type: 'checkbox', defaultValue: true },
    ],
    outputDefinitions: [{ name: 'Compliance Status', description: 'Permitted status and mandatory requirements.' }],
    validate: () => ({ valid: true, errors: {} }),
    calculate: (inp) => {
      const lic = String(inp.licenseType || 'cc-by');
      const comm = Boolean(inp.isCommercial);
      const mod = Boolean(inp.isModified);
      let status = 'Permitted With Attribution';
      let note = 'Include author name, title, license link, and indicate changes made.';
      if (lic === 'cc0') {
        status = 'Permitted (Public Domain)';
        note = 'No legal attribution required under CC0, though voluntary credit is good practice.';
      } else if (lic === 'copyright') {
        status = 'Written Owner Permission Required';
        note = 'Do not reuse or extract without explicit written license from the rights holder (or statutory fair use verified by counsel).';
      } else if (lic === 'cc-by-nc' && comm) {
        status = 'Blocked: Commercial Use Prohibited (NC)';
        note = 'CC BY-NC forbids commercial or ad-monetized distribution without a separate commercial license.';
      } else if (lic === 'cc-by-nd' && mod) {
        status = 'Blocked: Derivatives / Edits Prohibited (ND)';
        note = 'CC BY-ND allows sharing verbatim copies only; cropping or remixing requires owner permission.';
      } else if (lic === 'cc-by-sa' && mod) {
        status = 'Permitted Under Same License (ShareAlike)';
        note = 'Your remixed derivative must be released under a compatible CC BY-SA license with credit.';
      }
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'License Assessment', value: status, subtitle: note },
        secondaryMetrics: [
          { label: 'Attribution Required', value: lic === 'cc0' ? 'Optional' : 'Yes' },
          { label: 'Commercial Use', value: lic === 'cc-by-nc' || lic === 'copyright' ? 'Restricted' : 'Allowed' },
          { label: 'Derivatives Allowed', value: lic === 'cc-by-nd' || lic === 'copyright' ? 'No' : 'Yes' },
        ],
        formula: 'CC Clause Matrix + Ownership Guard',
        substitutedFormula: `license=${lic}, commercial=${comm}, modified=${mod}`,
        steps: [{ step: 1, title: 'Evaluate License Flags', expression: lic, result: status }],
        intermediateValues: [{ label: 'Platform Boundary', value: 'Respect DRM & Terms of Service; never rip protected streams.' }],
        interpretation: note,
        roundingNote: 'Educational guidance only — not formal legal advice.',
        assumptions: ['Assumes license badge on source page is authentic.'],
        limitations: ['Fair use / fair dealing varies by jurisdiction; consult counsel for edge cases.'],
      };
    },
    exampleInputs: [
      { title: 'CC-BY-NC in Monetized Video', inputs: { licenseType: 'cc-by-nc', isCommercial: true, isModified: false }, explanation: 'Correctly flags NC restriction against monetized reuse.' },
      { title: 'CC0 Public Domain Image', inputs: { licenseType: 'cc0', isCommercial: true, isModified: true }, explanation: 'Public domain media permits commercial and edited reuse.' },
    ],
    benefits: ['Avoids copyright takedowns', 'Clarifies ShareAlike & Attribution rules'],
    applications: ['Creative Commons verification', 'Education'],
    limitations: ['Informational checklist only; not legal representation.'],
    accuracyNotes: ['Based on Creative Commons 4.0 International core clauses.'],
    commonMistakes: ['Assuming "found on search" means copyright-free.'],
    faqs: [{ question: 'Can World Calculator download copyrighted streaming videos?', answer: 'No. We strictly provide local tools for user-owned or lawfully licensed media only.' }],
    relatedTools: ['video-frame-snapshot-extractor', 'audio-wav-trimmer'],
    keywords: ['creative commons checker', 'media copyright license check', 'attribution helper'],
  });
  legalMediaTool.toolKind = 'utility';
  tools.push(legalMediaTool);

  // --- IMAGE STUDIO (8 genuine tools) ---
  addStudioSpec({
    id: 'image-crop-rotate-studio',
    name: 'Interactive Image Crop, Rotate & Flip Studio',
    hiName: 'इंटरैक्टिव इमेज क्रॉप, रोटेट और फ़्लिप स्टूडियो',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Rotate 90/180/270 degrees, mirror flip, and export clean PNG images offline.',
    hiShort: 'ब्राउज़र के भीतर चित्रों को 90/180/270 डिग्री घुमाएँ और मिरर फ्लिप करें।',
    widget: 'image-studio',
    preset: 'crop-rotate',
    defaultUnitNote: 'Rotate + Flip -> Clean PNG',
    relatedTools: ['client-image-compressor', 'aspect-ratio-calculator'],
    keywords: ['rotate image', 'flip photo online', 'image studio'],
  });
  addStudioSpec({
    id: 'image-watermark-stamper',
    name: 'Image Text Watermark & Brand Stamp Tool',
    hiName: 'इमेज टेक्स्ट वॉटरमार्क और ब्रांड स्टाम्प टूल',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Stamp crisp translucent copyright or brand watermarks across local photos.',
    hiShort: 'अपनी फ़ोटो पर पारदर्शी टेक्स्ट वॉटरमार्क या ब्रांड स्टाम्प जोड़ें।',
    widget: 'image-studio',
    preset: 'watermark',
    defaultUnitNote: 'Corner Text Watermark PNG',
    relatedTools: ['image-crop-rotate-studio', 'client-image-compressor'],
    keywords: ['add watermark to photo', 'image stamp tool', 'copyright watermark'],
  });
  addStudioSpec({
    id: 'image-exif-metadata-stripper',
    name: 'Image EXIF & Privacy Metadata Stripper',
    hiName: 'इमेज EXIF और प्राइवेसी मेटाडेटा रिमूवर',
    category: 'image-utilities',
    subcategory: 'Image Privacy',
    shortDescription: 'Re-encode local photos via HTML5 Canvas to erase GPS location & camera EXIF data.',
    hiShort: 'फ़ोटो से GPS लोकेशन और कैमरा EXIF डेटा को निजी तौर पर हटाएँ।',
    widget: 'image-studio',
    preset: 'exif-strip',
    defaultUnitNote: 'Canvas Pixel Re-Encode (EXIF Stripped)',
    relatedTools: ['client-image-compressor', 'pii-text-privacy-redactor'],
    keywords: ['exif remover', 'strip photo location', 'image metadata cleaner'],
  });
  addStudioSpec({
    id: 'image-filter-adjustments',
    name: 'Image Brightness, Contrast & Grayscale Studio',
    hiName: 'इमेज ब्राइटनेस, कंट्रास्ट और ग्रेस्केल स्टूडियो',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Tune brightness, contrast, and grayscale sliders locally with instant Canvas preview.',
    hiShort: 'तुरंत कैनवास प्रीव्यू के साथ इमेज ब्राइटनेस, कंट्रास्ट और ग्रेस्केल एडजस्ट करें।',
    widget: 'image-studio',
    preset: 'filters',
    defaultUnitNote: 'Brightness / Contrast / Grayscale',
    relatedTools: ['image-crop-rotate-studio', 'client-image-compressor'],
    keywords: ['image brightness editor', 'grayscale photo converter', 'contrast adjuster'],
  });
  addStudioSpec({
    id: 'image-palette-extractor',
    name: 'Image Dominant Color Palette Extractor',
    hiName: 'इमेज कलर पैलेट एक्सट्रैक्टर',
    category: 'color-utilities',
    subcategory: 'Color Extraction',
    shortDescription: 'Extract top dominant HEX color swatches directly from any uploaded local graphic.',
    hiShort: 'किसी भी अपलोड किए गए चित्र से प्रमुख HEX रंग पैलेट निकालें।',
    widget: 'image-studio',
    preset: 'palette',
    defaultUnitNote: '6-Swatch Dominant Color Quantizer',
    relatedTools: ['hex-to-rgb-converter', 'image-crop-rotate-studio'],
    keywords: ['image color palette extractor', 'colors from image', 'hex swatch extractor'],
  });
  addStudioSpec({
    id: 'image-chroma-bg-remover',
    name: 'Solid Backdrop Color Transparency Remover',
    hiName: 'सॉलिड बैकग्राउंड ट्रांसपेरेंसी रिमूवर',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Key out uniform corner/studio background colors into transparent PNG cutouts locally.',
    hiShort: 'एकसमान सफेद या हरे बैकग्राउंड को हटाकर पारदर्शी PNG बनाएँ।',
    widget: 'image-studio',
    preset: 'chroma-bg',
    defaultUnitNote: 'Chroma Color-Key Alpha Transparency',
    relatedTools: ['image-crop-rotate-studio', 'svg-to-png-rasterizer'],
    keywords: ['transparent background maker', 'chroma key png', 'remove solid background'],
  });
  addStudioSpec({
    id: 'image-base64-data-uri-studio',
    name: 'Image File to Base64 & CSS Data URI Studio',
    hiName: 'इमेज से Base64 और CSS डेटा URI स्टूडियो',
    category: 'developer-utilities',
    subcategory: 'Web Assets',
    shortDescription: 'Convert local PNG/JPEG/WebP files into Base64 Data URIs ready for HTML/CSS.',
    hiShort: 'लोकल इमेज को HTML और CSS के लिए Base64 डेटा URI में बदलें।',
    widget: 'image-studio',
    preset: 'base64',
    defaultUnitNote: 'Image -> data:image/png;base64,...',
    relatedTools: ['base64-encoder', 'client-image-compressor'],
    keywords: ['image to base64', 'data uri generator', 'png to base64'],
  });
  addStudioSpec({
    id: 'svg-to-png-rasterizer',
    name: 'SVG Vector to High-DPI PNG/WebP Rasterizer',
    hiName: 'SVG से हाई-DPI PNG रास्टराइज़र',
    category: 'image-utilities',
    subcategory: 'Vector & Icons',
    shortDescription: 'Render SVG markup cleanly at 1x, 2x Retina, or 4x print resolution into PNG.',
    hiShort: 'SVG कोड को 1x, 2x या 4x हाई-रिज़ॉल्यूशन PNG में रेंडर करें।',
    widget: 'image-studio',
    preset: 'svg-raster',
    defaultUnitNote: 'SVG Markup -> 2x Retina PNG',
    relatedTools: ['svg-path-markup-cleaner', 'client-image-compressor'],
    keywords: ['svg to png', 'svg rasterizer', 'retina icon exporter'],
  });

  return { tools, hiEntries };
}
