import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORIES, searchTools } from '../core/registry';
import { CategoryDefinition, Locale, ToolCategoryId, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta } from '../core/i18n';
import { buildLocalizedPath, buildPageJsonLd } from '../core/seo';
import { useSeoHead } from '../hooks/useSeoHead';

const PAGE_SIZE = 36;

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (p: number) => void;
  dict: TranslationDictionary;
}

const PaginationBar: React.FC<PaginationBarProps> = ({ page, totalPages, totalItems, onPageChange, dict }) => {
  if (totalPages <= 1) return null;
  const start = (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(totalItems, page * PAGE_SIZE);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-300 dark:border-slate-700">
      <div className="text-xs font-medium text-slate-700 dark:text-slate-300 font-mono tabular-nums">
        {dict.pagination.showing} {start}–{end} {dict.pagination.of} {totalItems.toLocaleString('en-US')} {dict.pagination.toolsLabel}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>{dict.pagination.previous}</span>
        </button>
        <span className="px-3 text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
          {dict.pagination.pageOf} {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1"
        >
          <span>{dict.pagination.next}</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

interface CategoryPageProps {
  category: CategoryDefinition;
  allTools: ToolDefinition[];
  locale: Locale;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({ category, allTools, locale, dict, navigate }) => {
  const [page, setPage] = useState(1);
  const [subFilter, setSubFilter] = useState('');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const published = allTools.filter((t) => t.status === 'published');
  const catTools = published.filter((t) => t.category === category.id);

  // Extract sorted unique subcategories with counts
  const subcategoryCounts = Array.from(
    catTools.reduce((map, t) => {
      const sub = t.subcategory || 'General';
      map.set(sub, (map.get(sub) || 0) + 1);
      return map;
    }, new Map<string, number>())
  ).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const subFilteredTools =
    selectedSubcategory === 'all'
      ? catTools
      : catTools.filter((t) => (t.subcategory || 'General') === selectedSubcategory);

  const tools = subFilter.trim() ? searchTools(subFilter, subFilteredTools) : subFilteredTools;
  const activeCategories = CATEGORIES.filter((c) => published.some((t) => t.category === c.id));

  useEffect(() => {
    setPage(1);
    setSubFilter('');
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const qSub = params.get('subcategory') || '';
      const valid = subcategoryCounts.some(([name]) => name === qSub);
      setSelectedSubcategory(valid ? qSub : 'all');
    } else {
      setSelectedSubcategory('all');
    }
  }, [category.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectSubcategory = (sub: string) => {
    setSelectedSubcategory(sub);
    setPage(1);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (sub === 'all') url.searchParams.delete('subcategory');
      else url.searchParams.set('subcategory', sub);
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    }
  };

  const totalPages = Math.max(1, Math.ceil(tools.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = tools.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const catTitle = dict.categories[category.id];
  const catDescHi = `${catTitle} से जुड़े ${catTools.length} निःशुल्क और सटीक ऑनलाइन कैलकुलेटर व कन्वर्टर ब्राउज़र में तुरंत चलाएँ।`;
  const catSeoTitle =
    locale === 'hi'
      ? `${catTitle} कैलकुलेटर (${catTools.length}) | ${dict.siteName}`
      : `${catTitle} Calculators (${catTools.length}) | ${dict.siteName}`;
  const catSeoDesc = locale === 'hi' ? catDescHi : category.description;
  const catCanonical = buildLocalizedPath(`/category/${category.slug}`, locale);

  const catJsonLd = useMemo(
    () =>
      buildPageJsonLd({
        title: catSeoTitle,
        description: catSeoDesc,
        canonicalPath: catCanonical,
        locale,
        pageType: 'CollectionPage',
        breadcrumbs: [
          { name: locale === 'hi' ? 'होम' : 'Home', path: buildLocalizedPath('/', locale) },
          { name: catTitle, path: catCanonical },
        ],
      }),
    [catSeoTitle, catSeoDesc, catCanonical, locale, catTitle]
  );

  useSeoHead({
    title: catSeoTitle,
    description: catSeoDesc,
    canonicalPath: catCanonical,
    jsonLd: catJsonLd,
  });

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#38678B]/85 dark:text-slate-300">
        <a href="/" onClick={(e) => handleNav(e, '/')} className="hover:text-[#4C95D5] font-medium">
          {locale === 'hi' ? 'होम' : 'Home'}
        </a>
        <ChevronRight className="w-3.5 h-3.5 text-[#4C95D5]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => handleSelectSubcategory('all')}
          className={`hover:text-[#4C95D5] ${
            selectedSubcategory === 'all' ? 'font-semibold text-[#38678B] dark:text-white' : 'font-medium'
          }`}
        >
          {catTitle}
        </button>
        {selectedSubcategory !== 'all' && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-[#4C95D5]" aria-hidden="true" />
            <span className="font-semibold text-[#38678B] dark:text-white">{selectedSubcategory}</span>
          </>
        )}
      </nav>

      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#38678B] dark:text-white">
            {catTitle}
            {selectedSubcategory !== 'all' ? ` — ${selectedSubcategory}` : ''}
          </h1>
          <p className="text-sm sm:text-base text-[#38678B]/90 dark:text-slate-300">
            {locale === 'hi' ? catDescHi : category.description}
          </p>
          <div className="text-xs font-mono font-medium text-[#4C95D5] dark:text-slate-300">
            {locale === 'hi'
              ? `${tools.length} प्रकाशित टूल (${subcategoryCounts.length} उप-श्रेणियाँ)`
              : `${tools.length} matching tool(s) across ${subcategoryCounts.length} subcategories`}
          </div>
        </div>
        <div className="w-full md:w-72">
          <label htmlFor="cat-filter-input" className="sr-only">
            {locale === 'hi' ? 'श्रेणी के अंदर खोजें' : 'Filter inside category'}
          </label>
          <input
            id="cat-filter-input"
            type="search"
            value={subFilter}
            onChange={(e) => {
              setSubFilter(e.target.value);
              setPage(1);
            }}
            placeholder={locale === 'hi' ? `${catTitle} में खोजें...` : `Search in ${catTitle}...`}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#4C95D5]/35 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-sm text-[#38678B] dark:text-white placeholder:text-[#38678B]/60 dark:placeholder:text-slate-400"
          />
        </div>
      </header>

      {category.id === 'pdf-word-tools' && (
        <div className="rounded-xl border border-[#4C95D5]/35 bg-[#EAF5FA] dark:bg-slate-900 p-4 text-xs sm:text-sm text-[#38678B] dark:text-slate-200 space-y-2">
          <div className="font-semibold">
            {locale === 'hi'
              ? 'अन्य मौजूदा PDF यूटिलिटी (PDF Merge, Split, Rotate, Watermark, Page Numbers):'
              : 'Also available in File & PDF Utilities (zero-duplicate unified directory):'}
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'PDF Merger & Organizer', path: '/tools/pdf-merger-organizer' },
              { label: 'PDF Page Splitter', path: '/tools/pdf-page-splitter-extractor' },
              { label: 'PDF Page Rotator', path: '/tools/pdf-page-rotator' },
              { label: 'PDF Watermark Stamper', path: '/tools/pdf-watermark-stamper' },
              { label: 'PDF Page Numberer', path: '/tools/pdf-page-numberer' },
            ].map((lnk) => (
              <a
                key={lnk.path}
                href={lnk.path}
                onClick={(e) => handleNav(e, lnk.path)}
                className="px-2.5 py-1 rounded-lg bg-[#FFFFFF] dark:bg-slate-800 border border-[#4C95D5]/30 text-xs font-semibold text-[#38678B] dark:text-slate-200 hover:border-[#4C95D5] hover:text-[#4C95D5]"
              >
                {lnk.label}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Switch category bar */}
      <div className="flex flex-wrap gap-2">
        {activeCategories.map((c) => (
          <a
            key={c.id}
            href={`/category/${c.slug}`}
            onClick={(e) => handleNav(e, `/category/${c.slug}`)}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center transition-colors ${
              c.id === category.id
                ? 'bg-[#4C95D5] text-white'
                : 'border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-[#38678B] dark:text-slate-200 hover:border-[#4C95D5]'
            }`}
          >
            {dict.categories[c.id]}
          </a>
        ))}
      </div>

      {/* Subcategory drill-down bar */}
      {subcategoryCounts.length > 1 && (
        <div
          role="tablist"
          aria-label="Subcategories"
          className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-[#4C95D5]/25 dark:border-slate-700"
        >
          <span className="text-xs font-semibold text-[#38678B] dark:text-slate-300 mr-1">
            {locale === 'hi' ? 'उप-श्रेणी:' : 'Subcategory:'}
          </span>
          <button
            type="button"
            role="tab"
            aria-selected={selectedSubcategory === 'all'}
            onClick={() => handleSelectSubcategory('all')}
            className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
              selectedSubcategory === 'all'
                ? 'bg-[#38678B] text-white dark:bg-white dark:text-slate-950'
                : 'border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-[#38678B] dark:text-slate-200 hover:border-[#4C95D5]'
            }`}
          >
            {locale === 'hi' ? `सभी (${catTools.length})` : `All (${catTools.length})`}
          </button>
          {subcategoryCounts.map(([subName, cnt]) => (
            <button
              key={subName}
              type="button"
              role="tab"
              aria-selected={selectedSubcategory === subName}
              onClick={() => handleSelectSubcategory(subName)}
              className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                selectedSubcategory === subName
                  ? 'bg-[#38678B] text-white dark:bg-white dark:text-slate-950'
                  : 'border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-[#38678B] dark:text-slate-200 hover:border-[#4C95D5]'
              }`}
            >
              {subName} ({cnt})
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center text-sm font-medium text-slate-700 dark:text-slate-300">
          {locale === 'hi' ? 'इस श्रेणी में आपकी खोज से मेल खाने वाला कोई टूल नहीं मिला।' : 'No tools matched your search inside this category.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visible.map((tool) => {
              const loc = getToolLocalizedMeta(tool, locale);
              return (
                <a
                  key={tool.id}
                  href={tool.canonicalUrl}
                  onClick={(e) => handleNav(e, tool.canonicalUrl)}
                  className="rounded-2xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-5 shadow-xs hover:border-[#4C95D5] hover:bg-[#EAF5FA]/40 transition-colors flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs font-medium text-[#4C95D5] dark:text-slate-300">{tool.subcategory}</div>
                    <h2 className="font-display text-base font-bold text-[#38678B] dark:text-white group-hover:text-[#4C95D5]">
                      {loc.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#38678B]/85 dark:text-slate-300 leading-relaxed line-clamp-2">
                      {loc.shortDescription}
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-[#4C95D5] inline-flex items-center gap-1">
                    <span>{locale === 'hi' ? 'टूल खोलें' : 'Open Tool'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </a>
              );
            })}
          </div>
          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={tools.length}
            onPageChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            dict={dict}
          />
        </>
      )}
    </div>
  );
};

interface AllCalculatorsPageProps {
  allTools: ToolDefinition[];
  locale: Locale;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
}

export const AllCalculatorsPage: React.FC<AllCalculatorsPageProps> = ({ allTools, locale, dict, navigate }) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ToolCategoryId>('all');
  const [filterText, setFilterText] = useState('');
  const [page, setPage] = useState(1);

  const published = allTools.filter((t) => t.status === 'published');
  const activeCategories = CATEGORIES.filter((c) => published.some((t) => t.category === c.id));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qCat = params.get('category');
    const qText = params.get('q') || '';
    if (qCat && CATEGORIES.some((c) => c.id === qCat)) {
      setSelectedCategory(qCat as ToolCategoryId);
    }
    if (qText) setFilterText(qText);
  }, []);

  const syncQuery = (cat: 'all' | ToolCategoryId, q: string) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (cat === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', cat);
    if (q.trim()) url.searchParams.set('q', q.trim());
    else url.searchParams.delete('q');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
  };

  const filtered = (filterText.trim() ? searchTools(filterText, published) : published).filter(
    (t) => selectedCategory === 'all' || t.category === selectedCategory
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const allSeoTitle =
    locale === 'hi'
      ? `सभी कैलकुलेटर और टूल (${published.length}) | ${dict.siteName}`
      : `All Calculators & Tools (${published.length}) | ${dict.siteName}`;
  const allSeoDesc =
    locale === 'hi'
      ? `${published.length.toLocaleString('en-US')} निःशुल्क सटीक कैलकुलेटर, यूनिट कन्वर्टर और मीडिया टूल खोजें और फ़िल्टर करें।`
      : `Browse, filter, and search ${published.length.toLocaleString('en-US')} free precision calculators, unit converters, media studios, and developer tools.`;
  const allCanonical = buildLocalizedPath('/calculators', locale);

  const allJsonLd = useMemo(
    () =>
      buildPageJsonLd({
        title: allSeoTitle,
        description: allSeoDesc,
        canonicalPath: allCanonical,
        locale,
        pageType: 'CollectionPage',
        breadcrumbs: [
          { name: locale === 'hi' ? 'होम' : 'Home', path: buildLocalizedPath('/', locale) },
          { name: dict.nav.calculators, path: allCanonical },
        ],
      }),
    [allSeoTitle, allSeoDesc, allCanonical, locale, dict.nav.calculators]
  );

  useSeoHead({
    title: allSeoTitle,
    description: allSeoDesc,
    canonicalPath: allCanonical,
    jsonLd: allJsonLd,
  });

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#38678B] dark:text-white">
          {locale === 'hi'
            ? `सभी कैलकुलेटर और उपयोगिताएँ (${published.length.toLocaleString('en-US')})`
            : `All Calculators & Utilities (${published.length.toLocaleString('en-US')})`}
        </h1>
        <p className="text-sm text-[#38678B]/90 dark:text-slate-300">
          {locale === 'hi'
            ? `किसी भी टूल को तुरंत खोलने के लिए सभी ${activeCategories.length} श्रेणियों में फ़िल्टर करें या कीवर्ड से खोजें।`
            : `Filter across all ${activeCategories.length} categories or search by keyword to launch any tool.`}
        </p>
      </header>

      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="w-full md:w-96">
            <label htmlFor="directory-filter" className="sr-only">
              {locale === 'hi' ? 'कैलकुलेटर फ़िल्टर करें' : 'Filter calculators'}
            </label>
            <input
              id="directory-filter"
              type="search"
              value={filterText}
              onChange={(e) => {
                const next = e.target.value;
                setFilterText(next);
                setPage(1);
                syncQuery(selectedCategory, next);
              }}
              placeholder={
                locale === 'hi'
                  ? `${published.length.toLocaleString('en-US')} टूल खोजें (जैसे EMI, typing, whatsapp, pdf, psi)...`
                  : `Filter ${published.length.toLocaleString('en-US')} tools (e.g. mortgage, typing, whatsapp, pdf, psi)...`
              }
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#4C95D5]/35 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-sm text-[#38678B] dark:text-white placeholder:text-[#38678B]/60 dark:placeholder:text-slate-400"
            />
          </div>
          <div className="text-xs font-medium text-[#38678B] dark:text-slate-300 font-mono tabular-nums">
            {locale === 'hi'
              ? `${filtered.length.toLocaleString('en-US')} टूल उपलब्ध`
              : `${filtered.length.toLocaleString('en-US')} matching tool(s)`}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Category filter">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setPage(1);
              syncQuery('all', filterText);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === 'all'
                ? 'bg-[#4C95D5] text-white'
                : 'border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-[#38678B] dark:text-slate-200 hover:border-[#4C95D5]'
            }`}
          >
            {locale === 'hi' ? `सभी (${published.length})` : `All (${published.length})`}
          </button>
          {activeCategories.map((c) => {
            const count = published.filter((t) => t.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(c.id);
                  setPage(1);
                  syncQuery(c.id, filterText);
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  selectedCategory === c.id
                    ? 'bg-[#4C95D5] text-white'
                    : 'border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-[#38678B] dark:text-slate-200 hover:border-[#4C95D5]'
                }`}
              >
                {dict.categories[c.id]} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 text-center text-sm font-medium text-[#38678B] dark:text-slate-300">
          {locale === 'hi' ? 'आपके फ़िल्टर से मेल खाने वाला कोई टूल नहीं मिला।' : 'No tools matched your filter.'}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visible.map((tool) => {
              const loc = getToolLocalizedMeta(tool, locale);
              return (
                <a
                  key={tool.id}
                  href={tool.canonicalUrl}
                  onClick={(e) => handleNav(e, tool.canonicalUrl)}
                  className="rounded-xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-4 shadow-xs hover:border-[#4C95D5] hover:bg-[#EAF5FA]/40 transition-colors flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-medium text-[#4C95D5] dark:text-slate-300">
                      {dict.categories[tool.category]} · {tool.subcategory}
                    </div>
                    <h2 className="font-display text-base font-bold text-[#38678B] dark:text-white mt-0.5">{loc.name}</h2>
                    <p className="text-xs text-[#38678B]/85 dark:text-slate-300 mt-1 line-clamp-2">{loc.shortDescription}</p>
                  </div>
                  <div className="text-xs font-semibold text-[#4C95D5] inline-flex items-center gap-1">
                    <span>{locale === 'hi' ? 'खोलें' : 'Open'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </a>
              );
            })}
          </div>
          <PaginationBar
            page={safePage}
            totalPages={totalPages}
            totalItems={filtered.length}
            onPageChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            dict={dict}
          />
        </>
      )}
    </div>
  );
};
