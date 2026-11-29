import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeFile(target: string, content: string) {
  ensureDir(path.dirname(target));
  fs.writeFileSync(target, content, 'utf8');
}

function copyDir(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dest, { recursive: true, force: true });
}

const STATIC_PAGE_SPECS = [
  {
    route: 'about',
    enTitle: 'About World Calculator — Architecture & Accuracy Standards',
    enDesc: 'Learn about World Calculator’s 1,000+ client-side tools, safe mathematical parser, transparent step-by-step formulas, and Cloudflare static-export readiness.',
    hiTitle: 'वर्ल्ड कैलकुलेटर के बारे में — संरचना और सटीकता मानक',
    hiDesc: 'वर्ल्ड कैलकुलेटर के 1,000+ ब्राउज़र-लोकल टूल, सुरक्षित गणित पार्सर, चरण-दर-चरण सूत्र और ₹0 स्टैटिक-एक्सपोर्ट आर्किटेक्चर के बारे में जानें।',
  },
  {
    route: 'faq',
    enTitle: 'Frequently Asked Questions | World Calculator',
    enDesc: 'Answers about calculation accuracy, browser privacy, Canvas image processing, Web Crypto file hashing, Hindi language coverage, and Cloudflare static export.',
    hiTitle: 'अक्सर पूछे जाने वाले प्रश्न (FAQ) | वर्ल्ड कैलकुलेटर',
    hiDesc: 'गणना सटीकता, ब्राउज़र गोपनीयता, Canvas इमेज प्रोसेसिंग, Web Crypto फ़ाइल हैशिंग, हिन्दी भाषा समर्थन और Cloudflare स्टैटिक एक्सपोर्ट के उत्तर।',
  },
  {
    route: 'sitemap',
    enTitle: 'HTML Sitemap & Directory Index | World Calculator',
    enDesc: 'Complete HTML sitemap covering all static pages, 16 categories, 1,281+ tools, and chunked XML sitemap links.',
    hiTitle: 'HTML साइटमैप और निर्देशिका सूची | वर्ल्ड कैलकुलेटर',
    hiDesc: 'सभी स्टैटिक पेज, 16 श्रेणियाँ, 1,281+ टूल और विभाजित XML साइटमैप लिंक की संपूर्ण HTML साइटमैप सूची।',
  },
  {
    route: 'how-to-use',
    enTitle: 'How to Use World Calculator — Step-by-Step Guide',
    enDesc: 'Learn how to search 1,000+ tools, toggle DEG/RAD scientific math, inspect formulas & amortization schedules, and run client-side image/file utilities.',
    hiTitle: 'वर्ल्ड कैलकुलेटर का उपयोग कैसे करें — चरण-दर-चरण मार्गदर्शिका',
    hiDesc: 'जानें कि 1,000+ टूल कैसे खोजें, DEG/RAD वैज्ञानिक मोड कैसे बदलें, सूत्र व तालिकाएँ कैसे देखें और ब्राउज़र में इमेज/फ़ाइल टूल कैसे चलाएँ।',
  },
  {
    route: 'features',
    enTitle: 'Platform Features | World Calculator',
    enDesc: 'Explore World Calculator’s safe expression parser, 1,000+ tools across 16 categories, Hindi localization, dark mode, and static-export performance.',
    hiTitle: 'प्लेटफ़ॉर्म विशेषताएँ | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर के सुरक्षित पार्सर, 16 श्रेणियों के 1,000+ टूल, हिन्दी भाषा समर्थन, डार्क मोड और ₹0 स्टैटिक-एक्सपोर्ट प्रदर्शन के बारे में जानें।',
  },
  {
    route: 'why-choose-us',
    enTitle: 'Why Choose World Calculator?',
    enDesc: 'Privacy-first, ad-clean, Android mobile-friendly, open mathematical derivations at zero subscription cost.',
    hiTitle: 'वर्ल्ड कैलकुलेटर क्यों चुनें?',
    hiDesc: 'गोपनीयता-प्रथम, विज्ञापन-मुक्त, एंड्रॉइड मोबाइल-अनुकूल और ₹0 लागत पर पारदर्शी गणितीय गणनाएँ।',
  },
  {
    route: 'privacy',
    enTitle: 'Privacy Policy | World Calculator',
    enDesc: 'World Calculator executes mathematical, financial, date, text, QR, color, Canvas image compression, and Web Crypto file hashing locally inside your browser.',
    hiTitle: 'गोपनीयता नीति (Privacy Policy) | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर गणित, वित्त, तिथि, टेक्स्ट, QR, रंग, Canvas इमेज कम्प्रेशन और Web Crypto फ़ाइल हैशिंग सीधे आपके ब्राउज़र में चलाता है।',
  },
  {
    route: 'terms',
    enTitle: 'Terms of Use | World Calculator',
    enDesc: 'World Calculator tools are provided free of charge (₹0) for informational, educational, engineering estimation, and preliminary planning purposes.',
    hiTitle: 'उपयोग की शर्तें (Terms of Use) | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर के सभी टूल सूचनात्मक, शैक्षिक, इंजीनियरिंग आकलन और प्रारंभिक योजना के उद्देश्यों के लिए ₹0 शुल्क पर निःशुल्क प्रदान किए जाते हैं।',
  },
  {
    route: 'disclaimer',
    enTitle: 'Financial, Engineering & Health Disclaimer | World Calculator',
    enDesc: 'Financial, health, and engineering calculation estimates and scope disclaimers for World Calculator.',
    hiTitle: 'वित्तीय, इंजीनियरिंग और स्वास्थ्य अस्वीकरण | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर के वित्तीय, स्वास्थ्य और इंजीनियरिंग अनुमानों से जुड़े महत्वपूर्ण अस्वीकरण।',
  },
  {
    route: 'cookies',
    enTitle: 'Cookie & Local Storage Policy | World Calculator',
    enDesc: 'World Calculator uses zero advertising trackers and stores only theme and language preferences in localStorage.',
    hiTitle: 'कुकी और लोकल स्टोरेज नीति | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर किसी विज्ञापन ट्रैकर का उपयोग नहीं करता और केवल थीम व भाषा पसंद localStorage में सहेजता है।',
  },
  {
    route: 'accessibility',
    enTitle: 'Accessibility Statement (WCAG 2.1 AA) | World Calculator',
    enDesc: 'World Calculator is engineered mobile-first with 44px touch targets, semantic landmarks, and keyboard-operable controls.',
    hiTitle: 'सुगम्यता वक्तव्य (WCAG 2.1 AA) | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर न्यूनतम 44px टच लक्ष्य, सिमैंटिक लैंडमार्क और कीबोर्ड नेविगेशन के साथ डिज़ाइन किया गया है।',
  },
  {
    route: 'contact',
    enTitle: 'Contact World Calculator — Feedback & Support',
    enDesc: 'Contact World Calculator support for questions, formula reviews, or partnerships.',
    hiTitle: 'संपर्क करें | वर्ल्ड कैलकुलेटर',
    hiDesc: 'प्रश्नों, सूत्र समीक्षा या सुझावों के लिए वर्ल्ड कैलकुलेटर सहायता से संपर्क करें।',
  },
  {
    route: 'customer-care',
    enTitle: 'Customer Care & Support Desk | World Calculator',
    enDesc: 'World Calculator support channels, troubleshooting steps, and direct assistance.',
    hiTitle: 'ग्राहक सहायता केंद्र | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर सहायता माध्यम, समस्या निवारण और सीधी मदद।',
  },
  {
    route: 'report-problem',
    enTitle: 'Report a Problem | World Calculator',
    enDesc: 'Report calculation bugs, rounding discrepancies, layout defects, or broken links on World Calculator.',
    hiTitle: 'समस्या की रिपोर्ट करें | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर पर गणना त्रुटियों, राउंडिंग अंतर, लेआउट समस्या या टूटे लिंक की रिपोर्ट करें।',
  },
  {
    route: 'suggest-tool',
    enTitle: 'Suggest a Calculator or Utility | World Calculator',
    enDesc: 'Request a new financial, scientific, engineering, health, or developer calculator for World Calculator.',
    hiTitle: 'नया टूल सुझाएँ | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर के लिए एक नया वित्तीय, वैज्ञानिक, इंजीनियरिंग, स्वास्थ्य या डेवलपर कैलकुलेटर सुझाएँ।',
  },
  {
    route: 'copyright-dmca',
    enTitle: 'Copyright & DMCA Policy | World Calculator',
    enDesc: 'Intellectual property notice, user-owned media boundary, and DMCA takedown instructions for World Calculator.',
    hiTitle: 'कॉपीराइट और DMCA नीति | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर की बौद्धिक संपदा, उपयोगकर्ता स्वामित्व मीडिया नियम और DMCA सूचना प्रक्रिया।',
  },
  {
    route: 'acceptable-use',
    enTitle: 'Acceptable Use Policy | World Calculator',
    enDesc: 'Lawful usage expectations, anti-DRM compliance, and abuse prevention guidelines for World Calculator.',
    hiTitle: 'स्वीकार्य उपयोग नीति | वर्ल्ड कैलकुलेटर',
    hiDesc: 'वर्ल्ड कैलकुलेटर के टूल, मीडिया स्टूडियो और सहायता फ़ॉर्म के सुरक्षित व वैध उपयोग के नियम।',
  },
  {
    route: 'security-policy',
    enTitle: 'Security & Vulnerability Disclosure Policy | World Calculator',
    enDesc: 'Client-side sandbox guarantees, TOTP MFA owner protection, and responsible disclosure contact.',
    hiTitle: 'सुरक्षा एवं प्रकटीकरण नीति | वर्ल्ड कैलकुलेटर',
    hiDesc: 'ब्राउज़र-लोकल सुरक्षा मानक, शून्य eval() नियम और ज़िम्मेदार भेद्यता रिपोर्टिंग नीति।',
  },
  {
    route: 'tool-guidelines',
    enTitle: 'Media, PDF & Local Utility Guidelines | World Calculator',
    enDesc: 'Client file-size caps, no-DRM rules, and offline browser memory best practices.',
    hiTitle: 'मीडिया, PDF और स्थानीय उपयोगिता दिशानिर्देश | वर्ल्ड कैलकुलेटर',
    hiDesc: 'ब्राउज़र-लोकल ऑडियो, वीडियो, PDF प्रोसेसिंग और फ़ाइल आकार सीमा से जुड़े दिशानिर्देश।',
  },
  {
    route: 'content-removal',
    enTitle: 'Content & Tool Removal Policy | World Calculator',
    enDesc: 'Request correction or removal of inaccurate formulas, translations, or support tickets.',
    hiTitle: 'सामग्री हटाने की नीति | वर्ल्ड कैलकुलेटर',
    hiDesc: 'अशुद्ध सूत्र, अनुवाद या सबमिट की गई सामग्री को हटाने और सुधारने का अनुरोध करें।',
  },
  {
    route: 'disclosures',
    enTitle: 'Legal, Translation & Local-Logic Disclosures | World Calculator',
    enDesc: 'Transparent disclosure of ₹0 model, deterministic local utilities, currency display formatting, and language fallback.',
    hiTitle: 'वैधानिक, अनुवाद और स्थानीय तर्क प्रकटीकरण | वर्ल्ड कैलकुलेटर',
    hiDesc: '₹0 संरचना, नियतात्मक स्थानीय उपयोगिताओं, मुद्रा प्रतीक और भाषा फ़ॉलबैक से जुड़े प्रकटीकरण।',
  },
] as const;

function buildAlternatesCode(basePath: string, locale: 'en' | 'hi'): string {
  const enPath = basePath;
  const hiPath = basePath === '/' ? '/hi' : `/hi${basePath}`;
  const canonical = locale === 'hi' ? hiPath : enPath;
  return `{
    canonical: '${canonical}',
    languages: {
      en: '${enPath}',
      hi: '${hiPath}',
      'x-default': '${enPath}',
    },
  }`;
}

function main() {
  const root = process.cwd();
  const exportDir = path.join(root, 'export-nextjs');
  if (fs.existsSync(exportDir)) {
    fs.rmSync(exportDir, { recursive: true, force: true });
  }
  ensureDir(exportDir);

  copyDir(path.join(root, 'src'), path.join(exportDir, 'src'));
  copyDir(path.join(root, 'scripts'), path.join(exportDir, 'scripts'));
  copyDir(path.join(root, 'tests'), path.join(exportDir, 'tests'));
  copyDir(path.join(root, 'docs'), path.join(exportDir, 'docs'));
  copyDir(path.join(root, 'public'), path.join(exportDir, 'public'));

  // Strip Vite entry and archive zips from inside static export copy
  for (const rel of [
    'src/main.tsx',
    'src/App.tsx',
    'public/world-calculator-phase1.zip',
    'public/world-calculator-phase2.zip',
  ]) {
    const p = path.join(exportDir, rel);
    if (fs.existsSync(p)) fs.rmSync(p);
  }

  // Rename src/pages -> src/views so Next.js 15 App Router does not scan src/pages/ as Pages Router routes
  const pagesDir = path.join(exportDir, 'src/pages');
  const viewsDir = path.join(exportDir, 'src/views');
  if (fs.existsSync(pagesDir)) {
    fs.renameSync(pagesDir, viewsDir);
  }

  if (fs.existsSync(path.join(root, 'README.md'))) {
    fs.copyFileSync(path.join(root, 'README.md'), path.join(exportDir, 'README.md'));
  }

  writeFile(
    path.join(exportDir, '.env.example'),
    `# Public canonical domain for static sitemap & metadata generation
NEXT_PUBLIC_SITE_URL="https://worldcalculator.org"
`
  );

  writeFile(
    path.join(exportDir, 'package.json'),
    JSON.stringify(
      {
        name: 'world-calculator',
        version: '2.0.0',
        private: true,
        scripts: {
          dev: 'next dev',
          build: 'tsx scripts/validate-registry.ts && tsx scripts/generate-seo-and-inventory.ts && next build',
          start: 'next start',
          lint: 'tsc --noEmit',
          test: 'vitest run',
          'validate:registry': 'tsx scripts/validate-registry.ts',
          'generate:tool': 'tsx scripts/generate-tool.ts',
          'generate:seo': 'tsx scripts/generate-seo-and-inventory.ts',
        },
        dependencies: {
          'lucide-react': '^0.546.0',
          next: '^15.2.0',
          'pdf-lib': '^1.17.1',
          'pdfjs-dist': '^6.5.438',
          qrcode: '^1.5.4',
          react: '^19.0.1',
          'react-dom': '^19.0.1',
        },
        devDependencies: {
          '@tailwindcss/postcss': '^4.1.0',
          '@types/node': '^22.14.0',
          '@types/qrcode': '^1.5.6',
          '@types/react': '^19.3.0',
          '@types/react-dom': '^19.3.0',
          tailwindcss: '^4.1.0',
          tsx: '^4.21.0',
          typescript: '^5.8.0',
          vitest: '^3.0.8',
        },
      },
      null,
      2
    )
  );

  writeFile(
    path.join(exportDir, 'next.config.ts'),
    `import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
`
  );

  writeFile(
    path.join(exportDir, 'vitest.config.ts'),
    `import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['node_modules/**', '.next/**', 'out/**'],
  },
});
`
  );

  writeFile(
    path.join(exportDir, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          lib: ['dom', 'dom.iterable', 'esnext'],
          allowJs: true,
          skipLibCheck: true,
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: 'esnext',
          moduleResolution: 'bundler',
          resolveJsonModule: true,
          isolatedModules: true,
          jsx: 'preserve',
          incremental: true,
          plugins: [{ name: 'next' }],
          paths: { '@/*': ['./*'] },
        },
        include: ['next-env.d.ts', '**/*.ts', '**/*.tsx', '.next/types/**/*.ts'],
        exclude: ['node_modules', 'out'],
      },
      null,
      2
    )
  );

  writeFile(
    path.join(exportDir, 'postcss.config.mjs'),
    `const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
export default config;
`
  );

  writeFile(
    path.join(exportDir, 'wrangler.toml'),
    `# Cloudflare Pages Static Export Configuration (₹0 Free Tier)
name = "world-calculator"
compatibility_date = "2026-11-01"
pages_build_output_dir = "out"
`
  );

  writeFile(
    path.join(exportDir, 'public/_headers'),
    `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin

/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
`
  );

  // Remove any stale broken _redirects rewrite since Next.js trailingSlash: false emits out/hi.html natively
  const redirectsPath = path.join(exportDir, 'public/_redirects');
  if (fs.existsSync(redirectsPath)) {
    fs.rmSync(redirectsPath);
  }

  writeFile(
    path.join(exportDir, 'src/app/globals.css'),
    fs.readFileSync(path.join(root, 'src/index.css'), 'utf8')
  );

  writeFile(
    path.join(exportDir, 'src/app/layout.tsx'),
    `import type { Metadata } from 'next';
import { getSiteDomain } from '../core/seo';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteDomain()),
  title: 'World Calculator — 1,000+ Free Precision Calculators & Converters',
  description:
    'Calculate EMI, mortgage, SIP, age, BMI, unit conversions, color contrast, and developer utilities with step-by-step formulas.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
`
  );

  writeFile(
    path.join(exportDir, 'src/components/NextClientShell.tsx'),
    `'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Layout } from './Layout';
import { ErrorBoundary } from './ErrorBoundary';
import { getDictionary, getLanguageInfo } from '../core/i18n';
import { setGlobalCurrencyCode } from '../core/localization/currencies';
import { buildLocalizedPath } from '../core/seo';
import { getAllTools } from '../core/registry';
import { Locale, ToolDefinition } from '../core/types';

export function NextClientShell({
  currentPath,
  initialLocale = 'en',
  render,
}: {
  currentPath: string;
  initialLocale?: Locale;
  render: (ctx: {
    tools: ToolDefinition[];
    locale: Locale;
    uiLanguage: string;
    currencyCode: string;
    currencyUserSelected: boolean;
    dict: ReturnType<typeof getDictionary>;
    navigate: (p: string) => void;
  }) => React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [uiLanguage, setUiLanguage] = useState<string>(initialLocale);
  const [currencyCode, setCurrencyCode] = useState<string>('USD');
  const [currencyUserSelected, setCurrencyUserSelected] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const tools = getAllTools();

  useEffect(() => {
    setLocale(initialLocale);
    if (initialLocale === 'hi') {
      setUiLanguage('hi');
    } else {
      try {
        const savedLang = window.localStorage.getItem('wc-ui-lang');
        if (savedLang && savedLang !== 'hi') setUiLanguage(savedLang);
      } catch {}
    }
  }, [initialLocale]);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem('wc-theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setTheme('dark');
    }
    const savedCur = window.localStorage.getItem('wc-currency');
    if (savedCur) {
      setCurrencyCode(savedCur);
      setCurrencyUserSelected(true);
      setGlobalCurrencyCode(savedCur);
    }
  }, []);

  useEffect(() => {
    const info = getLanguageInfo(uiLanguage);
    document.documentElement.lang = info.code;
    document.documentElement.dir = info.dir;
    try {
      window.localStorage.setItem('wc-ui-lang', info.code);
    } catch {}
  }, [uiLanguage]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      window.localStorage.setItem('wc-theme', next);
      return next;
    });
  };

  const navigate = (p: string) => {
    if (p.startsWith('/admin') || p.includes('?')) {
      router.push(p);
      return;
    }
    router.push(buildLocalizedPath(p, locale));
  };

  const handleLocale = (loc: Locale) => {
    setLocale(loc);
    setUiLanguage(loc);
    try {
      window.localStorage.setItem('wc-locale', loc);
    } catch {}
    router.push(buildLocalizedPath(currentPath, loc));
  };

  const handleUiLanguage = (code: string) => {
    setUiLanguage(code);
    if (code === 'hi') {
      handleLocale('hi');
    } else if (locale === 'hi') {
      setLocale('en');
      router.push(buildLocalizedPath(currentPath, 'en'));
    }
  };

  const handleCurrency = (code: string) => {
    setCurrencyCode(code);
    setCurrencyUserSelected(true);
    setGlobalCurrencyCode(code);
    try {
      window.localStorage.setItem('wc-currency', code);
    } catch {}
  };

  const dict = getDictionary(uiLanguage);

  return (
    <Layout
      tools={tools}
      locale={locale}
      onLocaleChange={handleLocale}
      uiLanguage={uiLanguage}
      onUiLanguageChange={handleUiLanguage}
      currencyCode={currencyCode}
      onCurrencyChange={handleCurrency}
      theme={theme}
      onToggleTheme={toggleTheme}
      currentPath={currentPath}
      navigate={navigate}
      dict={dict}
    >
      <ErrorBoundary key={currentPath} onGoHome={() => navigate('/')}>
        {render({ tools, locale, uiLanguage, currencyCode, currencyUserSelected, dict, navigate })}
      </ErrorBoundary>
    </Layout>
  );
}
`
  );

  // Shared client views for Home, AllCalculators, Static/Report pages
  writeFile(
    path.join(exportDir, 'src/components/NextPageClients.tsx'),
    `'use client';
import React from 'react';
import { NextClientShell } from './NextClientShell';
import { HomePage } from '../views/HomePage';
import { AllCalculatorsPage, CategoryPage } from '../views/CategoryPage';
import {
  AboutPage,
  FaqPage,
  FeaturesPage,
  HowToUsePage,
  HtmlSitemapPage,
  LegalPage,
  NotFoundPage,
  WhyChooseUsPage,
} from '../views/StaticPages';
import {
  ContactPage,
  CustomerCarePage,
  ReportProblemPage,
  SuggestToolPage,
} from '../views/ReportPages';
import { getCategoryBySlug, getToolBySlug } from '../core/registry';
import { ToolPage } from '../views/ToolPage';
import { Locale } from '../core/types';

export type StaticRouteKey =
  | 'about'
  | 'faq'
  | 'sitemap'
  | 'how-to-use'
  | 'features'
  | 'why-choose-us'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'cookies'
  | 'accessibility'
  | 'copyright-dmca'
  | 'acceptable-use'
  | 'security-policy'
  | 'tool-guidelines'
  | 'content-removal'
  | 'disclosures'
  | 'contact'
  | 'customer-care'
  | 'report-problem'
  | 'suggest-tool';

export function HomeClient({ initialLocale = 'en' }: { initialLocale?: Locale }) {
  return (
    <NextClientShell
      currentPath="/"
      initialLocale={initialLocale}
      render={({ tools, locale, dict, navigate }) => (
        <HomePage tools={tools} locale={locale} dict={dict} navigate={navigate} />
      )}
    />
  );
}

export function AllCalculatorsClient({ initialLocale = 'en' }: { initialLocale?: Locale }) {
  return (
    <NextClientShell
      currentPath="/calculators"
      initialLocale={initialLocale}
      render={({ tools, locale, dict, navigate }) => (
        <AllCalculatorsPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />
      )}
    />
  );
}

export function ToolPageClient({ slug, initialLocale = 'en' }: { slug: string; initialLocale?: Locale }) {
  const tool = getToolBySlug(slug);
  return (
    <NextClientShell
      currentPath={\`/tools/\${slug}\`}
      initialLocale={initialLocale}
      render={({ tools, locale, uiLanguage, currencyCode, currencyUserSelected, dict, navigate }) =>
        tool ? (
          <ToolPage
            tool={tool}
            allTools={tools}
            locale={locale}
            uiLanguage={uiLanguage}
            currencyCode={currencyCode}
            currencyUserSelected={currencyUserSelected}
            dict={dict}
            navigate={navigate}
          />
        ) : (
          <NotFoundPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />
        )
      }
    />
  );
}

export function CategoryPageClient({ slug, initialLocale = 'en' }: { slug: string; initialLocale?: Locale }) {
  const cat = getCategoryBySlug(slug);
  return (
    <NextClientShell
      currentPath={\`/category/\${slug}\`}
      initialLocale={initialLocale}
      render={({ tools, locale, dict, navigate }) =>
        cat ? (
          <CategoryPage category={cat} allTools={tools} locale={locale} dict={dict} navigate={navigate} />
        ) : (
          <NotFoundPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />
        )
      }
    />
  );
}

export function StaticRouteClient({ route, initialLocale = 'en' }: { route: StaticRouteKey; initialLocale?: Locale }) {
  return (
    <NextClientShell
      currentPath={\`/\${route}\`}
      initialLocale={initialLocale}
      render={({ tools, locale, dict, navigate }) => {
        switch (route) {
          case 'about':
            return <AboutPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />;
          case 'faq':
            return <FaqPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />;
          case 'sitemap':
            return <HtmlSitemapPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />;
          case 'how-to-use':
            return <HowToUsePage allTools={tools} locale={locale} dict={dict} navigate={navigate} />;
          case 'features':
            return <FeaturesPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />;
          case 'why-choose-us':
            return <WhyChooseUsPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />;
          case 'privacy':
          case 'terms':
          case 'disclaimer':
          case 'cookies':
          case 'accessibility':
          case 'copyright-dmca':
          case 'acceptable-use':
          case 'security-policy':
          case 'tool-guidelines':
          case 'content-removal':
          case 'disclosures':
            return <LegalPage type={route} dict={dict} />;
          case 'contact':
            return <ContactPage locale={locale} dict={dict} navigate={navigate} />;
          case 'customer-care':
            return <CustomerCarePage locale={locale} dict={dict} navigate={navigate} />;
          case 'report-problem':
            return <ReportProblemPage locale={locale} dict={dict} navigate={navigate} />;
          case 'suggest-tool':
            return <SuggestToolPage locale={locale} dict={dict} navigate={navigate} />;
        }
      }}
    />
  );
}
`
  );

  // English & Hindi Home pages
  writeFile(
    path.join(exportDir, 'src/app/page.tsx'),
    `import type { Metadata } from 'next';
import { HomeClient } from '../components/NextPageClients';

export const metadata: Metadata = {
  title: 'World Calculator — 1,281+ Free Precision Calculators & Converters',
  description:
    '1,281+ free precision calculators, unit converters, scientific, financial, health, color, image, file, and developer utilities with transparent formulas.',
  alternates: ${buildAlternatesCode('/', 'en')},
};

export default function Page() {
  return <HomeClient initialLocale="en" />;
}
`
  );

  writeFile(
    path.join(exportDir, 'src/app/hi/page.tsx'),
    `import type { Metadata } from 'next';
import { HomeClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: 'वर्ल्ड कैलकुलेटर — 1,281+ निःशुल्क ऑनलाइन कैलकुलेटर और कन्वर्टर',
  description:
    '1,281+ निःशुल्क गणित, वित्त EMI, आयु, स्वास्थ्य BMI, रंग, इमेज, फ़ाइल और डेवलपर टूल सीधे आपके ब्राउज़र में।',
  alternates: ${buildAlternatesCode('/', 'hi')},
};

export default function Page() {
  return <HomeClient initialLocale="hi" />;
}
`
  );

  // English & Hindi All Calculators directory
  writeFile(
    path.join(exportDir, 'src/app/calculators/page.tsx'),
    `import type { Metadata } from 'next';
import { AllCalculatorsClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: 'All Calculators (1,281) | World Calculator',
  description: 'Browse, filter, and paginate through 1,281+ free precision calculators, unit converters, and developer utilities.',
  alternates: ${buildAlternatesCode('/calculators', 'en')},
};

export default function Page() {
  return <AllCalculatorsClient initialLocale="en" />;
}
`
  );

  writeFile(
    path.join(exportDir, 'src/app/hi/calculators/page.tsx'),
    `import type { Metadata } from 'next';
import { AllCalculatorsClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: 'सभी कैलकुलेटर और टूल (1,281) | वर्ल्ड कैलकुलेटर',
  description: '1,281+ निःशुल्क सटीक कैलकुलेटर, यूनिट कन्वर्टर और डेवलपर टूल खोजें और फ़िल्टर करें।',
  alternates: ${buildAlternatesCode('/calculators', 'hi')},
};

export default function Page() {
  return <AllCalculatorsClient initialLocale="hi" />;
}
`
  );

  // English /tools/[slug] and Hindi /hi/tools/[slug]
  writeFile(
    path.join(exportDir, 'src/app/tools/[slug]/page.tsx'),
    `import { getPublishedTools, getToolBySlug } from '../../../core/registry';
import { ToolPageClient } from '../../../components/NextPageClients';

export function generateStaticParams() {
  return getPublishedTools().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'Tool Not Found | World Calculator' };
  const enPath = tool.canonicalUrl;
  const hiPath = \`/hi\${tool.canonicalUrl}\`;
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    alternates: {
      canonical: enPath,
      languages: {
        en: enPath,
        hi: hiPath,
        'x-default': enPath,
      },
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ToolPageClient slug={slug} initialLocale="en" />;
}
`
  );

  writeFile(
    path.join(exportDir, 'src/app/hi/tools/[slug]/page.tsx'),
    `import { getPublishedTools, getToolBySlug } from '../../../../core/registry';
import { getToolLocalizedMeta } from '../../../../core/i18n';
import { ToolPageClient } from '../../../../components/NextPageClients';

export function generateStaticParams() {
  return getPublishedTools().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'टूल नहीं मिला | वर्ल्ड कैलकुलेटर' };
  const localized = getToolLocalizedMeta(tool, 'hi');
  const enPath = tool.canonicalUrl;
  const hiPath = \`/hi\${tool.canonicalUrl}\`;
  return {
    title: \`\${localized.name} | वर्ल्ड कैलकुलेटर\`,
    description: localized.shortDescription,
    alternates: {
      canonical: hiPath,
      languages: {
        en: enPath,
        hi: hiPath,
        'x-default': enPath,
      },
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ToolPageClient slug={slug} initialLocale="hi" />;
}
`
  );

  // English /category/[slug] and Hindi /hi/category/[slug]
  writeFile(
    path.join(exportDir, 'src/app/category/[slug]/page.tsx'),
    `import { CATEGORIES, getCategoryBySlug } from '../../../core/registry';
import { CategoryPageClient } from '../../../components/NextPageClients';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) return { title: 'Category Not Found | World Calculator' };
  const enPath = \`/category/\${cat.slug}\`;
  const hiPath = \`/hi/category/\${cat.slug}\`;
  return {
    title: \`\${cat.name} | World Calculator\`,
    description: cat.description,
    alternates: {
      canonical: enPath,
      languages: {
        en: enPath,
        hi: hiPath,
        'x-default': enPath,
      },
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CategoryPageClient slug={slug} initialLocale="en" />;
}
`
  );

  writeFile(
    path.join(exportDir, 'src/app/hi/category/[slug]/page.tsx'),
    `import { CATEGORIES, getCategoryBySlug } from '../../../../core/registry';
import { getDictionary } from '../../../../core/i18n';
import { CategoryPageClient } from '../../../../components/NextPageClients';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) return { title: 'श्रेणी नहीं मिली | वर्ल्ड कैलकुलेटर' };
  const dict = getDictionary('hi');
  const catNameHi = dict.categories[cat.id];
  const enPath = \`/category/\${cat.slug}\`;
  const hiPath = \`/hi/category/\${cat.slug}\`;
  return {
    title: \`\${catNameHi} | वर्ल्ड कैलकुलेटर\`,
    description: \`\${catNameHi} से जुड़े निःशुल्क और सटीक ऑनलाइन कैलकुलेटर व कन्वर्टर ब्राउज़र में तुरंत चलाएँ।\`,
    alternates: {
      canonical: hiPath,
      languages: {
        en: enPath,
        hi: hiPath,
        'x-default': enPath,
      },
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CategoryPageClient slug={slug} initialLocale="hi" />;
}
`
  );

  // All 15 English and Hindi static pages
  for (const spec of STATIC_PAGE_SPECS) {
    writeFile(
      path.join(exportDir, `src/app/${spec.route}/page.tsx`),
      `import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: ${JSON.stringify(spec.enTitle)},
  description: ${JSON.stringify(spec.enDesc)},
  alternates: ${buildAlternatesCode(`/${spec.route}`, 'en')},
};

export default function Page() {
  return <StaticRouteClient route="${spec.route}" initialLocale="en" />;
}
`
    );

    writeFile(
      path.join(exportDir, `src/app/hi/${spec.route}/page.tsx`),
      `import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: ${JSON.stringify(spec.hiTitle)},
  description: ${JSON.stringify(spec.hiDesc)},
  alternates: ${buildAlternatesCode(`/${spec.route}`, 'hi')},
};

export default function Page() {
  return <StaticRouteClient route="${spec.route}" initialLocale="hi" />;
}
`
    );
  }

  writeFile(
    path.join(exportDir, 'src/app/not-found.tsx'),
    `'use client';
import { NextClientShell } from '../components/NextClientShell';
import { NotFoundPage } from '../views/StaticPages';

export default function NotFound() {
  return (
    <NextClientShell
      currentPath="/404"
      initialLocale="en"
      render={({ tools, locale, dict, navigate }) => (
        <NotFoundPage allTools={tools} locale={locale} dict={dict} navigate={navigate} />
      )}
    />
  );
}
`
  );

  const zipPath = path.join(root, 'public/world-calculator-phase2.zip');
  const pyCmd = `python3 -c "import os, zipfile; z=zipfile.ZipFile('${zipPath}', 'w', zipfile.ZIP_DEFLATED); [z.write(os.path.join(dp, f), os.path.relpath(os.path.join(dp, f), '${exportDir}')) for dp, _, fn in os.walk('${exportDir}') for f in fn if 'node_modules' not in dp.split(os.sep) and '.next' not in dp.split(os.sep) and os.path.sep + 'out' not in dp]; z.close()"`;
  execSync(pyCmd, { stdio: 'inherit' });

  const stats = fs.statSync(zipPath);
  console.log(`Created ${zipPath} (${(stats.size / 1024).toFixed(1)} KB)`);
}

main();
