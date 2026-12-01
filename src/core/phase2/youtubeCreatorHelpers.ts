export interface YoutubePresetMeta {
  preset: string;
  label: string;
  summary: string;
  defaultTopic: string;
  defaultNiche: string;
  defaultHandle: string;
}

export function slugifyYoutubeFilename(topic: string, year = new Date().getUTCFullYear()): string {
  const clean = topic
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 65);
  return `${clean || 'youtube-video'}-${year}.mp4`;
}

export function cleanYoutubeHandle(raw: string): string {
  const stripped = raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '')
    .slice(0, 30);
  const padded = stripped.length >= 3 ? stripped : `${stripped || 'creator'}yt`;
  return `@${padded}`;
}

export function buildYoutubeTitles(topic: string, audience = 'Creators', tone = 'Practical'): string[] {
  const clean = topic.trim() || 'Productivity Workflow';
  const aud = audience.trim() || 'Beginners';
  const year = new Date().getUTCFullYear();
  const base = [
    `How to Master ${clean} in ${year} (Step-by-Step Guide)`,
    `${clean}: 7 Proven Tips Every ${aud} Should Know`,
    `Stop Doing ${clean} Wrong! Here Is What Actually Works`,
    `The Complete ${clean} Tutorial (${tone} Breakdown)`,
    `${clean} Tested: Honest Results & Benchmarks`,
  ];
  return base.map((t) => (t.length > 95 ? `${t.slice(0, 92).trim()}...` : t));
}

export function buildYoutubeHashtags(topic: string, niche = 'Tech', isShorts = false): string[] {
  const tokens = `${topic} ${niche}`
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  const tags: string[] = [];
  if (isShorts) tags.push('#Shorts', '#YouTubeShorts');
  const joined = tokens.slice(0, 3).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
  if (joined) tags.push(`#${joined}`);
  for (const tok of tokens) {
    const clean = `#${tok.toLowerCase()}`;
    if (!tags.some((t) => t.toLowerCase() === clean)) tags.push(clean);
    if (tags.length >= 12) break;
  }
  return tags;
}

export function buildYoutubeTagsList(topic: string, niche = 'Tutorial'): { tags: string[]; csv: string; charCount: number } {
  const clean = topic.trim() || 'youtube tutorial';
  const n = niche.trim() || 'guide';
  const candidates = [
    clean,
    `${clean} tutorial`,
    `how to ${clean}`,
    `${clean} for beginners`,
    `${clean} 2026`,
    `${clean} tips`,
    `${n} ${clean}`,
    `best ${clean} workflow`,
    `${clean} step by step`,
    `${clean} mistakes to avoid`,
    `${n} guide`,
  ];
  const selected: string[] = [];
  let runningLen = 0;
  for (const tag of candidates) {
    const norm = tag.toLowerCase().trim();
    if (!norm || selected.includes(norm)) continue;
    const addLen = selected.length === 0 ? norm.length : norm.length + 2;
    if (runningLen + addLen <= 490) {
      selected.push(norm);
      runningLen += addLen;
    }
  }
  const csv = selected.join(', ');
  return { tags: selected, csv, charCount: csv.length };
}

export function buildYoutubeKeywords(topic: string): { category: string; keywords: string[] }[] {
  const c = topic.trim() || 'video editing';
  return [
    { category: 'How-To & Intent', keywords: [`how to ${c}`, `${c} tutorial for beginners`, `${c} step by step`] },
    { category: 'Comparison & Review', keywords: [`best ${c} tools`, `free ${c} workflow`, `${c} mistakes to avoid`] },
    { category: 'Fast / Shorts Discovery', keywords: [`${c} tips in 60 seconds`, `quick ${c} checklist`, `${c} shortcuts`] },
  ];
}

export interface YoutubeSeoAuditResult {
  score: number;
  grade: 'Excellent' | 'Good' | 'Needs Work';
  checks: { item: string; passed: boolean; note: string }[];
}

export function auditYoutubeSeo(params: {
  title: string;
  description: string;
  tagsCsv: string;
  keyword: string;
}): YoutubeSeoAuditResult {
  const title = params.title.trim();
  const desc = params.description.trim();
  const tags = params.tagsCsv.split(',').map((s) => s.trim()).filter(Boolean);
  const kw = params.keyword.trim().toLowerCase();

  const checks = [
    {
      item: 'Title length (25–65 chars ideal before truncation)',
      passed: title.length >= 25 && title.length <= 70,
      note: `${title.length} / 100 chars`,
    },
    {
      item: 'Target keyword appears in Title',
      passed: Boolean(kw && title.toLowerCase().includes(kw)),
      note: kw ? (title.toLowerCase().includes(kw) ? 'Matched' : `Missing "${kw}"`) : 'Provide focus keyword',
    },
    {
      item: 'Description depth (>= 250 chars)',
      passed: desc.length >= 250 && desc.length <= 5000,
      note: `${desc.length} / 5000 chars`,
    },
    {
      item: 'Target keyword in first 150 chars of Description',
      passed: Boolean(kw && desc.slice(0, 150).toLowerCase().includes(kw)),
      note: 'Shows in above-the-fold search snippet',
    },
    {
      item: 'Includes 00:00 Chapter Timestamps',
      passed: /(^|\n)\s*0?0:00\s+\S+/.test(desc),
      note: 'Improves Google Key Moments indexing',
    },
    {
      item: 'Includes Hashtags (1–15 limit)',
      passed: (() => {
        const cnt = (desc.match(/#[a-zA-Z0-9_]+/g) || []).length;
        return cnt >= 1 && cnt <= 15;
      })(),
      note: 'YouTube displays top 3 hashtags; >15 are ignored',
    },
    {
      item: 'Tags within 500-char ceiling (5+ tags)',
      passed: tags.length >= 5 && params.tagsCsv.length <= 500,
      note: `${tags.length} tags · ${params.tagsCsv.length}/500 chars`,
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const score = Math.round((passedCount / checks.length) * 100);
  const grade = score >= 85 ? 'Excellent' : score >= 55 ? 'Good' : 'Needs Work';
  return { score, grade, checks };
}

export function formatYoutubeChapters(rawLines: string): {
  formatted: string;
  chapterCount: number;
  validStartsAtZero: boolean;
  warnings: string[];
} {
  const lines = rawLines
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed: { seconds: number; ts: string; label: string }[] = [];
  const warnings: string[] = [];

  for (const line of lines) {
    const m = line.match(/^(\d{1,2}:)?(\d{1,2}):(\d{2})\s+(.+)$/);
    if (!m) {
      warnings.push(`Skipped unrecognized timestamp line: "${line}"`);
      continue;
    }
    const hrs = m[1] ? Number(m[1].replace(':', '')) : 0;
    const mins = Number(m[2]);
    const secs = Number(m[3]);
    const total = hrs * 3600 + mins * 60 + secs;
    const ts = hrs > 0
      ? `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    parsed.push({ seconds: total, ts, label: m[4].trim() });
  }

  parsed.sort((a, b) => a.seconds - b.seconds);
  const validStartsAtZero = parsed.length > 0 && parsed[0].seconds === 0;
  if (parsed.length > 0 && !validStartsAtZero) {
    warnings.push('First YouTube chapter must start at 00:00.');
  }
  if (parsed.length < 3) {
    warnings.push('YouTube requires at least 3 chapters listed in ascending order.');
  }
  for (let i = 1; i < parsed.length; i++) {
    if (parsed[i].seconds - parsed[i - 1].seconds < 10) {
      warnings.push(`Chapter "${parsed[i - 1].label}" is shorter than 10 seconds.`);
    }
  }

  return {
    formatted: parsed.map((p) => `${p.ts} ${p.label}`).join('\n'),
    chapterCount: parsed.length,
    validStartsAtZero,
    warnings,
  };
}

export function analyzeYoutubeHashtagsText(input: string): {
  hashtags: string[];
  uniqueCount: number;
  duplicateCount: number;
  overLimit: boolean;
  verdict: string;
} {
  const matches = input.match(/#[a-zA-Z0-9_]+/g) || [];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const m of matches) {
    const lower = m.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(m);
    }
  }
  const duplicateCount = matches.length - unique.length;
  const overLimit = unique.length > 15;
  const verdict =
    unique.length === 0
      ? 'No valid hashtags found'
      : overLimit
      ? 'Over 15 hashtags (YouTube may ignore all tags)'
      : unique.length <= 5
      ? 'Optimal (3-5 clean tags)'
      : 'Valid (<=15 max; top 3 shown above title)';

  return {
    hashtags: unique,
    uniqueCount: unique.length,
    duplicateCount,
    overLimit,
    verdict,
  };
}

export function cleanYoutubeTranscript(raw: string): { cleaned: string; linesRemoved: number; words: number } {
  const rawLines = raw.split('\n');
  let linesRemoved = 0;
  const kept: string[] = [];
  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) {
      linesRemoved++;
      continue;
    }
    if (/^\d+$/.test(trimmed) || /^WEBVTT/i.test(trimmed)) {
      linesRemoved++;
      continue;
    }
    if (/^\d{1,2}:\d{2}(:\d{2})?([.,]\d{3})?(\s*-->\s*\d{1,2}:\d{2}.*)?$/.test(trimmed)) {
      linesRemoved++;
      continue;
    }
    const noInlineTs = trimmed
      .replace(/\[\d{1,2}:\d{2}(:\d{2})?\]/g, '')
      .replace(/\[(Music|Applause|Laughter)\]/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (noInlineTs && kept[kept.length - 1] !== noInlineTs) {
      kept.push(noInlineTs);
    }
  }
  const cleaned = kept.join(' ');
  const words = cleaned ? cleaned.split(/\s+/).length : 0;
  return { cleaned, linesRemoved, words };
}

export function runYoutubeCreatorUtility(
  preset: string,
  params: {
    topic: string;
    niche: string;
    audience: string;
    handle: string;
    secondaryText: string;
  }
): { primary: string; outputText: string; stats: { label: string; value: string }[] } {
  const topic = params.topic.trim() || 'Browser Productivity Tips';
  const niche = params.niche.trim() || 'Tech & Tutorials';
  const audience = params.audience.trim() || 'Creators & Students';
  const handle = cleanYoutubeHandle(params.handle || niche);
  const sec = params.secondaryText.trim();

  switch (preset) {
    case 'youtube-title-generator': {
      const titles = buildYoutubeTitles(topic, audience);
      return {
        primary: titles[0],
        outputText: titles.map((t, i) => `${i + 1}. ${t} (${t.length} chars)`).join('\n'),
        stats: [
          { label: 'Title Options', value: String(titles.length) },
          { label: 'Best Char Length', value: `${titles[0].length} / 100` },
        ],
      };
    }
    case 'youtube-description-generator': {
      const tags = buildYoutubeHashtags(topic, niche, false).slice(0, 3).join(' ');
      const desc = [
        `Learn ${topic} step by step for ${audience} in this practical ${niche} guide.`,
        '',
        'What you will learn in this video:',
        `• Core fundamentals of ${topic}`,
        `• Common mistakes to avoid when starting ${topic}`,
        `• Practical checklist & workflow tips`,
        '',
        '00:00 Introduction',
        `01:15 Why ${topic} Matters`,
        '03:40 Step-by-Step Walkthrough',
        '07:20 Final Summary & Next Steps',
        '',
        `Follow ${handle} for weekly ${niche} tutorials.`,
        tags,
      ].join('\n');
      return {
        primary: `${desc.length} chars SEO Description`,
        outputText: desc,
        stats: [
          { label: 'Description Length', value: `${desc.length} / 5000` },
          { label: 'Has 00:00 Chapters', value: 'Yes' },
        ],
      };
    }
    case 'youtube-hashtag-generator': {
      const list = buildYoutubeHashtags(topic, niche, false);
      return {
        primary: list.slice(0, 3).join(' '),
        outputText: `Recommended Top 3 Above Title:\n${list.slice(0, 3).join(' ')}\n\nFull Hashtag Set (${list.length}/15):\n${list.join(' ')}`,
        stats: [
          { label: 'Total Hashtags', value: `${list.length} / 15 max` },
          { label: 'Top Displayed', value: '3' },
        ],
      };
    }
    case 'youtube-tags-generator': {
      const res = buildYoutubeTagsList(topic, niche);
      return {
        primary: `${res.tags.length} Tags (${res.charCount}/500 chars)`,
        outputText: res.csv,
        stats: [
          { label: 'Tag Count', value: String(res.tags.length) },
          { label: 'Character Budget', value: `${res.charCount} / 500` },
        ],
      };
    }
    case 'youtube-keyword-generator': {
      const groups = buildYoutubeKeywords(topic);
      return {
        primary: `${groups.reduce((s, g) => s + g.keywords.length, 0)} Keyword Ideas`,
        outputText: groups.map((g) => `${g.category}:\n- ${g.keywords.join('\n- ')}`).join('\n\n'),
        stats: [{ label: 'Intent Buckets', value: String(groups.length) }],
      };
    }
    case 'youtube-seo-checker': {
      const sampleDesc = sec || `Learn ${topic} step by step.\n00:00 Intro\n01:20 Setup\n03:00 Demo\n#${topic.replace(/\s+/g, '')}`;
      const tagsRes = buildYoutubeTagsList(topic, niche);
      const audit = auditYoutubeSeo({
        title: topic,
        description: sampleDesc,
        tagsCsv: tagsRes.csv,
        keyword: niche.split(/\s+/)[0] || topic.split(/\s+/)[0],
      });
      return {
        primary: `SEO Score: ${audit.score}/100 (${audit.grade})`,
        outputText: audit.checks.map((c) => `${c.passed ? '[PASS]' : '[FIX] '} ${c.item} — ${c.note}`).join('\n'),
        stats: [
          { label: 'SEO Score', value: `${audit.score}%` },
          { label: 'Grade', value: audit.grade },
        ],
      };
    }
    case 'youtube-video-ideas-generator': {
      const ideas = [
        `1. Complete Beginner's Guide to ${topic}`,
        `2. 7 ${topic} Mistakes Costing You Time`,
        `3. How I Do ${topic} in Under 10 Minutes`,
        `4. Free vs Paid ${topic} Workflow Compared`,
        `5. ${topic} Checklist Before You Publish`,
        `6. Real Case Study: ${topic} From Scratch`,
        `7. Top 5 Tools for ${topic} in 2026`,
        `8. ${topic} Q&A — Answering ${audience} Questions`,
      ];
      return {
        primary: `${ideas.length} Video Concepts`,
        outputText: ideas.join('\n'),
        stats: [{ label: 'Formats', value: String(ideas.length) }],
      };
    }
    case 'youtube-channel-name-generator': {
      const root = (topic.split(/\s+/)[0] || 'Creator').replace(/[^a-zA-Z0-9]/g, '');
      const names = [
        `${root} Craft`,
        `${root} Studio Lab`,
        `Simply ${root}`,
        `NextLevel ${root}`,
        `Daily ${root} Hub`,
        `${root} Blueprint`,
        `Bright ${root}`,
        `${root} Academy`,
      ];
      return {
        primary: names[0],
        outputText: names.map((n, i) => `${i + 1}. ${n} (${cleanYoutubeHandle(n)})`).join('\n'),
        stats: [{ label: 'Brand Ideas', value: String(names.length) }],
      };
    }
    case 'youtube-handle-username-generator': {
      const base = topic.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18) || 'creator';
      const handles = [
        cleanYoutubeHandle(base),
        cleanYoutubeHandle(`${base}official`),
        cleanYoutubeHandle(`${base}studio`),
        cleanYoutubeHandle(`the${base}`),
        cleanYoutubeHandle(`${base}hq`),
        cleanYoutubeHandle(`${base}.tv`),
      ];
      return {
        primary: handles[0],
        outputText: handles.join('\n'),
        stats: [
          { label: 'Handle Rules', value: '3–30 chars (@a-z0-9._-)' },
          { label: 'Variants', value: String(handles.length) },
        ],
      };
    }
    case 'youtube-shorts-title-generator': {
      const list = [
        `Wait for the ${topic} trick! #Shorts`,
        `Stop doing ${topic} the slow way #Shorts`,
        `3-second ${topic} fix anyone can use #Shorts`,
        `Why nobody tells ${audience} this ${topic} tip #Shorts`,
        `${topic} in 30 seconds! #Shorts`,
      ];
      return {
        primary: list[0],
        outputText: list.map((s) => `${s} (${s.length} chars)`).join('\n'),
        stats: [{ label: 'Target Length', value: '<= 60 chars' }],
      };
    }
    case 'youtube-shorts-description-generator': {
      const tags = buildYoutubeHashtags(topic, niche, true).slice(0, 4).join(' ');
      const desc = `Quick ${topic} breakdown for ${audience}.\nSave this Short for your next workflow!\n\nSubscribe to ${handle} for daily tips.\n${tags}`;
      return {
        primary: `${desc.length} chars Shorts Description`,
        outputText: desc,
        stats: [{ label: 'Has #Shorts', value: 'Yes' }],
      };
    }
    case 'youtube-shorts-hashtag-generator': {
      const tags = buildYoutubeHashtags(topic, niche, true);
      return {
        primary: tags.slice(0, 4).join(' '),
        outputText: tags.join(' '),
        stats: [{ label: 'Total Tags', value: String(tags.length) }],
      };
    }
    case 'youtube-thumbnail-text-generator': {
      const kw = topic.split(/\s+/).slice(0, 2).join(' ').toUpperCase() || 'THIS';
      const options = [
        `${kw} MADE EASY`,
        `STOP DOING THIS`,
        `3X FASTER ${kw}`,
        `100% FREE METHOD`,
        `BEFORE vs AFTER`,
      ];
      return {
        primary: options[0],
        outputText: options.map((o, i) => `${i + 1}. "${o}" (${o.split(/\s+/).length} words)`).join('\n'),
        stats: [{ label: 'Recommended', value: '2–4 punchy words' }],
      };
    }
    case 'youtube-thumbnail-ideas-generator': {
      const ideas = [
        `Concept 1 (Split Comparison): Left dimmed "Mistake" vs right bright Sky-Blue "Fixed ${topic}" with bold 3-word overlay.`,
        `Concept 2 (Close-Up Reaction + Result): Subject pointing toward clean metric card showing before/after gain.`,
        `Concept 3 (Clean Step Diagram): Dark charcoal backdrop, 1 bright golden arrow, large legible headline ("SAVE 2 HRS").`,
      ];
      return {
        primary: '3 High-Contrast Thumbnail Briefs',
        outputText: ideas.join('\n\n'),
        stats: [{ label: 'Safe Zone Aspect', value: '1280×720 (16:9)' }],
      };
    }
    case 'youtube-script-generator': {
      const script = [
        `[0:00 - 0:15 HOOK]\n"If you struggle with ${topic}, this single workflow saves hours without paid software."`,
        `\n[0:15 - 0:45 INTRO]\n"Today for ${audience}, we break down ${topic} step by step—no fluff."`,
        `\n[0:45 - 3:30 CORE STEPS]\n1. Prepare clean inputs.\n2. Apply the core ${niche} method.\n3. Verify output accuracy before export.`,
        `\n[3:30 - 4:15 OUTRO & CTA]\n"Grab the checklist in the pinned comment and watch the next guide on screen now."`,
      ].join('\n');
      return {
        primary: `${script.split(/\s+/).length} Words Script Draft`,
        outputText: script,
        stats: [{ label: 'Estimated Read', value: '~4 min video' }],
      };
    }
    case 'youtube-video-outline-generator': {
      const outline = [
        `Title Focus: ${topic}`,
        `1. Hook (0:00–0:20): Visual result preview + problem statement`,
        `2. Quick Context (0:20–1:00): Who ${topic} helps (${audience})`,
        `3. Step 1 Foundation (1:00–3:00): Setup and key rules`,
        `4. Step 2 Execution (3:00–6:00): Live screen demo`,
        `5. Mistakes & QA (6:00–7:30): Troubleshooting edge cases`,
        `6. Next Video Bridge (7:30–8:00): End-screen link`,
      ].join('\n');
      return {
        primary: '6-Beat Video Structure',
        outputText: outline,
        stats: [{ label: 'Sections', value: '6 beats' }],
      };
    }
    case 'youtube-intro-generator': {
      const intros = [
        `Direct Hook: "Most ${audience} lose time on ${topic} because of one overlooked step—here is how to fix it in 3 minutes."`,
        `Proof-First Hook: "Watch how we take ${topic} from messy draft to clean final output right inside your browser."`,
      ];
      return {
        primary: '2 Retention-Focused 15s Intros',
        outputText: intros.join('\n\n'),
        stats: [{ label: 'Target Hook Time', value: '10–15 sec' }],
      };
    }
    case 'youtube-outro-generator': {
      const outro = `"Now that your ${topic} workflow is ready, click the video on screen to master the next step—and drop your question below so I can reply directly."`;
      return {
        primary: 'End-Screen Bridge Outro',
        outputText: outro,
        stats: [{ label: 'Goal', value: 'Session Watch-Time + Comment' }],
      };
    }
    case 'youtube-pinned-comment-generator': {
      const comment = `Quick question for ${audience}: Which part of ${topic} was most helpful today?\n\nTimestamps & checklist are in the description above. Comment your question below!`;
      return {
        primary: 'Engagement Pinned Comment',
        outputText: comment,
        stats: [{ label: 'Char Length', value: String(comment.length) }],
      };
    }
    case 'youtube-comment-reply-generator': {
      const replies = [
        `Appreciation: "Thanks so much for watching! Glad the ${topic} breakdown helped your workflow."`,
        `Follow-Up Help: "Great question about ${topic}! Try checking the step at 02:15 and let me know how it goes."`,
        `Feedback: "Appreciate you pointing that out—we will cover that ${niche} edge case in the next video!"`,
      ];
      return {
        primary: '3 Creator Reply Templates',
        outputText: replies.join('\n\n'),
        stats: [{ label: 'Tones', value: 'Warm / Helpful / Pro' }],
      };
    }
    case 'youtube-community-post-generator': {
      const post = `Quick poll for ${audience}!\nWhat should our next ${niche} deep-dive cover?\n1) ${topic} for beginners\n2) Speed tips & shortcuts\n3) Common mistakes breakdown\n4) Live Q&A\nVote below!`;
      return {
        primary: 'Community Poll & Teaser',
        outputText: post,
        stats: [{ label: 'Options', value: '4 poll choices' }],
      };
    }
    case 'youtube-playlist-name-generator': {
      const names = [
        `${topic}: Complete Mastery Series`,
        `${niche} Tutorials for ${audience}`,
        `Start Here: ${topic} Essentials`,
        `Quick ${topic} Tips & Fixes`,
      ];
      return {
        primary: names[0],
        outputText: names.map((n, i) => `${i + 1}. ${n}`).join('\n'),
        stats: [{ label: 'Series Ideas', value: String(names.length) }],
      };
    }
    case 'youtube-channel-description-generator': {
      const about = `Welcome to ${handle}!\n\nWe publish clear, practical ${niche} tutorials covering ${topic} for ${audience}.\n\nWhat you will find here:\n• Step-by-step walkthroughs without fluff\n• Free tools, checklists, and honest workflows\n• Weekly uploads tailored to real projects\n\nSubscribe and hit the bell so you never miss a new guide!`;
      return {
        primary: `${about.length} / 1000 chars About Bio`,
        outputText: about,
        stats: [{ label: 'About Length', value: `${about.length} chars` }],
      };
    }
    case 'youtube-chapters-timestamp-builder': {
      const sample = sec || '00:00 Introduction\n01:15 Setup & Inputs\n03:30 Live Demo\n06:10 Wrap-Up';
      const parsed = formatYoutubeChapters(sample);
      return {
        primary: `${parsed.chapterCount} Chapters (${parsed.validStartsAtZero ? 'Starts 00:00' : 'Check 00:00'})`,
        outputText: `${parsed.formatted}${parsed.warnings.length ? `\n\nWarnings:\n- ${parsed.warnings.join('\n- ')}` : '\n\nValid YouTube chapter syntax.'}`,
        stats: [
          { label: 'Chapters', value: String(parsed.chapterCount) },
          { label: 'Starts at 00:00', value: parsed.validStartsAtZero ? 'Yes' : 'No' },
        ],
      };
    }
    case 'youtube-transcript-cleaner': {
      const sample = sec || '00:01\nWelcome back everyone.\n[Music]\n00:05\nToday we build a fast workflow.';
      const res = cleanYoutubeTranscript(sample);
      return {
        primary: `${res.words} Cleaned Words`,
        outputText: res.cleaned,
        stats: [
          { label: 'Noise Lines Removed', value: String(res.linesRemoved) },
          { label: 'Word Count', value: String(res.words) },
        ],
      };
    }
    case 'youtube-filename-seo-generator': {
      const fn = slugifyYoutubeFilename(topic);
      return {
        primary: fn,
        outputText: `Recommended Upload File Name:\n${fn}\n\nKeep raw file names descriptive with lowercase hyphenated keywords instead of IMG_1042.mp4.`,
        stats: [{ label: 'Slug Length', value: `${fn.length} chars` }],
      };
    }
    case 'youtube-upload-checklist-tool': {
      const checks = [
        '[ ] Descriptive SEO filename set before upload',
        '[ ] Clear 25–65 char Title with primary keyword upfront',
        '[ ] Custom 1280×720 high-contrast thumbnail uploaded',
        '[ ] First 2 lines of description summarize value + keyword',
        '[ ] Chapters added starting at 00:00 (>=3 chapters)',
        '[ ] End Screen + Info Card linked to related video',
        '[ ] Altered/synthetic content & paid promotion flags checked accurately',
        '[ ] Captions/subtitles reviewed and Pinned Comment posted',
      ];
      return {
        primary: '8-Point Pre-Publish QA',
        outputText: checks.join('\n'),
        stats: [{ label: 'Checks', value: '8 items' }],
      };
    }
    case 'youtube-hashtag-analyzer': {
      const sample = sec || buildYoutubeHashtags(topic, niche, false).join(' ');
      const res = analyzeYoutubeHashtagsText(sample);
      return {
        primary: `${res.uniqueCount} Unique Hashtags — ${res.verdict}`,
        outputText: `Unique Tags (${res.uniqueCount}): ${res.hashtags.join(' ')}\nDuplicates Removed: ${res.duplicateCount}\nPolicy Status: ${res.verdict}`,
        stats: [
          { label: 'Unique', value: String(res.uniqueCount) },
          { label: 'Duplicates', value: String(res.duplicateCount) },
        ],
      };
    }
    case 'youtube-title-length-checker': {
      const len = topic.length;
      const status = len === 0 ? 'Empty' : len <= 60 ? 'Ideal (No Mobile Cut)' : len <= 100 ? 'Valid (May Truncate After 60)' : 'Over 100-Char Max';
      return {
        primary: `${len} / 100 chars — ${status}`,
        outputText: `Input Title: "${topic}"\nLength: ${len} characters\nMobile Preview (~60 chars): "${topic.slice(0, 60)}${len > 60 ? '...' : ''}"\nRecommendation: Front-load your main keyword inside the first 50 characters.`,
        stats: [
          { label: 'Characters', value: `${len} / 100` },
          { label: 'Mobile Cutoff', value: len <= 60 ? 'Fits' : 'Truncates' },
        ],
      };
    }
    case 'youtube-description-length-checker': {
      const body = sec || topic;
      const len = body.length;
      return {
        primary: `${len} / 5,000 chars`,
        outputText: `Length: ${len} / 5,000 characters (${5000 - len} remaining)\nFirst 150-char Search Snippet Preview:\n"${body.slice(0, 150)}"`,
        stats: [
          { label: 'Characters', value: `${len} / 5000` },
          { label: 'Words', value: String(body ? body.split(/\s+/).length : 0) },
        ],
      };
    }
    case 'youtube-tag-character-counter': {
      const raw = sec || buildYoutubeTagsList(topic, niche).csv;
      const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
      const len = raw.length;
      return {
        primary: `${len} / 500 chars (${parts.length} tags)`,
        outputText: `Parsed Tags (${parts.length}): ${parts.join(', ')}\nTotal Length: ${len} / 500 characters\nRemaining Budget: ${Math.max(0, 500 - len)} chars${len > 500 ? ' (OVER LIMIT!)' : ''}`,
        stats: [
          { label: 'Characters', value: `${len} / 500` },
          { label: 'Tag Count', value: String(parts.length) },
        ],
      };
    }
    case 'youtube-channel-seo-checklist': {
      const items = [
        `[ ] Clean @handle configured (${handle})`,
        '[ ] Channel banner states upload schedule & value proposition',
        '[ ] About description uses core niche keywords in first 150 chars',
        '[ ] Channel trailer set for unsubscribed visitors',
        '[ ] Public playlists grouped by search intent / topic series',
        '[ ] Upload defaults pre-fill social links & FTC disclosure',
      ];
      return {
        primary: '6-Point Channel Optimization',
        outputText: items.join('\n'),
        stats: [{ label: 'Checklist Items', value: '6' }],
      };
    }
    case 'youtube-shorts-idea-generator': {
      const ideas = [
        `1. 15-Second ${topic} Myth Bust`,
        `2. Before & After ${topic} Transformation`,
        `3. Fastest Shortcut for ${topic}`,
        `4. One Tool I Use Daily for ${topic}`,
        `5. Reply to a Subscriber Comment on ${topic}`,
      ];
      return {
        primary: `${ideas.length} Vertical Shorts Ideas`,
        outputText: ideas.join('\n'),
        stats: [{ label: 'Aspect Ratio', value: '9:16 Vertical' }],
      };
    }
    case 'youtube-content-calendar-planner': {
      const plan = [
        `Week 1: Core Tutorial — "${topic} for Beginners" + 2 Shorts clips`,
        `Week 2: Mistake Fix — "Top 5 ${topic} Mistakes" + Community Poll`,
        `Week 3: Comparison — "Best Free ${niche} Tools" + 2 Shorts clips`,
        `Week 4: Case Study — "Real ${topic} Results" + Q&A Pinned Comment`,
      ].join('\n');
      return {
        primary: '4-Week Upload Schedule',
        outputText: plan,
        stats: [{ label: 'Cadence', value: '1 Long + 2 Shorts/wk' }],
      };
    }
    case 'youtube-affiliate-disclosure-generator': {
      const brand = handle;
      const text = `Disclosure: Some links in this description may be affiliate links, meaning ${brand} may earn a small commission at zero extra cost to you if you make a purchase. All opinions on ${topic} remain honest and independent.`;
      return {
        primary: 'FTC-Compliant Disclosure Ready',
        outputText: text,
        stats: [{ label: 'Length', value: `${text.length} chars` }],
      };
    }
    default: {
      const titles = buildYoutubeTitles(topic, audience);
      return {
        primary: titles[0],
        outputText: titles.join('\n'),
        stats: [{ label: 'Items', value: String(titles.length) }],
      };
    }
  }
}
