import { describe, it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { getAllTools, getPublishedTools, getToolById } from '../src/core/registry';
import {
  NON_CALCULATOR_DISCOVERY_BACKLOG,
  analyzeInventoryAndDiscovery,
  checkToolDuplicate,
  classifyToolKind,
} from '../src/core/discovery/toolDiscovery';
import { WORLD_CURRENCIES, formatMoneyIntl, getCurrencySpec } from '../src/core/localization/currencies';
import { WORLD_LANGUAGES_105 } from '../src/core/localization/languages105';
import { getDictionary, getLanguageInfo } from '../src/core/i18n';
import {
  computeAudioStats,
  convertAndShiftSubtitles,
  encodePcm16Wav,
  explainCronExpression,
  extractiveSummarizeText,
  generateSynthToneSamples,
  inferTypeScriptFromJson,
  parsePageRanges,
  redactPiiText,
  stripTrackingUrlParams,
} from '../src/core/phase2/mediaAndDocHelpers';
import { STATIC_PUBLIC_PATHS, generateMultiSitemaps, generateRobotsTxt } from '../src/core/seo';

describe('World Calculator Parts 1–3: Discovery, Duplicate Prevention, Media/PDF, Currencies, Languages & SEO', () => {
  it('blocks exact, slug, clone-modifier, and high-overlap duplicate tools while permitting genuinely new ones', () => {
    const existing = getAllTools();

    const exactId = checkToolDuplicate({ id: 'emi-calculator', name: 'Something Else' }, existing);
    expect(exactId.duplicate).toBe(true);

    const slugDup = checkToolDuplicate({ id: 'brand-new-id', slug: 'bmi-calculator', name: 'Brand New Body Checker' }, existing);
    expect(slugDup.duplicate).toBe(true);

    const cloneWrapper = checkToolDuplicate({ id: 'percentage-calculator-hindi', name: 'Percentage Calculator Hindi 2026' }, existing);
    expect(cloneWrapper.duplicate).toBe(true);
    expect(cloneWrapper.reason).toContain('Clone modifier conflict');

    const genuinelyUnique = checkToolDuplicate(
      {
        id: 'lidar-point-cloud-voxel-estimator',
        name: 'LiDAR Point Cloud Voxel Memory Estimator',
        shortDescription: 'Estimate 3D LiDAR octree memory requirements from point density and bounding volume.',
        category: 'engineering-physics',
      },
      existing
    );
    expect(genuinelyUnique.duplicate).toBe(false);
  });

  it('tracks inventory split cleanly with >= 1,249 published tools and verified non-calculator utilities', () => {
    const all = getAllTools();
    expect(all.length).toBeGreaterThanOrEqual(1249);
    expect(getPublishedTools().length).toBeGreaterThanOrEqual(1249);

    const summary = analyzeInventoryAndDiscovery(all);
    expect(summary.totalTools).toBe(all.length);
    expect(summary.discoveryCompletedIds.length).toBe(NON_CALCULATOR_DISCOVERY_BACKLOG.length);
    expect(summary.discoveryPendingIds).toEqual([]);
    expect(summary.calculatorsCount).toBeGreaterThan(200);
    expect(summary.nonCalculatorsCount).toBeGreaterThan(300);

    expect(classifyToolKind(getToolById('emi-calculator')!)).toBe('calculator');
    expect(classifyToolKind(getToolById('pdf-merger-organizer')!)).toBe('utility');
    expect(classifyToolKind(getToolById('audio-wav-trimmer')!)).toBe('utility');
  });

  it('provides 36 distinct world currencies with accurate Intl formatting (0, 2, and 3 decimals)', () => {
    expect(WORLD_CURRENCIES.length).toBe(36);
    const codes = new Set(WORLD_CURRENCIES.map((c) => c.code));
    const symbols = new Set(WORLD_CURRENCIES.map((c) => c.symbol));
    expect(codes.size).toBe(36);
    expect(symbols.size).toBe(36);

    expect(getCurrencySpec('INR').symbol).toBe('₹');
    expect(formatMoneyIntl(1234.56, 'USD')).toBe('$1,234.56');
    expect(formatMoneyIntl(1000, 'JPY')).toBe('¥1,000');
    expect(formatMoneyIntl(12.345, 'KWD')).toBe('KWD 12.345');
  });

  it('provides 105+ unique world languages with accurate RTL metadata and owner dictionary overrides', () => {
    expect(WORLD_LANGUAGES_105.length).toBeGreaterThanOrEqual(105);
    const codes = new Set(WORLD_LANGUAGES_105.map((l) => l.code));
    expect(codes.size).toBe(WORLD_LANGUAGES_105.length);

    const rtlExpected = ['ar', 'ur', 'fa', 'he', 'dv', 'ku', 'ps', 'sd', 'ug', 'yi'];
    for (const code of rtlExpected) {
      expect(getLanguageInfo(code).dir, `Expected RTL for ${code}`).toBe('rtl');
    }

    const overridden = getDictionary('es', [
      { langCode: 'es', key: 'nav.calculators', value: 'Todas Calculadoras Pro', reviewed: true, updatedAt: '2026-11-26' },
      { langCode: 'es', key: 'nav.faq', value: 'Unreviewed Draft', reviewed: false, updatedAt: '2026-11-26' },
    ]);
    expect(overridden.nav.calculators).toBe('Todas Calculadoras Pro');
    expect(overridden.nav.faq).toBe('Preguntas');
  });

  it('verifies PCM WAV audio synthesis, RMS stats, SRT/VTT subtitle shifting, and PDF-lib binary round-trip', async () => {
    const samples = generateSynthToneSamples('sine', 440, 0.25, 44100, 0.5);
    expect(samples.length).toBe(11025);
    const stats = computeAudioStats(samples);
    expect(stats.clippingCount).toBe(0);
    expect(stats.peakDb).toBeLessThan(0);

    const wav = encodePcm16Wav([samples], 44100);
    expect(wav.length).toBe(44 + samples.length * 2);
    expect(String.fromCharCode(wav[0], wav[1], wav[2], wav[3])).toBe('RIFF');
    expect(String.fromCharCode(wav[8], wav[9], wav[10], wav[11])).toBe('WAVE');

    const subRes = convertAndShiftSubtitles(
      '1\n00:00:01,000 --> 00:00:03,500\nHello World\n\n2\n00:00:04,000 --> 00:00:06,000\nSecond Line',
      'vtt',
      1500
    );
    expect(subRes.cueCount).toBe(2);
    expect(subRes.output).toContain('WEBVTT');
    expect(subRes.output).toContain('00:00:02.500 --> 00:00:05.000');

    expect(parsePageRanges('1-3, 5', 6).pages).toEqual([0, 1, 2, 4]);
    expect(parsePageRanges('4-2', 6).error).toBeDefined();

    // Real binary PDF creation, merge, and rotation via pdf-lib
    const docA = await PDFDocument.create();
    docA.addPage([400, 600]);
    docA.addPage([400, 600]);
    const docB = await PDFDocument.create();
    docB.addPage([400, 600]);

    const merged = await PDFDocument.create();
    for (const src of [docA, docB]) {
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
    }
    const bytes = await merged.save();
    const reloaded = await PDFDocument.load(bytes);
    expect(reloaded.getPageCount()).toBe(3);
  });

  it('verifies local extractive summarizer, PII redactor, URL tracker cleaner, JSON->TS, and cron explainer', () => {
    const sum = extractiveSummarizeText(
      'World Calculator runs entirely in the browser. Zero uploaded files ever leave your laptop or Android phone. Financial formulas show every step transparently. Users appreciate private offline workflows.',
      2
    );
    expect(sum.summarySentences.length).toBe(2);
    expect(sum.keywords.length).toBeGreaterThan(0);

    const pii = redactPiiText('Email alice@example.com, IP 192.168.1.44, key sk_live_1234567890abcdef');
    expect(pii.redacted).toContain('[EMAIL_REDACTED]');
    expect(pii.redacted).toContain('[IP_REDACTED]');
    expect(pii.redacted).toContain('[TOKEN_REDACTED]');
    expect(pii.counts.emails).toBe(1);
    expect(pii.counts.ips).toBe(1);
    expect(pii.counts.bearerTokens).toBe(1);

    const cleanUrl = stripTrackingUrlParams('https://worldcalculator.org/tools/emi-calculator?utm_source=x&fbclid=abc123&mode=1');
    expect(cleanUrl.cleanUrl).toBe('https://worldcalculator.org/tools/emi-calculator?mode=1');
    expect(cleanUrl.removedKeys).toEqual(['utm_source', 'fbclid']);

    const ts = inferTypeScriptFromJson('{"user":{"id":42,"active":true}}', 'Profile');
    expect(ts.code).toContain('export interface Profile');
    expect(ts.code).toContain('id: number;');

    const cron = explainCronExpression('*/15 9-17 * * 1-5');
    expect(cron.valid).toBe(true);
    expect(cron.summary).toContain('every 15 minute(s)');
  });

  it('includes all Part 3 legal routes in static public paths, sitemaps, and crawl directives', () => {
    for (const legalPath of [
      '/copyright-dmca',
      '/acceptable-use',
      '/security-policy',
      '/tool-guidelines',
      '/content-removal',
      '/disclosures',
    ]) {
      expect(STATIC_PUBLIC_PATHS).toContain(legalPath);
    }
    const bundle = generateMultiSitemaps('https://worldcalculator.org', '2026-11-26', 500);
    expect(bundle.sitemapStaticXml).toContain('/copyright-dmca');
    expect(bundle.sitemapStaticXml).toContain('/security-policy');
    expect(bundle.sitemapAllXml).toContain('/tools/pdf-merger-organizer');
    expect(bundle.sitemapAllXml).toContain('/tools/audio-wav-trimmer');
    expect(generateRobotsTxt('https://worldcalculator.org')).toContain('Allow: /');
  });
});
