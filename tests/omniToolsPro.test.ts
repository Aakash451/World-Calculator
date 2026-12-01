import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { getAllTools, getToolByPath } from '../src/core/registry';
import { buildOmniStudioTools } from '../src/core/phase2/domainOmniStudioTools';
import { PHASE2_HI_ENTRIES } from '../src/core/phase2';
import { checkToolDuplicate } from '../src/core/discovery/toolDiscovery';
import { generateMultiSitemaps, generateRobotsTxt, STATIC_PUBLIC_PATHS } from '../src/core/seo';

describe('WORLD CALCULATOR Media Studios, Live-Domain Sitemaps & Blank Basic Calculator', () => {
  it('registers all 40 unique studio tools across /video-tools, /audio-tools, and /image-tools with Hindi coverage', () => {
    const studio = buildOmniStudioTools();
    expect(studio.tools.length).toBe(40);

    const videoTools = studio.tools.filter((t) => t.canonicalUrl.startsWith('/video-tools/'));
    const audioTools = studio.tools.filter((t) => t.canonicalUrl.startsWith('/audio-tools/'));
    const imageTools = studio.tools.filter((t) => t.canonicalUrl.startsWith('/image-tools/'));

    expect(videoTools.length).toBe(10);
    expect(audioTools.length).toBe(20);
    expect(imageTools.length).toBe(10);

    const studioIdSet = new Set(studio.tools.map((t) => t.id));
    const allTools = getAllTools();
    const priorTools = allTools.filter((t) => !studioIdSet.has(t.id));
    expect(priorTools.length).toBe(1358);

    for (const t of studio.tools) {
      expect(getToolByPath(t.canonicalUrl)?.id).toBe(t.id);
      expect(PHASE2_HI_ENTRIES[t.id]?.name).toBeTruthy();
      expect(PHASE2_HI_ENTRIES[t.id]?.shortDescription).toBeTruthy();

      const dup = checkToolDuplicate(
        {
          id: t.id,
          slug: t.slug,
          name: t.name,
          shortDescription: t.shortDescription,
          formula: t.formula,
          category: t.category,
        },
        priorTools
      );
      expect(dup.duplicate, `Studio tool ${t.id} collided with prior registry: ${dup.reason}`).toBe(false);
    }
  });

  it('generates Google Search Console ready sitemaps & robots.txt dynamically for the live runtime domain', () => {
    const liveOrigin = 'https://world-calculator.aakashsuryavanshi834.workers.dev';
    const bundle = generateMultiSitemaps(liveOrigin, '2026-11-30', 500);

    expect(bundle.sitemapIndexXml).toContain(`${liveOrigin}/sitemap-tools-1.xml`);
    expect(bundle.sitemapIndexXml).toContain(`${liveOrigin}/sitemap-tools-3.xml`);
    expect(bundle.sitemapAllXml).toContain(`${liveOrigin}/typing-master`);
    expect(bundle.sitemapAllXml).toContain(`${liveOrigin}/video-tools/youtube-downloader`);
    expect(bundle.sitemapAllXml).toContain(`${liveOrigin}/audio-tools/hd-song-editor`);
    expect(bundle.sitemapAllXml).toContain(`${liveOrigin}/audio-tools/120d-audio-editor`);
    expect(bundle.sitemapAllXml).toContain(`${liveOrigin}/image-tools/background-remover`);
    expect(bundle.sitemapAllXml).toContain('hreflang="hi"');
    expect(bundle.sitemapAllXml).not.toContain('omnitoolspro.app');
    expect(bundle.sitemapAllXml).not.toContain('run.app');

    const totalUrlCount = bundle.toolSitemaps.reduce((s, c) => s + c.urlCount, 0);
    expect(totalUrlCount).toBe(1398);
    expect(STATIC_PUBLIC_PATHS.length).toBe(23);

    const robots = generateRobotsTxt(liveOrigin);
    expect(robots).toContain(`Sitemap: ${liveOrigin}/sitemap-index.xml`);
    expect(robots).toContain(`Sitemap: ${liveOrigin}/sitemap.xml`);
    expect(robots).toContain('Disallow: /admin');
  });

  it('initializes HomeCalculatorWidget cleanly blank without pre-filled example expressions', () => {
    const src = fs.readFileSync(path.join(process.cwd(), 'src/components/HomeCalculatorWidget.tsx'), 'utf8');
    expect(src).not.toContain('125 * 8 + 45');
    expect(src).not.toContain("'1045'");
    expect(src).toContain("useState<string>('')");
  });
});
