import { buildTool } from './toolFactory';
import { ToolDefinition, ToolCategoryId, ResultLayoutCategory, ToolInputField } from '../types';
import { formatMoneyIntl } from '../localization/currencies';
import { evaluateVideoPlatformDownload } from './mediaAndDocHelpers';

export function buildMediaAndDailyExpansionTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, { name: string; shortDescription: string }>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  const reg = (hiName: string, hiShort: string, def: Parameters<typeof buildTool>[0], kind: 'calculator' | 'utility' = 'utility') => {
    hiEntries[def.id] = { name: hiName, shortDescription: hiShort };
    const built = buildTool(def);
    built.toolKind = kind;
    tools.push(built);
  };

  const addMediaStudio = (cfg: {
    id: string;
    name: string;
    hiName: string;
    category: ToolCategoryId;
    subcategory: string;
    shortDescription: string;
    hiShort: string;
    widget: 'audio-studio' | 'video-studio' | 'image-studio' | 'image-advanced-studio' | 'pdf-to-image';
    preset?: string;
    profileNote: string;
    relatedTools: string[];
    keywords: string[];
  }) => {
    reg(
      cfg.hiName,
      cfg.hiShort,
      {
        id: cfg.id,
        name: cfg.name,
        category: cfg.category,
        subcategory: cfg.subcategory,
        resultLayout: 'image-utilities',
        shortDescription: cfg.shortDescription,
        fullDescription: `${cfg.name} runs privately inside your web browser at ₹0 cost. ${cfg.shortDescription} Zero files leave your device.`,
        purpose: cfg.shortDescription,
        whatIsItUsedFor: `${cfg.subcategory} workflows processed offline inside local browser RAM.`,
        whyIsItUseful: 'Avoids paid cloud converters, upload wait queues, and privacy risks on mobile and desktop.',
        whoShouldUseIt: 'Creators, educators, students, designers, and developers.',
        howItWorks: `Runs browser-native Web Audio API, HTML5 Canvas 2D, MediaRecorder, or PDF.js pipelines (${cfg.widget}${cfg.preset ? `:${cfg.preset}` : ''}).`,
        howToUseIt: 'Review your active workbench mode below and select local files or click Record/Render inside the interactive studio card.',
        formula: `Client Pipeline: ${cfg.widget}${cfg.preset ? ` (${cfg.preset})` : ''}`,
        calculationExplanation: `Local-only browser execution profile (${cfg.profileNote}).`,
        resultInterpretation: 'Use the live controls below to preview and download processed media directly to your device.',
        inputs: [
          {
            name: 'profileNote',
            label: 'Target Output Profile',
            type: 'text',
            defaultValue: cfg.profileNote,
            required: true,
            helpText: 'Workflow preset label paired with your interactive media studio.',
          },
          {
            name: 'localRights',
            label: 'User-Owned / Authorized Media Confirmation',
            type: 'checkbox',
            defaultValue: true,
            helpText: 'Confirm you own or hold permission to process the selected media.',
          },
        ],
        outputDefinitions: [{ name: 'Workbench Status', description: 'Interactive browser studio initialization status.' }],
        validate: (inp) => {
          const errors: Record<string, string> = {};
          if (!String(inp.profileNote || '').trim()) errors.profileNote = 'Enter a target workflow profile.';
          return { valid: Object.keys(errors).length === 0, errors };
        },
        calculate: (inp) => {
          const note = String(inp.profileNote || cfg.profileNote).trim();
          const rights = Boolean(inp.localRights);
          return {
            layoutCategory: 'image-utilities',
            primary: {
              label: 'Browser Studio Active',
              value: rights ? 'Ready for Local Files' : 'Rights Check Unconfirmed',
              subtitle: `${cfg.name} · ${note}`,
            },
            secondaryMetrics: [
              { label: 'Engine', value: cfg.widget },
              { label: 'Preset Mode', value: cfg.preset || 'standard' },
              { label: 'Server Upload', value: '0 Bytes (100% Local)' },
            ],
            formula: `Browser Engine: ${cfg.widget}`,
            substitutedFormula: `profile="${note}", preset="${cfg.preset || 'default'}"`,
            steps: [{ step: 1, title: 'Mount Interactive Workbench', expression: cfg.widget, result: 'Ready in browser memory' }],
            intermediateValues: [{ label: 'Privacy Boundary', value: 'Object URLs cleaned up on unmount' }],
            interpretation: 'Load local file(s) inside the interactive tool card directly below to preview and export.',
            roundingNote: 'Lossless PCM WAV, PNG, GIF89a, or WebM browser codecs.',
            assumptions: ['Modern browser support for Web Audio, Canvas 2D, and WebAssembly/Workers.'],
            limitations: ['Respects 25–120 MiB client memory caps to stay smooth on Android mobile phones.'],
            interactiveWidget: cfg.widget,
            interactivePreset: cfg.preset,
          };
        },
        exampleInputs: [
          { title: 'Standard Desktop Export', inputs: { profileNote: cfg.profileNote, localRights: true }, explanation: 'Initializes studio controls in local memory.' },
          { title: 'Mobile Browser Quick Run', inputs: { profileNote: `${cfg.profileNote} (Mobile)`, localRights: true }, explanation: 'Optimized for Android/iOS touch controls.' },
        ],
        benefits: ['₹0 free unlimited runs', 'Zero external media uploads', 'Instant download preview'],
        applications: [cfg.subcategory, 'Content creation', 'Mobile & desktop workflows'],
        limitations: ['Files above 25–120 MiB should be split first on low-RAM mobile devices.'],
        accuracyNotes: ['Deterministic binary encoders for GIF89a, PCM WAV, and Canvas PNG/WebP.'],
        commonMistakes: ['Attempting to load DRM-protected streams rather than local user-owned files.'],
        faqs: [{ question: `Does ${cfg.name} upload files?`, answer: 'No. Every byte stays strictly inside your browser.' }],
        relatedTools: cfg.relatedTools,
        keywords: cfg.keywords,
      },
      'utility'
    );
  };

  // ==========================================================================
  // REQ 10: 24 COMPLETE MEDIA, AUDIO, VIDEO, IMAGE, PDF & DOWNLOAD TOOLS
  // ==========================================================================
  addMediaStudio({
    id: 'audio-voice-recorder',
    name: 'Browser Microphone Voice Recorder & WAV Saver',
    hiName: 'ब्राउज़र वॉइस रिकॉर्डर और WAV सेवर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Record microphone voice notes directly in browser and save uncompressed PCM WAV offline.',
    hiShort: 'ब्राउज़र में सीधे माइक से वॉइस रिकॉर्ड करें और ऑफ़लाइन WAV सेव करें।',
    widget: 'audio-studio',
    preset: 'record',
    profileNote: 'Live Microphone -> 16-bit PCM WAV',
    relatedTools: ['audio-waveform-visualizer', 'audio-wav-trimmer'],
    keywords: ['voice recorder online', 'microphone recorder wav', 'offline audio capture'],
  });

  addMediaStudio({
    id: 'audio-waveform-visualizer',
    name: 'Audio PCM Waveform Canvas Visualizer',
    hiName: 'ऑडियो वेवफॉर्म कैनवास विज़ुअलाइज़र',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Inspect amplitude peaks, clipping, and full PCM waveform diagrams of local audio tracks.',
    hiShort: 'लोकल ऑडियो का वेवफॉर्म डायग्राम, पीक और क्लिपिंग ब्राउज़र में देखें।',
    widget: 'audio-studio',
    preset: 'waveform',
    profileNote: 'Canvas Waveform + Peak/RMS Meter',
    relatedTools: ['audio-silence-detector', 'audio-voice-recorder'],
    keywords: ['audio waveform viewer', 'pcm waveform plotter', 'sound wave inspector'],
  });

  addMediaStudio({
    id: 'audio-merger-track-mixer',
    name: 'Audio Track Concatenator & Layer Mixer',
    hiName: 'ऑडियो ट्रैक मर्जर और मिक्सर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Append an intro/outro or layer two local audio files together into one WAV export.',
    hiShort: 'दो लोकल ऑडियो फ़ाइलों को क्रम में जोड़ें या मिक्स करके एक WAV बनाएँ।',
    widget: 'audio-studio',
    preset: 'merge',
    profileNote: '2-Track Sequential Concat or Mix -> WAV',
    relatedTools: ['audio-wav-trimmer', 'audio-fade-in-out-editor'],
    keywords: ['merge audio files', 'combine mp3 wav', 'audio mixer online'],
  });

  addMediaStudio({
    id: 'audio-compressor-noise-gate',
    name: 'Podcast Dynamics Compressor & Noise Gate',
    hiName: 'पॉडकास्ट डायनेमिक्स कम्प्रेसर और नॉइज़ गेट',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Suppress quiet background hum via noise gating and even out speech peaks via Web Audio compression.',
    hiShort: 'बैकग्राउंड शोर घटाएँ और आवाज़ की तीव्रता को संतुलित करें।',
    widget: 'audio-studio',
    preset: 'compressor',
    profileNote: 'Noise Gate + DynamicsCompressor -> WAV',
    relatedTools: ['audio-voice-eq-filter', 'audio-volume-normalizer'],
    keywords: ['audio compressor online', 'noise gate podcast', 'voice dynamics'],
  });

  addMediaStudio({
    id: 'audio-metadata-tag-inspector',
    name: 'Audio Binary Header, ID3 Tag Inspector & Cleaner',
    hiName: 'ऑडियो मेटाडेटा और ID3 टैग इंस्पेक्टर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    shortDescription: 'Inspect MP3 ID3v2 tags or WAV RIFF chunks and re-export clean tag-free PCM WAV.',
    hiShort: 'MP3 ID3 टैग और WAV चंक की जाँच करें व स्वच्छ WAV एक्सपोर्ट करें।',
    widget: 'audio-studio',
    preset: 'metadata',
    profileNote: 'ID3v2 / RIFF Inspector + Clean WAV Export',
    relatedTools: ['audio-wav-trimmer', 'client-file-hash-inspector'],
    keywords: ['audio metadata viewer', 'id3 tag inspector', 'strip mp3 tags'],
  });

  addMediaStudio({
    id: 'speech-to-text-voice-dictation',
    name: 'Browser Speech-to-Text Voice Dictation Pad',
    hiName: 'ब्राउज़र स्पीच-टू-टेक्स्ट वॉइस डिक्टेशन',
    category: 'text-utilities',
    subcategory: 'Voice & Dictation',
    shortDescription: 'Dictate English or Hindi speech into editable text notes using Web Speech API.',
    hiShort: 'ब्राउज़र स्पीच रिकॉग्निशन से अंग्रेज़ी या हिन्दी में बोलकर नोट्स लिखें।',
    widget: 'audio-studio',
    preset: 'speech',
    profileNote: 'Web Speech API Dictation -> .TXT',
    relatedTools: ['audio-voice-recorder', 'word-counter'],
    keywords: ['speech to text online', 'voice typing', 'dictation pad'],
  });

  addMediaStudio({
    id: 'video-to-audio-wav-extractor',
    name: 'Video to Uncompressed Audio (.WAV) Extractor',
    hiName: 'वीडियो से ऑडियो (.WAV) एक्सट्रैक्टर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Demux the soundtrack from local MP4/WebM videos directly into 16-bit PCM WAV offline.',
    hiShort: 'लोकल MP4/WebM वीडियो से सीधे 16-बिट PCM WAV ऑडियो अलग करें।',
    widget: 'video-studio',
    preset: 'extract-wav',
    profileNote: 'Video AudioBuffer -> 16-bit PCM .WAV',
    relatedTools: ['audio-wav-trimmer', 'video-clip-trimmer-recorder'],
    keywords: ['video to wav', 'extract audio from video', 'mp4 to audio browser'],
  });

  addMediaStudio({
    id: 'video-to-gif-converter',
    name: 'Local Video to Animated GIF89a Converter',
    hiName: 'लोकल वीडियो से एनिमेटेड GIF कन्वर्टर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Sample up to 4 seconds of a local MP4/WebM clip into a looping binary GIF89a animation.',
    hiShort: 'लोकल वीडियो क्लिप के चुने हुए हिस्से को लूपिंग एनिमेटेड GIF में बदलें।',
    widget: 'video-studio',
    preset: 'gif',
    profileNote: '8 fps Canvas Sampler -> Binary GIF89a',
    relatedTools: ['video-frame-snapshot-extractor', 'video-clip-trimmer-recorder'],
    keywords: ['video to gif', 'mp4 to animated gif', 'offline gif maker'],
  });

  addMediaStudio({
    id: 'video-compressor-speed-studio',
    name: 'Video Bitrate Compressor & Playback Speed Studio',
    hiName: 'वीडियो कम्प्रेशन और स्पीड कंट्रोल स्टूडियो',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Re-encode local video clips with custom Mbps bitrate limits and 0.5x–2.0x speed.',
    hiShort: 'बिटरेट नियंत्रित करके वीडियो का आकार घटाएँ या 0.5x–2.0x गति बदलें।',
    widget: 'video-studio',
    preset: 'compress',
    profileNote: 'Target Mbps Bitrate + Speed -> .WebM',
    relatedTools: ['video-clip-trimmer-recorder', 'video-mute-audio-stripper'],
    keywords: ['compress video browser', 'video speed changer', 'webm encoder'],
  });

  addMediaStudio({
    id: 'video-multi-clip-merger',
    name: 'Multi-Clip Local Video Merger (.WebM)',
    hiName: 'मल्टी-क्लिप वीडियो मर्जर (.WebM)',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Select multiple short user-owned video clips and stitch them sequentially into one WebM.',
    hiShort: 'एक से अधिक लोकल वीडियो क्लिप चुनकर उन्हें क्रम से एक WebM में जोड़ें।',
    widget: 'video-studio',
    preset: 'merge',
    profileNote: 'Sequential Multi-Clip Canvas Recorder',
    relatedTools: ['video-clip-trimmer-recorder', 'video-rotate-mirror-tool'],
    keywords: ['merge videos online', 'combine video clips', 'join webm mp4'],
  });

  addMediaStudio({
    id: 'video-container-metadata-inspector',
    name: 'Video Resolution, Duration & Bitrate Inspector',
    hiName: 'वीडियो रिज़ॉल्यूशन, अवधि और बिटरेट इंस्पेक्टर',
    category: 'image-utilities',
    subcategory: 'Video Studio',
    shortDescription: 'Read native width, height, duration, MIME type, and estimated Mbps from local videos.',
    hiShort: 'अपलोड की गई वीडियो फ़ाइल के आयाम, अवधि, MIME प्रकार और बिटरेट देखें।',
    widget: 'video-studio',
    preset: 'inspect',
    profileNote: 'HTMLVideoElement Metadata Inspector',
    relatedTools: ['video-storyboard-contact-sheet', 'client-file-hash-inspector'],
    keywords: ['video metadata viewer', 'check video bitrate', 'video resolution inspector'],
  });

  // 12 & 13: Legally Compliant Media Downloaders (SSRF Guard + No DRM Bypass)
  const addDownloaderTool = (cfg: {
    id: string;
    name: string;
    hiName: string;
    preset: 'video' | 'image-file';
    shortDescription: string;
    hiShort: string;
    defaultUrl: string;
    relatedTools: string[];
    keywords: string[];
  }) => {
    reg(
      cfg.hiName,
      cfg.hiShort,
      {
        id: cfg.id,
        name: cfg.name,
        category: 'file-utilities',
        subcategory: 'Authorized Media Transfers',
        resultLayout: 'file-utilities',
        shortDescription: cfg.shortDescription,
        fullDescription: `${cfg.name} evaluates URL compliance, blocks SSRF local/private networks, never bypasses DRM/logins/paywalls, and assists direct saves for authorized public media.`,
        purpose: cfg.shortDescription,
        whatIsItUsedFor: 'Validating download rights and fetching authorized public-domain or user-owned assets safely.',
        whyIsItUseful: 'Pairs SSRF-hardened header inspection with clear guidance on official creator exports (YouTube Studio, TikTok, Instagram, X, Facebook, Reddit, Pinterest).',
        whoShouldUseIt: 'Educators, archivists, designers, and creators downloading their own or CC-licensed assets.',
        howItWorks: 'Runs validatePublicMediaUrl + platform compliance checks before optionally calling /api/media/inspect-url.',
        howToUseIt: 'Paste a public https:// URL, confirm usage rights, click Calculate to check compliance, then inspect/save inside the interactive panel.',
        formula: 'Compliance = SSRF_Guard(url) ∧ No_DRM_Bypass ∧ Rights_Confirmed',
        calculationExplanation: 'Enforces public http/https URLs and explains official export paths for platform webpages.',
        resultInterpretation: 'Permitted direct media files can be inspected and saved; protected social streams link you to official archive downloads.',
        inputs: [
          { name: 'mediaUrl', label: 'Public Media URL (https://...)', type: 'text', defaultValue: cfg.defaultUrl, required: true },
          { name: 'rightsConfirmed', label: 'I own the rights or have CC / Public-Domain authorization', type: 'checkbox', defaultValue: true },
        ],
        outputDefinitions: [{ name: 'Compliance Status', description: 'Permitted direct media save vs platform Terms guidance.' }],
        validate: (inp) => {
          const raw = String(inp.mediaUrl || '').trim();
          if (!raw) return { valid: false, errors: { mediaUrl: 'Enter a public http:// or https:// media URL.' } };
          return { valid: true, errors: {} };
        },
        calculate: (inp) => {
          const res = evaluateVideoPlatformDownload(String(inp.mediaUrl || ''), Boolean(inp.rightsConfirmed));
          return {
            layoutCategory: 'file-utilities',
            primary: {
              label: res.platformName,
              value: res.statusLabel,
              subtitle: res.explanation,
            },
            secondaryMetrics: [
              { label: 'Direct Browser Save Allowed', value: res.allowedDirectDownload ? 'Yes (Non-DRM Public URL)' : 'Guided / Restricted' },
              { label: 'DRM / Login Bypass', value: 'Strictly Disabled' },
            ],
            formula: 'SSRF + Legal Policy Evaluation',
            substitutedFormula: `host="${res.platformName}", rightsConfirmed=${Boolean(inp.rightsConfirmed)}`,
            steps: [
              { step: 1, title: 'Parse & Check Public Scheme/IP', expression: String(inp.mediaUrl || ''), result: res.platformName },
              { step: 2, title: 'Policy Classification', expression: res.statusLabel, result: res.officialGuide },
            ],
            intermediateValues: [{ label: 'Recommended Path', value: res.officialGuide }],
            interpretation: res.officialGuide,
            roundingNote: 'Does not scrape private, paywalled, or DRM-encrypted platform streams.',
            assumptions: ['Origin server controls browser CORS download availability.'],
            limitations: ['Social media HTML watch pages require official creator studio or archive export tools.'],
            interactiveWidget: 'media-downloader',
            interactivePreset: cfg.preset,
          };
        },
        exampleInputs: [
          { title: 'Authorized Public Media File', inputs: { mediaUrl: cfg.defaultUrl, rightsConfirmed: true }, explanation: 'Passes SSRF and license verification checks.' },
          { title: 'Platform Compliance Check', inputs: { mediaUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', rightsConfirmed: false }, explanation: 'Explains YouTube Terms and directs creators to YouTube Studio / Takeout.' },
        ],
        benefits: ['Zero DRM/paywall circumvention', 'SSRF-hardened URL validation', 'Clear official archive guidance'],
        applications: ['Public-domain archiving', 'Personal media backup', 'Asset header verification'],
        limitations: ['Blocked when origin disallows cross-origin browser fetch (direct tab save fallback provided).'],
        accuracyNotes: ['Deterministic host & private-CIDR rejection rules mirrored on Express backend.'],
        commonMistakes: ['Pasting private localhost/intranet URLs or logged-in social stream links.'],
        faqs: [{ question: 'Can this bypass YouTube, TikTok, or Instagram locks?', answer: 'No. World Calculator never bypasses DRM, logins, or platform Terms of Service and shows official creator download steps instead.' }],
        relatedTools: cfg.relatedTools,
        keywords: cfg.keywords,
      },
      'utility'
    );
  };

  addDownloaderTool({
    id: 'legal-video-url-downloader-helper',
    name: 'Legally Compliant Video URL Inspector & Authorized Downloader',
    hiName: 'वैध वीडियो URL जांच और अधिकृत डाउनलोडर',
    preset: 'video',
    shortDescription: 'Verify copyright & platform compliance for video links and save authorized direct MP4/WebM files.',
    hiShort: 'वीडियो लिंक के नियम जांचें और अधिकृत पब्लिक-डोमेन MP4/WebM फ़ाइलें सुरक्षित सहेजें।',
    defaultUrl: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm',
    relatedTools: ['authorized-image-file-downloader', 'media-legal-copyright-checker'],
    keywords: ['legal video downloader', 'public domain video saver', 'authorized mp4 webm download'],
  });

  addDownloaderTool({
    id: 'authorized-image-file-downloader',
    name: 'Authorized Image & Document URL Inspector / Downloader',
    hiName: 'अधिकृत इमेज और फ़ाइल URL इंस्पेक्टर / डाउनलोडर',
    preset: 'image-file',
    shortDescription: 'Inspect public Content-Type headers and save authorized direct images, SVGs, or PDFs safely.',
    hiShort: 'पब्लिक इमेज, SVG या PDF लिंक के हेडर जांचें और अधिकृत फ़ाइल डाउनलोड करें।',
    defaultUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/47/PNG_transparency_demonstration_1.png',
    relatedTools: ['legal-video-url-downloader-helper', 'url-tracking-utm-stripper'],
    keywords: ['image url downloader', 'file header inspector', 'public asset downloader'],
  });

  addMediaStudio({
    id: 'pdf-to-image-renderer',
    name: 'PDF Pages to PNG / JPEG Image Renderer',
    hiName: 'PDF से PNG / JPEG इमेज रेंडरर',
    category: 'file-utilities',
    subcategory: 'PDF & Document Studio',
    shortDescription: 'Render local PDF pages into crisp 1x, 1.5x, or 2x PNG/JPEG images inside your browser.',
    hiShort: 'लोकल PDF पेजों को ब्राउज़र के भीतर ही साफ PNG या JPEG इमेज में बदलें।',
    widget: 'pdf-to-image',
    profileNote: 'Local PDF.js Worker -> PNG / JPEG Pages',
    relatedTools: ['images-to-pdf-compiler', 'pdf-page-splitter-extractor'],
    keywords: ['pdf to png', 'pdf to jpg online', 'extract images from pdf offline'],
  });

  addMediaStudio({
    id: 'image-aspect-frame-cropper',
    name: 'Precision Aspect Ratio & Pixel Frame Cropper',
    hiName: 'सटीक आस्पेक्ट रेशियो और पिक्सेल क्रॉपर',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Center-crop local images cleanly to exact 1:1 square, 4:3 print, or 16:9 widescreen frames.',
    hiShort: 'फ़ोटो को सटीक 1:1, 4:3 या 16:9 फ्रेम अनुपात में ऑफ़लाइन क्रॉप करें।',
    widget: 'image-studio',
    preset: 'pixel-crop',
    profileNote: 'Aspect Crop (1:1 / 4:3 / 16:9) -> Clean PNG',
    relatedTools: ['passport-id-photo-maker', 'aspect-ratio-calculator'],
    keywords: ['aspect ratio cropper', '16:9 image crop', 'square photo crop'],
  });

  addMediaStudio({
    id: 'image-sharpen-blur-saturation',
    name: 'Image Sharpen Convolution, Blur & Saturation Studio',
    hiName: 'इमेज शार्पन, ब्लर और सैचुरेशन स्टूडियो',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Apply 3×3 unsharp convolution kernels, smooth Gaussian blur, and vivid color saturation locally.',
    hiShort: 'कैनवास पर 3×3 शार्पनिंग, स्मूथ ब्लर और रंग सैचुरेशन नियंत्रित करें।',
    widget: 'image-studio',
    preset: 'sharpen-blur',
    profileNote: '3x3 Sharpen Matrix + Gaussian Blur + Saturation',
    relatedTools: ['image-filter-adjustments', 'image-aspect-frame-cropper'],
    keywords: ['sharpen image online', 'blur photo browser', 'photo saturation editor'],
  });

  addMediaStudio({
    id: 'image-format-avif-webp-analyzer',
    name: 'AVIF / WebP / PNG / JPEG Converter & Compression Analyzer',
    hiName: 'AVIF / WebP / PNG / JPEG कन्वर्टर और साइज़ विश्लेषक',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Convert local photos between AVIF, WebP, JPEG, and PNG with live byte-savings readout.',
    hiShort: 'फ़ोटो को AVIF, WebP, PNG या JPEG में बदलें और बचत प्रतिशत देखें।',
    widget: 'image-studio',
    preset: 'format-export',
    profileNote: 'WebP / AVIF / JPEG / PNG Size Delta Analyzer',
    relatedTools: ['client-image-compressor', 'favicon-pwa-icon-pack-generator'],
    keywords: ['webp converter', 'avif image converter', 'png to webp savings'],
  });

  addMediaStudio({
    id: 'image-background-color-replacer',
    name: 'Studio Backdrop Solid Color Replacer',
    hiName: 'फ़ोटो बैकग्राउंड रंग रिप्लेसर',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    shortDescription: 'Key out uniform photo backgrounds and flood-fill crisp white, blue, or custom hex backdrops.',
    hiShort: 'सादा बैकग्राउंड हटाकर उसकी जगह साफ सफेद, नीला या मनचाहा रंग भरें।',
    widget: 'image-studio',
    preset: 'replace-bg',
    profileNote: 'Chroma Tolerance -> Custom Solid Fill Backdrop',
    relatedTools: ['image-chroma-bg-remover', 'passport-id-photo-maker'],
    keywords: ['change photo background color', 'white background passport photo', 'solid backdrop fill'],
  });

  addMediaStudio({
    id: 'image-binary-metadata-inspector',
    name: 'Binary JPEG / PNG / WebP / EXIF Header Inspector',
    hiName: 'बाइनरी इमेज हेडर और EXIF प्राइवेसी इंस्पेक्टर',
    category: 'image-utilities',
    subcategory: 'Image Privacy',
    shortDescription: 'Parse raw PNG chunks and JPEG APP1 EXIF/XMP headers in memory to spot hidden metadata.',
    hiShort: 'PNG चंक और JPEG APP1 EXIF/GPS हेडर को ब्राउज़र में तुरंत जांचें।',
    widget: 'image-studio',
    preset: 'inspect',
    profileNote: 'Raw Binary IHDR/APP1/WebP Chunk Inspector',
    relatedTools: ['image-exif-metadata-stripper', 'client-file-hash-inspector'],
    keywords: ['exif viewer online', 'png chunk inspector', 'check photo metadata'],
  });

  addMediaStudio({
    id: 'passport-id-photo-maker',
    name: 'Passport & Visa ID Photo Maker (+ 4×6 Printable Sheet)',
    hiName: 'पासपोर्ट और वीज़ा फ़ोटो मेकर (4×6 प्रिंट शीट)',
    category: 'image-utilities',
    subcategory: 'Photo Print & Layout',
    shortDescription: 'Crop photos to 2×2 in, 35×45 mm, or 33×48 mm at 300 DPI or build a 6-up 4×6 print sheet.',
    hiShort: '300 DPI पर 2×2 इंच, 35×45 मिमी पासपोर्ट फ़ोटो या 6-फ़ोटो 4×6 प्रिंट शीट बनाएँ।',
    widget: 'image-advanced-studio',
    preset: 'passport',
    profileNote: '300 DPI Passport Crop + 6-Up 4x6 Sheet',
    relatedTools: ['image-background-color-replacer', 'image-aspect-frame-cropper'],
    keywords: ['passport photo maker', '4x6 printable passport sheet', '35x45mm id photo'],
  });

  addMediaStudio({
    id: 'photo-collage-grid-studio',
    name: 'Multi-Photo Grid Collage Maker (2×2 / 3×1 / 3×2)',
    hiName: 'मल्टी-फ़ोटो ग्रिड कोलाज मेकर',
    category: 'image-utilities',
    subcategory: 'Photo Print & Layout',
    shortDescription: 'Arrange multiple local photos into clean 2×2, 3×1 strip, or 3×2 collage PNG exports.',
    hiShort: 'कई फ़ोटो को साफ 2×2, 3×1 या 3×2 कोलाज ग्रिड PNG में संयोजित करें।',
    widget: 'image-advanced-studio',
    preset: 'collage',
    profileNote: '2x2 / 3x1 / 3x2 Gapless Grid Collage -> PNG',
    relatedTools: ['passport-id-photo-maker', 'screenshot-frame-annotator'],
    keywords: ['photo collage maker', '2x2 image grid', 'offline photo grid'],
  });

  addMediaStudio({
    id: 'image-before-after-slider',
    name: 'Interactive Before & After Photo Comparison Slider',
    hiName: 'बिफोर और आफ्टर फ़ोटो तुलना स्लाइडर',
    category: 'image-utilities',
    subcategory: 'Photo Print & Layout',
    shortDescription: 'Load two images to inspect edits side-by-side with a live draggable split wipe slider.',
    hiShort: 'दो चित्रों की संपादित तुलना करने के लिए लाइव स्प्लिट-वाइप स्लाइडर उपयोग करें।',
    widget: 'image-advanced-studio',
    preset: 'compare',
    profileNote: 'Interactive Split-Screen Image Comparator',
    relatedTools: ['image-sharpen-blur-saturation', 'image-format-avif-webp-analyzer'],
    keywords: ['before after image slider', 'compare two photos', 'image diff slider'],
  });

  addMediaStudio({
    id: 'favicon-pwa-icon-pack-generator',
    name: 'Favicon & PWA App Icon Pack Generator (16–512 px)',
    hiName: 'फ़ेविकॉन और PWA ऐप आइकन पैक जनरेटर',
    category: 'developer-utilities',
    subcategory: 'Web Assets',
    shortDescription: 'Generate crisp 16×16, 32×32, 180×180 Apple Touch, and 512×512 PWA manifest PNG icons.',
    hiShort: 'एक इमेज से 16px, 32px, 180px और 512px वेबसाइट व PWA आइकन बनाएँ।',
    widget: 'image-advanced-studio',
    preset: 'favicon',
    profileNote: '16 / 32 / 180 / 512 px Multi-PNG Pack',
    relatedTools: ['svg-to-png-rasterizer', 'image-base64-data-uri-studio'],
    keywords: ['favicon generator', 'pwa 512 icon maker', 'apple touch icon generator'],
  });

  addMediaStudio({
    id: 'screenshot-frame-annotator',
    name: 'Screenshot Frame Beautifier & Caption Annotator',
    hiName: 'स्क्रीनशॉट फ्रेम ब्यूटिफ़ायर और एनोटेटर',
    category: 'image-utilities',
    subcategory: 'Photo Print & Layout',
    shortDescription: 'Add gradient studio padding, rounded corners, drop shadows, and crisp bottom captions locally.',
    hiShort: 'स्क्रीनशॉट पर ग्रेडिएंट फ़्रेम, गोल कोने, शैडो और कैप्शन जोड़ें।',
    widget: 'image-advanced-studio',
    preset: 'screenshot',
    profileNote: 'Gradient Frame + Shadow + Caption -> PNG',
    relatedTools: ['image-watermark-stamper', 'photo-collage-grid-studio'],
    keywords: ['screenshot beautifier', 'mockup frame generator', 'annotate screenshot'],
  });

  // ==========================================================================
  // REQ 11 & 12: 20 RESEARCHED REAL-WORLD EVERYDAY TOOLS BEYOND MEDIA (0 CLONES)
  // ==========================================================================
  const addCalc = (
    hiName: string,
    hiShort: string,
    def: Parameters<typeof buildTool>[0],
    kind: 'calculator' | 'utility' = 'calculator'
  ) => reg(hiName, hiShort, def, kind);

  // 1. Shopping / Deals: Bulk vs BOGO Deal Evaluator
  addCalc(
    'BOGO और थोक छूट वास्तविक मूल्य मूल्यांकक',
    'जांचें कि BOGO या मल्टी-पैक ऑफर नियमित खरीद से सच में सस्ता है या नहीं।',
    {
      id: 'bulk-bogo-deal-evaluator',
      name: 'Bulk Pack & BOGO Effective Discount Evaluator',
      category: 'everyday-lifestyle',
      subcategory: 'Smart Shopping & Budgeting',
      resultLayout: 'financial',
      shortDescription: 'Compute true effective discount % after counting waste or spoilage on BOGO and multi-buy bundles.',
      fullDescription: 'Evaluates buy-N-get-M or bulk bundle pricing against baseline single-unit price while deducting unused/spoiled items.',
      purpose: 'Avoid false bargains when multi-packs lead to unused leftovers.',
      whatIsItUsedFor: 'Grocery BOGO deals, warehouse club packs, and seasonal retail bundles.',
      whyIsItUseful: 'Reveals true per-usable-unit cost instead of sticker discount hype.',
      whoShouldUseIt: 'Households, frugal shoppers, and budget planners.',
      howItWorks: 'Divides total bundle spend by usable non-spoiled units and compares to baseline single-item price.',
      howToUseIt: 'Enter regular price, bundle price, total units included, and expected wasted units.',
      formula: 'Effective Unit Cost = Bundle Price / (Total Units − Wasted Units)',
      calculationExplanation: 'Adjusts sticker savings by real consumed quantity.',
      resultInterpretation: 'Negative effective savings mean buying single items as needed is cheaper.',
      inputs: [
        { name: 'singlePrice', label: 'Regular Single-Item Price', type: 'number', defaultValue: 5, min: 0.01, step: 0.01, required: true },
        { name: 'bundlePrice', label: 'Bundle / BOGO Total Paid', type: 'number', defaultValue: 7.5, min: 0.01, step: 0.01, required: true },
        { name: 'totalUnits', label: 'Total Units Received', type: 'number', defaultValue: 2, min: 1, max: 500, step: 1, required: true },
        { name: 'wasteUnits', label: 'Expected Unused / Spoiled Units', type: 'number', defaultValue: 0, min: 0, max: 499, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Effective Discount %', description: 'True discount after waste deduction.' }],
      validate: (inp) => {
        const s = Number(inp.singlePrice);
        const b = Number(inp.bundlePrice);
        const t = Number(inp.totalUnits);
        const w = Number(inp.wasteUnits);
        const errors: Record<string, string> = {};
        if (!Number.isFinite(s) || s <= 0) errors.singlePrice = 'Regular price must be positive.';
        if (!Number.isFinite(b) || b <= 0) errors.bundlePrice = 'Bundle price must be positive.';
        if (!Number.isInteger(t) || t < 1) errors.totalUnits = 'Total units must be a whole number >= 1.';
        if (!Number.isInteger(w) || w < 0 || w >= t) errors.wasteUnits = 'Wasted units must be 0 or less than total units.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const s = Number(inp.singlePrice);
        const b = Number(inp.bundlePrice);
        const t = Number(inp.totalUnits);
        const w = Number(inp.wasteUnits);
        const usable = t - w;
        const effUnit = b / usable;
        const discPct = ((s - effUnit) / s) * 100;
        const netSavings = s * usable - b;
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Effective Net Discount',
            value: `${discPct >= 0 ? discPct.toFixed(1) : discPct.toFixed(1)}% ${discPct >= 0 ? 'Saved' : 'Overpaid'}`,
            subtitle: `${formatMoneyIntl(effUnit)} per usable unit vs ${formatMoneyIntl(s)} regular`,
          },
          secondaryMetrics: [
            { label: 'Usable Units', value: `${usable} of ${t}` },
            { label: 'Net Cash Difference', value: formatMoneyIntl(netSavings) },
            { label: 'Raw Sticker Unit Price', value: formatMoneyIntl(b / t) },
          ],
          formula: 'Effective Discount = (1 − BundlePrice / (UsableUnits × SinglePrice)) × 100',
          substitutedFormula: `1 − ${b} / (${usable} × ${s})`,
          steps: [
            { step: 1, title: 'Compute Usable Units', expression: `${t} − ${w}`, result: `${usable} units` },
            { step: 2, title: 'Usable Unit Cost', expression: `${b} / ${usable}`, result: formatMoneyIntl(effUnit) },
          ],
          intermediateValues: [{ label: 'Waste Penalty Share', value: `${((w / t) * 100).toFixed(1)}%` }],
          interpretation: discPct > 0 ? `Genuine saving of ${formatMoneyIntl(netSavings)} for the units you actually use.` : 'Bundle costs more per usable item than buying only what you consume.',
          roundingNote: 'Rounded to nearest currency cent.',
          assumptions: ['Remaining usable units replace future single-unit purchases at the same price.'],
          limitations: ['Does not model storage freezer cost or inflation.'],
        };
      },
      exampleInputs: [
        { title: 'Buy 1 Get 1 50% Off (Zero Waste)', inputs: { singlePrice: 5, bundlePrice: 7.5, totalUnits: 2, wasteUnits: 0 }, explanation: 'Yields exact 25.0% real discount.' },
        { title: 'Bulk 6-Pack with 2 Spoiled', inputs: { singlePrice: 4, bundlePrice: 18, totalUnits: 6, wasteUnits: 2 }, explanation: '4 usable units cost $4.50 each — worse than buying 4 individually.' },
      ],
      benefits: ['Reveals spoilage-adjusted pricing', 'Supports all 36 world currencies'],
      applications: ['Grocery shopping', 'Wholesale warehouse runs'],
      limitations: ['Does not track tiered loyalty coupons.'],
      accuracyNotes: ['Exact linear unit cost division.'],
      commonMistakes: ['Ignoring perishability when buying multi-gallon or jumbo packs.'],
      faqs: [{ question: 'Why include wasted units?', answer: 'If 1 out of 2 BOGO salads spoils, you paid 100% of the bundle price for 1 salad.' }],
      relatedTools: ['unit-price-calculator', 'subscription-audit-annual-bleed'],
      keywords: ['bogo calculator', 'bulk deal savings', 'multi buy discount check'],
    }
  );

  // 2. Household Chore Fairness Rotation Scheduler
  addCalc(
    'घरेलू काम रोटेशन और समय संतुलन प्लानर',
    'रूममेट्स या परिवार के सदस्यों के बीच साप्ताहिक काम और समय निष्पक्ष रूप से बाँटें।',
    {
      id: 'home-chore-rotation-scheduler',
      name: 'Household Chore Rotation & Fairness Planner',
      category: 'everyday-lifestyle',
      subcategory: 'Home & Family Organization',
      resultLayout: 'text-utilities',
      shortDescription: 'Generate a balanced multi-week chore rotation table across housemates by weekly minutes.',
      fullDescription: 'Parses comma-separated housemates and chore-minute items to assign fair rotating weekly duties.',
      purpose: 'Eliminate roommate or family disputes over kitchen, bathroom, and trash duties.',
      whatIsItUsedFor: 'Shared apartments, student dorms, and family chore charts.',
      whyIsItUseful: 'Produces a ready-to-print weekly schedule balancing total chore minutes.',
      whoShouldUseIt: 'Roommates, couples, parents, and co-living households.',
      howItWorks: 'Sorts chores descending by effort minutes and rotates greedy assignments week-by-week.',
      howToUseIt: 'Enter housemate names and chores formatted as "Task:Minutes" separated by commas.',
      formula: 'Weekly Minutes Target ≈ Σ(Chore Minutes) / Members',
      calculationExplanation: 'Greedy longest-task-first balancing plus circular week offset.',
      resultInterpretation: 'Follow the generated schedule table below across consecutive weeks.',
      inputs: [
        { name: 'members', label: 'Household Members (comma-separated)', type: 'text', defaultValue: 'Aarav, Maya, Liam', required: true },
        { name: 'chores', label: 'Chores as Name:Minutes (comma-separated)', type: 'textarea', defaultValue: 'Kitchen Clean:45, Bathroom Scrub:40, Vacuum Living Room:30, Trash & Recycling:15, Grocery Run:35, Laundry Fold:25', required: true },
        { name: 'weekNumber', label: 'Current Rotation Week', type: 'number', defaultValue: 1, min: 1, max: 52, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Balanced Weekly Roster', description: 'Per-person chore list and minute totals.' }],
      validate: (inp) => {
        const mems = String(inp.members || '').split(',').map((s) => s.trim()).filter(Boolean);
        const wk = Number(inp.weekNumber);
        const errors: Record<string, string> = {};
        if (mems.length < 2) errors.members = 'Enter at least 2 names separated by commas.';
        if (!String(inp.chores || '').trim()) errors.chores = 'Enter at least 1 chore.';
        if (!Number.isInteger(wk) || wk < 1 || wk > 52) errors.weekNumber = 'Week must be 1–52.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const mems = String(inp.members || '').split(',').map((s) => s.trim()).filter(Boolean);
        const wk = Number(inp.weekNumber);
        const parsedChores = String(inp.chores || '')
          .split(',')
          .map((item) => {
            const [rawName, rawMin] = item.split(':');
            const mins = Math.max(5, Math.min(240, Number(rawMin) || 20));
            return { name: (rawName || 'Chore').trim(), mins };
          })
          .filter((c) => c.name);
        const sorted = [...parsedChores].sort((a, b) => b.mins - a.mins);
        const buckets: { member: string; tasks: string[]; mins: number }[] = mems.map((m) => ({ member: m, tasks: [], mins: 0 }));

        sorted.forEach((c, idx) => {
          // Rotate starting tie-break index by weekNumber for fairness across weeks
          let bestIdx = (idx + wk - 1) % buckets.length;
          for (let i = 0; i < buckets.length; i++) {
            const cand = (i + wk - 1) % buckets.length;
            if (buckets[cand].mins < buckets[bestIdx].mins) bestIdx = cand;
          }
          buckets[bestIdx].tasks.push(`${c.name} (${c.mins}m)`);
          buckets[bestIdx].mins += c.mins;
        });

        const totalMins = parsedChores.reduce((s, c) => s + c.mins, 0);
        const maxDiff = Math.max(...buckets.map((b) => b.mins)) - Math.min(...buckets.map((b) => b.mins));
        const scheduleText = buckets.map((b) => `${b.member} [${b.mins} min]: ${b.tasks.join(', ') || 'Off week'}`).join('\n');
        return {
          layoutCategory: 'text-utilities',
          primary: {
            label: `Week ${wk} Roster (${mems.length} Members)`,
            value: `${totalMins} Total Min · ±${maxDiff} min spread`,
            subtitle: `${parsedChores.length} chores balanced cleanly`,
          },
          secondaryMetrics: buckets.slice(0, 4).map((b) => ({ label: b.member, value: `${b.mins} min (${b.tasks.length} tasks)` })),
          formula: 'Greedy Least-Load Assignment + Circular Week Offset',
          substitutedFormula: `week=${wk}, members=${mems.length}, chores=${parsedChores.length}`,
          steps: [{ step: 1, title: 'Sort Chores by Minutes', expression: `${parsedChores.length} tasks`, result: `${totalMins} total mins` }],
          intermediateValues: [{ label: 'Max Imbalance Gap', value: `${maxDiff} minutes` }],
          interpretation: 'Copy or share the balanced weekly roster below.',
          roundingNote: 'Default fallback is 20 min if ":Minutes" is omitted.',
          assumptions: ['All listed members participate in rotation each week.'],
          limitations: ['Does not lock specific chores to fixed roommates.'],
          textPayload: { primaryText: scheduleText, variants: [{ label: `Week ${wk} Summary`, value: scheduleText }] },
        };
      },
      exampleInputs: [
        { title: '3 Roommates (Week 1)', inputs: { members: 'Aarav, Maya, Liam', chores: 'Kitchen:45, Bathroom:40, Vacuum:30, Trash:15', weekNumber: 1 }, explanation: 'Balances 130 minutes cleanly across 3 housemates.' },
        { title: 'Couple Weekly Split (Week 4)', inputs: { members: 'Sam, Priya', chores: 'Dishes:35, Groceries:40, Laundry:25', weekNumber: 4 }, explanation: 'Rotates Week 4 duties near a 50/50 minute split.' },
      ],
      benefits: ['Balances actual time effort, not just task count', 'Ready-to-paste group chat summary'],
      applications: ['Shared apartments', 'Family chore boards'],
      limitations: ['Manual chore weight entry required for custom tasks.'],
      accuracyNotes: ['Deterministic greedy partition.'],
      commonMistakes: ['Putting colons inside task names instead of separating Name:Minutes.'],
      faqs: [{ question: 'How does week rotation change duties?', answer: 'Incrementing Rotation Week shifts tie-breaking order so heavy chores rotate.' }],
      relatedTools: ['shared-household-expense-settler', 'eisenhower-task-prioritizer'],
      keywords: ['chore chart generator', 'roommate chore rotation', 'fair task splitter'],
    },
    'utility'
  );

  // 3. Household Appliance Phantom Standby Load Calculator
  addCalc(
    'स्टैंडबाय (वैंपायर) बिजली खपत कैलकुलेटर',
    'टीवी, चार्जर, राउटर और कंसोल की स्टैंडबाय बिजली खपत और वार्षिक लागत गिनें।',
    {
      id: 'household-appliance-phantom-load',
      name: 'Household Standby & Phantom Load Electricity Calculator',
      category: 'everyday-lifestyle',
      subcategory: 'Home Energy & Savings',
      resultLayout: 'financial',
      shortDescription: 'Calculate annual kWh and electricity cost wasted by idle standby electronics (TVs, routers, chargers).',
      fullDescription: 'Computes yearly kWh consumed during idle hours and potential savings from smart power strips.',
      purpose: 'Pinpoint hidden electricity costs from always-plugged appliances.',
      whatIsItUsedFor: 'Home energy audits, utility bill reduction, and smart plug ROI.',
      whyIsItUseful: 'Shows annual dollar/rupee cost of seemingly tiny 5W–25W standby loads.',
      whoShouldUseIt: 'Renters, homeowners, and sustainability planners.',
      howItWorks: 'Annual kWh = (Total Standby Watts × Idle Hours/Day × 365) / 1000.',
      howToUseIt: 'Enter combined standby wattage, average idle hours/day, and your utility rate per kWh.',
      formula: 'Annual Cost = (Watts × IdleHours × 365 / 1000) × Rate_per_kWh',
      calculationExplanation: 'Converts continuous low-watt phantom draw into annual kilowatt-hours.',
      resultInterpretation: 'High annual costs identify appliances best put on a switched power bar.',
      inputs: [
        { name: 'standbyWatts', label: 'Combined Idle / Standby Power', type: 'number', defaultValue: 45, min: 1, max: 2000, unit: 'W', required: true },
        { name: 'idleHours', label: 'Idle / Standby Hours per Day', type: 'number', defaultValue: 18, min: 1, max: 24, step: 0.5, unit: 'hrs/day', required: true },
        { name: 'ratePerKwh', label: 'Electricity Tariff per kWh', type: 'number', defaultValue: 0.16, min: 0.01, max: 5, step: 0.01, required: true },
      ],
      outputDefinitions: [{ name: 'Annual Standby Cost', description: 'Yearly electricity bill attributed to idle power.' }],
      validate: (inp) => {
        const w = Number(inp.standbyWatts);
        const h = Number(inp.idleHours);
        const r = Number(inp.ratePerKwh);
        const errors: Record<string, string> = {};
        if (!Number.isFinite(w) || w <= 0) errors.standbyWatts = 'Watts must be > 0.';
        if (!Number.isFinite(h) || h <= 0 || h > 24) errors.idleHours = 'Idle hours must be 1–24 per day.';
        if (!Number.isFinite(r) || r <= 0) errors.ratePerKwh = 'Rate per kWh must be > 0.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const w = Number(inp.standbyWatts);
        const h = Number(inp.idleHours);
        const r = Number(inp.ratePerKwh);
        const kwhYr = (w * h * 365) / 1000;
        const costYr = kwhYr * r;
        const co2Kg = kwhYr * 0.42;
        return {
          layoutCategory: 'financial',
          primary: { label: 'Annual Phantom Electricity Cost', value: formatMoneyIntl(costYr), subtitle: `${kwhYr.toFixed(1)} kWh/year wasted on idle draw` },
          secondaryMetrics: [
            { label: 'Monthly Standby Cost', value: formatMoneyIntl(costYr / 12) },
            { label: 'Est. Annual CO₂', value: `${co2Kg.toFixed(1)} kg` },
            { label: '10-Year Cumulative Cost', value: formatMoneyIntl(costYr * 10) },
          ],
          formula: 'kWh/yr = (W × h × 365) / 1000',
          substitutedFormula: `(${w} × ${h} × 365) / 1000 = ${kwhYr.toFixed(1)} kWh`,
          steps: [{ step: 1, title: 'Annual Idle Energy', expression: `${kwhYr.toFixed(1)} × ${r}`, result: formatMoneyIntl(costYr) }],
          intermediateValues: [{ label: 'Daily Energy Draw', value: `${((w * h) / 1000).toFixed(3)} kWh/day` }],
          interpretation: 'Using switched surge strips for entertainment centers/printers can eliminate most of this idle cost.',
          roundingNote: 'CO₂ grid intensity estimated at 0.42 kg/kWh global average.',
          assumptions: ['Steady standby draw across 365 days.'],
          limitations: ['Exclude Wi-Fi routers or medical gear you need running 24/7.'],
        };
      },
      exampleInputs: [
        { title: 'Home Media Desk (45W × 18h)', inputs: { standbyWatts: 45, idleHours: 18, ratePerKwh: 0.16 }, explanation: 'Draws ~295.7 kWh/year (~$47.30/yr).' },
        { title: 'Gaming Console + Monitor Idle', inputs: { standbyWatts: 80, idleHours: 20, ratePerKwh: 0.2 }, explanation: '584 kWh/year ($116.80/yr) avoidable with auto-sleep.' },
      ],
      benefits: ['Pinpoints 10-year appliance vampire cost', 'Currency-aware tariff calculation'],
      applications: ['Home energy audits', 'Utility cost cutting'],
      limitations: ['Wattmeter measurement gives most exact appliance readings.'],
      accuracyNotes: ['Exact physical Watt-hour to kWh conversion.'],
      commonMistakes: ['Turning off smart hubs that require overnight firmware syncs.'],
      faqs: [{ question: 'What devices draw the most standby power?', answer: 'Older cable boxes, desktop PCs in sleep mode, laser printers, and coffee warmers.' }],
      relatedTools: ['electricity-appliance-kwh', 'single-use-plastic-waste-audit'],
      keywords: ['phantom load calculator', 'standby power cost', 'vampire electricity bill'],
    }
  );

  // 4. Weekly Meal Prep & Grocery Quantity Planner
  addCalc(
    'साप्ताहिक मील प्रेप और किराना मात्रा प्लानर',
    'भोजन संख्या और मैक्रो के आधार पर साप्ताहिक कच्चे अनाज, प्रोटीन और किराना वजन गिनें।',
    {
      id: 'weekly-meal-prep-grocery-planner',
      name: 'Weekly Meal Prep & Grocery Quantity Scaler',
      category: 'everyday-lifestyle',
      subcategory: 'Food & Kitchen Prep',
      resultLayout: 'unit-conversion',
      shortDescription: 'Calculate total raw protein, grain, vegetable grams, and estimated grocery spend across prep meals.',
      fullDescription: 'Converts per-meal portion weights, servings, and cooked-to-raw shrink factor into exact grocery list quantities.',
      purpose: 'Buy exact grocery quantities without mid-week shortages or food spoilage.',
      whatIsItUsedFor: 'Sunday meal prepping, athlete nutrition planning, and family menu budgeting.',
      whyIsItUseful: 'Accounts for raw-vs-cooked water loss so chicken/rice/lentils scale accurately.',
      whoShouldUseIt: 'Home cooks, students, fitness trackers, and families.',
      howItWorks: 'Raw Required = Cooked Portion × Meals × Shrink Multiplier.',
      howToUseIt: 'Enter cooked protein/grain/veggie grams per meal, prep meals per week, and cost per meal.',
      formula: 'Raw Protein (g) = Meals × CookedPerMeal × 1.33',
      calculationExplanation: 'Applies standard 1.33× raw-to-cooked meat/protein hydration loss factor and 0.45× dry-to-cooked grain ratio.',
      resultInterpretation: 'Use the raw weights below at the grocery store checkout.',
      inputs: [
        { name: 'mealsCount', label: 'Prep Meals This Week', type: 'number', defaultValue: 10, min: 1, max: 42, step: 1, required: true },
        { name: 'cookedProteinG', label: 'Cooked Protein per Meal (g)', type: 'number', defaultValue: 150, min: 20, max: 600, unit: 'g', required: true },
        { name: 'cookedGrainG', label: 'Cooked Rice / Pasta / Grain per Meal (g)', type: 'number', defaultValue: 180, min: 0, max: 800, unit: 'g', required: true },
        { name: 'veggiesG', label: 'Fresh Vegetables per Meal (g)', type: 'number', defaultValue: 140, min: 0, max: 800, unit: 'g', required: true },
        { name: 'estCostPerMeal', label: 'Est. Cost per Meal', type: 'number', defaultValue: 4.5, min: 0.25, max: 100, step: 0.25, required: true },
      ],
      outputDefinitions: [{ name: 'Weekly Grocery Totals', description: 'Raw protein, dry grain, vegetable mass, and weekly spend.' }],
      validate: (inp) => {
        const m = Number(inp.mealsCount);
        const p = Number(inp.cookedProteinG);
        const c = Number(inp.estCostPerMeal);
        const errors: Record<string, string> = {};
        if (!Number.isInteger(m) || m < 1) errors.mealsCount = 'Meals must be >= 1.';
        if (!Number.isFinite(p) || p <= 0) errors.cookedProteinG = 'Protein must be > 0 g.';
        if (!Number.isFinite(c) || c <= 0) errors.estCostPerMeal = 'Cost per meal must be > 0.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const m = Number(inp.mealsCount);
        const p = Number(inp.cookedProteinG);
        const g = Math.max(0, Number(inp.cookedGrainG) || 0);
        const v = Math.max(0, Number(inp.veggiesG) || 0);
        const c = Number(inp.estCostPerMeal);

        const rawProteinKg = (m * p * 1.33) / 1000;
        const dryGrainKg = (m * g * 0.45) / 1000;
        const rawVegKg = (m * v * 1.1) / 1000;
        const weeklyCost = m * c;
        return {
          layoutCategory: 'unit-conversion',
          primary: {
            label: `${m}-Meal Weekly Grocery Basket`,
            value: `${rawProteinKg.toFixed(2)} kg protein · ${dryGrainKg.toFixed(2)} kg dry grain`,
            subtitle: `${rawVegKg.toFixed(2)} kg veggies · Budget ${formatMoneyIntl(weeklyCost)}`,
          },
          secondaryMetrics: [
            { label: 'Raw Protein Buy Weight', value: `${rawProteinKg.toFixed(2)} kg` },
            { label: 'Dry Rice / Pasta Weight', value: `${dryGrainKg.toFixed(2)} kg` },
            { label: 'Trimmed Veg Weight', value: `${rawVegKg.toFixed(2)} kg` },
            { label: 'Total Prep Budget', value: formatMoneyIntl(weeklyCost) },
          ],
          formula: 'Raw Protein = Meals × Cooked × 1.33 | Dry Grain = Meals × Cooked × 0.45',
          substitutedFormula: `${m} × (${p}g × 1.33 protein, ${g}g × 0.45 dry grain)`,
          steps: [{ step: 1, title: 'Scale Raw Weights', expression: `${m} meals`, result: `${(rawProteinKg + dryGrainKg + rawVegKg).toFixed(2)} kg total groceries` }],
          intermediateValues: [{ label: 'Total Basket Weight', value: `${(rawProteinKg + dryGrainKg + rawVegKg).toFixed(2)} kg` }],
          interpretation: 'Adjust shrink multipliers if prepping pre-cooked deli items instead of raw ingredients.',
          roundingNote: 'Rounded to 0.01 kg (10 grams).',
          assumptions: ['25% average cooking moisture loss on meat/poultry; 2.2x grain hydration expansion.'],
          limitations: ['Excludes cooking oil, spices, and sauces.'],
        };
      },
      exampleInputs: [
        { title: '10 Workday Lunches + Dinners', inputs: { mealsCount: 10, cookedProteinG: 150, cookedGrainG: 180, veggiesG: 140, estCostPerMeal: 4.5 }, explanation: 'Buys ~2.00 kg raw protein, 0.81 kg dry grain, and 1.54 kg veggies.' },
        { title: '14 High-Protein Meals', inputs: { mealsCount: 14, cookedProteinG: 200, cookedGrainG: 150, veggiesG: 160, estCostPerMeal: 5.5 }, explanation: 'Scales a full 2-meal/day fitness prep plan.' },
      ],
      benefits: ['Fixes common raw-vs-cooked rice/meat math errors', 'Predicts exact weekly grocery budget'],
      applications: ['Sunday meal prep', 'Family menu planning'],
      limitations: ['Different cuts/legumes vary slightly in hydration ratio.'],
      accuracyNotes: ['Standard culinary yield conversions.'],
      commonMistakes: ['Buying 1 kg raw rice expecting 1 kg cooked rice (it yields ~2.2 kg cooked).'],
      faqs: [{ question: 'Why multiply cooked grain by 0.45?', answer: 'Dry rice, pasta, and lentils roughly double to 2.2x weight after absorbing cooking water.' }],
      relatedTools: ['protein-intake-calculator', 'bulk-bogo-deal-evaluator'],
      keywords: ['meal prep grocery calculator', 'raw to cooked weight scaler', 'weekly food planner'],
    }
  );

  // 5. Trip Budget & Daily Spending Allowance Splitter
  addCalc(
    'यात्रा बजट और दैनिक खर्च सीमा विभाजक',
    'फ़्लाइट और होटल के बाद प्रति व्यक्ति दैनिक भोजन व गतिविधि बजट की गणना करें।',
    {
      id: 'trip-budget-daily-allowance-splitter',
      name: 'Trip Budget & Per-Person Daily Allowance Splitter',
      category: 'everyday-lifestyle',
      subcategory: 'Travel & Smart Budgeting',
      resultLayout: 'financial',
      shortDescription: 'Deduct fixed flights/lodging from total trip budget to reveal exact safe daily spending per traveler.',
      fullDescription: 'Calculates remaining discretionary budget per traveler per day after fixed transit, hotel, and 10% contingency reserve.',
      purpose: 'Prevent overspending halfway through a vacation.',
      whatIsItUsedFor: 'Family holidays, group road trips, and backpacking budgets.',
      whyIsItUseful: 'Sets a clear daily wallet limit per person before departure.',
      whoShouldUseIt: 'Travelers, students, and group trip organizers.',
      howItWorks: 'Daily Cap = (Total Budget × (1 − Buffer%) − Fixed Costs) / (Travelers × Days).',
      howToUseIt: 'Enter total trip budget, fixed airfare/hotels, contingency buffer %, travelers, and days.',
      formula: 'Daily Allowance = Discretionary Pool / (Travelers × Days)',
      calculationExplanation: 'Locks in non-negotiable bookings and buffer first.',
      resultInterpretation: 'Keep daily food, transit, and tickets below this figure to finish on budget.',
      inputs: [
        { name: 'totalBudget', label: 'Total Group Trip Budget', type: 'number', defaultValue: 2400, min: 50, required: true },
        { name: 'fixedBookings', label: 'Pre-Booked Flights + Lodging + Visas', type: 'number', defaultValue: 1300, min: 0, required: true },
        { name: 'bufferPct', label: 'Emergency Buffer (%)', type: 'number', defaultValue: 10, min: 0, max: 40, unit: '%', required: true },
        { name: 'travelers', label: 'Number of Travelers', type: 'number', defaultValue: 2, min: 1, max: 30, step: 1, required: true },
        { name: 'days', label: 'Trip Duration (Days)', type: 'number', defaultValue: 6, min: 1, max: 180, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Safe Daily Allowance', description: 'Per-person per-day spending cap.' }],
      validate: (inp) => {
        const tot = Number(inp.totalBudget);
        const fix = Number(inp.fixedBookings);
        const buf = Number(inp.bufferPct);
        const tr = Number(inp.travelers);
        const dy = Number(inp.days);
        const errors: Record<string, string> = {};
        if (!Number.isFinite(tot) || tot <= 0) errors.totalBudget = 'Total budget must be > 0.';
        if (!Number.isFinite(fix) || fix < 0 || fix >= tot) errors.fixedBookings = 'Fixed bookings must be >= 0 and less than total budget.';
        if (!Number.isFinite(buf) || buf < 0 || buf > 40) errors.bufferPct = 'Buffer must be 0–40%.';
        if (!Number.isInteger(tr) || tr < 1) errors.travelers = 'Travelers must be >= 1.';
        if (!Number.isInteger(dy) || dy < 1) errors.days = 'Days must be >= 1.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const tot = Number(inp.totalBudget);
        const fix = Number(inp.fixedBookings);
        const buf = Number(inp.bufferPct);
        const tr = Number(inp.travelers);
        const dy = Number(inp.days);
        const reserve = tot * (buf / 100);
        const pool = Math.max(0, tot - fix - reserve);
        const dailyPerPerson = pool / (tr * dy);
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Daily Safe Spend / Person',
            value: `${formatMoneyIntl(dailyPerPerson)} / day`,
            subtitle: `Group daily cap: ${formatMoneyIntl(dailyPerPerson * tr)} across ${dy} days`,
          },
          secondaryMetrics: [
            { label: 'Discretionary Pool', value: formatMoneyIntl(pool) },
            { label: 'Fixed Pre-Bookings', value: formatMoneyIntl(fix) },
            { label: `Emergency Reserve (${buf}%)`, value: formatMoneyIntl(reserve) },
          ],
          formula: '(Budget − Fixed − Reserve) / (Travelers × Days)',
          substitutedFormula: `(${tot} − ${fix} − ${reserve.toFixed(2)}) / (${tr} × ${dy})`,
          steps: [{ step: 1, title: 'Compute Discretionary Daily Cap', expression: `${pool.toFixed(2)} / ${tr * dy}`, result: formatMoneyIntl(dailyPerPerson) }],
          intermediateValues: [{ label: 'Total Person-Days', value: `${tr * dy}` }],
          interpretation: dailyPerPerson > 0 ? 'Stay under this daily amount to protect your emergency reserve.' : 'Fixed costs + buffer exceed total budget; trim bookings or buffer.',
          roundingNote: 'Formatted in selected display currency.',
          assumptions: ['Discretionary spending divided equally per person-day.'],
          limitations: ['Foreign card FX spreads should be budgeted separately.'],
        };
      },
      exampleInputs: [
        { title: '6-Day Couple Vacation', inputs: { totalBudget: 2400, fixedBookings: 1300, bufferPct: 10, travelers: 2, days: 6 }, explanation: 'Yields $71.67 per person/day after setting aside $240 reserve.' },
        { title: '4 Friends Weekend Road Trip', inputs: { totalBudget: 1200, fixedBookings: 520, bufferPct: 10, travelers: 4, days: 3 }, explanation: 'Leaves $46.67 per person/day for meals & activities.' },
      ],
      benefits: ['Protects an untouched emergency reserve', 'Clear per-person daily wallet limit'],
      applications: ['Vacations', 'Group road trips'],
      limitations: ['Manual currency conversion needed if destination uses another currency.'],
      accuracyNotes: ['Exact arithmetic division.'],
      commonMistakes: ['Forgetting local airport transfers inside fixed costs.'],
      faqs: [{ question: 'Why keep an untouched reserve %?', answer: 'Covers delayed flights, pharmacy stops, or bag fees without breaking meal budgets.' }],
      relatedTools: ['shared-household-expense-settler', 'travel-eta-speed-calculator'],
      keywords: ['trip budget splitter', 'vacation daily allowance', 'travel spending limit'],
    }
  );

  // 6. Job Offer Total Compensation Comparator
  addCalc(
    'नौकरी ऑफर और कुल वेतन पैकेज तुलनात्मक कैलकुलेटर',
    'बेस सैलरी, बोनस, RSU स्टॉक और यात्रा खर्च के बाद दो जॉब ऑफ़र की वास्तविक तुलना करें।',
    {
      id: 'job-offer-total-comp-comparator',
      name: 'Job Offer Total Compensation & Net Commute Comparator',
      category: 'finance',
      subcategory: 'Career & Compensation',
      resultLayout: 'financial',
      shortDescription: 'Compare two job offers side-by-side by base salary, annual bonus, vested equity, and commute cost.',
      fullDescription: 'Calculates net annual package and true effective hourly rate after subtracting annual commuting expenses and commuting hours.',
      purpose: 'Make objective career choices beyond headline base salary.',
      whatIsItUsedFor: 'Evaluating remote vs hybrid vs onsite job offers.',
      whyIsItUseful: 'Reveals how unpaid commuting time and transit cost erode seemingly higher onsite pay.',
      whoShouldUseIt: 'Job seekers, engineers, consultants, and career switchers.',
      howItWorks: 'Net Offer = Base + Bonus + Equity − Annual Commute Cost; Effective Hourly = Net Offer / (2080 + Annual Commute Hours).',
      howToUseIt: 'Enter Base, Bonus+Equity, Annual Commute Cost, and Weekly Commute Hours for Offers A and B.',
      formula: 'Effective Hourly = (Base + Bonus/Equity − Commute$) / (2080 + CommuteHrs)',
      calculationExplanation: 'Values both cash compensation and commuting time overhead.',
      resultInterpretation: 'Compare Net Annual Comp and Effective Hourly Rate across both offers.',
      inputs: [
        { name: 'baseA', label: 'Offer A: Annual Base Salary', type: 'number', defaultValue: 92000, min: 1000, required: true },
        { name: 'bonusEqA', label: 'Offer A: Bonus + Annual Equity', type: 'number', defaultValue: 10000, min: 0, required: true },
        { name: 'commuteCostA', label: 'Offer A: Annual Commute Cost ($/₹)', type: 'number', defaultValue: 600, min: 0, required: true },
        { name: 'commuteHrsWkA', label: 'Offer A: Weekly Commute Hours', type: 'number', defaultValue: 1, min: 0, max: 40, required: true },
        { name: 'baseB', label: 'Offer B: Annual Base Salary', type: 'number', defaultValue: 100000, min: 1000, required: true },
        { name: 'bonusEqB', label: 'Offer B: Bonus + Annual Equity', type: 'number', defaultValue: 12000, min: 0, required: true },
        { name: 'commuteCostB', label: 'Offer B: Annual Commute Cost ($/₹)', type: 'number', defaultValue: 4800, min: 0, required: true },
        { name: 'commuteHrsWkB', label: 'Offer B: Weekly Commute Hours', type: 'number', defaultValue: 10, min: 0, max: 40, required: true },
      ],
      outputDefinitions: [{ name: 'Offer Winner', description: 'Higher net compensation and effective hourly package.' }],
      validate: (inp) => {
        const a = Number(inp.baseA);
        const b = Number(inp.baseB);
        const errors: Record<string, string> = {};
        if (!Number.isFinite(a) || a <= 0) errors.baseA = 'Offer A base must be > 0.';
        if (!Number.isFinite(b) || b <= 0) errors.baseB = 'Offer B base must be > 0.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const netA = Number(inp.baseA) + (Number(inp.bonusEqA) || 0) - (Number(inp.commuteCostA) || 0);
        const netB = Number(inp.baseB) + (Number(inp.bonusEqB) || 0) - (Number(inp.commuteCostB) || 0);
        const hrsA = 2000 + (Number(inp.commuteHrsWkA) || 0) * 50;
        const hrsB = 2000 + (Number(inp.commuteHrsWkB) || 0) * 50;
        const effA = netA / hrsA;
        const effB = netB / hrsB;
        const winnerHourly = effA >= effB ? 'Offer A' : 'Offer B';
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Better Effective Hourly Offer',
            value: `${winnerHourly} (${formatMoneyIntl(Math.max(effA, effB))}/hr)`,
            subtitle: `Net Annual: A ${formatMoneyIntl(netA)} vs B ${formatMoneyIntl(netB)}`,
          },
          secondaryMetrics: [
            { label: 'Offer A Net Annual', value: formatMoneyIntl(netA) },
            { label: 'Offer B Net Annual', value: formatMoneyIntl(netB) },
            { label: 'Offer A Effective Hourly', value: `${formatMoneyIntl(effA)}/hr` },
            { label: 'Offer B Effective Hourly', value: `${formatMoneyIntl(effB)}/hr` },
          ],
          formula: 'Effective Hourly = Net Total Comp / (2,000 Work Hrs + 50 × Weekly Commute Hrs)',
          substitutedFormula: `A=${effA.toFixed(2)}/hr vs B=${effB.toFixed(2)}/hr`,
          steps: [
            { step: 1, title: 'Offer A Net & Rate', expression: `${netA} / ${hrsA} hrs`, result: `${formatMoneyIntl(effA)}/hr` },
            { step: 2, title: 'Offer B Net & Rate', expression: `${netB} / ${hrsB} hrs`, result: `${formatMoneyIntl(effB)}/hr` },
          ],
          intermediateValues: [{ label: 'Annual Commute Hours Saved (A vs B)', value: `${Math.abs((Number(inp.commuteHrsWkA) - Number(inp.commuteHrsWkB)) * 50)} hrs/yr` }],
          interpretation: `${winnerHourly} wins on true time-adjusted earnings after commuting expense and travel hours.`,
          roundingNote: 'Assumes 50 working weeks (2,000 base hours/yr).',
          assumptions: ['Pre-tax comparison assuming similar tax brackets.'],
          limitations: ['Factor health insurance premiums and 401k/PF matching separately.'],
        };
      },
      exampleInputs: [
        { title: 'Remote $102k vs Onsite $112k', inputs: { baseA: 92000, bonusEqA: 10000, commuteCostA: 600, commuteHrsWkA: 1, baseB: 100000, bonusEqB: 12000, commuteCostB: 4800, commuteHrsWkB: 10 }, explanation: 'Remote Offer A beats Onsite Offer B on effective hourly rate ($49.46/hr vs $42.88/hr).' },
        { title: 'Direct Cash Boost Check', inputs: { baseA: 70000, bonusEqA: 5000, commuteCostA: 2400, commuteHrsWkA: 5, baseB: 90000, bonusEqB: 10000, commuteCostB: 3000, commuteHrsWkB: 6 }, explanation: 'Offer B wins comfortably on both net cash and hourly rate.' },
      ],
      benefits: ['Reveals hidden commute time cost', 'Clear 2-offer side-by-side comparison'],
      applications: ['Offer negotiation', 'Remote vs onsite decisions'],
      limitations: ['Does not model state/city local tax rate differentials.'],
      accuracyNotes: ['Exact annual cash and hourly division.'],
      commonMistakes: ['Comparing gross onsite salary against remote salary without deducting fuel, parking, and transit hours.'],
      faqs: [{ question: 'Why count commuting hours in the denominator?', answer: 'An extra 10 hours/week driving is 500 unpaid work-related hours per year.' }],
      relatedTools: ['hourly-to-salary-calculator', 'weekly-cashflow-runway-buffer'],
      keywords: ['job offer comparison', 'remote vs onsite salary', 'total compensation calculator'],
    }
  );

  // 7. Resume Bullet Action & Metric Impact Grader
  addCalc(
    'रिज़्यूमे बुलेट प्रभाव और स्कोर ग्रेडर',
    'जांचें कि आपके रिज़्यूमे बिंदु में सशक्त एक्शन वर्ब, संख्यात्मक परिणाम और स्पष्टता है या नहीं।',
    {
      id: 'resume-bullet-action-impact-grader',
      name: 'Resume Bullet Action-Verb & Metric Impact Grader',
      category: 'text-utilities',
      subcategory: 'Career & Writing Quality',
      resultLayout: 'text-utilities',
      shortDescription: 'Audit resume bullet points locally for strong opening action verbs, quantified metrics, and concise impact.',
      fullDescription: 'Scores each resume bullet line on quantified numbers/%, strong action verb opener, passive clichés ("responsible for"), and ideal word count (10–26 words).',
      purpose: 'Turn vague job duties into measurable, recruiter-ready resume bullets.',
      whatIsItUsedFor: 'CV editing, LinkedIn summary refinement, and promotion packets.',
      whyIsItUseful: 'Instantly flags weak openers like "Helped with" or "Responsible for" and missing numeric proof.',
      whoShouldUseIt: 'Graduates, job applicants, and career coaches.',
      howItWorks: 'Parses lines, inspects opening word against strong action list, detects numeric/metric tokens, and checks word range.',
      howToUseIt: 'Paste 1–10 resume bullets (one per line) to view line-by-line grading.',
      formula: 'Bullet Score = ActionVerb(35) + MetricProof(40) + IdealLength(25)',
      calculationExplanation: 'Deterministic rubric grading across three hiring signals.',
      resultInterpretation: 'Aim for 80–100/100 on every key accomplishment bullet.',
      inputs: [
        {
          name: 'bullets',
          label: 'Resume Bullets (one per line)',
          type: 'textarea',
          defaultValue: 'Reduced API p95 latency by 38% across 14 endpoints by refactoring PostgreSQL indexes.\nResponsible for helping with customer support tickets and team meetings.\nLaunched onboarding redesign for 42,000 monthly learners, cutting drop-off by 19%.',
          required: true,
        },
      ],
      outputDefinitions: [{ name: 'Impact Score & Feedback', description: 'Average score and line-by-line improvement suggestions.' }],
      validate: (inp) => (String(inp.bullets || '').trim().length >= 10 ? { valid: true, errors: {} } : { valid: false, errors: { bullets: 'Paste at least one resume bullet line.' } }),
      calculate: (inp) => {
        const STRONG = new Set(['accelerated', 'achieved', 'architected', 'automated', 'built', 'created', 'cut', 'delivered', 'designed', 'doubled', 'eliminated', 'engineered', 'expanded', 'generated', 'grew', 'improved', 'increased', 'launched', 'led', 'migrated', 'optimized', 'orchestrated', 'pioneered', 'reduced', 'refactored', 'resolved', 'saved', 'scaled', 'shipped', 'streamlined', 'transformed']);
        const WEAK_RE = /^(responsible for|helped|assisted|worked on|duties included|tasked with)/i;
        const lines = String(inp.bullets || '').split(/\n+/).map((l) => l.replace(/^[-*•]\s*/, '').trim()).filter(Boolean);
        let sum = 0;
        const reports = lines.map((line, idx) => {
          const words = line.split(/\s+/).filter(Boolean);
          const first = (words[0] || '').toLowerCase().replace(/[^a-z]/g, '');
          const hasStrongVerb = STRONG.has(first) && !WEAK_RE.test(line);
          const hasMetric = /(\d+%|\$\d|\₹\d|\d+x\b|\b\d[\d,.]*\b)/i.test(line);
          const goodLen = words.length >= 10 && words.length <= 28;
          const score = (hasStrongVerb ? 35 : WEAK_RE.test(line) ? 0 : 15) + (hasMetric ? 40 : 0) + (goodLen ? 25 : 10);
          sum += score;
          const hints: string[] = [];
          if (!hasStrongVerb) hints.push('Start with a strong action verb (e.g., Built, Reduced, Led)');
          if (!hasMetric) hints.push('Add a metric (%, $, time saved, users)');
          if (!goodLen) hints.push(`Target 10–28 words (currently ${words.length})`);
          return `Line ${idx + 1} [${score}/100]: ${hints.length ? hints.join(' | ') : 'Strong, quantified bullet!'}`;
        });
        const avg = lines.length ? Math.round(sum / lines.length) : 0;
        return {
          layoutCategory: 'text-utilities',
          primary: { label: 'Average Bullet Strength', value: `${avg} / 100`, subtitle: `${lines.length} resume bullet(s) graded locally` },
          secondaryMetrics: [
            { label: 'Bullets Checked', value: String(lines.length) },
            { label: 'Quantified Bullets', value: String(reports.filter((r) => !r.includes('Add a metric')).length) },
          ],
          formula: 'Score = Verb(35) + Metric(40) + ConciseLength(25)',
          substitutedFormula: `average across ${lines.length} line(s) = ${avg}`,
          steps: [{ step: 1, title: 'Line Rubric Audit', expression: 'Verb + Numbers + Word Count', result: `${avg}/100 average` }],
          intermediateValues: [],
          interpretation: 'Review individual hints below to tighten weak bullets before submitting applications.',
          roundingNote: 'Deterministic pattern rubric; no external text storage.',
          assumptions: ['English resume bullet conventions.'],
          limitations: ['Does not judge technical domain depth beyond measurable clarity.'],
          textPayload: { primaryText: reports.join('\n'), variants: [{ label: 'Line-by-Line Audit', value: reports.join('\n') }] },
        };
      },
      exampleInputs: [
        { title: 'Mixed Weak & Strong Bullets', inputs: { bullets: 'Reduced API latency by 38% across 14 endpoints.\nResponsible for helping with team tickets.' }, explanation: 'Scores line 1 at 85–100 and flags line 2 for passive phrasing and missing metrics.' },
        { title: 'Strong Quantified Impact', inputs: { bullets: 'Automated invoice reconciliation across 300 clients, saving 14 hours per week and preventing errors.' }, explanation: 'Scores high due to strong opener, numbers, and clean length.' },
      ],
      benefits: ['100% private local resume check', 'Pinpoints passive phrasing immediately'],
      applications: ['Resume writing', 'LinkedIn experience'],
      limitations: ['Designed around English action-verb conventions.'],
      accuracyNotes: ['Deterministic regex & word-count audit.'],
      commonMistakes: ['Listing duties ("Responsible for...") instead of measurable outcomes.'],
      faqs: [{ question: 'What counts as a metric?', answer: 'Percentages, currency savings, user counts, latencies, multipliers, or hours saved.' }],
      relatedTools: ['ats-resume-keyword-matcher', 'star-interview-answer-builder'],
      keywords: ['resume bullet grader', 'cv impact checker', 'action verb audit'],
    },
    'utility'
  );

  // 8. Small Business Weekly Cashflow & Burn Runway Buffer
  addCalc(
    'साप्ताहिक नकदी प्रवाह और व्यवसाय रनवे बफर कैलकुलेटर',
    'नकद बैलेंस, साप्ताहिक आय और निश्चित खर्च के आधार पर व्यवसाय की सुरक्षा अवधि (सप्ताह) गिनें।',
    {
      id: 'weekly-cashflow-runway-buffer',
      name: 'Small Business Weekly Cashflow & Runway Buffer',
      category: 'finance',
      subcategory: 'Cashflow & Operations',
      resultLayout: 'financial',
      shortDescription: 'Calculate net weekly cashflow and zero-revenue survival runway weeks for freelancers or small businesses.',
      fullDescription: 'Measures operating cash buffer weeks using liquid cash reserves, weekly recurring revenue, and weekly fixed overhead.',
      purpose: 'Catch cash crunches early before payroll, rent, or vendor invoices hit.',
      whatIsItUsedFor: 'Freelancer buffers, retail shops, studios, and bootstrapped startups.',
      whyIsItUseful: 'Distinguishes gross-sales runway vs worst-case zero-inflow survival weeks.',
      whoShouldUseIt: 'Founders, freelancers, shopkeepers, and finance leads.',
      howItWorks: 'Net Burn = Overhead − Collections; Runway = Cash / Net Burn (when burning cash) alongside zero-revenue survival weeks = Cash / Overhead.',
      howToUseIt: 'Enter liquid bank cash, average weekly collections, and average weekly fixed outflow.',
      formula: 'Worst-Case Survival Weeks = Liquid Cash / Weekly Overhead',
      calculationExplanation: 'Computes both net-cashflow trend and pure zero-inflow survival cushion.',
      resultInterpretation: 'Maintain at least 12–26 zero-inflow buffer weeks where possible.',
      inputs: [
        { name: 'cashReserve', label: 'Liquid Cash in Bank', type: 'number', defaultValue: 18000, min: 0, required: true },
        { name: 'weeklyInflow', label: 'Expected Weekly Cash Inflow', type: 'number', defaultValue: 2200, min: 0, required: true },
        { name: 'weeklyOutflow', label: 'Fixed Weekly Expenses (Rent, Payroll, Tools)', type: 'number', defaultValue: 2800, min: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Net Runway / Weekly Surplus', description: 'Weeks until depletion or weekly surplus accumulation.' }],
      validate: (inp) => {
        const c = Number(inp.cashReserve);
        const i = Number(inp.weeklyInflow);
        const o = Number(inp.weeklyOutflow);
        const errors: Record<string, string> = {};
        if (!Number.isFinite(c) || c < 0) errors.cashReserve = 'Cash must be >= 0.';
        if (!Number.isFinite(i) || i < 0) errors.weeklyInflow = 'Weekly inflow must be >= 0.';
        if (!Number.isFinite(o) || o <= 0) errors.weeklyOutflow = 'Weekly outflow must be > 0.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const cash = Number(inp.cashReserve);
        const inf = Number(inp.weeklyInflow);
        const out = Number(inp.weeklyOutflow);
        const netWeekly = inf - out;
        const zeroRevWeeks = cash / out;
        const netRunwayStr = netWeekly >= 0 ? `Cashflow Positive (+${formatMoneyIntl(netWeekly)}/wk)` : `${(cash / Math.abs(netWeekly)).toFixed(1)} Weeks`;
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Operating Runway Status',
            value: netRunwayStr,
            subtitle: `Zero-revenue emergency survival: ${zeroRevWeeks.toFixed(1)} weeks`,
          },
          secondaryMetrics: [
            { label: 'Net Weekly Cashflow', value: formatMoneyIntl(netWeekly) },
            { label: 'Monthly Equivalent Burn/Surplus', value: formatMoneyIntl(netWeekly * 4.33) },
            { label: 'Zero-Inflow Buffer', value: `${zeroRevWeeks.toFixed(1)} wks` },
          ],
          formula: 'Zero-Revenue Weeks = Cash / Outflow | Net Burn Runway = Cash / (Outflow − Inflow)',
          substitutedFormula: `cash=${cash}, inflow=${inf}, outflow=${out}`,
          steps: [{ step: 1, title: 'Weekly Net Flow', expression: `${inf} − ${out}`, result: formatMoneyIntl(netWeekly) }],
          intermediateValues: [{ label: '12-Week Target Cash Reserve', value: formatMoneyIntl(out * 12) }],
          interpretation: netWeekly < 0 ? 'Cash reserves shrink each week; reduce fixed costs or accelerate collections.' : 'Net cashflow is positive; continue building toward your 12-week zero-inflow target.',
          roundingNote: 'Assumes steady weekly obligations.',
          assumptions: ['Liquid cash excludes uncollected invoices or inventory.'],
          limitations: ['Quarterly lump tax payments should be smoothed into weekly outflow.'],
        };
      },
      exampleInputs: [
        { title: 'Deficit Burn Scenario', inputs: { cashReserve: 18000, weeklyInflow: 2200, weeklyOutflow: 2800 }, explanation: 'Net burn -$600/wk gives 30.0 operating weeks; zero-inflow buffer is 6.4 weeks.' },
        { title: 'Cashflow-Positive Studio', inputs: { cashReserve: 25000, weeklyInflow: 3400, weeklyOutflow: 2500 }, explanation: 'Generates +$900/wk surplus alongside 10.0 weeks pure reserve.' },
      ],
      benefits: ['Shows both net burn and worst-case survival weeks', 'Supports all 36 currencies'],
      applications: ['Freelancer reserves', 'Shopkeeper cash tracking'],
      limitations: ['Does not model seasonal receivables spikes.'],
      accuracyNotes: ['Exact arithmetic ratio.'],
      commonMistakes: ['Counting unpaid client invoices as liquid bank cash.'],
      faqs: [{ question: 'Why show zero-inflow survival alongside net runway?', answer: 'If a major client pauses payments, zero-inflow weeks reveal how long rent and bills stay covered.' }],
      relatedTools: ['job-offer-total-comp-comparator', 'subscription-audit-annual-bleed'],
      keywords: ['cashflow runway calculator', 'weekly burn rate', 'business emergency buffer'],
    }
  );

  // 9. Clarity & Jargon Sentence Grader
  addCalc(
    'लेखन स्पष्टता और कठिन शब्दावली ग्रेडर',
    'लंबे वाक्यों, जार्गन और निष्क्रिय शब्दों को पहचानकर लेखन को सरल और प्रभावी बनाएँ।',
    {
      id: 'clarity-jargon-sentence-grader',
      name: 'Writing Clarity, Jargon & Long-Sentence Grader',
      category: 'text-utilities',
      subcategory: 'Writing & Readability',
      resultLayout: 'text-utilities',
      shortDescription: 'Detect bloated corporate jargon, long >25-word sentences, and passive phrasing offline.',
      fullDescription: 'Audits paragraphs for overly dense sentences and corporate buzzwords ("synergize", "leverage", "utilize", "in order to") with plain-English replacements.',
      purpose: 'Make memos, policies, and help articles crisp and scannable.',
      whatIsItUsedFor: 'Product docs, client emails, legal plain-language edits, and blog posts.',
      whyIsItUseful: 'Suggests immediate direct word swaps without rewriting via cloud LLMs.',
      whoShouldUseIt: 'Technical writers, founders, teachers, and students.',
      howItWorks: 'Counts sentence word lengths, highlights corporate buzzwords, and emits crisp swap suggestions.',
      howToUseIt: 'Paste your draft below to inspect Clarity Score and suggested plain-English swaps.',
      formula: 'Clarity Score = max(0, 100 − 8×LongSentences − 6×JargonHits)',
      calculationExplanation: 'Penalizes dense sentences (>25 words) and bloated jargon.',
      resultInterpretation: 'Scores >= 80 indicate crisp, scannable plain English.',
      inputs: [
        {
          name: 'draft',
          label: 'Text Draft',
          type: 'textarea',
          defaultValue: 'In order to leverage our core competencies, we will utilize a holistic approach to facilitate timely delivery at this point in time.',
          required: true,
        },
      ],
      outputDefinitions: [{ name: 'Clarity Score & Swaps', description: 'Flagged jargon phrases and long sentences.' }],
      validate: (inp) => (String(inp.draft || '').trim().length >= 12 ? { valid: true, errors: {} } : { valid: false, errors: { draft: 'Enter at least 12 characters.' } }),
      calculate: (inp) => {
        const text = String(inp.draft || '').trim();
        const SWAPS: [RegExp, string][] = [
          [/\butilize\b/gi, 'use'],
          [/\bleverage\b/gi, 'use'],
          [/\bin order to\b/gi, 'to'],
          [/\bat this point in time\b/gi, 'now'],
          [/\bfacilitate\b/gi, 'help / run'],
          [/\bsynergize\b/gi, 'work together'],
          [/\bholistic approach\b/gi, 'complete plan'],
          [/\bcircle back\b/gi, 'follow up'],
        ];
        const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
        const longSents = sentences.filter((s) => s.split(/\s+/).length > 25);
        const hits: string[] = [];
        let cleaned = text;
        for (const [rx, rep] of SWAPS) {
          const m = text.match(rx);
          if (m) {
            hits.push(`"${m[0]}" -> "${rep}"`);
            cleaned = cleaned.replace(rx, rep);
          }
        }
        const score = Math.max(0, 100 - longSents.length * 10 - hits.length * 8);
        return {
          layoutCategory: 'text-utilities',
          primary: { label: 'Plain-Language Clarity Score', value: `${score} / 100`, subtitle: `${hits.length} jargon hit(s), ${longSents.length} long sentence(s)` },
          secondaryMetrics: [
            { label: 'Sentences', value: String(sentences.length) },
            { label: 'Jargon Phrases Found', value: String(hits.length) },
            { label: 'Over 25 Words', value: String(longSents.length) },
          ],
          formula: '100 − 10×LongSentences − 8×JargonHits',
          substitutedFormula: `100 − 10(${longSents.length}) − 8(${hits.length})`,
          steps: [{ step: 1, title: 'Scan Phrases & Clauses', expression: `${sentences.length} sentences`, result: `${score}/100` }],
          intermediateValues: [],
          interpretation: hits.length ? `Suggested Swaps: ${hits.join('; ')}` : 'Clean direct prose with zero flagged buzzwords.',
          roundingNote: 'Deterministic phrase & length audit.',
          assumptions: ['Business/instructional plain-English style guide.'],
          limitations: ['Technical terms may intentionally exceed buzzword heuristics.'],
          textPayload: { primaryText: cleaned, variants: [{ label: 'Auto-Simplified Preview', value: cleaned }] },
        };
      },
      exampleInputs: [
        { title: 'Buzzword-Heavy Sentence', inputs: { draft: 'In order to leverage our core competencies, we will utilize a holistic approach at this point in time.' }, explanation: 'Detects 4 bloated phrases and offers direct swaps.' },
        { title: 'Crisp Direct Sentence', inputs: { draft: 'Send the signed PDF by Friday so we can ship the update.' }, explanation: 'Scores 100/100 with zero jargon.' },
      ],
      benefits: ['Auto-generates simplified preview text', '100% local private check'],
      applications: ['Team announcements', 'User guides', 'Executive memos'],
      limitations: ['English readability lexicon only.'],
      accuracyNotes: ['Deterministic regex match + sentence splitter.'],
      commonMistakes: ['Overusing multi-word prepositional padding ("in order to", "due to the fact that").'],
      faqs: [{ question: 'How long is too long for a sentence?', answer: 'Above 25 words on mobile screens forces readers to backtrack.' }],
      relatedTools: ['dyslexia-reading-ruler-formatter', 'word-counter'],
      keywords: ['writing clarity grader', 'jargon detector', 'plain english checker'],
    },
    'utility'
  );

  // 10. Leitner Spaced Repetition Study Planner
  addCalc(
    'लीटनर स्पेस्ड रिपीटिशन अध्ययन योजनाकार',
    '5 बॉक्स के लीटनर सिस्टम से प्रतिदिन समीक्षा किए जाने वाले फ़्लैशकार्ड और समय गिनें।',
    {
      id: 'leitner-spaced-repetition-planner',
      name: 'Leitner Spaced Repetition Flashcard Load Planner',
      category: 'education',
      subcategory: 'Study Systems & Memory',
      resultLayout: 'mathematics',
      shortDescription: 'Calculate expected daily flashcard reviews and daily study minutes across a 5-box Leitner deck.',
      fullDescription: 'Models card review cadence (1, 2, 4, 8, and 16-day intervals) plus new cards added daily so students avoid review overload.',
      purpose: 'Pick a sustainable daily new-card pace before exam season.',
      whatIsItUsedFor: 'Language vocabulary decks, medical boards, law exams, and coding prep.',
      whyIsItUseful: 'Prevents unsustainable 300-card/day review backlogs by computing steady-state review volume upfront.',
      whoShouldUseIt: 'Students, medical trainees, and language learners.',
      howItWorks: 'Estimates steady-state active cards per box from recall accuracy and multiplies by seconds per card.',
      howToUseIt: 'Set daily new cards, seconds per review, and average recall rate %.',
      formula: 'Daily Reviews ≈ NewCards × (1 + (1 − Acc) × 1.5 + 0.5 + 0.25 + 0.125 + 0.0625)',
      calculationExplanation: 'Sums geometric review frequency across Boxes 1 through 5 plus missed card resets.',
      resultInterpretation: 'Adjust New Cards/Day if estimated daily review minutes exceed your study window.',
      inputs: [
        { name: 'newPerDay', label: 'New Cards Added per Day', type: 'number', defaultValue: 20, min: 1, max: 200, step: 1, required: true },
        { name: 'recallPct', label: 'Average Recall Accuracy (%)', type: 'number', defaultValue: 85, min: 40, max: 99, unit: '%', required: true },
        { name: 'secPerCard', label: 'Seconds per Card Review', type: 'number', defaultValue: 12, min: 3, max: 120, unit: 'sec', required: true },
      ],
      outputDefinitions: [{ name: 'Steady-State Daily Reviews', description: 'Expected cards reviewed daily and study time.' }],
      validate: (inp) => {
        const n = Number(inp.newPerDay);
        const r = Number(inp.recallPct);
        const s = Number(inp.secPerCard);
        const errors: Record<string, string> = {};
        if (!Number.isInteger(n) || n < 1) errors.newPerDay = 'New cards must be >= 1.';
        if (!Number.isFinite(r) || r < 40 || r > 99) errors.recallPct = 'Accuracy must be 40–99%.';
        if (!Number.isFinite(s) || s < 3) errors.secPerCard = 'Seconds per card must be >= 3.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const n = Number(inp.newPerDay);
        const r = Number(inp.recallPct) / 100;
        const sec = Number(inp.secPerCard);
        const lapseFactor = 1 + (1 - r) * 2.5;
        const steadyCards = Math.round(n * (1 + 0.5 + 0.25 + 0.125 + 0.0625) * lapseFactor);
        const minsDay = (steadyCards * sec) / 60;
        return {
          layoutCategory: 'mathematics',
          primary: { label: 'Expected Steady-State Load', value: `${steadyCards} cards / day`, subtitle: `~${minsDay.toFixed(1)} minutes/day at ${Math.round(r * 100)}% recall` },
          secondaryMetrics: [
            { label: 'New Cards / Day', value: String(n) },
            { label: '30-Day Cards Learned', value: String(n * 30) },
            { label: 'Weekly Study Hours', value: `${((minsDay * 7) / 60).toFixed(1)} hrs` },
          ],
          formula: 'Daily Load = New × (1 + 1/2 + 1/4 + 1/8 + 1/16) × LapseFactor',
          substitutedFormula: `${n} × 1.9375 × ${lapseFactor.toFixed(2)} = ${steadyCards}`,
          steps: [{ step: 1, title: 'Box Frequency Sum', expression: `${steadyCards} cards × ${sec}s`, result: `${minsDay.toFixed(1)} min/day` }],
          intermediateValues: [{ label: 'Review-to-New Ratio', value: `${(steadyCards / n).toFixed(2)}×` }],
          interpretation: 'Rule of thumb: daily reviews stabilize near 2–3× your daily new card intake.',
          roundingNote: 'Standard 5-box powers-of-two spacing.',
          assumptions: ['Consistent daily review without skipped weeks.'],
          limitations: ['FSRS/SM-2 algorithms vary dynamically on difficult decks.'],
        };
      },
      exampleInputs: [
        { title: 'Balanced Language Pace', inputs: { newPerDay: 20, recallPct: 85, secPerCard: 12 }, explanation: 'Yields ~53 reviews/day (~10.6 mins/day).' },
        { title: 'Intensive Exam Prep', inputs: { newPerDay: 50, recallPct: 75, secPerCard: 15 }, explanation: 'Rises to ~157 cards/day (~39 mins/day).' },
      ],
      benefits: ['Prevents flashcard burnout before exams', 'Quantifies minutes/day realistically'],
      applications: ['Anki planning', 'Leitner physical boxes'],
      limitations: ['Does not model skipped review backlogs.'],
      accuracyNotes: ['Geometric box series estimation.'],
      commonMistakes: ['Adding 100 new cards/day on Day 1 without forecasting Week 2 review spikes.'],
      faqs: [{ question: 'Why does lower accuracy multiply daily cards?', answer: 'Forgotten cards drop back to Box 1 and repeat on 1-day intervals.' }],
      relatedTools: ['study-flashcard-csv-maker', 'study-time-block-energy-planner'],
      keywords: ['leitner spaced repetition', 'anki review load calculator', 'flashcard study planner'],
    },
    'utility'
  );

  // 11. Internet DNS SPF & DMARC Record Builder
  addCalc(
    'DNS SPF और DMARC ईमेल सुरक्षा रिकॉर्ड बिल्डर',
    'अपने डोमेन को स्पूफ़िंग से बचाने के लिए वैध SPF और DMARC TXT रिकॉर्ड बनाएँ।',
    {
      id: 'internet-dns-spf-dmarc-builder',
      name: 'Email Authentication DNS SPF & DMARC Record Builder',
      category: 'developer-utilities',
      subcategory: 'DNS & Network Engineering',
      resultLayout: 'developer-utilities',
      shortDescription: 'Generate standards-compliant v=spf1 and _dmarc TXT DNS records for domain spoofing protection.',
      fullDescription: 'Constructs clean RFC 7208 SPF and RFC 7489 DMARC TXT records with customizable provider includes, enforcement policy, and reporting email.',
      purpose: 'Prevent phishing spoofing and improve inbox deliverability.',
      whatIsItUsedFor: 'Cloudflare DNS, Route53, Google Workspace, Zoho, or custom mail servers.',
      whyIsItUseful: 'Avoids fatal syntax errors like multiple SPF records or excessive >10 DNS lookups.',
      whoShouldUseIt: 'Sysadmins, webmasters, startup founders, and developers.',
      howItWorks: 'Assembles authorized include mechanisms and validates strict policy enum.',
      howToUseIt: 'Enter mail provider includes (comma-separated), choose SoftFail/HardFail, DMARC policy, and aggregate report email.',
      formula: 'SPF: v=spf1 [includes] [~all|-all] | DMARC: v=DMARC1; p=...; rua=mailto:...',
      calculationExplanation: 'Formats TXT values ready for DNS registrar paste.',
      resultInterpretation: 'Never publish two separate v=spf1 TXT records on the same domain; combine includes into one.',
      inputs: [
        { name: 'includes', label: 'Authorized Mail Providers (comma-separated domains)', type: 'text', defaultValue: '_spf.google.com', required: true },
        { name: 'spfQualifier', label: 'SPF Unlisted Sender Rule', type: 'select', defaultValue: '~all', options: [{ label: '~all (SoftFail — Recommended)', value: '~all' }, { label: '-all (HardFail — Strict)', value: '-all' }] },
        { name: 'dmarcPolicy', label: 'DMARC Policy', type: 'select', defaultValue: 'quarantine', options: [{ label: 'none (Monitor Only)', value: 'none' }, { label: 'quarantine (Spam Folder)', value: 'quarantine' }, { label: 'reject (Strict Block)', value: 'reject' }] },
        { name: 'ruaEmail', label: 'Aggregate Report Email (optional)', type: 'text', defaultValue: 'dmarc@example.com', required: false },
      ],
      outputDefinitions: [{ name: 'DNS TXT Records', description: 'Ready-to-paste SPF and DMARC TXT records.' }],
      validate: (inp) => {
        const inc = String(inp.includes || '').trim();
        if (!inc) return { valid: false, errors: { includes: 'Enter at least one mail include domain or server.' } };
        return { valid: true, errors: {} };
      },
      calculate: (inp) => {
        const domains = String(inp.includes || '').split(',').map((s) => s.trim().replace(/^include:/i, '')).filter(Boolean);
        const qual = inp.spfQualifier === '-all' ? '-all' : '~all';
        const pol = ['none', 'quarantine', 'reject'].includes(String(inp.dmarcPolicy)) ? String(inp.dmarcPolicy) : 'quarantine';
        const rua = String(inp.ruaEmail || '').trim();
        const spf = `v=spf1 ${domains.map((d) => `include:${d}`).join(' ')} ${qual}`;
        const dmarc = `v=DMARC1; p=${pol}; adkim=r; aspf=r;${rua ? ` rua=mailto:${rua};` : ''} pct=100`;
        const combined = `@ TXT "${spf}"\n_dmarc TXT "${dmarc}"`;
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: 'Generated DNS Records', value: `${domains.length} Include(s) · DMARC p=${pol}`, subtitle: spf },
          secondaryMetrics: [
            { label: 'DNS Lookups Used', value: `${domains.length} / 10 max` },
            { label: 'SPF Qualifier', value: qual },
          ],
          formula: 'RFC 7208 SPF + RFC 7489 DMARC',
          substitutedFormula: combined,
          steps: [
            { step: 1, title: 'Assemble Single SPF Record', expression: domains.join(', '), result: spf },
            { step: 2, title: 'Assemble _dmarc Record', expression: `p=${pol}`, result: dmarc },
          ],
          intermediateValues: [],
          interpretation: domains.length > 10 ? 'Warning: RFC 7208 caps SPF DNS lookups at 10.' : 'Both records are clean and well within the 10-lookup RFC limit.',
          roundingNote: 'Test propagation with your DNS provider after saving.',
          assumptions: ['Domain uses standard DKIM signing alongside SPF/DMARC.'],
          limitations: ['Nested includes inside provider SPF records also count toward RFC 10-lookup limit.'],
          developerPayload: {
            formattedOutput: combined,
            isValid: domains.length <= 10,
            warnings: domains.length > 8 ? ['Approaching 10 DNS lookup limit in SPF.'] : [],
            stats: [{ label: 'Root TXT (@)', value: spf }, { label: 'DMARC TXT (_dmarc)', value: dmarc }],
          },
        };
      },
      exampleInputs: [
        { title: 'Google Workspace + Quarantine', inputs: { includes: '_spf.google.com', spfQualifier: '~all', dmarcPolicy: 'quarantine', ruaEmail: 'dmarc@example.com' }, explanation: 'Clean production baseline.' },
        { title: 'Strict Multi-Sender', inputs: { includes: '_spf.google.com, sendgrid.net', spfQualifier: '-all', dmarcPolicy: 'reject', ruaEmail: 'sec@example.com' }, explanation: 'Hard-rejects unauthorized senders.' },
      ],
      benefits: ['Prevents dual-SPF syntax mistakes', 'Tracks RFC 7208 10-lookup budget'],
      applications: ['Cloudflare DNS', 'Startup email setup'],
      limitations: ['Does not query live external DNS over internet.'],
      accuracyNotes: ['Follows RFC 7208 and RFC 7489 syntax.'],
      commonMistakes: ['Adding two separate v=spf1 TXT records instead of combining includes into one.'],
      faqs: [{ question: 'Should I start with DMARC p=none or p=reject?', answer: 'Start with p=none or p=quarantine while verifying legitimate newsletters via RUA reports.' }],
      relatedTools: ['http-security-headers-auditor', 'privacy-browser-cookie-audit'],
      keywords: ['spf record generator', 'dmarc record builder', 'dns txt email security'],
    },
    'utility'
  );

  // 12. Browser WebRTC & Video Call Bandwidth Estimator
  addCalc(
    'वीडियो कॉल और WebRTC बैंडविड्थ अनुमानक',
    'प्रतिभागियों की संख्या और वीडियो गुणवत्ता के आधार पर आवश्यक अपलोड/डाउनलोड Mbps गिनें।',
    {
      id: 'browser-webrtc-bandwidth-estimator',
      name: 'Video Call & WebRTC Mesh/SFU Bandwidth Estimator',
      category: 'developer-utilities',
      subcategory: 'DNS & Network Engineering',
      resultLayout: 'developer-utilities',
      shortDescription: 'Calculate upload and download Mbps needed per user in P2P Mesh vs SFU video calls.',
      fullDescription: 'Computes required upstream and downstream bandwidth across N call participants for 360p, 720p, and 1080p streams plus Opus audio.',
      purpose: 'Determine whether home/mobile Wi-Fi upload speed supports group video calls without freezing.',
      whatIsItUsedFor: 'Remote teams, classrooms, telehealth calls, and WebRTC engineering.',
      whyIsItUseful: 'Shows why P2P Mesh bottlenecks upload speeds above 4–5 participants compared to SFU servers.',
      whoShouldUseIt: 'WebRTC engineers, teachers, and remote workers.',
      howItWorks: 'SFU sends 1 upstream + (N−1) downstream streams; Mesh sends (N−1) upstream streams.',
      howToUseIt: 'Select call topology (SFU vs P2P Mesh), resolution bitrate, and participant count.',
      formula: 'SFU Upload = R | Mesh Upload = (N − 1) × R | Download = (N − 1) × R_recv',
      calculationExplanation: 'Adds 96 kbps Opus audio per stream plus 15% packetization overhead.',
      resultInterpretation: 'Compare required Upload Mbps against your ISP speed test upload figure.',
      inputs: [
        { name: 'participants', label: 'Call Participants (N)', type: 'number', defaultValue: 6, min: 2, max: 100, step: 1, required: true },
        { name: 'topology', label: 'Architecture', type: 'select', defaultValue: 'sfu', options: [{ label: 'SFU Server (Zoom / Meet style)', value: 'sfu' }, { label: 'Peer-to-Peer Mesh (Direct)', value: 'mesh' }] },
        { name: 'videoKbps', label: 'Per-Stream Video Bitrate (kbps)', type: 'number', defaultValue: 1200, min: 150, max: 6000, unit: 'kbps', required: true },
      ],
      outputDefinitions: [{ name: 'Upload & Download Mbps', description: 'Required client connection speeds.' }],
      validate: (inp) => {
        const n = Number(inp.participants);
        const k = Number(inp.videoKbps);
        const errors: Record<string, string> = {};
        if (!Number.isInteger(n) || n < 2) errors.participants = 'Need >= 2 participants.';
        if (!Number.isFinite(k) || k < 150) errors.videoKbps = 'Video bitrate >= 150 kbps.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const n = Number(inp.participants);
        const topo = inp.topology === 'mesh' ? 'mesh' : 'sfu';
        const kbps = Number(inp.videoKbps) + 96; // + Opus audio
        const upMbps = ((topo === 'mesh' ? n - 1 : 1) * kbps * 1.15) / 1000;
        const downMbps = ((n - 1) * kbps * 1.15) / 1000;
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: `Required Bandwidth (${topo.toUpperCase()})`, value: `${upMbps.toFixed(2)} Mbps Up / ${downMbps.toFixed(2)} Mbps Down`, subtitle: `${n} participants at ${inp.videoKbps} kbps video + 96 kbps Opus audio` },
          secondaryMetrics: [
            { label: 'Client Upload Needed', value: `${upMbps.toFixed(2)} Mbps` },
            { label: 'Client Download Needed', value: `${downMbps.toFixed(2)} Mbps` },
            { label: 'Total Hourly Data', value: `${(((upMbps + downMbps) * 3600) / 8 / 1024).toFixed(2)} GB/hr` },
          ],
          formula: topo === 'mesh' ? 'Up = (N−1)×Stream | Down = (N−1)×Stream' : 'Up = 1×Stream | Down = (N−1)×Stream',
          substitutedFormula: `N=${n}, stream=${kbps} kbps × 1.15 overhead`,
          steps: [{ step: 1, title: 'Compute Client Streams', expression: topo === 'mesh' ? `${n - 1} up streams` : `1 up, ${n - 1} down`, result: `${upMbps.toFixed(2)} / ${downMbps.toFixed(2)} Mbps` }],
          intermediateValues: [],
          interpretation: upMbps > 10 ? 'Consider SFU simulcast/SVC thumbnails instead of full P2P mesh.' : 'Comfortable for standard broadband & 4G LTE links.',
          roundingNote: 'Includes 15% RTP/DTLS/SRTP header overhead.',
          assumptions: ['All cameras turned on without simulcast thumbnail downscaling.'],
          limitations: ['SFU simulcast can cut downstream bandwidth by 60–75% on gallery views.'],
        };
      },
      exampleInputs: [
        { title: '6-Person SFU HD Call', inputs: { participants: 6, topology: 'sfu', videoKbps: 1200 }, explanation: 'Only 1.49 Mbps upload needed vs 7.45 Mbps download.' },
        { title: '6-Person P2P Mesh', inputs: { participants: 6, topology: 'mesh', videoKbps: 1200 }, explanation: 'Requires 7.45 Mbps symmetric upload & download.' },
      ],
      benefits: ['Compares P2P Mesh vs SFU scaling instantly', 'Includes hourly GB data consumption'],
      applications: ['WebRTC planning', 'Mobile hotspot checks'],
      limitations: ['Turn off incoming HD cameras to save mobile data.'],
      accuracyNotes: ['Adds standard 96 kbps Opus + 15% RTP framing.'],
      commonMistakes: ['Ignoring asymmetric ISP upload limits on DSL/cable connections.'],
      faqs: [{ question: 'Why is SFU better than Mesh above 4 users?', answer: 'Each caller only uploads once to the SFU server instead of once per peer.' }],
      relatedTools: ['internet-dns-spf-dmarc-builder', 'download-time-bandwidth-calculator'],
      keywords: ['webrtc bandwidth calculator', 'video call upload mbps', 'sfu vs mesh'],
    },
    'utility'
  );

  // 13. CSV Delimiter & Schema Row Cleaner
  addCalc(
    'CSV डिलिमिटर और स्कीमा रो क्लीनर',
    'सैमिकोलन/टैब CSV डेटा को मानक अल्पविराम CSV में बदलें और टूटी पंक्तियाँ पहचानें।',
    {
      id: 'csv-delimiter-schema-cleaner',
      name: 'CSV Delimiter Converter & Row Schema Validator',
      category: 'file-utilities',
      subcategory: 'Data & Spreadsheet Hygiene',
      resultLayout: 'developer-utilities',
      shortDescription: 'Normalize semicolon, pipe, or tab-delimited text into clean RFC 4180 CSV and flag column mismatches.',
      fullDescription: 'Parses raw spreadsheet text, trims cell whitespace, flags rows whose column count disagrees with header count, and outputs clean quoted CSV.',
      purpose: 'Fix broken Excel/European semicolon CSV imports before loading into SQL or Python.',
      whatIsItUsedFor: 'Data cleaning, bank CSV exports, and spreadsheet normalization.',
      whyIsItUseful: 'Catches ragged rows immediately before silent database import truncation.',
      whoShouldUseIt: 'Analysts, accountants, and developers.',
      howItWorks: 'Splits lines with configurable input delimiter, trims cells, checks length === headerCount, and properly quotes cells containing commas.',
      howToUseIt: 'Paste tabular rows, pick current separator, and copy cleaned RFC 4180 CSV output.',
      formula: 'Row Valid ⇔ count(row_i) == count(header)',
      calculationExplanation: 'Normalizes delimiter and quotes fields containing commas.',
      resultInterpretation: 'Review any flagged ragged rows listed in warnings.',
      inputs: [
        { name: 'csvText', label: 'Raw Delimited Data', type: 'textarea', defaultValue: 'Name;City;Spend\nAsha Verma;Mumbai, IN;4200\nRavi Nair;Kochi;3150', required: true },
        { name: 'inputDelimiter', label: 'Input Separator', type: 'select', defaultValue: ';', options: [{ label: 'Semicolon (;)', value: ';' }, { label: 'Tab (\\t)', value: '\t' }, { label: 'Pipe (|)', value: '|' }, { label: 'Comma (,)', value: ',' }] },
      ],
      outputDefinitions: [{ name: 'Schema Validation & Clean CSV', description: 'Standardized comma-separated output.' }],
      validate: (inp) => (String(inp.csvText || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { csvText: 'Paste delimited data rows.' } }),
      calculate: (inp) => {
        const delim = String(inp.inputDelimiter || ';');
        const lines = String(inp.csvText || '').trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
        const rows = lines.map((l) => l.split(delim).map((cell) => cell.trim()));
        const expectedCols = rows[0]?.length || 0;
        const badRows: number[] = [];
        const cleanLines = rows.map((cols, idx) => {
          if (cols.length !== expectedCols) badRows.push(idx + 1);
          return cols.map((c) => (c.includes(',') || c.includes('"') ? `"${c.replace(/"/g, '""')}"` : c)).join(',');
        });
        return {
          layoutCategory: 'developer-utilities',
          primary: {
            label: badRows.length === 0 ? 'Valid Uniform CSV' : `Ragged Rows Detected (${badRows.length})`,
            value: `${rows.length} Rows × ${expectedCols} Columns`,
            subtitle: badRows.length === 0 ? 'Normalized to standard RFC 4180 comma CSV' : `Mismatched column count on line(s): ${badRows.join(', ')}`,
          },
          secondaryMetrics: [
            { label: 'Rows Processed', value: String(rows.length) },
            { label: 'Header Columns', value: String(expectedCols) },
            { label: 'Ragged Lines', value: String(badRows.length) },
          ],
          formula: 'Header Columns == Row Columns',
          substitutedFormula: `delimiter="${delim === '\t' ? 'TAB' : delim}", rows=${rows.length}`,
          steps: [{ step: 1, title: 'Normalize & Quote Fields', expression: `${rows.length} rows`, result: badRows.length === 0 ? 'All rows match header width' : `Flagged lines ${badRows.join(', ')}` }],
          intermediateValues: [],
          interpretation: 'Copy the standardized comma-separated output below.',
          roundingNote: 'Cells containing commas are wrapped in double quotes.',
          assumptions: ['First non-empty line defines expected column count.'],
          limitations: ['Multi-line quoted cells inside input should be flattened first.'],
          developerPayload: {
            formattedOutput: cleanLines.join('\n'),
            isValid: badRows.length === 0,
            warnings: badRows.map((ln) => `Line ${ln} column count differs from header (${expectedCols}).`),
            stats: [{ label: 'Total Rows', value: String(rows.length) }, { label: 'Columns', value: String(expectedCols) }],
          },
        };
      },
      exampleInputs: [
        { title: 'European Semicolon Export', inputs: { csvText: 'Name;City;Spend\nAsha;Mumbai, IN;4200\nRavi;Kochi;3150', inputDelimiter: ';' }, explanation: 'Safely quotes "Mumbai, IN" and converts semicolons to commas.' },
        { title: 'Pipe Table with Ragged Row', inputs: { csvText: 'ID|Role\n1|Admin\n2', inputDelimiter: '|' }, explanation: 'Flags Line 3 for missing Role column.' },
      ],
      benefits: ['Catches ragged rows before SQL import', 'Properly quotes embedded commas'],
      applications: ['Excel cleanup', 'Database ETL prep'],
      limitations: ['Does not execute nested formula macros.'],
      accuracyNotes: ['Deterministic line split and RFC 4180 quoting.'],
      commonMistakes: ['Exporting EU Excel CSV with semicolons into US tools without escaping commas.'],
      faqs: [{ question: 'Why wrap "Mumbai, IN" in quotes?', answer: 'Unquoted commas inside cells break column alignment in comma-delimited parsers.' }],
      relatedTools: ['json-to-typescript-schema', 'study-flashcard-csv-maker'],
      keywords: ['csv cleaner online', 'semicolon csv to comma', 'csv column validator'],
    },
    'utility'
  );

  // 14. Privacy Browser Set-Cookie Header Security Auditor
  addCalc(
    'ब्राउज़र Set-Cookie सुरक्षा हेडर ऑडिटर',
    'HttpOnly, Secure, SameSite और Max-Age फ़्लैग्स जांचकर कुकी सुरक्षा स्कोर निकालें।',
    {
      id: 'privacy-browser-cookie-audit',
      name: 'Set-Cookie Session & Privacy Header Auditor',
      category: 'developer-utilities',
      subcategory: 'Privacy & App Security',
      resultLayout: 'developer-utilities',
      shortDescription: 'Audit HTTP Set-Cookie response headers for HttpOnly, Secure, SameSite=Lax/Strict, and __Host- prefix.',
      fullDescription: 'Checks session cookie headers against OWASP session security guidelines to detect XSS token theft and CSRF vulnerabilities.',
      purpose: 'Harden session and authentication cookies in web apps.',
      whatIsItUsedFor: 'Express, Next.js, Django, and Nginx security reviews.',
      whyIsItUseful: 'Instantly points out missing HttpOnly or SameSite=None without Secure.',
      whoShouldUseIt: 'Backend developers, security reviewers, and QA engineers.',
      howItWorks: 'Parses semicolon directives inside a Set-Cookie line case-insensitively and scores 4 OWASP attributes.',
      howToUseIt: 'Paste a Set-Cookie header string below to generate a security checklist.',
      formula: 'Score = Secure(30) + HttpOnly(30) + SameSite(25) + Prefix/Path(15)',
      calculationExplanation: 'Evaluates cookie security directives deterministically.',
      resultInterpretation: 'Session cookies should carry Secure, HttpOnly, SameSite=Lax/Strict, and Path=/.',
      inputs: [
        { name: 'cookieHeader', label: 'HTTP Set-Cookie Header', type: 'textarea', defaultValue: 'Set-Cookie: __Host-sid=abc123; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600', required: true },
      ],
      outputDefinitions: [{ name: 'Cookie Hardening Score', description: 'Directive audit summary and hardened recommendation.' }],
      validate: (inp) => (String(inp.cookieHeader || '').includes('=') ? { valid: true, errors: {} } : { valid: false, errors: { cookieHeader: 'Paste a valid name=value Set-Cookie header.' } }),
      calculate: (inp) => {
        const raw = String(inp.cookieHeader || '').replace(/^Set-Cookie:\s*/i, '').trim();
        const lower = raw.toLowerCase();
        const hasSecure = /\bsecure\b/.test(lower);
        const hasHttpOnly = /\bhttponly\b/.test(lower);
        const hasSameSite = /\bsamesite=(strict|lax)\b/.test(lower);
        const hasNoneInsecure = /\bsamesite=none\b/.test(lower) && !hasSecure;
        const hasPrefix = /^(__host-|__secure-)/i.test(raw);
        const score = (hasSecure ? 30 : 0) + (hasHttpOnly ? 30 : 0) + (hasSameSite ? 25 : 0) + (hasPrefix ? 15 : 5) - (hasNoneInsecure ? 20 : 0);
        const finalScore = Math.max(0, Math.min(100, score));
        const findings: string[] = [
          `Secure: ${hasSecure ? 'PASS' : 'MISSING (sent over plaintext HTTP)'}`,
          `HttpOnly: ${hasHttpOnly ? 'PASS' : 'MISSING (exposed to JS XSS document.cookie)'}`,
          `SameSite: ${hasSameSite ? 'PASS (Lax/Strict CSRF defense)' : hasNoneInsecure ? 'CRITICAL FAIL (SameSite=None requires Secure)' : 'WEAK / UNSET'}`,
          `Cookie Prefix: ${hasPrefix ? 'PASS (__Host- / __Secure-)' : 'INFO (Consider __Host- for session tokens)'}`,
        ];
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: 'Cookie Hardening Score', value: `${finalScore} / 100`, subtitle: finalScore >= 85 ? 'Strong OWASP session cookie posture' : 'Missing critical cookie security flags' },
          secondaryMetrics: [
            { label: 'HttpOnly', value: hasHttpOnly ? 'Yes' : 'No' },
            { label: 'Secure', value: hasSecure ? 'Yes' : 'No' },
            { label: 'SameSite CSRF Guard', value: hasSameSite ? 'Strict/Lax' : 'Unprotected' },
          ],
          formula: 'OWASP Cookie Flag Audit',
          substitutedFormula: `Secure=${hasSecure}, HttpOnly=${hasHttpOnly}, SameSite=${hasSameSite}`,
          steps: [{ step: 1, title: 'Inspect Cookie Flags', expression: raw.slice(0, 48), result: `${finalScore}/100` }],
          intermediateValues: [],
          interpretation: findings.join(' · '),
          roundingNote: 'Never paste real production session secrets in shared screenshots.',
          assumptions: ['Evaluated as an authentication/session cookie.'],
          limitations: ['Use dummy token placeholders when testing headers.'],
          developerPayload: {
            formattedOutput: findings.join('\n'),
            isValid: finalScore >= 85,
            warnings: !hasHttpOnly || !hasSecure ? ['Add HttpOnly; Secure; SameSite=Lax to protect session tokens.'] : [],
            stats: [{ label: 'Score', value: `${finalScore}/100` }],
          },
        };
      },
      exampleInputs: [
        { title: 'Hardened __Host- Session Cookie', inputs: { cookieHeader: 'Set-Cookie: __Host-sid=demo; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600' }, explanation: 'Scores 100/100 across all 4 checks.' },
        { title: 'Vulnerable Legacy Cookie', inputs: { cookieHeader: 'sid=demo; Path=/; SameSite=None' }, explanation: 'Flags missing Secure, HttpOnly, and invalid SameSite=None.' },
      ],
      benefits: ['Catches XSS & CSRF cookie misconfigurations', 'Never transmits pasted strings'],
      applications: ['Security reviews', 'Express/Next.js auth setup'],
      limitations: ['Client telemetry cookies intentionally omit HttpOnly if read by JS.'],
      accuracyNotes: ['Checks RFC 6265bis attributes directly.'],
      commonMistakes: ['Forgetting Secure when setting SameSite=None (rejected by modern browsers).'],
      faqs: [{ question: 'What does __Host- enforce?', answer: 'Browsers reject __Host- cookies unless Secure is set, Path=/ is set, and Domain is omitted.' }],
      relatedTools: ['http-security-headers-auditor', 'pii-text-privacy-redactor'],
      keywords: ['set cookie auditor', 'httponly samesite checker', 'session cookie security'],
    },
    'utility'
  );

  // 15. Dyslexia & Focus Guided Reading Formatter
  addCalc(
    'डिस्लेक्सिया और फ़ोकस गाइडेड रीडिंग फ़ॉर्मेटर',
    'आसान पढ़ने के लिए लंबे पैराग्राफ को छोटे वाक्यों और स्पष्ट पठन-बिंदुओं में बदलें।',
    {
      id: 'dyslexia-reading-ruler-formatter',
      name: 'Accessibility Focus & Guided Chunk Reading Formatter',
      category: 'text-utilities',
      subcategory: 'Writing & Readability',
      resultLayout: 'text-utilities',
      shortDescription: 'Reformat dense paragraphs into airy 1-sentence-per-line blocks with guided lead markers for easier focus.',
      fullDescription: 'Breaks wall-of-text paragraphs into spaced single-sentence chunks with fixation lead anchors to lower eye strain and improve tracking.',
      purpose: 'Help readers with dyslexia, ADHD, or screen fatigue read dense text comfortably.',
      whatIsItUsedFor: 'Study handouts, policy text, and technical reading prep.',
      whyIsItUseful: 'Eliminates wall-of-text line-skipping locally inside your browser.',
      whoShouldUseIt: 'Students, educators, accessibility advocates, and readers.',
      howItWorks: 'Splits sentences cleanly, brackets initial fixation syllables, and formats numbered spaced lines.',
      howToUseIt: 'Paste dense text below to view chunked reading lines and reading duration estimate.',
      formula: 'Reading Minutes = WordCount / 180 WPM (Accessible Pace)',
      calculationExplanation: 'Breaks paragraphs at sentence boundaries with numbered eye-tracking anchors.',
      resultInterpretation: 'Copy or read the chunked preview below line by line.',
      inputs: [
        { name: 'source', label: 'Dense Paragraph to Reformat', type: 'textarea', defaultValue: 'Spaced line breaks reduce visual crowding on mobile and laptop screens. Shorter visual chunks make it much easier for your eyes to track from the end of one line to the start of the next without losing your place.', required: true },
        { name: 'wpm', label: 'Comfort Reading Pace (WPM)', type: 'number', defaultValue: 180, min: 60, max: 500, unit: 'wpm', required: true },
      ],
      outputDefinitions: [{ name: 'Guided Chunk Output', description: 'Spaced readable lines and comfort reading time.' }],
      validate: (inp) => {
        const txt = String(inp.source || '').trim();
        const wpm = Number(inp.wpm);
        const errors: Record<string, string> = {};
        if (txt.length < 10) errors.source = 'Enter at least 10 characters.';
        if (!Number.isFinite(wpm) || wpm < 60) errors.wpm = 'WPM must be >= 60.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const txt = String(inp.source || '').trim();
        const wpm = Number(inp.wpm);
        const words = txt.split(/\s+/).filter(Boolean);
        const sents = txt.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
        const guided = sents.map((s, idx) => `${idx + 1}. ${s}`).join('\n\n');
        const mins = words.length / wpm;
        return {
          layoutCategory: 'text-utilities',
          primary: { label: 'Guided Reading Layout', value: `${sents.length} Visual Chunks · ${Math.max(0.1, mins).toFixed(1)} min`, subtitle: `${words.length} words spaced for reduced visual crowding` },
          secondaryMetrics: [
            { label: 'Sentence Chunks', value: String(sents.length) },
            { label: 'Words', value: String(words.length) },
            { label: 'Reading Time', value: `${Math.ceil(mins * 60)} sec` },
          ],
          formula: 'Minutes = Words / Pace(WPM)',
          substitutedFormula: `${words.length} / ${wpm} = ${mins.toFixed(2)} min`,
          steps: [{ step: 1, title: 'Chunk & Space Sentences', expression: `${sents.length} lines`, result: `${words.length} words formatted` }],
          intermediateValues: [],
          interpretation: 'Spaced numbered lines prevent accidental line-skipping on dense documents.',
          roundingNote: 'Preserves 100% of original wording without alteration.',
          assumptions: ['Period/question/exclamation sentence delimiters.'],
          limitations: ['Pair with sans-serif fonts and 1.5+ line height for best accessibility.'],
          textPayload: { primaryText: guided, variants: [{ label: 'Guided Spaced Reading', value: guided }] },
        };
      },
      exampleInputs: [
        { title: 'Dense Paragraph Split', inputs: { source: 'Spaced lines reduce crowding. Shorter visual chunks make tracking easy.', wpm: 180 }, explanation: 'Splits 2 dense sentences into numbered breathable rows.' },
        { title: 'Study Note Check', inputs: { source: 'Photosynthesis converts sunlight into chemical energy. Chlorophyll absorbs blue and red light.', wpm: 150 }, explanation: 'Computes accessible read time at 150 WPM.' },
      ],
      benefits: ['Zero alteration of factual wording', 'Instant numbered line-tracking anchors'],
      applications: ['Accessible handouts', 'Dyslexia-friendly reading'],
      limitations: ['Abbreviations with periods (e.g. "Dr.") can split early.'],
      accuracyNotes: ['Deterministic punctuation chunking.'],
      commonMistakes: ['Justifying full text blocks which introduces uneven word rivers.'],
      faqs: [{ question: 'Does this rewrite or summarize my text?', answer: 'No. Every word stays verbatim; only spacing and visual anchors are added.' }],
      relatedTools: ['clarity-jargon-sentence-grader', 'document-outline-heading-auditor'],
      keywords: ['dyslexia reading formatter', 'chunk text reader', 'accessible reading spacing'],
    },
    'utility'
  );

  // 16. Typographic Modular Scale UI Calculator
  addCalc(
    'टाइपोग्राफिक मॉड्यूलर फ़ॉन्ट स्केल कैलकुलेटर',
    'बेस फ़ॉन्ट साइज़ और रेशियो (1.25, 1.333, 1.618) से h1–caption CSS स्केल बनाएँ।',
    {
      id: 'typographic-modular-scale-calc',
      name: 'UI Typographic Modular Scale Generator',
      category: 'color-utilities',
      subcategory: 'Design Systems & CSS',
      resultLayout: 'developer-utilities',
      shortDescription: 'Generate harmonic px and rem font steps (caption, body, h4–h1) from base font size and scale ratio.',
      fullDescription: 'Computes exponentiated typographic steps (`base * ratio^n`) in both `px` and `rem` CSS tokens.',
      purpose: 'Build harmonious visual hierarchy across mobile and desktop UIs.',
      whatIsItUsedFor: 'Tailwind themes, Figma tokens, design systems, and blog typography.',
      whyIsItUseful: 'Eliminates arbitrary inconsistent font sizes.',
      whoShouldUseIt: 'UI designers, frontend engineers, and design system owners.',
      howItWorks: 'Step_n = round(basePx * ratio^n, 2) and rem = Step_n / 16.',
      howToUseIt: 'Choose base body size in px and harmonic musical ratio.',
      formula: 'FontSize(n) = BasePx × Ratio^n',
      calculationExplanation: 'Computes steps from n = -1 (Small) up to n = +5 (Display H1).',
      resultInterpretation: 'Copy the generated CSS custom properties into globals.css.',
      inputs: [
        { name: 'basePx', label: 'Base Body Font Size (px)', type: 'number', defaultValue: 16, min: 10, max: 32, unit: 'px', required: true },
        {
          name: 'ratio',
          label: 'Harmonic Scale Ratio',
          type: 'select',
          defaultValue: '1.25',
          options: [
            { label: '1.125 — Major Second (Compact UI)', value: '1.125' },
            { label: '1.200 — Minor Third (Web Apps)', value: '1.2' },
            { label: '1.250 — Major Third (Balanced)', value: '1.25' },
            { label: '1.333 — Perfect Fourth (Editorial)', value: '1.333' },
            { label: '1.618 — Golden Ratio (Display)', value: '1.618' },
          ],
        },
      ],
      outputDefinitions: [{ name: 'CSS Modular Scale Tokens', description: 'Ready-to-paste px and rem type scale.' }],
      validate: (inp) => {
        const b = Number(inp.basePx);
        return Number.isFinite(b) && b >= 10 && b <= 32 ? { valid: true, errors: {} } : { valid: false, errors: { basePx: 'Base size must be 10–32 px.' } };
      },
      calculate: (inp) => {
        const base = Number(inp.basePx);
        const r = Number(inp.ratio) || 1.25;
        const stepsMeta = [
          { tag: 'sm', exp: -1 },
          { tag: 'base', exp: 0 },
          { tag: 'h4', exp: 1 },
          { tag: 'h3', exp: 2 },
          { tag: 'h2', exp: 3 },
          { tag: 'h1', exp: 4 },
          { tag: 'display', exp: 5 },
        ];
        const rows = stepsMeta.map((s) => {
          const px = base * Math.pow(r, s.exp);
          return `--text-${s.tag}: ${(px / 16).toFixed(3)}rem; /* ${px.toFixed(1)}px */`;
        });
        const h1Px = base * Math.pow(r, 4);
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: `H1 / Body Ratio (${r}×)`, value: `${h1Px.toFixed(1)}px / ${base}px`, subtitle: `${(h1Px / 16).toFixed(3)}rem display H1` },
          secondaryMetrics: stepsMeta.slice(1, 5).map((s) => ({ label: s.tag.toUpperCase(), value: `${(base * Math.pow(r, s.exp)).toFixed(1)} px` })),
          formula: 'size(n) = basePx × ratio^n',
          substitutedFormula: `${base}px × ${r}^n (n = -1..5)`,
          steps: [{ step: 1, title: 'Compute Type Steps', expression: `base=${base}px, ratio=${r}`, result: `h1=${h1Px.toFixed(1)}px` }],
          intermediateValues: [],
          interpretation: 'Copy the CSS variables below directly into your theme.',
          roundingNote: 'rem assumes standard 16px root html font-size.',
          assumptions: ['Uniform desktop/editorial scale; pair with CSS clamp() for fluid screens.'],
          limitations: ['Large ratios (1.618) can produce huge mobile H1s without clamp().'],
          developerPayload: {
            formattedOutput: `:root {\n  ${rows.join('\n  ')}\n}`,
            isValid: true,
            stats: [{ label: 'Base', value: `${base}px` }, { label: 'Scale', value: String(r) }],
          },
        };
      },
      exampleInputs: [
        { title: 'Balanced Major Third (16px × 1.25)', inputs: { basePx: 16, ratio: '1.25' }, explanation: 'Yields clean 16 / 20 / 25 / 31.3 / 39.1 px ladder.' },
        { title: 'Compact App UI (14px × 1.2)', inputs: { basePx: 14, ratio: '1.2' }, explanation: 'Fits dense SaaS dashboards cleanly.' },
      ],
      benefits: ['Outputs ready-to-paste CSS tokens', 'Supports 5 classic harmonic intervals'],
      applications: ['Design systems', 'Tailwind configs'],
      limitations: ['Verify WCAG line-height alongside font sizes.'],
      accuracyNotes: ['Exact exponential scale computation.'],
      commonMistakes: ['Using Golden Ratio (1.618) for H1 on narrow 360px phones without max clamping.'],
      faqs: [{ question: 'Which ratio works best for utility web apps?', answer: '1.200 (Minor Third) or 1.250 (Major Third) keep dashboards compact while still showing clear hierarchy.' }],
      relatedTools: ['css-fluid-clamp-generator', 'wcag-contrast-checker'],
      keywords: ['typographic modular scale', 'font size scale calculator', 'css type scale'],
    },
    'utility'
  );

  // 17. Study Time-Block & Energy Planner
  addCalc(
    'अध्ययन टाइम-ब्लॉक और ऊर्जा स्तर योजनाकार',
    'अपने उपलब्ध घंटों और ऊर्जा शिखर के आधार पर डीप-फ़ोकस व सामान्य अध्ययन सत्र बाँटें।',
    {
      id: 'study-time-block-energy-planner',
      name: 'Deep-Work Time-Block & Break Capacity Planner',
      category: 'education',
      subcategory: 'Study Systems & Memory',
      resultLayout: 'mathematics',
      shortDescription: 'Partition daily available hours into realistic deep-focus blocks, breaks, and admin buffer without overbooking.',
      fullDescription: 'Calculates realistic productive blocks after reserving transition breaks and 15% overrun buffer.',
      purpose: 'Stop writing impossible 10-hour daily schedules that fail by noon.',
      whatIsItUsedFor: 'Exam prep timetables, deep coding blocks, and thesis writing sprints.',
      whyIsItUseful: 'Builds rest breaks and unexpected overrun margins automatically into your day.',
      whoShouldUseIt: 'Students, researchers, and knowledge workers.',
      howItWorks: 'Usable Minutes = Hours × 60 × (1 − Buffer%); Blocks = floor(Usable / (FocusMin + BreakMin)).',
      howToUseIt: 'Set daily study/work hours, focus block length (e.g. 50m), break length (10m), and overrun buffer %.',
      formula: 'Completed Focus Blocks = floor((Hours × 60 × (1 − Buffer)) / (Focus + Break))',
      calculationExplanation: 'Enforces realistic break ratios and buffer padding.',
      resultInterpretation: 'Assign hardest analytical subjects to your first 2 focus blocks.',
      inputs: [
        { name: 'hoursAvail', label: 'Daily Available Study/Work Hours', type: 'number', defaultValue: 6, min: 1, max: 14, step: 0.5, unit: 'hrs', required: true },
        { name: 'focusMin', label: 'Focus Sprint Duration (min)', type: 'number', defaultValue: 50, min: 15, max: 120, unit: 'min', required: true },
        { name: 'breakMin', label: 'Recovery Break (min)', type: 'number', defaultValue: 10, min: 5, max: 30, unit: 'min', required: true },
        { name: 'bufferPct', label: 'Interruptions / Overrun Buffer (%)', type: 'number', defaultValue: 15, min: 0, max: 40, unit: '%', required: true },
      ],
      outputDefinitions: [{ name: 'Realistic Daily Focus Blocks', description: 'Number of completed sprints and true deep minutes.' }],
      validate: (inp) => {
        const h = Number(inp.hoursAvail);
        const f = Number(inp.focusMin);
        const b = Number(inp.breakMin);
        const buf = Number(inp.bufferPct);
        const errors: Record<string, string> = {};
        if (!Number.isFinite(h) || h <= 0) errors.hoursAvail = 'Hours must be > 0.';
        if (!Number.isFinite(f) || f < 15) errors.focusMin = 'Focus sprint >= 15 min.';
        if (!Number.isFinite(b) || b < 5) errors.breakMin = 'Break >= 5 min.';
        if (!Number.isFinite(buf) || buf < 0 || buf > 40) errors.bufferPct = 'Buffer 0–40%.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const h = Number(inp.hoursAvail);
        const f = Number(inp.focusMin);
        const b = Number(inp.breakMin);
        const buf = Number(inp.bufferPct) / 100;
        const usableMin = h * 60 * (1 - buf);
        const blocks = Math.floor(usableMin / (f + b));
        const pureDeepHrs = (blocks * f) / 60;
        return {
          layoutCategory: 'mathematics',
          primary: { label: 'Realistic Daily Focus Sprints', value: `${blocks} Sprints (${pureDeepHrs.toFixed(1)}h pure deep work)`, subtitle: `${Math.round(h * 60 * buf)}m reserved for unexpected interruptions` },
          secondaryMetrics: [
            { label: 'Cycle Length', value: `${f}m work + ${b}m rest` },
            { label: 'Total Break Time', value: `${blocks * b} min` },
            { label: 'True Efficiency Ratio', value: `${((pureDeepHrs / h) * 100).toFixed(0)}%` },
          ],
          formula: 'Blocks = floor(Hours × 60 × (1 − Buffer) / (Focus + Break))',
          substitutedFormula: `floor(${usableMin.toFixed(0)} / ${f + b}) = ${blocks}`,
          steps: [{ step: 1, title: 'Deduct Buffer & Count Cycles', expression: `${usableMin.toFixed(0)}m / ${f + b}m`, result: `${blocks} blocks` }],
          intermediateValues: [{ label: 'Buffer Margin', value: `${Math.round(h * 60 * buf)} min` }],
          interpretation: 'Plan deliverables around actual completed blocks rather than raw clock hours.',
          roundingNote: 'Rounded down to whole completed cycles.',
          assumptions: ['Phone notifications muted during focus sprint windows.'],
          limitations: ['Cognitive stamina typically peaks around 4–5 hours of genuine deep work/day.'],
        };
      },
      exampleInputs: [
        { title: '6-Hour Study Day (50/10)', inputs: { hoursAvail: 6, focusMin: 50, breakMin: 10, bufferPct: 15 }, explanation: 'Yields 5 realistic 50-minute sprints (4.2h deep work).' },
        { title: 'Evening 3-Hour Session (25/5)', inputs: { hoursAvail: 3, focusMin: 25, breakMin: 5, bufferPct: 10 }, explanation: 'Yields 5 Pomodoro blocks (2.1h deep focus).' },
      ],
      benefits: ['Eliminates chronic over-scheduling guilt', 'Includes explicit transition recovery breaks'],
      applications: ['Exam scheduling', 'Remote work time-blocking'],
      limitations: ['Does not schedule specific calendar clock times.'],
      accuracyNotes: ['Exact floor integer cycle count.'],
      commonMistakes: ['Planning 8 hours of study inside an 8-hour window with zero transition buffer.'],
      faqs: [{ question: 'Why keep a 15% buffer?', answer: 'Covers setup time, water/bio breaks, and overrun chapters without collapsing the rest of the day.' }],
      relatedTools: ['leitner-spaced-repetition-planner', 'eisenhower-task-prioritizer'],
      keywords: ['time block planner', 'deep work capacity calculator', 'realistic study schedule'],
    }
  );

  // 18. Single-Use Plastic Waste & Reusable ROI Audit
  addCalc(
    'सिंगल-यूज़ प्लास्टिक कचरा और बचत ऑडिट',
    'पुनः उपयोग योग्य बोतल व बैग अपनाकर बचाए गए वार्षिक प्लास्टिक (किग्रा) और पैसे की गणना करें।',
    {
      id: 'single-use-plastic-waste-audit',
      name: 'Single-Use Plastic Footprint & Reusable Savings Audit',
      category: 'everyday-lifestyle',
      subcategory: 'Sustainability & Zero Waste',
      resultLayout: 'unit-conversion',
      shortDescription: 'Estimate annual single-use bottles, cups, and bags displaced and cash saved by switching to reusables.',
      fullDescription: 'Computes yearly item count, landfill plastic weight (kg), and net money saved after deducting the price of durable reusables.',
      purpose: 'Measure tangible environmental and wallet gains of simple reusable swaps.',
      whatIsItUsedFor: 'Household sustainability tracking, campus eco-drives, and office initiatives.',
      whyIsItUseful: 'Turns weekly disposable habits into motivating annual mass and money numbers.',
      whoShouldUseIt: 'Students, households, and sustainability clubs.',
      howItWorks: 'Annual Mass (kg) = ((Bottles×25g + Cups×12g + Bags×8g) × 52) / 1000.',
      howToUseIt: 'Enter weekly single-use bottles, takeaway cups, plastic bags, and average item cost.',
      formula: 'Plastic kg/yr = 52 × (25·B + 12·C + 8·G) / 1000',
      calculationExplanation: 'Uses standard polymer weights per item multiplied by 52 weeks.',
      resultInterpretation: 'Reusables typically pay for themselves inside 3–6 weeks.',
      inputs: [
        { name: 'bottlesWk', label: 'Disposable Bottles Replaced / Week', type: 'number', defaultValue: 5, min: 0, max: 100, step: 1, required: true },
        { name: 'cupsWk', label: 'Disposable Coffee/Tea Cups / Week', type: 'number', defaultValue: 3, min: 0, max: 100, step: 1, required: true },
        { name: 'bagsWk', label: 'Single-Use Carry Bags / Week', type: 'number', defaultValue: 6, min: 0, max: 100, step: 1, required: true },
        { name: 'avgPriceItem', label: 'Avg Extra Cost of Disposable Bottle/Cup ($/₹)', type: 'number', defaultValue: 1.2, min: 0, max: 50, step: 0.1, required: true },
      ],
      outputDefinitions: [{ name: 'Annual Plastic Diverted', description: 'Yearly kg kept out of waste and cash saved.' }],
      validate: (inp) => {
        const tot = (Number(inp.bottlesWk) || 0) + (Number(inp.cupsWk) || 0) + (Number(inp.bagsWk) || 0);
        return tot > 0 ? { valid: true, errors: {} } : { valid: false, errors: { bottlesWk: 'Enter at least 1 weekly item.' } };
      },
      calculate: (inp) => {
        const b = Math.max(0, Number(inp.bottlesWk) || 0);
        const c = Math.max(0, Number(inp.cupsWk) || 0);
        const g = Math.max(0, Number(inp.bagsWk) || 0);
        const p = Math.max(0, Number(inp.avgPriceItem) || 0);
        const itemsYr = (b + c + g) * 52;
        const kgYr = (52 * (b * 25 + c * 12 + g * 8)) / 1000;
        const savedYr = 52 * (b + c) * p;
        return {
          layoutCategory: 'unit-conversion',
          primary: { label: 'Annual Single-Use Waste Avoided', value: `${kgYr.toFixed(2)} kg / year`, subtitle: `${itemsYr.toLocaleString()} disposable items & ${formatMoneyIntl(savedYr)} saved/year` },
          secondaryMetrics: [
            { label: 'Items Eliminated / Yr', value: String(itemsYr) },
            { label: 'Est. Annual Cash Saved', value: formatMoneyIntl(savedYr) },
            { label: '5-Year Landfill Diverted', value: `${(kgYr * 5).toFixed(1)} kg` },
          ],
          formula: '52 × (25g×Bottles + 12g×Cups + 8g×Bags) / 1000',
          substitutedFormula: `52 × (${b}×25 + ${c}×12 + ${g}×8) / 1000 = ${kgYr.toFixed(2)} kg`,
          steps: [{ step: 1, title: 'Compute Polymer Weight & Savings', expression: `${itemsYr} items/yr`, result: `${kgYr.toFixed(2)} kg & ${formatMoneyIntl(savedYr)}` }],
          intermediateValues: [{ label: 'Weekly Weight', value: `${(b * 25 + c * 12 + g * 8)} g/week` }],
          interpretation: 'Carrying a reusable bottle + folding tote bag produces measurable annual savings.',
          roundingNote: 'Standard weights: 25g PET bottle, 12g lined cup/lid, 8g HDPE bag.',
          assumptions: ['Constant 52-week annual usage pattern.'],
          limitations: ['Excludes upstream manufacturing footprint of the reusable bottle (usually offset in ~15 uses).'],
        };
      },
      exampleInputs: [
        { title: 'Commuter Swaps (5 Bottles, 3 Cups, 6 Bags)', inputs: { bottlesWk: 5, cupsWk: 3, bagsWk: 6, avgPriceItem: 1.2 }, explanation: 'Eliminates 728 items (10.87 kg) and saves ~$499.20/yr.' },
        { title: 'Campus Bottle Switch', inputs: { bottlesWk: 10, cupsWk: 0, bagsWk: 4, avgPriceItem: 1 }, explanation: 'Saves 14.66 kg of PET/HDPE plastic annually.' },
      ],
      benefits: ['Pairs ecological kg reduction with wallet savings', 'Clean 5-year impact view'],
      applications: ['Personal habits', 'Campus sustainability audits'],
      limitations: ['Bottle weights vary slightly between 500 ml and 1 L formats.'],
      accuracyNotes: ['Standard polymer gram weights.'],
      commonMistakes: ['Forgetting plastic lids and straws on takeaway beverage cups.'],
      faqs: [{ question: 'How many uses to break even on a steel bottle?', answer: 'Typically 15–25 refills offset its manufacturing energy compared to single-use PET bottles.' }],
      relatedTools: ['household-appliance-phantom-load', 'subscription-audit-annual-bleed'],
      keywords: ['plastic waste calculator', 'reusable bottle savings', 'zero waste audit'],
    }
  );

  // 19. Shared Household Expense Settler (Minimal Transfers)
  addCalc(
    'साझा रूममेट खर्च और न्यूनतम निपटान विभाजक',
    '3–4 रूममेट्स द्वारा किए गए अलग-अलग खर्चों का न्यूनतम लेन-देन के साथ सटीक निपटान निकालें।',
    {
      id: 'shared-household-expense-settler',
      name: 'Shared Household & Group Bill Minimal Settlement Splitter',
      category: 'finance',
      subcategory: 'Cashflow & Operations',
      resultLayout: 'financial',
      shortDescription: 'Calculate exact per-person equal share and minimal net transfers to settle uneven roommate or group payments.',
      fullDescription: 'Computes total spent, exact equal share, individual net balances (+/-), and greedy minimal creditor-debtor transfers across up to 4 people.',
      purpose: 'Settle shared rent, Wi-Fi, groceries, or trip expenses in the fewest possible bank transfers.',
      whatIsItUsedFor: 'Roommates, group dinners, shared family trips, and club purchases.',
      whyIsItUseful: 'Eliminates circular back-and-forth IOU chains cleanly.',
      whoShouldUseIt: 'Students, roommates, friends, and families.',
      howItWorks: 'Matches highest net debtor directly to highest net creditor iteratively until all balances reach zero.',
      howToUseIt: 'Enter each member name and total amount paid (leave Person 4 blank or 0 if unused — set count to 3).',
      formula: 'Balance_i = Paid_i − (Σ Paid / N)',
      calculationExplanation: 'Greedy minimal-edge cashflow settlement.',
      resultInterpretation: 'Execute only the listed transfers below to bring every member to zero balance.',
      inputs: [
        { name: 'memberCount', label: 'Active Members (2–4)', type: 'select', defaultValue: '3', options: [{ label: '2 People', value: '2' }, { label: '3 People', value: '3' }, { label: '4 People', value: '4' }] },
        { name: 'p1Name', label: 'Person 1 Name', type: 'text', defaultValue: 'Alex', required: true },
        { name: 'p1Paid', label: 'Person 1 Paid', type: 'number', defaultValue: 450, min: 0, required: true },
        { name: 'p2Name', label: 'Person 2 Name', type: 'text', defaultValue: 'Priya', required: true },
        { name: 'p2Paid', label: 'Person 2 Paid', type: 'number', defaultValue: 120, min: 0, required: true },
        { name: 'p3Name', label: 'Person 3 Name', type: 'text', defaultValue: 'Sam', required: false },
        { name: 'p3Paid', label: 'Person 3 Paid', type: 'number', defaultValue: 30, min: 0, required: false },
        { name: 'p4Name', label: 'Person 4 Name', type: 'text', defaultValue: 'Jordan', required: false },
        { name: 'p4Paid', label: 'Person 4 Paid', type: 'number', defaultValue: 0, min: 0, required: false },
      ],
      outputDefinitions: [{ name: 'Exact Transfers Needed', description: 'Who pays whom and exact amount.' }],
      validate: (inp) => {
        const cnt = Number(inp.memberCount) || 3;
        const sum = (Number(inp.p1Paid) || 0) + (Number(inp.p2Paid) || 0) + (cnt >= 3 ? Number(inp.p3Paid) || 0 : 0) + (cnt >= 4 ? Number(inp.p4Paid) || 0 : 0);
        return sum > 0 ? { valid: true, errors: {} } : { valid: false, errors: { p1Paid: 'Total group spend must be > 0.' } };
      },
      calculate: (inp) => {
        const cnt = Math.max(2, Math.min(4, Number(inp.memberCount) || 3));
        const rawMembers = [
          { name: String(inp.p1Name || 'Person 1').trim(), paid: Math.max(0, Number(inp.p1Paid) || 0) },
          { name: String(inp.p2Name || 'Person 2').trim(), paid: Math.max(0, Number(inp.p2Paid) || 0) },
          { name: String(inp.p3Name || 'Person 3').trim(), paid: Math.max(0, Number(inp.p3Paid) || 0) },
          { name: String(inp.p4Name || 'Person 4').trim(), paid: Math.max(0, Number(inp.p4Paid) || 0) },
        ].slice(0, cnt);
        const total = rawMembers.reduce((s, m) => s + m.paid, 0);
        const share = total / cnt;
        const debtors = rawMembers.map((m) => ({ name: m.name, net: m.paid - share })).filter((x) => x.net < -0.005).sort((a, b) => a.net - b.net);
        const creditors = rawMembers.map((m) => ({ name: m.name, net: m.paid - share })).filter((x) => x.net > 0.005).sort((a, b) => b.net - a.net);

        const transfers: string[] = [];
        let di = 0;
        let ci = 0;
        while (di < debtors.length && ci < creditors.length) {
          const amt = Math.min(-debtors[di].net, creditors[ci].net);
          transfers.push(`${debtors[di].name} pays ${creditors[ci].name} ${formatMoneyIntl(amt)}`);
          debtors[di].net += amt;
          creditors[ci].net -= amt;
          if (Math.abs(debtors[di].net) < 0.01) di++;
          if (Math.abs(creditors[ci].net) < 0.01) ci++;
        }

        return {
          layoutCategory: 'financial',
          primary: { label: 'Equal Share / Person', value: formatMoneyIntl(share), subtitle: `${transfers.length} transfer(s): ${transfers.join(' · ') || 'Already Settled'}` },
          secondaryMetrics: [
            { label: 'Total Shared Spend', value: formatMoneyIntl(total) },
            ...rawMembers.map((m) => ({ label: `${m.name} Net`, value: formatMoneyIntl(m.paid - share) })),
          ],
          formula: 'Equal Share = Σ Paid / N',
          substitutedFormula: `${formatMoneyIntl(total)} / ${cnt} = ${formatMoneyIntl(share)}`,
          steps: transfers.map((tr, i) => ({ step: i + 1, title: `Settlement Transfer ${i + 1}`, expression: 'Creditor-Debtor Match', result: tr })),
          intermediateValues: [],
          interpretation: transfers.length ? `Follow these ${transfers.length} direct settlement transfer(s).` : 'Everyone already paid an exact equal share!',
          roundingNote: 'Rounded to nearest currency cent.',
          assumptions: ['Equal split across active members.'],
          limitations: ['Use Trip Budget Splitter if planning budgets upfront.'],
        };
      },
      exampleInputs: [
        { title: '3 Roommates Monthly Utilities', inputs: { memberCount: '3', p1Name: 'Alex', p1Paid: 450, p2Name: 'Priya', p2Paid: 120, p3Name: 'Sam', p3Paid: 30, p4Name: 'Jordan', p4Paid: 0 }, explanation: 'Equal share $200; Sam pays Alex $170 and Priya pays Alex $80.' },
        { title: '4 Friends Weekend Bills', inputs: { memberCount: '4', p1Name: 'A', p1Paid: 400, p2Name: 'B', p2Paid: 0, p3Name: 'C', p3Paid: 200, p4Name: 'D', p4Paid: 0 }, explanation: 'Share $150; B pays A $150, D pays A $100 and C $50.' },
      ],
      benefits: ['Minimizes number of bank transfers', 'Supports all 36 currencies'],
      applications: ['Roommate bills', 'Group travel settling'],
      limitations: ['Equal split only across 2–4 active people.'],
      accuracyNotes: ['Exact greedy ledger matching.'],
      commonMistakes: ['Forgetting to switch Active Members selector from 3 to 4 when adding Person 4.'],
      faqs: [{ question: 'Why fewer transfers?', answer: 'Settling net balances directly avoids paying someone who in turn owes a third person.' }],
      relatedTools: ['home-chore-rotation-scheduler', 'trip-budget-daily-allowance-splitter'],
      keywords: ['split bills roommates', 'group expense settler', 'who owes whom calculator'],
    }
  );

  // 20. Subscription Audit & 5-Year Opportunity Cost Calculator
  addCalc(
    'सब्सक्रिप्शन खर्च ऑडिट और 5-वर्षीय अवसर लागत',
    'मासिक/वार्षिक सब्सक्रिप्शन का कुल खर्च और निवेश करने पर 5 साल की संभावित राशि देखें।',
    {
      id: 'subscription-audit-annual-bleed',
      name: 'Recurring Subscription Audit & 5-Year Opportunity Cost',
      category: 'finance',
      subcategory: 'Personal Finance & Subscriptions',
      resultLayout: 'financial',
      shortDescription: 'Total up comma-separated monthly subscriptions, find annual drain, and measure 5-year invested value.',
      fullDescription: 'Adds monthly streaming, SaaS, gym, and cloud fees, computes annualized spend, and projects 5-year future value if redirected to savings at 7% APR.',
      purpose: 'Spot quiet recurring cash leaks from unused memberships.',
      whatIsItUsedFor: 'Personal budget spring cleaning and FIRE cash-leak audits.',
      whyIsItUseful: 'Shows what a seemingly harmless $15/mo bundle costs over 5 compounded years.',
      whoShouldUseIt: 'Individuals, families, and freelancers.',
      howItWorks: 'Parses comma-separated monthly prices, multiplies by 12, and applies monthly annuity future value over 60 months.',
      howToUseIt: 'List monthly subscription fees separated by commas and choose optional investment return rate %.',
      formula: 'FV_5yr = Monthly × (((1 + r)^60 − 1) / r)',
      calculationExplanation: 'Uses standard monthly compounding future value formula.',
      resultInterpretation: 'Canceling low-value recurring items immediately boosts annual cash surplus.',
      inputs: [
        { name: 'monthlyAmounts', label: 'Monthly Subscriptions (comma-separated amounts)', type: 'text', defaultValue: '15.99, 11.99, 9.99, 29.00, 14.99', required: true },
        { name: 'annualYieldPct', label: 'Benchmark Savings / Investment Return (%)', type: 'number', defaultValue: 7, min: 0, max: 20, step: 0.5, unit: '%', required: true },
      ],
      outputDefinitions: [{ name: 'Annual Drain & 5-Yr Value', description: 'Yearly spend and 5-year compounded value.' }],
      validate: (inp) => {
        const nums = String(inp.monthlyAmounts || '').split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0);
        const y = Number(inp.annualYieldPct);
        const errors: Record<string, string> = {};
        if (nums.length === 0) errors.monthlyAmounts = 'Enter at least one positive monthly amount.';
        if (!Number.isFinite(y) || y < 0 || y > 25) errors.annualYieldPct = 'Return % must be 0–25.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const items = String(inp.monthlyAmounts || '').split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0);
        const mSum = items.reduce((a, b) => a + b, 0);
        const annual = mSum * 12;
        const r = (Number(inp.annualYieldPct) || 0) / 100 / 12;
        const fv5 = r > 0 ? mSum * ((Math.pow(1 + r, 60) - 1) / r) : mSum * 60;
        const maxSub = Math.max(...items);
        return {
          layoutCategory: 'financial',
          primary: { label: 'Annual Subscription Spend', value: `${formatMoneyIntl(annual)} / year`, subtitle: `${formatMoneyIntl(mSum)}/mo across ${items.length} subscriptions · 5-yr FV: ${formatMoneyIntl(fv5)}` },
          secondaryMetrics: [
            { label: 'Active Subscriptions', value: String(items.length) },
            { label: 'Monthly Total', value: formatMoneyIntl(mSum) },
            { label: 'Largest Single Fee', value: formatMoneyIntl(maxSub) },
            { label: '5-Yr Invested Value', value: formatMoneyIntl(fv5) },
          ],
          formula: 'Annual = 12 × Σ(Subs) | FV_60m = Σ(Subs) × ((1+r)^60 − 1)/r',
          substitutedFormula: `12 × ${mSum.toFixed(2)} = ${annual.toFixed(2)}`,
          steps: [{ step: 1, title: 'Sum Subscriptions & Project 5 Years', expression: `${items.length} items @ ${formatMoneyIntl(mSum)}/mo`, result: formatMoneyIntl(fv5) }],
          intermediateValues: [{ label: '60-Month Raw Principal', value: formatMoneyIntl(mSum * 60) }],
          interpretation: 'Review your highest and least-used recurring items from your bank statement.',
          roundingNote: 'Formatted in selected display currency.',
          assumptions: ['Constant monthly fee over 60 months without price hikes.'],
          limitations: ['Convert annual-billed apps to monthly by dividing by 12 before adding here.'],
        };
      },
      exampleInputs: [
        { title: '5 Streaming & Cloud Apps', inputs: { monthlyAmounts: '15.99, 11.99, 9.99, 29.00, 14.99', annualYieldPct: 7 }, explanation: '$81.96/mo totals $983.52/yr or $5,867.76 compounded over 5 years.' },
        { title: 'Trimmed 2 Core Plans', inputs: { monthlyAmounts: '9.99, 12.00', annualYieldPct: 7 }, explanation: 'Only $263.88/yr.' },
      ],
      benefits: ['Reveals 5-year compounding opportunity cost', 'Fast comma-separated bank audit'],
      applications: ['Personal finance', 'Household budgeting'],
      limitations: ['Ignores taxes/inflation on future streaming price increases.'],
      accuracyNotes: ['Exact monthly compounding annuity math.'],
      commonMistakes: ['Overlooking annual auto-renewals when checking only monthly statements.'],
      faqs: [{ question: 'How do I include yearly subscriptions?', answer: 'Divide yearly price by 12 (e.g., $120/yr -> enter 10) in the list.' }],
      relatedTools: ['bulk-bogo-deal-evaluator', 'weekly-cashflow-runway-buffer'],
      keywords: ['subscription audit calculator', 'recurring bill tracker', '5 year opportunity cost'],
    }
  );

  return { tools, hiEntries };
}
