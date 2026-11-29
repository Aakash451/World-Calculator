import React, { useEffect, useMemo } from 'react';
import { AlertTriangle, Bookmark, ChevronRight, ArrowRight, Info } from 'lucide-react';
import { getCategoryById, getRelatedTools } from '../core/registry';
import { Locale, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta } from '../core/i18n';
import { buildLocalizedPath, buildToolJsonLd } from '../core/seo';
import { ToolRunner } from '../components/ToolRunner';
import { useSeoHead } from '../hooks/useSeoHead';
import { useToolPreferences } from '../hooks/useToolPreferences';

interface ToolPageProps {
  tool: ToolDefinition;
  allTools: ToolDefinition[];
  locale: Locale;
  uiLanguage?: string;
  currencyCode?: string;
  currencyUserSelected?: boolean;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
  adminHiOverride?: { name?: string; shortDescription?: string };
}

export const ToolPage: React.FC<ToolPageProps> = ({
  tool,
  allTools,
  locale,
  uiLanguage,
  currencyCode,
  currencyUserSelected,
  dict,
  navigate,
  adminHiOverride,
}) => {
  const category = getCategoryById(tool.category);
  const related = getRelatedTools(tool, allTools);
  const localized = getToolLocalizedMeta(tool, locale, adminHiOverride);
  const activeUiLang = uiLanguage || locale;
  const { isFavorite, toggleFavorite, recordRecent } = useToolPreferences();
  const saved = isFavorite(tool.id);

  useEffect(() => {
    recordRecent(tool.id);
  }, [tool.id, recordRecent]);

  const jsonLd = useMemo(() => buildToolJsonLd(tool, locale), [tool, locale]);

  useSeoHead({
    title: locale === 'hi' ? `${localized.name} | ${dict.siteName}` : tool.seoTitle,
    description: locale === 'hi' ? localized.shortDescription : tool.seoDescription,
    canonicalPath: buildLocalizedPath(tool.canonicalUrl, locale),
    jsonLd,
  });

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <article className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
        <a href="/" onClick={(e) => handleNav(e, '/')} className="hover:text-blue-700 dark:hover:text-blue-400 font-medium">
          {locale === 'hi' ? 'होम' : 'Home'}
        </a>
        <ChevronRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
        {category && (
          <>
            <a
              href={`/category/${category.slug}`}
              onClick={(e) => handleNav(e, `/category/${category.slug}`)}
              className="hover:text-blue-700 dark:hover:text-blue-400 font-medium"
            >
              {dict.categories[category.id]}
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <a
              href={`/category/${category.slug}?subcategory=${encodeURIComponent(tool.subcategory)}`}
              onClick={(e) =>
                handleNav(e, `/category/${category.slug}?subcategory=${encodeURIComponent(tool.subcategory)}`)
              }
              className="hover:text-blue-700 dark:hover:text-blue-400 font-medium"
            >
              {tool.subcategory}
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          </>
        )}
        <span className="font-semibold text-slate-950 dark:text-white">{localized.name}</span>
      </nav>

      {/* Tool Heading */}
      <header className="space-y-3 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            {category ? (
              <>
                <a
                  href={`/category/${category.slug}`}
                  onClick={(e) => handleNav(e, `/category/${category.slug}`)}
                  className="hover:underline"
                >
                  {dict.categories[category.id]}
                </a>
                {' · '}
                <a
                  href={`/category/${category.slug}?subcategory=${encodeURIComponent(tool.subcategory)}`}
                  onClick={(e) =>
                    handleNav(e, `/category/${category.slug}?subcategory=${encodeURIComponent(tool.subcategory)}`)
                  }
                  className="hover:underline"
                >
                  {tool.subcategory}
                </a>
              </>
            ) : (
              `${tool.category} · ${tool.subcategory}`
            )}
          </div>

          <button
            type="button"
            data-testid="favorite-toggle-btn"
            aria-pressed={saved}
            onClick={() => toggleFavorite(tool.id)}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              saved
                ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-blue-600 dark:hover:border-blue-400'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
            <span>
              {saved
                ? locale === 'hi'
                  ? 'सहेजा गया'
                  : 'Saved'
                : locale === 'hi'
                  ? 'पसंदीदा में सहेजें'
                  : 'Save Tool'}
            </span>
          </button>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
          {localized.name}
        </h1>
        <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
          {localized.shortDescription}
        </p>

        {((localized.isPartiallyTranslated && dict.tool.fallbackNotice) ||
          (activeUiLang !== 'en' && activeUiLang !== 'hi' && dict.tool.fallbackNotice)) && (
          <div className="mt-2 rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3.5 py-2 text-xs font-medium text-blue-950 dark:text-blue-100 flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>{dict.tool.fallbackNotice}</span>
          </div>
        )}
      </header>

      {/* Interactive Calculator & Result Panel */}
      <ToolRunner
        tool={tool}
        dict={dict}
        currencyCode={currencyCode}
        currencyUserSelected={currencyUserSelected}
      />

      {/* Detailed Reference Knowledge Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6 border-t border-slate-300 dark:border-slate-700">
        <div className="lg:col-span-8 space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">{dict.tool.whatIsHeading}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200">{tool.fullDescription}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
                <h3 className="text-xs font-bold text-slate-950 dark:text-white mb-1">What Is It Used For?</h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{tool.whatIsItUsedFor}</p>
              </div>
              <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs">
                <h3 className="text-xs font-bold text-slate-950 dark:text-white mb-1">Who Should Use It?</h3>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{tool.whoShouldUseIt}</p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">{dict.tool.howItWorksHeading}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-slate-800 dark:text-slate-200">{tool.howItWorks}</p>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              <strong className="font-semibold text-slate-950 dark:text-white">How to Use: </strong>
              {localized.howToUseIt}
            </p>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              <strong className="font-semibold text-slate-950 dark:text-white">Why It Is Useful: </strong>
              {tool.whyIsItUseful}
            </p>

            {tool.inputExplanations.length > 0 && (
              <div className="pt-2">
                <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100 mb-2">Input Field Reference</h3>
                <dl className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 shadow-xs">
                  {tool.inputExplanations.map((ie) => (
                    <div key={ie.field} className="p-3 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 text-sm">
                      <dt className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400 sm:w-40 shrink-0">
                        {ie.field}
                      </dt>
                      <dd className="text-slate-700 dark:text-slate-300 text-xs sm:text-sm">{ie.explanation}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </section>

          {/* Worked Examples */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">{dict.tool.examplesHeading}</h2>
            <div className="space-y-4">
              {tool.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-2.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
                      Example {i + 1}: {ex.title}
                    </h3>
                    <span className="font-mono text-sm font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                      Output: {ex.finalOutput}
                    </span>
                  </div>
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 font-mono text-xs text-slate-900 dark:text-slate-200 space-y-1">
                    <div>Formula: {ex.formula}</div>
                    <div>Substituted: {ex.substitutedValues}</div>
                    <div>Steps: {ex.intermediateCalculations.join(' → ')}</div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{ex.explanation}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Benefits, Applications, Limitations, Accuracy, Mistakes */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">{dict.tool.limitationsHeading}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs space-y-2">
                <h3 className="font-semibold text-slate-950 dark:text-white">Benefits &amp; Applications</h3>
                <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                  {[...tool.benefits, ...tool.applications].map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs space-y-2">
                <h3 className="font-semibold text-slate-950 dark:text-white">Accuracy Notes &amp; Common Mistakes</h3>
                <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                  {[...tool.accuracyNotes, ...tool.commonMistakes, ...tool.limitations].map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* FAQs */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-slate-950 dark:text-white">{dict.tool.faqsHeading}</h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 shadow-xs">
              {tool.faqs.map((faq, idx) => (
                <div key={idx} className="p-4 space-y-1.5">
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{faq.question}</h3>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar: Related Tools + Output Definitions + Report Issue Link */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">{dict.tool.relatedHeading}</h2>
            <div className="space-y-2">
              {related.map((rel) => {
                const relLoc = getToolLocalizedMeta(rel, locale);
                return (
                  <a
                    key={rel.id}
                    href={rel.canonicalUrl}
                    onClick={(e) => handleNav(e, rel.canonicalUrl)}
                    className="block p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 hover:border-blue-600 dark:hover:border-blue-400 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-950 dark:text-slate-100">{relLoc.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 line-clamp-2">{relLoc.shortDescription}</p>
                  </a>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-2 text-xs text-slate-700 dark:text-slate-300">
            <div className="font-semibold text-slate-950 dark:text-white">Output Definitions</div>
            <ul className="space-y-1.5">
              {tool.outputDefinitions.map((od) => (
                <li key={od.name}>
                  <strong className="text-slate-950 dark:text-slate-100">{od.name}:</strong> {od.description}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <a
              href={`/report-problem?tool=${encodeURIComponent(tool.name)}&url=${encodeURIComponent(tool.canonicalUrl)}`}
              onClick={(e) =>
                handleNav(e, `/report-problem?tool=${encodeURIComponent(tool.name)}&url=${encodeURIComponent(tool.canonicalUrl)}`)
              }
              className="text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{dict.tool.reportIssueLink}</span>
            </a>
          </div>
        </aside>
      </div>
    </article>
  );
};

