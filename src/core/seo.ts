import { CATEGORIES, getPublishedTools } from './registry';
import { Locale, ToolDefinition } from './types';
import { getToolLocalizedMeta, hasGenuineTranslation } from './i18n';

export const STATIC_PUBLIC_PATHS: string[] = [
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
];

export function stripHiPrefix(path: string): string {
  const normalized = (path.startsWith('/') ? path : `/${path}`).replace(/\/+$/, '') || '/';
  if (normalized === '/hi') return '/';
  if (normalized.startsWith('/hi/')) return normalized.slice(3) || '/';
  return normalized;
}

export function buildLocalizedPath(path: string, locale: Locale): string {
  const base = stripHiPrefix(path);
  if (locale === 'hi' && hasGenuineTranslation(base, 'hi')) {
    return base === '/' ? '/hi' : `/hi${base}`;
  }
  return base;
}

export function getSiteDomain(): string {
  if (typeof process !== 'undefined' && process.env) {
    if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
    if (process.env.VITE_SITE_URL) return process.env.VITE_SITE_URL.replace(/\/+$/, '');
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://omnitoolspro.app';
}

export function buildCanonicalUrl(path: string, domain = getSiteDomain()): string {
  const cleanPath = path === '/' ? '/' : (path.startsWith('/') ? path : `/${path}`).replace(/\/+$/, '') || '/';
  return `${domain}${cleanPath}`;
}

export function buildHreflangLinks(path: string, domain = getSiteDomain()): { hrefLang: string; href: string }[] {
  const basePath = stripHiPrefix(path);
  const links: { hrefLang: string; href: string }[] = [
    { hrefLang: 'en', href: `${domain}${basePath}` },
    { hrefLang: 'x-default', href: `${domain}${basePath}` },
  ];
  // Strictly emit hreflang="hi" ONLY on pages with genuine Hindi localization
  if (hasGenuineTranslation(basePath, 'hi')) {
    links.splice(1, 0, {
      hrefLang: 'hi',
      href: `${domain}${basePath === '/' ? '/hi' : `/hi${basePath}`}`,
    });
  }
  return links;
}

export function buildToolJsonLd(tool: ToolDefinition, locale: Locale = 'en', domain = getSiteDomain()) {
  const localized = getToolLocalizedMeta(tool, locale);
  const canonical = buildCanonicalUrl(buildLocalizedPath(tool.canonicalUrl, locale), domain);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: localized.name,
        url: canonical,
        inLanguage: locale,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        description: locale === 'hi' ? localized.shortDescription : tool.seoDescription,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: locale === 'hi' ? 'होम' : 'Home', item: `${domain}${buildLocalizedPath('/', locale)}` },
          { '@type': 'ListItem', position: 2, name: tool.category, item: `${domain}${buildLocalizedPath(`/category/${tool.category}`, locale)}` },
          { '@type': 'ListItem', position: 3, name: localized.name, item: canonical },
        ],
      },
      ...(tool.faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: tool.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: faq.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };
}

export function generateRobotsTxt(domain = getSiteDomain()): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    '',
    `Sitemap: ${domain}/sitemap-index.xml`,
    `Sitemap: ${domain}/sitemap.xml`,
  ].join('\n');
}

function renderUrlSet(paths: string[], domain: string, lastMod: string): string {
  const urlNodes = paths
    .map((path) => {
      const loc = buildCanonicalUrl(path, domain);
      const isToolPage =
        path.startsWith('/tools/') ||
        path.startsWith('/video-tools/') ||
        path.startsWith('/audio-tools/') ||
        path.startsWith('/image-tools/');
      const priority = path === '/' ? '1.0' : isToolPage ? '0.9' : path.startsWith('/category/') ? '0.8' : '0.6';
      const alternates = buildHreflangLinks(path, domain)
        .map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt.hrefLang}" href="${alt.href}" />`)
        .join('\n');
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${lastMod}</lastmod>`,
        `    <changefreq>weekly</changefreq>`,
        `    <priority>${priority}</priority>`,
        alternates,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlNodes,
    '</urlset>',
  ].join('\n');
}

export interface MultiSitemapBundle {
  sitemapIndexXml: string;
  sitemapStaticXml: string;
  sitemapCategoriesXml: string;
  toolSitemaps: { filename: string; xml: string; urlCount: number }[];
  sitemapAllXml: string;
}

export function generateMultiSitemaps(
  domain = getSiteDomain(),
  lastMod = '2026-11-25',
  maxToolsPerFile = 500
): MultiSitemapBundle {
  const publishedTools = getPublishedTools();
  const categoryPaths = CATEGORIES.filter((c) => publishedTools.some((t) => t.category === c.id)).map(
    (c) => `/category/${c.slug}`
  );
  const toolPaths = publishedTools.map((t) => t.canonicalUrl);

  const sitemapStaticXml = renderUrlSet(STATIC_PUBLIC_PATHS, domain, lastMod);
  const sitemapCategoriesXml = renderUrlSet(categoryPaths, domain, lastMod);

  const toolSitemaps: { filename: string; xml: string; urlCount: number }[] = [];
  for (let i = 0; i < toolPaths.length; i += maxToolsPerFile) {
    const chunk = toolPaths.slice(i, i + maxToolsPerFile);
    const chunkIdx = Math.floor(i / maxToolsPerFile) + 1;
    toolSitemaps.push({
      filename: `sitemap-tools-${chunkIdx}.xml`,
      xml: renderUrlSet(chunk, domain, lastMod),
      urlCount: chunk.length,
    });
  }

  const childFilenames = ['sitemap-static.xml', 'sitemap-categories.xml', ...toolSitemaps.map((t) => t.filename)];
  const sitemapIndexXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...childFilenames.map(
      (f) => `  <sitemap>\n    <loc>${domain}/${f}</loc>\n    <lastmod>${lastMod}</lastmod>\n  </sitemap>`
    ),
    '</sitemapindex>',
  ].join('\n');

  const sitemapAllXml = renderUrlSet([...STATIC_PUBLIC_PATHS, ...categoryPaths, ...toolPaths], domain, lastMod);

  return {
    sitemapIndexXml,
    sitemapStaticXml,
    sitemapCategoriesXml,
    toolSitemaps,
    sitemapAllXml,
  };
}

export function generateSitemapXml(domain = getSiteDomain(), lastMod = '2026-11-25'): string {
  return generateMultiSitemaps(domain, lastMod).sitemapAllXml;
}
