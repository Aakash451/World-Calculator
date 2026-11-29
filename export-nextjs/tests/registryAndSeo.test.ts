import { describe, it, expect } from 'vitest';
import { getAllTools, getPublishedTools, searchTools, validateRegistry } from '../src/core/registry';
import {
  buildCanonicalUrl,
  buildHreflangLinks,
  buildLocalizedPath,
  generateMultiSitemaps,
  generateRobotsTxt,
  generateSitemapXml,
} from '../src/core/seo';
import { getTranslationCoverage } from '../src/core/i18n';

describe('Central Tool Registry, Examples, Search & SEO (Phase 2)', () => {
  it('contains 1,000+ real published tools and passes registry validation with zero errors', () => {
    const all = getAllTools();
    const published = getPublishedTools();
    expect(all.length).toBeGreaterThanOrEqual(1000);
    expect(published.length).toBeGreaterThanOrEqual(1000);

    const report = validateRegistry(all);
    expect(report.errors).toEqual([]);
    expect(report.valid).toBe(true);
  });

  it('verifies every tool example across all 1,000+ tools against live calculation logic', () => {
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    for (const tool of getAllTools()) {
      for (const ex of tool.examples) {
        const v = tool.validate(ex.inputs);
        expect(v.valid, `Example "${ex.title}" in ${tool.id} failed validation: ${JSON.stringify(v.errors)}`).toBe(true);
        const result = tool.calculate(ex.inputs);
        if (tool.id === 'password-generator') {
          expect(result.primary.value.length).toBeGreaterThan(0);
        } else if (tool.id === 'uuid-v4-generator') {
          expect(result.primary.value).toMatch(uuidRe);
        } else {
          expect(result.primary.value, `Mismatch for ${tool.id} example "${ex.title}"`).toBe(ex.finalOutput);
        }
      }
    }
  });

  it('ranks search queries accurately across Phase 1 and Phase 2 tools', () => {
    const emiHits = searchTools('emi');
    expect(emiHits[0]?.id).toBe('emi-calculator');

    const wcagHits = searchTools('wcag contrast');
    expect(wcagHits[0]?.id).toBe('wcag-contrast-checker');

    const qrHits = searchTools('qr');
    expect(qrHits[0]?.id).toBe('qr-code-generator');
  });

  it('generates chunked multi-sitemaps (<= 500 URLs per chunk) and blocks /admin in robots.txt', () => {
    const bundle = generateMultiSitemaps('https://worldcalculator.org', '2026-11-25', 500);
    expect(bundle.toolSitemaps.length).toBeGreaterThanOrEqual(3);
    for (const chunk of bundle.toolSitemaps) {
      expect(chunk.urlCount).toBeLessThanOrEqual(500);
      expect(chunk.xml).toContain('<urlset');
    }
    expect(bundle.sitemapIndexXml).toContain('sitemap-tools-1.xml');
    expect(bundle.sitemapStaticXml).toContain('/report-problem');
    expect(bundle.sitemapStaticXml).not.toContain('/admin');

    const sitemap = generateSitemapXml('https://worldcalculator.org');
    expect(sitemap).toContain('<loc>https://worldcalculator.org/tools/emi-calculator</loc>');
    expect(sitemap).toContain('hreflang="hi"');

    const robots = generateRobotsTxt('https://worldcalculator.org');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap: https://worldcalculator.org/sitemap-index.xml');
  });

  it('emits self-referencing canonical URLs and mutual hreflang links for English and Hindi routes', () => {
    const hiPath = buildLocalizedPath('/tools/emi-calculator', 'hi');
    expect(hiPath).toBe('/hi/tools/emi-calculator');
    expect(buildCanonicalUrl(hiPath, 'https://worldcalculator.org')).toBe('https://worldcalculator.org/hi/tools/emi-calculator');

    const alts = buildHreflangLinks('/hi/tools/emi-calculator', 'https://worldcalculator.org');
    expect(alts).toEqual([
      { hrefLang: 'en', href: 'https://worldcalculator.org/tools/emi-calculator' },
      { hrefLang: 'hi', href: 'https://worldcalculator.org/hi/tools/emi-calculator' },
      { hrefLang: 'x-default', href: 'https://worldcalculator.org/tools/emi-calculator' },
    ]);

    const homeAlts = buildHreflangLinks('/hi', 'https://worldcalculator.org');
    expect(homeAlts).toEqual([
      { hrefLang: 'en', href: 'https://worldcalculator.org/' },
      { hrefLang: 'hi', href: 'https://worldcalculator.org/hi' },
      { hrefLang: 'x-default', href: 'https://worldcalculator.org/' },
    ]);
  });

  it('tracks Hindi translation coverage honestly across 1,000+ tools', () => {
    const hiCov = getTranslationCoverage('hi');
    expect(hiCov.uiChromeCoveragePct).toBe(100);
    expect(hiCov.toolSummariesTranslated).toBe(hiCov.totalPublishedTools);
    expect(hiCov.longFormArticlesTranslated).toBe(0);
    expect(hiCov.fallbackLanguage).toBe('en');
  });
});
