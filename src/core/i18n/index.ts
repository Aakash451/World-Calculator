import { Locale, SupportedLanguageInfo, ToolDefinition, TranslationOverrideEntry } from '../types';
import { enDictionary, TranslationDictionary } from './en';
import { hiDictionary } from './hi';
import { EXTRA_UI_PACKS } from './extraPacks';
import { WORLD_LANGUAGES_105 } from '../localization/languages105';
import { getPublishedTools } from '../registry';

export const SUPPORTED_LANGUAGES: SupportedLanguageInfo[] = WORLD_LANGUAGES_105;

export function getLanguageInfo(code: string): SupportedLanguageInfo {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function getDictionary(
  localeOrCode: string,
  ownerOverrides: TranslationOverrideEntry[] = []
): TranslationDictionary {
  const code = (localeOrCode || 'en').trim();
  let base: TranslationDictionary;

  if (code === 'en') {
    base = enDictionary;
  } else if (code === 'hi') {
    base = {
      ...enDictionary,
      ...hiDictionary,
      nav: { ...enDictionary.nav, ...(hiDictionary.nav ?? {}) },
      home: { ...enDictionary.home, ...(hiDictionary.home ?? {}) },
      tool: { ...enDictionary.tool, ...(hiDictionary.tool ?? {}) },
      theme: { ...enDictionary.theme, ...(hiDictionary.theme ?? {}) },
      language: { ...enDictionary.language, ...(hiDictionary.language ?? {}) },
      footer: { ...enDictionary.footer, ...(hiDictionary.footer ?? {}) },
      pagination: { ...enDictionary.pagination, ...(hiDictionary.pagination ?? {}) },
      categories: { ...enDictionary.categories, ...(hiDictionary.categories ?? {}) },
      toolNames: { ...enDictionary.toolNames, ...(hiDictionary.toolNames ?? {}) },
    };
  } else {
    const pack = EXTRA_UI_PACKS[code];
    const info = getLanguageInfo(code);
    const defaultNotice =
      pack?.tool?.fallbackNotice ??
      `${info.nativeName} (${info.englishName}) regional number formatting & script direction (${info.dir.toUpperCase()}) active. Unreviewed UI copy displays in English.`;

    base = {
      ...enDictionary,
      nav: { ...enDictionary.nav, ...(pack?.nav ?? {}) },
      home: { ...enDictionary.home, ...(pack?.home ?? {}) },
      tool: {
        ...enDictionary.tool,
        ...(pack?.tool ?? {}),
        fallbackNotice: defaultNotice,
      },
      theme: { ...enDictionary.theme, ...(pack?.theme ?? {}) },
      language: { ...enDictionary.language, ...(pack?.language ?? {}) },
      footer: { ...enDictionary.footer, ...(pack?.footer ?? {}) },
      pagination: { ...enDictionary.pagination, ...(pack?.pagination ?? {}) },
    };
  }

  const relevant = ownerOverrides.filter((o) => o.reviewed && o.langCode === code);
  if (relevant.length === 0) return base;

  const cloned: TranslationDictionary = {
    ...base,
    nav: { ...base.nav },
    home: { ...base.home },
    tool: { ...base.tool },
    theme: { ...base.theme },
    language: { ...base.language },
    footer: { ...base.footer },
    pagination: { ...base.pagination },
    categories: { ...base.categories },
  };
  for (const ov of relevant) {
    const [section, field] = ov.key.split('.');
    if (!field) continue;
    const targetSection = (cloned as unknown as Record<string, Record<string, string>>)[section];
    if (targetSection && typeof targetSection === 'object' && field in targetSection) {
      targetSection[field] = ov.value;
    }
  }
  return cloned;
}

export function getToolLocalizedMeta(
  tool: ToolDefinition,
  locale: Locale,
  adminHiOverride?: { name?: string; shortDescription?: string }
): {
  name: string;
  shortDescription: string;
  whatIsThisTool: string;
  howToUseIt: string;
  isPartiallyTranslated: boolean;
} {
  if (locale === 'hi') {
    const entry = hiDictionary.toolNames?.[tool.id];
    const name = adminHiOverride?.name || entry?.name;
    const shortDescription = adminHiOverride?.shortDescription || entry?.shortDescription;
    if (name && shortDescription) {
      return {
        name,
        shortDescription,
        whatIsThisTool: entry?.whatIsThisTool || `${name}: ${shortDescription}`,
        howToUseIt: entry?.howToUseIt || tool.howToUseIt,
        isPartiallyTranslated: true,
      };
    }
  }
  return {
    name: tool.name,
    shortDescription: tool.shortDescription,
    whatIsThisTool: tool.whatIsThisTool,
    howToUseIt: tool.howToUseIt,
    isPartiallyTranslated: false,
  };
}

export const TRANSLATED_HI_STATIC_ROUTES = new Set<string>([
  '/',
  '/calculators',
  '/about',
  '/contact',
  '/customer-care',
  '/privacy',
  '/terms',
  '/disclaimer',
  '/cookies',
  '/accessibility',
  '/copyright-dmca',
  '/acceptable-use',
  '/security-policy',
  '/tool-guidelines',
  '/content-removal',
  '/disclosures',
  '/faq',
  '/sitemap',
  '/suggest-tool',
  '/report-problem',
  '/how-to-use',
  '/features',
  '/why-choose-us',
]);

export function hasGenuineTranslation(path: string, locale: Locale): boolean {
  if (locale === 'en') return true;
  if (locale !== 'hi') return false;
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (TRANSLATED_HI_STATIC_ROUTES.has(clean)) return true;
  if (clean.startsWith('/category/')) return true;
  if (clean.startsWith('/tools/')) {
    const slug = clean.slice('/tools/'.length);
    return Boolean(hiDictionary.toolNames?.[slug]);
  }
  if (
    clean.startsWith('/video-tools/') ||
    clean.startsWith('/audio-tools/') ||
    clean.startsWith('/image-tools/')
  ) {
    const slug = clean.split('/')[2] || '';
    return Boolean(
      hiDictionary.toolNames?.[`omni-${slug}`] || hiDictionary.toolNames?.[slug]
    );
  }
  return false;
}

export interface TranslationCoverageReport {
  locale: Locale;
  uiChromeCoveragePct: number;
  toolSummariesTranslated: number;
  totalPublishedTools: number;
  longFormArticlesTranslated: number;
  fallbackLanguage: Locale;
}

export function getTranslationCoverage(locale: Locale): TranslationCoverageReport {
  const published = getPublishedTools();
  if (locale === 'en') {
    return {
      locale: 'en',
      uiChromeCoveragePct: 100,
      toolSummariesTranslated: published.length,
      totalPublishedTools: published.length,
      longFormArticlesTranslated: published.length,
      fallbackLanguage: 'en',
    };
  }

  const enUiSections = [
    ...Object.keys(enDictionary.nav),
    ...Object.keys(enDictionary.home),
    ...Object.keys(enDictionary.tool),
    ...Object.keys(enDictionary.theme),
    ...Object.keys(enDictionary.language),
    ...Object.keys(enDictionary.footer),
    ...Object.keys(enDictionary.pagination),
    ...Object.keys(enDictionary.categories),
  ];
  const hiUiSections = new Set([
    ...Object.keys(hiDictionary.nav ?? {}),
    ...Object.keys(hiDictionary.home ?? {}),
    ...Object.keys(hiDictionary.tool ?? {}),
    ...Object.keys(hiDictionary.theme ?? {}),
    ...Object.keys(hiDictionary.language ?? {}),
    ...Object.keys(hiDictionary.footer ?? {}),
    ...Object.keys(hiDictionary.pagination ?? {}),
    ...Object.keys(hiDictionary.categories ?? {}),
  ]);
  const matchedUiKeys = enUiSections.filter((k) => hiUiSections.has(k)).length;
  const uiPct = Math.round((matchedUiKeys / enUiSections.length) * 100);
  const translatedToolsCount = published.filter((t) => Boolean(hiDictionary.toolNames?.[t.id])).length;

  return {
    locale: 'hi',
    uiChromeCoveragePct: uiPct,
    toolSummariesTranslated: translatedToolsCount,
    totalPublishedTools: published.length,
    longFormArticlesTranslated: 0,
    fallbackLanguage: 'en',
  };
}

const VALIDATION_ERROR_HI_MAP: Record<string, string> = {
  'Select a valid percentage calculation mode.': 'कृपया मान्य प्रतिशत गणना मोड चुनें।',
  'Enter a valid numeric value.': 'कृपया एक मान्य संख्या दर्ज करें।',
  'Total / base value cannot be zero.': 'कुल / आधार मान शून्य (0) नहीं हो सकता।',
  'Initial value cannot be zero for percentage change.': 'प्रतिशत परिवर्तन के लिए प्रारंभिक मान शून्य (0) नहीं हो सकता।',
  'Provide input payload to process.': 'कृपया प्रोसेस करने के लिए इनपुट मान दर्ज करें।',
  'Enter a whole 3-digit HTTP status code between 100 and 599.': '100 से 599 के बीच एक मान्य 3-अंकीय पूर्णांक HTTP स्टेटस कोड दर्ज करें।',
  'HTTP status code must be an integer between 100 and 599.': 'HTTP स्टेटस कोड 100 से 599 के बीच एक पूर्णांक होना चाहिए।',
  'Enter two positive font sizes in px separated by comma (e.g., 16, 28) with max >= min.': 'कॉमा से अलग किए गए दो धनात्मक फ़ॉन्ट आकार px में दर्ज करें (जैसे 16, 28) जहाँ max >= min हो।',
  'Enter two positive viewport widths in px (e.g., 375, 1280) with max > min.': 'कॉमा से अलग की गई दो धनात्मक व्यूपोर्ट चौड़ाई px में दर्ज करें (जैसे 375, 1280) जहाँ max > min हो।',
  'Enter containerPx, columns, gapPx separated by commas (e.g., 1200, 4, 24).': 'कॉमा से अलग करके containerPx, columns, gapPx दर्ज करें (जैसे 1200, 4, 24)।',
  'Container width must be greater than 0 px.': 'कंटेनर की चौड़ाई 0 px से अधिक होनी चाहिए।',
  'Column count must be a whole integer between 1 and 100.': 'कॉलम की संख्या 1 से 100 के बीच एक पूर्णांक होनी चाहिए।',
  'Gap spacing cannot be negative.': 'गैप की दूरी ऋणात्मक (negative) नहीं हो सकती।',
  'Container width must exceed total gap spacing ((cols - 1) × gap).': 'कंटेनर की चौड़ाई कुल गैप ((cols - 1) × gap) से अधिक होनी चाहिए।',
  'Enter two viewport values separated by comma (e.g., 50vw, 100vh).': 'कॉमा से अलग किए गए दो व्यूपोर्ट मान दर्ज करें (जैसे 50vw, 100vh)।',
  'Enter valid numeric vw/vh percentages (e.g., 50vw, 100vh).': 'कृपया मान्य संख्यात्मक vw/vh प्रतिशत मान दर्ज करें (जैसे 50vw, 100vh)।',
  'Viewport percentages must be between 0 and 10,000.': 'व्यूपोर्ट प्रतिशत 0 से 10,000 के बीच होना चाहिए।',
  'Enter two positive screen dimensions in px (e.g., 1440, 900).': 'कॉमा से अलग किए गए दो धनात्मक स्क्रीन आयाम px में दर्ज करें (जैसे 1440, 900)।',
  'Enter a whole TCP/UDP port integer between 0 and 65535.': '0 से 65535 के बीच एक पूर्णांक TCP/UDP पोर्ट नंबर दर्ज करें।',
  'Port number must be an integer between 0 and 65535.': 'पोर्ट नंबर 0 से 65535 के बीच एक पूर्णांक होना चाहिए।',
  'Enter a whole integer PRNG seed (e.g., 42).': 'कृपया एक पूर्णांक PRNG सीड दर्ज करें (जैसे 42)।',
  'Enter Count, Min, Max as integers separated by commas (e.g., 8, 1, 100).': 'कॉमा से अलग किए गए पूर्णांक Count, Min, Max दर्ज करें (जैसे 8, 1, 100)।',
  'Count must be a whole integer between 1 and 50.': 'Count मान 1 से 50 के बीच एक पूर्णांक होना चाहिए।',
  'Min and Max must be whole integers with Min <= Max.': 'Min और Max पूर्णांक होने चाहिए जहाँ Min <= Max हो।',
};

export function localizeValidationError(message: string | undefined, locale: Locale): string | undefined {
  if (!message) return undefined;
  if (locale !== 'hi') return message;
  if (VALIDATION_ERROR_HI_MAP[message]) return VALIDATION_ERROR_HI_MAP[message];
  const extraPrefix = 'Enter a valid value for ';
  if (message.startsWith(extraPrefix)) {
    const field = message.slice(extraPrefix.length).replace(/\.$/, '');
    return `"${field}" के लिए एक मान्य मान दर्ज करें।`;
  }
  if (/Enter a positive|greater than 0/i.test(message)) {
    return `शून्य से बड़ी एक मान्य धनात्मक संख्या दर्ज करें (${message})।`;
  }
  if (/valid integer|whole number/i.test(message)) {
    return `कृपया एक मान्य पूर्णांक दर्ज करें (${message})।`;
  }
  if (/valid numeric|valid number/i.test(message)) {
    return `कृपया एक मान्य संख्यात्मक मान दर्ज करें (${message})।`;
  }
  return `अमान्य इनपुट: ${message}`;
}
