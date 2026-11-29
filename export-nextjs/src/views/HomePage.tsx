import React from 'react';
import { ArrowRight } from 'lucide-react';
import { CATEGORIES } from '../core/registry';
import { Locale, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta } from '../core/i18n';
import { HomeCalculatorWidget } from '../components/HomeCalculatorWidget';
import { buildLocalizedPath } from '../core/seo';
import { useSeoHead } from '../hooks/useSeoHead';

interface HomePageProps {
  tools: ToolDefinition[];
  locale: Locale;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
}

const POPULAR_IDS = [
  'emi-calculator',
  'mortgage-calculator',
  'sip-calculator',
  'age-calculator',
  'bmi-calculator',
  'tdee-calorie-calculator',
  'gst-calculator',
  'json-formatter',
  'wcag-contrast-checker',
  'qr-code-generator',
];

export const HomePage: React.FC<HomePageProps> = ({ tools, locale, dict, navigate }) => {
  const publishedTools = tools.filter((t) => t.status === 'published');
  const byId = new Map(publishedTools.map((t) => [t.id, t]));
  const activeCategories = CATEGORIES.filter((cat) => publishedTools.some((t) => t.category === cat.id));
  const popularTools = POPULAR_IDS.map((id) => byId.get(id)).filter((t): t is ToolDefinition => Boolean(t));

  useSeoHead({
    title:
      locale === 'hi'
        ? `${dict.siteName} — ${publishedTools.length}+ निःशुल्क ऑनलाइन कैलकुलेटर और कन्वर्टर`
        : `${dict.siteName} — ${publishedTools.length}+ Free Online Calculators & Converters`,
    description:
      locale === 'hi'
        ? dict.home.heroSubtitle
        : '1,000+ free precision calculators, unit converters, scientific, financial, health, color, image, file, and developer utilities with transparent formulas.',
    canonicalPath: buildLocalizedPath('/', locale),
  });

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-12">
      {/* Above-the-fold Hero + Scientific Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <HomeCalculatorWidget dict={dict} />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {locale === 'hi'
                ? `${publishedTools.length.toLocaleString('en-US')} सटीक टूल · ${activeCategories.length} श्रेणियाँ · ₹0 ब्राउज़र-लोकल`
                : `${publishedTools.length.toLocaleString('en-US')} Precision Tools · ${activeCategories.length} Categories · ₹0 Browser-Local`}
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-tight">
              {dict.home.heroTitle}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {dict.home.heroSubtitle}
            </p>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              {dict.home.popularTools}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {popularTools.map((tool) => {
                const loc = getToolLocalizedMeta(tool, locale);
                return (
                  <a
                    key={tool.id}
                    href={tool.canonicalUrl}
                    onClick={(e) => handleLink(e, tool.canonicalUrl)}
                    className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-600 dark:hover:border-blue-500 transition-colors flex items-center justify-between gap-2 group"
                  >
                    <span className="text-[13px] leading-snug font-medium text-slate-800 dark:text-slate-200 group-hover:text-blue-700 dark:group-hover:text-blue-400">
                      {loc.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 16-Discipline Category Directory (top 6 featured links per category + count) */}
      <section aria-labelledby="directory-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 id="directory-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {dict.home.directoryTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{dict.home.directorySubtitle}</p>
          </div>
          <a
            href="/calculators"
            onClick={(e) => handleLink(e, '/calculators')}
            className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>
              {dict.home.viewAllCategory} ({publishedTools.length.toLocaleString('en-US')})
            </span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {activeCategories.map((cat) => {
            const catTools = publishedTools.filter((t) => t.category === cat.id);
            const preview = catTools.slice(0, 6);
            return (
              <div
                key={cat.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <a
                      href={`/category/${cat.slug}`}
                      onClick={(e) => handleLink(e, `/category/${cat.slug}`)}
                      className="font-display text-base font-bold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400"
                    >
                      {dict.categories[cat.id]}
                    </a>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {catTools.length}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {preview.map((tool) => {
                      const loc = getToolLocalizedMeta(tool, locale);
                      return (
                        <li key={tool.id}>
                          <a
                            href={tool.canonicalUrl}
                            onClick={(e) => handleLink(e, tool.canonicalUrl)}
                            className="block py-1 text-sm text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline truncate"
                          >
                            {loc.name}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href={`/category/${cat.slug}`}
                    onClick={(e) => handleLink(e, `/category/${cat.slug}`)}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>
                      {catTools.length > preview.length
                        ? `+${catTools.length - preview.length} more in ${dict.categories[cat.id]}`
                        : `Explore ${dict.categories[cat.id]}`}
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
