export type SocialPlatformId =
  | 'instagram'
  | 'youtube'
  | 'tiktok'
  | 'facebook'
  | 'twitter-x'
  | 'gaming'
  | 'business'
  | 'general';

export interface PlatformRuleSpec {
  id: SocialPlatformId;
  label: string;
  minLength: number;
  maxLength: number;
  pattern: RegExp;
  ruleSummary: string;
  lookupUrl: (handle: string) => string;
}

export const PLATFORM_USERNAME_RULES: Record<SocialPlatformId, PlatformRuleSpec> = {
  general: {
    id: 'general',
    label: 'General / Cross-Platform',
    minLength: 3,
    maxLength: 20,
    pattern: /^[a-z0-9._-]+$/i,
    ruleSummary: '3–20 characters, letters, numbers, dots, underscores, hyphens.',
    lookupUrl: (h) => `https://github.com/${h}`,
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    minLength: 1,
    maxLength: 30,
    pattern: /^(?!.*\.\.)(?!^\.)(?!.*\.$)[a-zA-Z0-9._]{1,30}$/,
    ruleSummary: '1–30 chars; letters, numbers, periods, underscores; no consecutive or trailing periods.',
    lookupUrl: (h) => `https://www.instagram.com/${h.replace(/^@/, '')}/`,
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube (@handle)',
    minLength: 3,
    maxLength: 30,
    pattern: /^[a-zA-Z0-9._-]{3,30}$/,
    ruleSummary: '3–30 chars after @; letters, numbers, periods, hyphens, underscores.',
    lookupUrl: (h) => `https://www.youtube.com/@${h.replace(/^@/, '')}`,
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    minLength: 2,
    maxLength: 24,
    pattern: /^(?!.*\.$)[a-zA-Z0-9._]{2,24}$/,
    ruleSummary: '2–24 chars; letters, numbers, underscores, periods; cannot end with a period.',
    lookupUrl: (h) => `https://www.tiktok.com/@${h.replace(/^@/, '')}`,
  },
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    minLength: 5,
    maxLength: 50,
    pattern: /^[a-zA-Z0-9.]{5,50}$/,
    ruleSummary: '5–50 chars; alphanumeric letters/numbers and periods only (no underscores).',
    lookupUrl: (h) => `https://www.facebook.com/${h.replace(/^@/, '')}`,
  },
  'twitter-x': {
    id: 'twitter-x',
    label: 'X (Twitter)',
    minLength: 4,
    maxLength: 15,
    pattern: /^[a-zA-Z0-9_]{4,15}$/,
    ruleSummary: '4–15 chars; letters, numbers, and underscores only (no dots or hyphens).',
    lookupUrl: (h) => `https://x.com/${h.replace(/^@/, '')}`,
  },
  gaming: {
    id: 'gaming',
    label: 'Gaming Tag',
    minLength: 3,
    maxLength: 16,
    pattern: /^[a-zA-Z0-9_-]{3,16}$/,
    ruleSummary: '3–16 chars; standard gamertag alphanumeric, underscore, or hyphen.',
    lookupUrl: (h) => `https://steamcommunity.com/id/${h.replace(/^@/, '')}`,
  },
  business: {
    id: 'business',
    label: 'Business / Brand',
    minLength: 3,
    maxLength: 25,
    pattern: /^[a-zA-Z0-9.-]{3,25}$/,
    ruleSummary: '3–25 clean domain-compatible characters (letters, numbers, hyphen, dot).',
    lookupUrl: (h) => `https://${h.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase()}.com`,
  },
};

export function cleanUsernameHandle(raw: string, platform: SocialPlatformId = 'general'): string {
  const noAt = raw.trim().replace(/^@+/, '');
  const rule = PLATFORM_USERNAME_RULES[platform] || PLATFORM_USERNAME_RULES.general;
  let cleaned = noAt.toLowerCase();
  if (platform === 'twitter-x') {
    cleaned = cleaned.replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
  } else if (platform === 'facebook') {
    cleaned = cleaned.replace(/[^a-z0-9.]+/g, '').replace(/\.{2,}/g, '.');
  } else {
    cleaned = cleaned.replace(/[^a-z0-9._-]+/g, '').replace(/\.{2,}/g, '.');
  }
  cleaned = cleaned.replace(/^\.+|\.+$/g, '');
  return cleaned.slice(0, rule.maxLength) || 'user';
}

export function validateUsernameSyntax(raw: string, platform: SocialPlatformId): {
  valid: boolean;
  normalized: string;
  length: number;
  issues: string[];
  officialLookupUrl: string;
} {
  const rule = PLATFORM_USERNAME_RULES[platform] || PLATFORM_USERNAME_RULES.general;
  const trimmed = raw.trim().replace(/^@+/, '');
  const issues: string[] = [];
  if (trimmed.length < rule.minLength) {
    issues.push(`Too short: minimum ${rule.minLength} characters for ${rule.label}.`);
  }
  if (trimmed.length > rule.maxLength) {
    issues.push(`Too long: maximum ${rule.maxLength} characters for ${rule.label}.`);
  }
  if (!rule.pattern.test(trimmed)) {
    issues.push(`Violates ${rule.label} character rules: ${rule.ruleSummary}`);
  }
  const normalized = trimmed || 'username';
  return {
    valid: issues.length === 0,
    normalized,
    length: trimmed.length,
    issues,
    officialLookupUrl: rule.lookupUrl(normalized),
  };
}

export function convertUsernameCases(raw: string): { label: string; value: string }[] {
  const tokens = raw
    .trim()
    .replace(/^@+/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const safe = tokens.length ? tokens : ['world', 'calc'];
  const lower = safe.map((t) => t.toLowerCase());
  const pascal = lower.map((t) => t[0].toUpperCase() + t.slice(1)).join('');
  const camel = lower[0] + lower.slice(1).map((t) => t[0].toUpperCase() + t.slice(1)).join('');
  return [
    { label: 'lowercase', value: lower.join('') },
    { label: 'snake_case', value: lower.join('_') },
    { label: 'dot.case', value: lower.join('.') },
    { label: 'kebab-case', value: lower.join('-') },
    { label: 'camelCase', value: camel },
    { label: 'PascalCase', value: pascal },
    { label: 'UPPER_SNAKE', value: lower.join('_').toUpperCase() },
  ];
}

export function generateUsernamesByCategory(
  preset: string,
  keyword: string,
  styleTag = 'Pro',
  seedOffset = 0
): { primary: string; handles: string[]; note: string } {
  const base = (keyword.trim() || 'nova').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'nova';
  const tag = (styleTag.trim() || 'pro').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'pro';
  const num = ((seedOffset % 89) + 11).toString();

  switch (preset) {
    case 'gaming-username-generator':
      return {
        primary: `${base}_gg${num}`,
        handles: [`${base}_gg`, `shadow_${base}`, `${base}fps`, `apex_${base}`, `${base}_xp${num}`, `titan_${base}`],
        note: 'Clean 3–16 char gamertag variants compatible with major FPS & RPG lobbies.',
      };
    case 'instagram-username-generator':
      return {
        primary: `${base}.studio`,
        handles: [`${base}.studio`, `the.${base}`, `${base}_daily`, `iam.${base}`, `${base}.journal`, `hey_${base}`],
        note: 'Compliant with Instagram 1–30 char dot/underscore rules (no trailing dots).',
      };
    case 'youtube-username-generator':
      return {
        primary: `@${base}hq`,
        handles: [`@${base}hq`, `@${base}studio`, `@the${base}`, `@${base}.official`, `@${base}guide`, `@${base}tv`],
        note: 'YouTube @handle ready (3–30 characters).',
      };
    case 'tiktok-username-generator':
      return {
        primary: `${base}.clips`,
        handles: [`${base}.clips`, `${base}_daily`, `real.${base}`, `${base}vibes`, `${base}.tok`, `${base}_${num}`],
        note: 'TikTok 2–24 character compliant handles.',
      };
    case 'facebook-username-generator':
      return {
        primary: `${base}.${tag}`,
        handles: [`${base}.${tag}`, `${base}official`, `the${base}page`, `${base}community`, `${base}.${num}`, `my${base}`],
        note: 'Facebook requires >=5 chars using letters, numbers, and periods only (no underscores).',
      };
    case 'twitter-x-username-generator':
      return {
        primary: `${base}_${tag}`.slice(0, 15),
        handles: [`${base}_${tag}`, `${base}hq`, `real_${base}`, `${base}_dev`, `${base}_${num}`, `hey_${base}`].map((h) => h.slice(0, 15)),
        note: 'X (Twitter) strict 4–15 character alphanumeric/underscore handles.',
      };
    case 'business-username-generator':
    case 'brand-name-generator': {
      const cap = base[0].toUpperCase() + base.slice(1);
      return {
        primary: `${cap}Works`,
        handles: [`${cap}Works`, `${cap}Lab`, `Bright${cap}`, `${cap}Flow`, `${cap}Scale`, `Pure${cap}`],
        note: 'Short, pronounceable brand names suitable for logos, domains, and social handles.',
      };
    }
    case 'nickname-generator': {
      const cap = base[0].toUpperCase() + base.slice(1);
      return {
        primary: `${cap}y`,
        handles: [`${cap}y`, `Captain ${cap}`, `${cap}Star`, `Sunny ${cap}`, `Mini ${cap}`, `${cap}Spark`],
        note: 'Friendly memorable nicknames for profiles and group chats.',
      };
    }
    case 'random-username-generator': {
      const adj = ['brisk', 'crisp', 'solar', 'swift', 'cedar', 'bright'];
      const nouns = ['spark', 'pulse', 'orbit', 'atlas', 'beacon', 'ridge'];
      const handles = adj.map((a, idx) => `${a}_${nouns[(idx + seedOffset) % nouns.length]}${idx + 11}`);
      return {
        primary: handles[0],
        handles,
        note: 'Random adjective + noun combinations with zero external tracking.',
      };
    }
    case 'stylish-username-generator': {
      const handles = [
        `★ ${base} ★`,
        `『${base}』`,
        `• ${base}.${tag} •`,
        `✦ ${base}_xp ✦`,
        `【${base}】`,
        `⚡ ${base}${num}`,
      ];
      return {
        primary: handles[0],
        handles,
        note: 'Clean Unicode decorative display names (check individual platform bio vs @handle restrictions).',
      };
    }
    default:
      return {
        primary: `${base}_${tag}`,
        handles: [`${base}_${tag}`, `${base}.${tag}`, `the_${base}`, `${base}hq`, `${base}_${num}`, `${base}official`],
        note: 'Clean cross-platform handle ideas.',
      };
  }
}
