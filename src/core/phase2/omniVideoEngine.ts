export interface OmniVideoToolProfile {
  id: string;
  slug: string;
  name: string;
  hiName: string;
  platformName: string;
  shortDescription: string;
  hiShort: string;
  supportedInputs: string;
  officialExportSteps: string[];
  recommendedSampleUrl: string;
  defaultQuality: 'source' | '1080p' | '720p' | '480p' | '360p';
  defaultFormat: 'mp4' | 'webm' | 'wav' | 'mp3';
  supportsAudioExtraction: boolean;
}

export const OMNI_VIDEO_PROFILES: OmniVideoToolProfile[] = [
  {
    id: 'omni-youtube-downloader',
    slug: 'youtube-downloader',
    name: 'YouTube Video Downloader & Studio Export',
    hiName: 'YouTube वीडियो डाउनलोडर व स्टूडियो एक्सपोर्ट',
    platformName: 'YouTube',
    shortDescription: 'Download authorized direct MP4 streams with progress tracking or export owned YouTube Studio & Google Takeout full-length videos.',
    hiShort: 'अधिकृत डायरेक्ट MP4 लिंक डाउनलोड करें या YouTube Studio व Google Takeout से पूर्ण-लंबाई वीडियो निकालें।',
    supportedInputs: 'Direct authorized .mp4/.webm/.mov URLs, local video files for audio/quality export, or YouTube URLs for compliance & owner export guidance.',
    officialExportSteps: [
      'Open YouTube Studio -> Content -> click the menu (⋮) beside your uploaded video -> Download MP4 (up to full HD source).',
      'For bulk archive backups of your channel, open takeout.google.com and select YouTube -> Videos.',
      'For Creative Commons or direct CDN MP4 links you host/own, paste the direct .mp4/.webm URL above to inspect headers, preview, and download with live progress.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    defaultQuality: '1080p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-instagram-downloader',
    slug: 'instagram-downloader',
    name: 'Instagram Video & Reels Downloader',
    hiName: 'Instagram वीडियो और Reels डाउनलोडर',
    platformName: 'Instagram',
    shortDescription: 'Download authorized direct video URLs or export your own Instagram Reels, Feed videos, and Stories cleanly via Meta Accounts Center.',
    hiShort: 'अधिकृत डायरेक्ट वीडियो URL डाउनलोड करें या Meta Accounts Center से अपने Reels व पोस्ट सहेजें।',
    supportedInputs: 'Direct CDN MP4/WebM files you own, local video files, or Instagram URLs for official owner archive export steps.',
    officialExportSteps: [
      'On your own published Reel or Story, tap More (•••) -> Save to Camera Roll / Device.',
      'To export all uploaded Reels & Feed videos cleanly in bulk, open Meta Accounts Center -> Your information and permissions -> Download your information.',
      'Never share private login cookies with unverified scrapers; paste any authorized direct .mp4 CDN link above to preview and download directly.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    defaultQuality: '720p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-whatsapp-downloader',
    slug: 'whatsapp-downloader',
    name: 'WhatsApp Video & Status Saver Helper',
    hiName: 'WhatsApp वीडियो और स्टेटस सेवर सहायक',
    platformName: 'WhatsApp',
    shortDescription: 'Save user-owned WhatsApp videos locally, extract audio tracks, convert/resize quality (360p–1080p), or inspect direct media links.',
    hiShort: 'लोकल WhatsApp वीडियो को सेव, कन्वर्ट या ऑडियो में बदलें और डायरेक्ट मीडिया लिंक जांचें।',
    supportedInputs: 'Direct public .mp4 URLs or local WhatsApp Video files from your device gallery / WhatsApp Web downloads.',
    officialExportSteps: [
      'On WhatsApp Web/Desktop, open the authorized video -> click the top-right Download icon (↓) to save the original MP4 locally.',
      'On Android/iPhone, use Save to Photos/Files or export your chat media folder (.mp4).',
      'Load any saved local WhatsApp MP4 in the Local File panel below to convert resolution (360p–1080p) or extract clean WAV/WebM audio.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    defaultQuality: '720p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-facebook-downloader',
    slug: 'facebook-downloader',
    name: 'Facebook Watch & Reels Downloader',
    hiName: 'Facebook वॉच और Reels डाउनलोडर',
    platformName: 'Facebook',
    shortDescription: 'Inspect authorized direct video links or export full-length Facebook Watch videos & Reels safely via Meta Business Suite.',
    hiShort: 'Meta Business Suite द्वारा Facebook Watch व Reels निकालें या अधिकृत डायरेक्ट वीडियो डाउनलोड करें।',
    supportedInputs: 'Direct public .mp4/.webm files, local videos, or Facebook post/Watch URLs for authorized export instructions.',
    officialExportSteps: [
      'For pages & creators, open Meta Business Suite -> Content -> select your video -> Download Video (SD or HD MP4).',
      'For personal profile uploads, open Settings & Privacy -> Download Your Information -> Posts & Videos.',
      'Private or friends-only Facebook streams require authentication and cannot be fetched anonymously; use authorized direct CDN links above.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    defaultQuality: '720p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-pinterest-downloader',
    slug: 'pinterest-downloader',
    name: 'Pinterest Video Pin Downloader',
    hiName: 'Pinterest वीडियो पिन डाउनलोडर',
    platformName: 'Pinterest',
    shortDescription: 'Inspect authorized Pinterest media CDN URLs, check file size and preview streams, or export creator Idea Pins cleanly.',
    hiShort: 'अधिकृत Pinterest मीडिया URL जांचें, प्रोग्रेस देखें या Pinterest Business Hub से वीडियो पिन निकालें।',
    supportedInputs: 'Direct CDN MP4/GIF streams you hold rights to, or Pinterest Pin URLs for export instructions.',
    officialExportSteps: [
      'Creators can download their uploaded Idea Pins and Video Pins from Pinterest Business Hub -> Created Pins -> Download Video.',
      'When viewing an authorized direct v.pinimg.com MP4 media URL, paste the direct .mp4 file link above to track byte progress and download.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    defaultQuality: '720p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-tiktok-downloader',
    slug: 'tiktok-downloader',
    name: 'TikTok Video Downloader & Archive Guide',
    hiName: 'TikTok वीडियो डाउनलोडर व आर्काइव गाइड',
    platformName: 'TikTok',
    shortDescription: 'Download creator-permitted or direct authorized MP4 videos cleanly, extract audio, and convert clips between 360p–1080p.',
    hiShort: 'क्रिएटर द्वारा अनुमत या अधिकृत डायरेक्ट MP4 वीडियो डाउनलोड करें और ऑडियो निकालें।',
    supportedInputs: 'Direct authorized .mp4 files, local videos, or TikTok URLs with native Save / Privacy Archive instructions.',
    officialExportSteps: [
      'When a creator enables downloads on TikTok, tap Share -> Save Video directly inside the official app.',
      'For your own uploads without watermark, export your archive via Profile -> Settings -> Account -> Download your data.',
      'DRM/cookie-restricted URLs are never scraped; direct authorized MP4 streams work natively with real byte progress.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    defaultQuality: '720p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-twitter-downloader',
    slug: 'twitter-downloader',
    name: 'X (Twitter) Video Downloader',
    hiName: 'X (Twitter) वीडियो डाउनलोडर',
    platformName: 'X (Twitter)',
    shortDescription: 'Download authorized direct MP4 video links or save your X Media Studio & personal X archive uploads with real progress.',
    hiShort: 'अधिकृत डायरेक्ट MP4 लिंक डाउनलोड करें या X Media Studio व पर्सनल आर्काइव से वीडियो निकालें।',
    supportedInputs: 'Direct public .mp4 media links (such as direct CDN video URLs) or X URLs for archive steps.',
    officialExportSteps: [
      'Creators with Media Studio access can download original source MP4 files directly from studio.x.com.',
      'Request your complete uploaded media library via Settings -> Your Account -> Download an archive of your data.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    defaultQuality: '720p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-public-video-downloader',
    slug: 'public-video-downloader',
    name: 'Public Direct Video URL Downloader',
    hiName: 'पब्लिक डायरेक्ट वीडियो URL डाउनलोडर',
    platformName: 'Public Direct Video URLs',
    shortDescription: 'Stream-inspect, preview, re-encode quality (360p–1080p), and download any authorized public HTTP/HTTPS MP4, WebM, or MOV URL.',
    hiShort: 'किसी भी अधिकृत पब्लिक MP4, WebM या MOV लिंक को लाइव प्रोग्रेस के साथ प्रीव्यू व डाउनलोड करें।',
    supportedInputs: 'Any public non-private HTTP/HTTPS direct video URL (.mp4, .webm, .mov, .m4v, .ogg) with permissive server access.',
    officialExportSteps: [
      'Paste any direct public MP4, WebM, or MOV video link from Wikimedia Commons, Internet Archive, Cloudflare R2, S3, or your own server.',
      'Click Inspect & Stream to read exact server Content-Length, Content-Type, and Accept-Ranges before saving.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    defaultQuality: '1080p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-full-length-video-downloader',
    slug: 'full-length-video-downloader',
    name: 'Full-Length Video Downloader (360p–1080p)',
    hiName: 'फुल-लेंथ वीडियो डाउनलोडर (360p–1080p)',
    platformName: 'Full-Length Public & Owned Videos',
    shortDescription: 'Stream long lectures, documentaries, and full-length authorized MP4/WebM videos up to 250 MiB via server proxy or unlimited size via direct browser stream.',
    hiShort: 'अधिकृत फुल-लेंथ लेक्चर, डॉक्यूमेंट्री और पूर्ण MP4/WebM वीडियो लाइव प्रोग्रेस के साथ डाउनलोड करें।',
    supportedInputs: 'Full-length authorized .mp4/.webm/.mov URLs with Range/Content-Length headers or large local videos.',
    officialExportSteps: [
      'Direct progressive MP4 streams support full-length continuous downloads with live MB received, total file size, and cancellation control.',
      'For streams larger than 250 MiB, use Direct Original Link download or load the local file directly in browser memory for zero server overhead.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    defaultQuality: '1080p',
    defaultFormat: 'mp4',
    supportsAudioExtraction: true,
  },
  {
    id: 'omni-video-audio-extractor',
    slug: 'video-audio-extractor',
    name: 'Video to Audio Extractor (MP4 → WAV / WebM)',
    hiName: 'वीडियो से ऑडियो एक्सट्रैक्टर (MP4 → WAV / WebM)',
    platformName: 'Video & Audio Extraction',
    shortDescription: 'Extract clean lossless PCM WAV or compressed WebM/Opus audio tracks from downloaded or uploaded full-length MP4/WebM/MOV videos.',
    hiShort: 'MP4, WebM या MOV वीडियो से बिना सर्वर अपलोड के शुद्ध WAV या WebM ऑडियो ट्रैक निकालें।',
    supportedInputs: 'Local MP4/WebM/MOV/MKV video files OR direct authorized public MP4 URLs fetched with CORS/proxy.',
    officialExportSteps: [
      'Upload a local video file OR inspect & load an authorized public MP4 URL.',
      'Click Extract Audio Track to decode the audio channels with Web Audio API and save clean 16-bit PCM WAV or WebM audio.',
    ],
    recommendedSampleUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    defaultQuality: '720p',
    defaultFormat: 'wav',
    supportsAudioExtraction: true,
  },
];

export type UrlClassification =
  | 'direct-media'
  | 'protected-platform'
  | 'invalid-or-private';

export interface VideoUrlAssessment {
  classification: UrlClassification;
  cleanUrl: string | null;
  hostname: string;
  detectedExtension: string | null;
  canAttemptStreamInspect: boolean;
  platformDomainMatch: string | null;
  message: string;
}

const PROTECTED_PLATFORM_HOSTS = [
  'youtube.com',
  'youtu.be',
  'instagram.com',
  'facebook.com',
  'fb.watch',
  'pinterest.com',
  'pin.it',
  'tiktok.com',
  'x.com',
  'twitter.com',
  'whatsapp.com',
  'web.whatsapp.com',
];

function isPrivateOrLocalHostname(host: string): boolean {
  const h = host.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === '::1' ||
    h === '[::1]' ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h)
  ) {
    return true;
  }
  return false;
}

export function classifyOmniVideoUrl(rawUrl: string, confirmedRights: boolean): VideoUrlAssessment {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      classification: 'invalid-or-private',
      cleanUrl: null,
      hostname: '',
      detectedExtension: null,
      canAttemptStreamInspect: false,
      platformDomainMatch: null,
      message: 'Enter a public HTTP/HTTPS media URL to inspect.',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      classification: 'invalid-or-private',
      cleanUrl: null,
      hostname: '',
      detectedExtension: null,
      canAttemptStreamInspect: false,
      platformDomainMatch: null,
      message: 'Invalid URL format. Include https:// at the beginning.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      classification: 'invalid-or-private',
      cleanUrl: null,
      hostname: parsed.hostname,
      detectedExtension: null,
      canAttemptStreamInspect: false,
      platformDomainMatch: null,
      message: 'Only public HTTP and HTTPS URLs are permitted.',
    };
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return {
      classification: 'invalid-or-private',
      cleanUrl: null,
      hostname: parsed.hostname,
      detectedExtension: null,
      canAttemptStreamInspect: false,
      platformDomainMatch: null,
      message: 'Private, loopback, and local network addresses are blocked for security.',
    };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const extMatch = parsed.pathname.toLowerCase().match(/\.(mp4|webm|mov|m4v|ogg|ogv|mp3|wav|aac|m4a|flac)$/);
  const ext = extMatch ? extMatch[1] : null;

  const matchedPlatform = PROTECTED_PLATFORM_HOSTS.find(
    (p) => host === p || host.endsWith(`.${p}`)
  );

  if (matchedPlatform && !ext) {
    return {
      classification: 'protected-platform',
      cleanUrl: parsed.toString(),
      hostname: host,
      detectedExtension: null,
      canAttemptStreamInspect: false,
      platformDomainMatch: matchedPlatform,
      message: `URL points to ${matchedPlatform} web page rather than an open direct video file. Social/streaming platforms protect streams with login checks, DRM, or signed tokens. Use the official owner export steps below, or load an authorized direct .mp4/.webm media URL.`,
    };
  }

  if (!confirmedRights) {
    return {
      classification: 'direct-media',
      cleanUrl: parsed.toString(),
      hostname: host,
      detectedExtension: ext,
      canAttemptStreamInspect: false,
      platformDomainMatch: null,
      message: 'Confirm ownership, public-domain/CC license, or explicit authorization before streaming.',
    };
  }

  return {
    classification: 'direct-media',
    cleanUrl: parsed.toString(),
    hostname: host,
    detectedExtension: ext,
    canAttemptStreamInspect: true,
    platformDomainMatch: null,
    message: ext
      ? `Ready to inspect authorized direct .${ext.toUpperCase()} stream on ${host}.`
      : `Ready to probe public HTTP response headers on ${host}.`,
  };
}

export function formatByteSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return 'Unknown size';
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function buildAuthorizedProxyUrl(cleanUrl: string): string {
  return `/api/media/proxy-download?url=${encodeURIComponent(cleanUrl)}`;
}

export function suggestDownloadFilename(cleanUrl: string, fallbackExt = 'mp4', qualityTag?: string): string {
  try {
    const seg = new URL(cleanUrl).pathname.split('/').filter(Boolean).pop() || '';
    if (seg && /\.[a-z0-9]{2,5}$/i.test(seg)) {
      if (!qualityTag || qualityTag === 'source') return seg;
      const dot = seg.lastIndexOf('.');
      return `${seg.slice(0, dot)}-${qualityTag}${seg.slice(dot)}`;
    }
  } catch {}
  return `omni-video${qualityTag && qualityTag !== 'source' ? `-${qualityTag}` : ''}.${fallbackExt}`;
}
