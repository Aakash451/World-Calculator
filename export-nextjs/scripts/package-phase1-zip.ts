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

function main() {
  const root = process.cwd();
  const exportDir = path.join(root, 'export-nextjs');
  if (fs.existsSync(exportDir)) {
    fs.rmSync(exportDir, { recursive: true, force: true });
  }
  ensureDir(exportDir);

  // Copy shared core, components, pages, hooks, scripts, tests, docs, public assets
  copyDir(path.join(root, 'src'), path.join(exportDir, 'src'));
  copyDir(path.join(root, 'scripts'), path.join(exportDir, 'scripts'));
  copyDir(path.join(root, 'tests'), path.join(exportDir, 'tests'));
  copyDir(path.join(root, 'docs'), path.join(exportDir, 'docs'));
  copyDir(path.join(root, 'public'), path.join(exportDir, 'public'));

  // Remove Vite-only main.tsx and generated zip from export copy if present
  const mainTsx = path.join(exportDir, 'src/main.tsx');
  if (fs.existsSync(mainTsx)) fs.rmSync(mainTsx);
  const oldZipInExport = path.join(exportDir, 'public/world-calculator-phase1.zip');
  if (fs.existsSync(oldZipInExport)) fs.rmSync(oldZipInExport);

  // Copy docs README and .env.example
  if (fs.existsSync(path.join(root, 'README.md'))) {
    fs.copyFileSync(path.join(root, 'README.md'), path.join(exportDir, 'README.md'));
  }

  writeFile(
    path.join(exportDir, '.env.example'),
    `# Public canonical domain for static sitemap & metadata generation
NEXT_PUBLIC_SITE_URL="https://worldcalculator.org"
`
  );

  // Next.js package.json (Cloudflare Pages static export compatible)
  writeFile(
    path.join(exportDir, 'package.json'),
    JSON.stringify(
      {
        name: 'world-calculator',
        version: '1.0.0',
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
          qrcode: '^1.5.4',
          react: '^19.0.1',
          'react-dom': '^19.0.1',
        },
        devDependencies: {
          '@tailwindcss/postcss': '^4.1.0',
          '@types/node': '^22.14.0',
          '@types/qrcode': '^1.5.5',
          '@types/react': '^19.0.10',
          '@types/react-dom': '^19.0.10',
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

  // next.config.ts configured for Cloudflare Pages static export (`out/`)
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

  // tsconfig.json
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

  // Tailwind v4 PostCSS & config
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
    path.join(exportDir, 'tailwind.config.ts'),
    `import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
`
  );

  // Cloudflare Pages configuration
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

  writeFile(
    path.join(exportDir, 'public/_redirects'),
    `/hi /hi/ 200
`
  );

  // Next.js App Router files
  writeFile(
    path.join(exportDir, 'app/globals.css'),
    fs.readFileSync(path.join(root, 'src/index.css'), 'utf8')
  );

  writeFile(
    path.join(exportDir, 'app/layout.tsx'),
    `import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'World Calculator — Free Online Precision Calculators & Converters',
  description:
    'Calculate EMI, exact age, BMI, compound interest, percentages, unit conversions, and developer utilities with transparent formulas.',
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

  // Client Shell Wrapper for Next.js App Router pages
  writeFile(
    path.join(exportDir, 'src/components/NextClientShell.tsx'),
    `'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Layout } from './Layout';
import { getDictionary } from '../core/i18n';
import { Locale } from '../core/types';

export function NextClientShell({
  currentPath,
  render,
}: {
  currentPath: string;
  render: (ctx: { locale: Locale; dict: ReturnType<typeof getDictionary>; navigate: (p: string) => void }) => React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const savedLoc = window.localStorage.getItem('wc-locale');
    if (savedLoc === 'hi' || savedLoc === 'en') setLocale(savedLoc);
    const savedTheme = window.localStorage.getItem('wc-theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
      setTheme('dark');
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      window.localStorage.setItem('wc-theme', next);
      return next;
    });
  };

  const handleLocale = (loc: Locale) => {
    setLocale(loc);
    window.localStorage.setItem('wc-locale', loc);
  };

  const dict = getDictionary(locale);
  const navigate = (p: string) => router.push(p);

  return (
    <Layout
      locale={locale}
      onLocaleChange={handleLocale}
      theme={theme}
      onToggleTheme={toggleTheme}
      currentPath={currentPath}
      navigate={navigate}
      dict={dict}
    >
      {render({ locale, dict, navigate })}
    </Layout>
  );
}
`
  );

  // app/page.tsx
  writeFile(
    path.join(exportDir, 'app/page.tsx'),
    `'use client';
import { NextClientShell } from '../src/components/NextClientShell';
import { HomePage } from '../src/pages/HomePage';

export default function Page() {
  return <NextClientShell currentPath="/" render={({ locale, dict, navigate }) => <HomePage locale={locale} dict={dict} navigate={navigate} />} />;
}
`
  );

  // app/calculators/page.tsx
  writeFile(
    path.join(exportDir, 'app/calculators/page.tsx'),
    `'use client';
import { NextClientShell } from '../../src/components/NextClientShell';
import { AllCalculatorsPage } from '../../src/pages/CategoryPage';

export default function Page() {
  return <NextClientShell currentPath="/calculators" render={({ locale, dict, navigate }) => <AllCalculatorsPage locale={locale} dict={dict} navigate={navigate} />} />;
}
`
  );

  // app/tools/[slug]/page.tsx (static export generateStaticParams!)
  writeFile(
    path.join(exportDir, 'app/tools/[slug]/page.tsx'),
    `import { getPublishedTools, getToolBySlug } from '../../../src/core/registry';
import { ToolPageClient } from './ToolPageClient';

export function generateStaticParams() {
  return getPublishedTools().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'Tool Not Found | World Calculator' };
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ToolPageClient slug={slug} />;
}
`
  );

  writeFile(
    path.join(exportDir, 'app/tools/[slug]/ToolPageClient.tsx'),
    `'use client';
import { getToolBySlug } from '../../../src/core/registry';
import { NextClientShell } from '../../../src/components/NextClientShell';
import { ToolPage } from '../../../src/pages/ToolPage';
import { NotFoundPage } from '../../../src/pages/StaticPages';

export function ToolPageClient({ slug }: { slug: string }) {
  const tool = getToolBySlug(slug);
  return (
    <NextClientShell
      currentPath={\`/tools/\${slug}\`}
      render={({ locale, dict, navigate }) =>
        tool ? <ToolPage tool={tool} locale={locale} dict={dict} navigate={navigate} /> : <NotFoundPage locale={locale} dict={dict} navigate={navigate} />
      }
    />
  );
}
`
  );

  // app/category/[slug]/page.tsx (static export generateStaticParams!)
  writeFile(
    path.join(exportDir, 'app/category/[slug]/page.tsx'),
    `import { CATEGORIES, getCategoryBySlug } from '../../../src/core/registry';
import { CategoryPageClient } from './CategoryPageClient';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) return { title: 'Category Not Found | World Calculator' };
  return {
    title: \`\${cat.name} | World Calculator\`,
    description: cat.description,
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CategoryPageClient slug={slug} />;
}
`
  );

  writeFile(
    path.join(exportDir, 'app/category/[slug]/CategoryPageClient.tsx'),
    `'use client';
import { getCategoryBySlug } from '../../../src/core/registry';
import { NextClientShell } from '../../../src/components/NextClientShell';
import { CategoryPage } from '../../../src/pages/CategoryPage';
import { NotFoundPage } from '../../../src/pages/StaticPages';

export function CategoryPageClient({ slug }: { slug: string }) {
  const cat = getCategoryBySlug(slug);
  return (
    <NextClientShell
      currentPath={\`/category/\${slug}\`}
      render={({ locale, dict, navigate }) =>
        cat ? <CategoryPage category={cat} locale={locale} dict={dict} navigate={navigate} /> : <NotFoundPage locale={locale} dict={dict} navigate={navigate} />
      }
    />
  );
}
`
  );

  // Static Next.js pages
  for (const [route, comp, prop] of [
    ['about', 'AboutPage', ''],
    ['contact', 'ContactPage', ''],
    ['faq', 'FaqPage', ''],
    ['privacy', 'LegalPage', 'type="privacy" '],
    ['terms', 'LegalPage', 'type="terms" '],
    ['disclaimer', 'LegalPage', 'type="disclaimer" '],
  ] as const) {
    writeFile(
      path.join(exportDir, `app/${route}/page.tsx`),
      `'use client';
import { NextClientShell } from '../../src/components/NextClientShell';
import { ${comp} } from '../../src/pages/StaticPages';

export default function Page() {
  return <NextClientShell currentPath="/${route}" render={({ locale, dict, navigate }) => <${comp} ${prop}locale={locale} dict={dict} navigate={navigate} />} />;
}
`
    );
  }

  // app/not-found.tsx
  writeFile(
    path.join(exportDir, 'app/not-found.tsx'),
    `'use client';
import { NextClientShell } from '../src/components/NextClientShell';
import { NotFoundPage } from '../src/pages/StaticPages';

export default function NotFound() {
  return <NextClientShell currentPath="/404" render={({ locale, dict, navigate }) => <NotFoundPage locale={locale} dict={dict} navigate={navigate} />} />;
}
`
  );

  // Package into public/world-calculator-phase1.zip using Python's built-in zipfile
  const zipPath = path.join(root, 'public/world-calculator-phase1.zip');
  const pyCmd = `python3 -c "import os, zipfile; z=zipfile.ZipFile('${zipPath}', 'w', zipfile.ZIP_DEFLATED); [z.write(os.path.join(dp, f), os.path.relpath(os.path.join(dp, f), '${exportDir}')) for dp, _, fn in os.walk('${exportDir}') for f in fn]; z.close()"`;
  execSync(pyCmd, { stdio: 'inherit' });

  const stats = fs.statSync(zipPath);
  console.log(`Created ${zipPath} (${(stats.size / 1024).toFixed(1)} KB)`);
}

main();
