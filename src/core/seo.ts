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

export const SITE_BRAND_NAME = 'WORLD CALCULATOR';
export const DEFAULT_PRODUCTION_SITE_URL = 'https://world-calculator.aakashsuryavanshi834.workers.dev';

export function getSiteDomain(): string {
  if (typeof process !== 'undefined' && process.env) {
    const nextUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (nextUrl && !nextUrl.includes('run.app')) return nextUrl.replace(/\/+$/, '');
    const viteUrl = process.env.VITE_SITE_URL?.trim();
    if (viteUrl && !viteUrl.includes('run.app')) return viteUrl.replace(/\/+$/, '');
    const appUrl = process.env.APP_URL?.trim();
    if (appUrl && !appUrl.includes('run.app') && !appUrl.includes('localhost')) return appUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (!origin.includes('localhost') && !origin.includes('127.0.0.1') && !origin.includes('run.app')) {
      return origin.replace(/\/+$/, '');
    }
  }
  return DEFAULT_PRODUCTION_SITE_URL;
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

export function buildOrganizationAndWebsiteGraph(domain = getSiteDomain(), locale: Locale = 'en') {
  return [
    {
      '@type': 'Organization',
      '@id': `${domain}/#organization`,
      name: SITE_BRAND_NAME,
      url: `${domain}/`,
      logo: `${domain}/logo.svg`,
      email: 'aakashsuryavanshi860@gmail.com',
    },
    {
      '@type': 'WebSite',
      '@id': `${domain}/#website`,
      name: SITE_BRAND_NAME,
      url: `${domain}/`,
      inLanguage: locale,
      publisher: { '@id': `${domain}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${domain}/calculators?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export interface PageJsonLdOptions {
  title: string;
  description: string;
  canonicalPath: string;
  locale?: Locale;
  pageType?: 'WebPage' | 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'FAQPage';
  breadcrumbs?: { name: string; path: string }[];
  faqs?: { question: string; answer: string }[];
  includeSoftwareApp?: boolean;
  domain?: string;
}

export function buildPageJsonLd({
  title,
  description,
  canonicalPath,
  locale = 'en',
  pageType = 'WebPage',
  breadcrumbs = [],
  faqs = [],
  includeSoftwareApp = false,
  domain = getSiteDomain(),
}: PageJsonLdOptions) {
  const canonical = buildCanonicalUrl(canonicalPath, domain);
  const crumbItems =
    breadcrumbs.length > 0
      ? breadcrumbs
      : [
          { name: locale === 'hi' ? 'होम' : 'Home', path: buildLocalizedPath('/', locale) },
          ...(stripHiPrefix(canonicalPath) !== '/'
            ? [{ name: title.split(' | ')[0].split(' — ')[0], path: canonicalPath }]
            : []),
        ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...buildOrganizationAndWebsiteGraph(domain, locale),
      {
        '@type': pageType,
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: title,
        description,
        inLanguage: locale,
        isPartOf: { '@id': `${domain}/#website` },
        about: { '@id': `${domain}/#organization` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbItems.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: buildCanonicalUrl(b.path, domain),
        })),
      },
      ...(includeSoftwareApp
        ? [
            {
              '@type': 'SoftwareApplication',
              name: SITE_BRAND_NAME,
              url: canonical,
              inLanguage: locale,
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'All',
              isAccessibleForFree: true,
              description,
              publisher: { '@id': `${domain}/#organization` },
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'USD',
              },
            },
          ]
        : []),
      ...(faqs.length > 0
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: faqs.map((faq) => ({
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

export function buildToolJsonLd(tool: ToolDefinition, locale: Locale = 'en', domain = getSiteDomain()) {
  const localized = getToolLocalizedMeta(tool, locale);
  const canonical = buildCanonicalUrl(buildLocalizedPath(tool.canonicalUrl, locale), domain);
  const description = locale === 'hi' ? localized.shortDescription : tool.seoDescription;
  const isMedia =
    tool.canonicalUrl.startsWith('/video-tools/') ||
    tool.canonicalUrl.startsWith('/audio-tools/') ||
    tool.canonicalUrl.startsWith('/image-tools/');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...buildOrganizationAndWebsiteGraph(domain, locale),
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: locale === 'hi' ? `${localized.name} | ${SITE_BRAND_NAME}` : tool.seoTitle,
        description,
        inLanguage: locale,
        isPartOf: { '@id': `${domain}/#website` },
        publisher: { '@id': `${domain}/#organization` },
      },
      {
        '@type': 'SoftwareApplication',
        name: localized.name,
        url: canonical,
        inLanguage: locale,
        applicationCategory: isMedia ? 'MultimediaApplication' : 'UtilitiesApplication',
        operatingSystem: 'All',
        isAccessibleForFree: true,
        description,
        publisher: { '@id': `${domain}/#organization` },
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
      const isCategoryPage = path.startsWith('/category/');
      const isStaticPage = STATIC_PUBLIC_PATHS.includes(path);
      const isToolPage =
        path !== '/' &&
        !isCategoryPage &&
        !isStaticPage &&
        (path.startsWith('/tools/') ||
          path.startsWith('/video-tools/') ||
          path.startsWith('/audio-tools/') ||
          path.startsWith('/image-tools/') ||
          path.startsWith('/typing-master'));
      const priority = path === '/' ? '1.0' : isToolPage ? '0.9' : isCategoryPage ? '0.8' : '0.6';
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
