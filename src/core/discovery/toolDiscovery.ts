import { ToolCategoryId, ToolDefinition } from '../types';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'by', 'calculator', 'calc', 'compute', 'converter', 'convert',
  'for', 'from', 'in', 'into', 'is', 'of', 'on', 'online', 'or', 'the', 'to', 'tool', 'utility',
  'with', 'your', 'free', 'instant', 'world', 'pro', 'plus', 'generator',
]);

const CLONE_MODIFIER_WORDS = new Set([
  'india', 'indian', 'usa', 'us', 'uk', 'canada', 'australia', 'europe', 'eu', 'germany',
  'france', 'japan', 'china', 'brazil', 'pakistan', 'bangladesh', 'uae', 'hindi', 'english',
  'spanish', 'french', 'arabic', 'urdu', 'tamil', 'telugu', 'bengali', 'usd', 'inr', 'eur',
  'gbp', '2024', '2025', '2026', '2027', 'v2', 'new', 'best', 'top',
]);

export function normalizeTextTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((tok) => tok.length > 1 && !STOP_WORDS.has(tok));
}

export function stripCloneModifiers(name: string): string {
  return normalizeTextTokens(name)
    .filter((tok) => !CLONE_MODIFIER_WORDS.has(tok))
    .join(' ');
}

export function classifyToolKind(tool: ToolDefinition): 'calculator' | 'utility' {
  if (tool.toolKind) return tool.toolKind;
  if (
    tool.category === 'unit-conversion' ||
    tool.category === 'text-utilities' ||
    tool.category === 'developer-utilities' ||
    tool.category === 'image-utilities' ||
    tool.category === 'file-utilities' ||
    tool.category === 'color-utilities' ||
    tool.category === 'typing-master' ||
    tool.category === 'youtube-tools' ||
    tool.category === 'pdf-word-tools' ||
    tool.category === 'whatsapp-tools' ||
    tool.category === 'username-tools'
  ) {
    return 'utility';
  }
  if (tool.category === 'everyday-lifestyle') {
    const idLower = tool.id.toLowerCase();
    if (
      idLower.includes('generator') ||
      idLower.includes('checklist') ||
      idLower.includes('planner') ||
      idLower.includes('converter')
    ) {
      return 'utility';
    }
  }
  return 'calculator';
}

export interface DuplicateCandidateInput {
  id?: string;
  slug?: string;
  name: string;
  shortDescription?: string;
  formula?: string;
  category?: ToolCategoryId;
}

export interface DuplicateCheckResult {
  duplicate: boolean;
  reason?: string;
  matchedToolIds: string[];
  similarityScore: number;
}

function jaccardSimilarity(aTokens: string[], bTokens: string[]): number {
  if (aTokens.length === 0 || bTokens.length === 0) return 0;
  const setA = new Set(aTokens);
  const setB = new Set(bTokens);
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function checkToolDuplicate(
  candidate: DuplicateCandidateInput,
  existingTools: ToolDefinition[]
): DuplicateCheckResult {
  const cleanId = (candidate.id || '').trim().toLowerCase();
  const cleanSlug = (candidate.slug || cleanId).trim().toLowerCase();
  const cleanName = candidate.name.trim().toLowerCase();
  const strippedCandidate = stripCloneModifiers(candidate.name);
  const candTokens = normalizeTextTokens(
    `${candidate.name} ${candidate.shortDescription || ''} ${candidate.formula || ''}`
  );
  const candNameTokens = normalizeTextTokens(candidate.name);

  let highestScore = 0;
  const matchedToolIds: string[] = [];

  for (const tool of existingTools) {
    if (cleanId && tool.id.toLowerCase() === cleanId) {
      return {
        duplicate: true,
        reason: `Exact tool ID match with existing tool "${tool.name}" (${tool.id}).`,
        matchedToolIds: [tool.id],
        similarityScore: 1,
      };
    }
    if (cleanSlug && tool.slug.toLowerCase() === cleanSlug) {
      return {
        duplicate: true,
        reason: `Exact URL slug match with existing tool "${tool.name}" (${tool.slug}).`,
        matchedToolIds: [tool.id],
        similarityScore: 1,
      };
    }
    if (cleanName && tool.name.trim().toLowerCase() === cleanName) {
      return {
        duplicate: true,
        reason: `Exact tool name match with existing tool "${tool.name}" (${tool.id}).`,
        matchedToolIds: [tool.id],
        similarityScore: 1,
      };
    }

    const existingStripped = stripCloneModifiers(tool.name);
    if (strippedCandidate && existingStripped && strippedCandidate === existingStripped) {
      return {
        duplicate: true,
        reason: `Clone modifier conflict (region/language/currency/year wrapper) with "${tool.name}" (${tool.id}). Use global localization or currency selector instead of duplicating the tool.`,
        matchedToolIds: [tool.id],
        similarityScore: 0.95,
      };
    }

    const nameOverlap = jaccardSimilarity(candNameTokens, normalizeTextTokens(tool.name));
    const fullOverlap = jaccardSimilarity(
      candTokens,
      normalizeTextTokens(`${tool.name} ${tool.shortDescription} ${tool.formula}`)
    );
    const sameCategoryBoost = candidate.category && candidate.category === tool.category ? 0.08 : 0;
    const score = Math.min(1, nameOverlap * 0.65 + fullOverlap * 0.35 + sameCategoryBoost);

    if (score > highestScore) highestScore = score;
    if (nameOverlap >= 0.78 || score >= 0.72) {
      matchedToolIds.push(tool.id);
    }
  }

  if (matchedToolIds.length > 0) {
    return {
      duplicate: true,
      reason: `High functional/title overlap (${(highestScore * 100).toFixed(0)}%) with existing tool(s): ${matchedToolIds.slice(0, 3).join(', ')}.`,
      matchedToolIds: matchedToolIds.slice(0, 5),
      similarityScore: Number(highestScore.toFixed(3)),
    };
  }

  return {
    duplicate: false,
    matchedToolIds: [],
    similarityScore: Number(highestScore.toFixed(3)),
  };
}

export interface DiscoveryIdea {
  id: string;
  name: string;
  domain:
    | 'audio'
    | 'video'
    | 'image-studio'
    | 'pdf-documents'
    | 'ai-productivity'
    | 'career-writing'
    | 'research-study'
    | 'privacy-security'
    | 'developer-web';
  targetCategory: ToolCategoryId;
  usefulnessScore: 1 | 2 | 3 | 4 | 5;
  browserLegalZeroCost: boolean;
  summary: string;
}

export const NON_CALCULATOR_DISCOVERY_BACKLOG: DiscoveryIdea[] = [
  // Batch 1: Audio, Video (No-DRM/Legal) & Image Studio
  { id: 'audio-wav-trimmer', name: 'Audio Trimmer & WAV Exporter', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Trim local audio start/end and export uncompressed PCM WAV locally.' },
  { id: 'audio-volume-normalizer', name: 'Audio Volume & Gain Normalizer', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Peak-normalize or boost audio gain in browser Web Audio API.' },
  { id: 'audio-fade-in-out-editor', name: 'Audio Fade-In & Fade-Out Studio', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Apply smooth linear or exponential audio fades cleanly.' },
  { id: 'audio-speed-pitch-changer', name: 'Audio Playback Speed & Pitch Controller', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Resample audio speed cleanly without external servers.' },
  { id: 'audio-stereo-to-mono-converter', name: 'Stereo to Mono Audio Downmixer', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Fold stereo tracks into balanced mono WAV files for podcasts & voice.' },
  { id: 'audio-tone-sine-generator', name: 'Audio Test Tone & Frequency Generator', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Generate calibrated sine, square, triangle, and sawtooth WAV tones.' },
  { id: 'audio-silence-detector', name: 'Audio Silence & Loudness Inspector', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Measure RMS dBFS, peak amplitude, clipping, and quiet segments.' },
  { id: 'audio-voice-eq-filter', name: 'Podcast Voice Low-Cut & Presence Filter', domain: 'audio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Apply 80 Hz rumble high-pass and gentle voice clarity EQ offline.' },
  { id: 'video-frame-snapshot-extractor', name: 'Video Frame PNG/JPEG Snapshot Extractor', domain: 'video', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Capture lossless still frames from user-owned local MP4/WebM video.' },
  { id: 'video-clip-trimmer-recorder', name: 'Local Video Trimmer & WebM Re-Exporter', domain: 'video', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Trim local user video clips via Canvas + MediaRecorder cleanly.' },
  { id: 'video-crop-aspect-converter', name: 'Video Aspect Ratio & Canvas Cropper', domain: 'video', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Reframe 16:9, 9:16, 1:1, and 4:5 local video frames cleanly.' },
  { id: 'video-rotate-mirror-tool', name: 'Video Rotate & Mirror Flip Tool', domain: 'video', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Fix sideways mobile recordings (90/180/270 deg + flip) locally.' },
  { id: 'video-mute-audio-stripper', name: 'Video Audio Track Remover (Mute Export)', domain: 'video', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Export silent WebM video tracks without microphone background noise.' },
  { id: 'subtitle-srt-vtt-converter', name: 'Subtitle SRT / WebVTT Converter & Time Shifter', domain: 'video', targetCategory: 'text-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Convert between .srt and .vtt and shift subtitle timestamps accurately.' },
  { id: 'video-storyboard-contact-sheet', name: 'Video Storyboard Grid & Thumbnail Sheet', domain: 'video', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Generate multi-frame contact sheets from local video files.' },
  { id: 'media-legal-copyright-checker', name: 'Media Reuse License & Creative Commons Checker', domain: 'video', targetCategory: 'everyday-lifestyle', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Verify legal reuse rules, attribution needs, and no-DRM boundaries.' },
  { id: 'image-crop-rotate-studio', name: 'Interactive Image Crop, Rotate & Flip Studio', domain: 'image-studio', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Crop aspect ratios, rotate 90 deg increments, and flip local photos.' },
  { id: 'image-watermark-stamper', name: 'Image Text Watermark & Brand Stamp Tool', domain: 'image-studio', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Stamp subtle tiled or corner watermarks with custom opacity on Canvas.' },
  { id: 'image-exif-metadata-stripper', name: 'Image EXIF & Privacy Metadata Stripper', domain: 'image-studio', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Re-encode images via Canvas to strip GPS/camera EXIF metadata cleanly.' },
  { id: 'image-filter-adjustments', name: 'Image Brightness, Contrast & Grayscale Studio', domain: 'image-studio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Adjust brightness, contrast, saturation, sepia, and grayscale locally.' },
  { id: 'image-palette-extractor', name: 'Image Dominant Color Palette Extractor', domain: 'image-studio', targetCategory: 'color-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Quantize top HEX/RGB colors from uploaded local graphics.' },
  { id: 'image-chroma-bg-remover', name: 'Solid Backdrop Color Transparency Remover', domain: 'image-studio', targetCategory: 'image-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Make uniform white/green/solid studio backgrounds transparent PNG.' },
  { id: 'image-base64-data-uri-studio', name: 'Image File to Base64 & CSS Data URI Studio', domain: 'image-studio', targetCategory: 'developer-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Inspect image bytes and generate clean Base64/img/CSS snippets locally.' },
  { id: 'svg-to-png-rasterizer', name: 'SVG Vector to High-DPI PNG/WebP Rasterizer', domain: 'image-studio', targetCategory: 'image-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Render local SVG markup or files at 1x/2x/4x scale into crisp PNG/WebP.' },

  // Batch 2: Real PDF & Document Workbench (powered by pdf-lib)
  { id: 'pdf-merger-organizer', name: 'PDF File Merger & Combiner', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Combine multiple local PDF documents into one clean downloadable PDF.' },
  { id: 'pdf-page-splitter-extractor', name: 'PDF Page Range Splitter & Extractor', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Extract specific page ranges (e.g., 1-3, 5) into a standalone PDF.' },
  { id: 'pdf-page-rotator', name: 'PDF Page Rotator (90 / 180 / 270 deg)', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Fix scanned PDF orientation permanently across all or chosen pages.' },
  { id: 'pdf-page-remover-reorder', name: 'PDF Page Deleter & Reorder Workbench', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Drop unwanted pages or reverse/reorder local PDF page indices.' },
  { id: 'pdf-metadata-editor', name: 'PDF Title, Author & Metadata Inspector/Cleaner', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'View, update, or scrub PDF author/creator/producer metadata locally.' },
  { id: 'pdf-watermark-stamper', name: 'PDF Diagonal Text Watermark Stamper', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Overlay DRAFT, CONFIDENTIAL, or custom watermark text across PDF pages.' },
  { id: 'pdf-page-numbering-tool', name: 'PDF Footer Page Number Stamper', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Add clean "Page X of Y" footers onto existing PDF files locally.' },
  { id: 'text-to-pdf-generator', name: 'Plain Text & Markdown to Clean PDF Maker', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Format notes or plain text into paginated A4/Letter PDF offline.' },
  { id: 'images-to-pdf-compiler', name: 'PNG / JPEG Images to Multi-Page PDF Compiler', domain: 'pdf-documents', targetCategory: 'file-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Embed local scanned PNG/JPEG photos into a tidy PDF document.' },
  { id: 'document-outline-heading-auditor', name: 'Document Structure & Accessibility Heading Auditor', domain: 'pdf-documents', targetCategory: 'text-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Audit Markdown/HTML heading hierarchy, alt text, and link clarity.' },

  // Batch 3: Local AI-Style Productivity, Career, Writing, Study, Privacy & Web Dev
  { id: 'ai-extractive-text-summarizer', name: 'Local Extractive Text Summarizer & Key Takeaways', domain: 'ai-productivity', targetCategory: 'text-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Deterministic TF-IDF sentence scoring summary with zero paid APIs.' },
  { id: 'meeting-notes-action-extractor', name: 'Meeting Notes Action-Item & Decision Extractor', domain: 'ai-productivity', targetCategory: 'text-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Parse raw transcripts into Decisions, Action Owners, and Open Questions.' },
  { id: 'prompt-template-variable-builder', name: 'Prompt Template & Variable Organizer', domain: 'ai-productivity', targetCategory: 'developer-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Structure reusable {{variable}} prompts with context checks locally.' },
  { id: 'email-tone-response-drafter', name: 'Structured Email Reply & Tone Polisher', domain: 'career-writing', targetCategory: 'text-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Compose clear follow-up, decline, or status-update templates offline.' },
  { id: 'ats-resume-keyword-matcher', name: 'Resume vs Job Description ATS Keyword Matcher', domain: 'career-writing', targetCategory: 'everyday-lifestyle', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Compare resume skills against target job postings cleanly.' },
  { id: 'star-interview-answer-builder', name: 'STAR Interview Story & Bullet Builder', domain: 'career-writing', targetCategory: 'everyday-lifestyle', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Structure Situation, Task, Action, and measurable Result bullets.' },
  { id: 'eisenhower-task-prioritizer', name: 'Eisenhower Matrix Task Prioritizer', domain: 'ai-productivity', targetCategory: 'everyday-lifestyle', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Sort backlog items into Urgent/Important quadrants and export Markdown.' },
  { id: 'study-flashcard-csv-maker', name: 'Study Flashcard Q&A & Anki CSV Generator', domain: 'research-study', targetCategory: 'education', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Turn Q&A notes into import-ready Anki/Quizlet TSV/CSV flashcards.' },
  { id: 'academic-citation-formatter', name: 'Academic Citation Formatter (APA, MLA, Chicago, BibTeX)', domain: 'research-study', targetCategory: 'education', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Format books, articles, and websites into clean standard citations.' },
  { id: 'literature-reading-note-synthesizer', name: 'Research Paper Notes & Claim-Evidence Organizer', domain: 'research-study', targetCategory: 'education', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Organize thesis claims, methods, limitations, and citation keys.' },
  { id: 'pii-text-privacy-redactor', name: 'PII Text Privacy Redactor (Email, Phone, IP, Card)', domain: 'privacy-security', targetCategory: 'developer-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Automatically mask emails, phone numbers, IPs, and tokens before sharing.' },
  { id: 'url-tracking-utm-stripper', name: 'URL Tracking & UTM Parameter Stripper', domain: 'privacy-security', targetCategory: 'developer-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Remove fbclid, gclid, utm_*, and affiliate tracking parameters safely.' },
  { id: 'http-security-headers-auditor', name: 'HTTP Security Headers & CSP Policy Auditor', domain: 'privacy-security', targetCategory: 'developer-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Paste response headers to audit CSP, HSTS, X-Frame-Options & COOP.' },
  { id: 'sri-integrity-hash-generator', name: 'Subresource Integrity (SRI SHA-384/256) Generator', domain: 'privacy-security', targetCategory: 'developer-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Generate HTML integrity="" attributes using browser Web Crypto.' },
  { id: 'cron-schedule-human-explainer', name: 'Cron Expression Human Explainer & Validator', domain: 'developer-web', targetCategory: 'developer-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Decode 5-field cron schedules into clear English & sample trigger rules.' },
  { id: 'json-to-typescript-schema', name: 'JSON to TypeScript Interface & Zod-Style Schema', domain: 'developer-web', targetCategory: 'developer-utilities', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Infer nested TypeScript interfaces cleanly from valid JSON samples.' },
  { id: 'css-box-shadow-visualizer', name: 'CSS Layered Box-Shadow & Elevation Generator', domain: 'developer-web', targetCategory: 'color-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Compose multi-layer shadows with ready-to-copy Tailwind/CSS values.' },
  { id: 'svg-path-markup-cleaner', name: 'SVG Markup Minifier & ViewBox Optimizer', domain: 'developer-web', targetCategory: 'developer-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Strip editor comments/metadata from raw SVG XML safely.' },
  { id: 'social-utm-campaign-link-builder', name: 'Clean Campaign UTM Link & QR Ready Builder', domain: 'developer-web', targetCategory: 'developer-utilities', usefulnessScore: 4, browserLegalZeroCost: true, summary: 'Construct clean canonical campaign URLs with validation checks.' },
  { id: 'invoice-plain-markdown-generator', name: 'Zero-Account Freelance Invoice Text & Print Builder', domain: 'career-writing', targetCategory: 'finance', usefulnessScore: 5, browserLegalZeroCost: true, summary: 'Create formatted itemized invoice text/Markdown with selected currency.' },
];

export interface InventoryAuditSummary {
  totalTools: number;
  publishedTools: number;
  calculatorsCount: number;
  nonCalculatorsCount: number;
  pairwiseUnitConvertersCount: number;
  byCategory: Record<string, number>;
  discoveryCompletedIds: string[];
  discoveryPendingIds: string[];
}

export function analyzeInventoryAndDiscovery(tools: ToolDefinition[]): InventoryAuditSummary {
  let calculatorsCount = 0;
  let nonCalculatorsCount = 0;
  let pairwiseUnitConvertersCount = 0;
  const byCategory: Record<string, number> = {};
  const toolIdSet = new Set(tools.map((t) => t.id));

  for (const t of tools) {
    byCategory[t.category] = (byCategory[t.category] || 0) + 1;
    if (classifyToolKind(t) === 'calculator') calculatorsCount++;
    else nonCalculatorsCount++;
    if (t.category === 'unit-conversion' && /-to-/.test(t.id)) {
      pairwiseUnitConvertersCount++;
    }
  }

  const discoveryCompletedIds = NON_CALCULATOR_DISCOVERY_BACKLOG
    .filter((d) => toolIdSet.has(d.id))
    .map((d) => d.id);
  const discoveryPendingIds = NON_CALCULATOR_DISCOVERY_BACKLOG
    .filter((d) => !toolIdSet.has(d.id))
    .map((d) => d.id);

  return {
    totalTools: tools.length,
    publishedTools: tools.filter((t) => t.status === 'published').length,
    calculatorsCount,
    nonCalculatorsCount,
    pairwiseUnitConvertersCount,
    byCategory,
    discoveryCompletedIds,
    discoveryPendingIds,
  };
}
