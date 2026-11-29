import fs from 'node:fs';
import path from 'node:path';
import { getAllTools } from '../src/core/registry';
import { DEFAULT_PRODUCTION_SITE_URL, generateMultiSitemaps, generateRobotsTxt } from '../src/core/seo';
import { analyzeInventoryAndDiscovery, NON_CALCULATOR_DISCOVERY_BACKLOG } from '../src/core/discovery/toolDiscovery';

function csvEscape(val: string): string {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function runSeoAndInventoryGeneration(root = process.cwd()) {
  const publicDir = path.join(root, 'public');
  const docsDir = path.join(root, 'docs');
  fs.mkdirSync(publicDir, { recursive: true });
  fs.mkdirSync(docsDir, { recursive: true });

  const domain =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VITE_SITE_URL ||
    process.env.APP_URL ||
    DEFAULT_PRODUCTION_SITE_URL;

  // Clean up any stale sitemap-tools-*.xml before regenerating
  for (const file of fs.readdirSync(publicDir)) {
    if (/^sitemap-tools-\d+\.xml$/.test(file)) {
      fs.unlinkSync(path.join(publicDir, file));
    }
  }

  // 1. Multi-sitemap + robots.txt
  const todayIso = new Date().toISOString().slice(0, 10);
  const bundle = generateMultiSitemaps(domain, todayIso, 500);
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), generateRobotsTxt(domain), 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap-index.xml'), bundle.sitemapIndexXml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap-static.xml'), bundle.sitemapStaticXml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap-categories.xml'), bundle.sitemapCategoriesXml, 'utf8');
  for (const part of bundle.toolSitemaps) {
    fs.writeFileSync(path.join(publicDir, part.filename), part.xml, 'utf8');
  }
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), bundle.sitemapAllXml, 'utf8');

  // 2. Tool inventory JSON, CSV & automatic discovery report
  const tools = getAllTools();
  const inventory = tools.map((t, index) => ({
    index: index + 1,
    id: t.id,
    name: t.name,
    slug: t.slug,
    category: t.category,
    subcategory: t.subcategory,
    resultLayout: t.resultLayout,
    status: t.status,
    languages: t.languages.join('|'),
    canonicalUrl: t.canonicalUrl,
    examplesCount: t.examples.length,
    faqsCount: t.faqs.length,
    relatedTools: t.relatedTools.join('|'),
    seoTitle: t.seoTitle,
  }));

  fs.writeFileSync(path.join(docsDir, 'tool-inventory.json'), JSON.stringify(inventory, null, 2), 'utf8');

  const headers = Object.keys(inventory[0] || {});
  const csvLines = [
    headers.join(','),
    ...inventory.map((row) => headers.map((h) => csvEscape(String((row as Record<string, unknown>)[h] ?? ''))).join(',')),
  ];
  fs.writeFileSync(path.join(docsDir, 'tool-inventory.csv'), csvLines.join('\n'), 'utf8');

  const discoverySummary = analyzeInventoryAndDiscovery(tools);
  fs.writeFileSync(
    path.join(docsDir, 'tool-discovery-backlog.json'),
    JSON.stringify(
      {
        generatedAt: '2026-11-26',
        summary: discoverySummary,
        backlog: NON_CALCULATOR_DISCOVERY_BACKLOG,
      },
      null,
      2
    ),
    'utf8'
  );

  return {
    totalTools: tools.length,
    toolSitemapFiles: bundle.toolSitemaps.map((s) => `${s.filename} (${s.urlCount})`),
  };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('generate-seo-and-inventory.ts')) {
  const res = runSeoAndInventoryGeneration();
  console.log(
    `Generated public/robots.txt, sitemap-index.xml, sitemap-static.xml, sitemap-categories.xml, ${res.toolSitemapFiles.join(', ')}, docs/tool-inventory.{json,csv}, and docs/tool-discovery-backlog.json (${res.totalTools} tools).`
  );
}
