import React, { useEffect, useRef, useState } from 'react';
import { Globe, Menu, Moon, Search, Sun, X, Home, Grid, Calculator, Coins } from 'lucide-react';
import { CATEGORIES, searchTools } from '../core/registry';
import { CategoryOverride, Locale, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta, SUPPORTED_LANGUAGES } from '../core/i18n';
import { WORLD_CURRENCIES } from '../core/localization/currencies';
import { buildLocalizedPath } from '../core/seo';

interface LayoutProps {
  children: React.ReactNode;
  tools: ToolDefinition[];
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  uiLanguage?: string;
  onUiLanguageChange?: (code: string) => void;
  currencyCode?: string;
  onCurrencyChange?: (code: string) => void;
  categoryOverrides?: Record<string, CategoryOverride>;
  ownerNotice?: string;
  siteNameOverride?: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentPath: string;
  navigate: (path: string) => void;
  dict: TranslationDictionary;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  tools,
  locale,
  onLocaleChange,
  uiLanguage,
  onUiLanguageChange,
  currencyCode = 'USD',
  onCurrencyChange,
  categoryOverrides,
  ownerNotice,
  siteNameOverride,
  theme,
  onToggleTheme,
  currentPath,
  navigate,
  dict,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const activeLangCode = uiLanguage || locale;
  const visibleCategories = CATEGORIES.filter((cat) => !categoryOverrides?.[cat.id]?.hidden);
  const getCategoryTitle = (catId: keyof typeof dict.categories) =>
    categoryOverrides?.[catId]?.name || dict.categories[catId];
  const displaySiteName = siteNameOverride?.trim() || dict.siteName;

  const primaryLanguages = SUPPORTED_LANGUAGES.filter((l) => l.status !== 'not-supported');
  const worldLanguages = SUPPORTED_LANGUAGES.filter((l) => l.status === 'not-supported');

  const published = tools.filter((t) => t.status === 'published');
  const searchResults = searchQuery.trim() ? searchTools(searchQuery, published).slice(0, 8) : [];

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchFocused(false);
  }, [currentPath]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const localizeHref = (p: string) => (p === '/admin' ? '/admin' : buildLocalizedPath(p, locale));

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  const handleLanguageSelect = (code: string) => {
    if (onUiLanguageChange) {
      onUiLanguageChange(code);
    } else if (code === 'en' || code === 'hi') {
      onLocaleChange(code);
    }
  };

  const navItems = [
    { label: dict.nav.calculators, path: '/calculators' },
    { label: dict.nav.categories, path: '/category/finance' },
    { label: dict.nav.about, path: '/about' },
    { label: dict.nav.faq, path: '/faq' },
    { label: dict.nav.contact, path: '/contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 pb-16 md:pb-0">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <a
            href={localizeHref('/')}
            onClick={(e) => handleNav(e, '/')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            {displaySiteName}
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navItems.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={localizeHref(item.path)}
                  onClick={(e) => handleNav(e, item.path)}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
                    active ? 'text-blue-700 dark:text-blue-400 underline underline-offset-4' : ''
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={localizeHref('/calculators')}
              onClick={(e) => handleNav(e, '/calculators')}
              className="hidden md:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {dict.nav.browseAll}
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Utility Strip: Search + 105+ Languages + 36 Currencies + Light/Dark Theme */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div ref={searchContainerRef} className="relative flex-1 max-w-xl">
            <label htmlFor="global-tool-search" className="sr-only">
              Search calculators
            </label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                id="global-tool-search"
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={dict.home.searchPlaceholder}
                className="w-full min-h-[42px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Matching calculators"
                className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden"
              >
                {searchResults.length === 0 ? (
                  <div className="p-3.5 text-sm text-slate-500 dark:text-slate-400">
                    No calculators matched "{searchQuery}".
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                    {searchResults.map((tool) => {
                      const loc = getToolLocalizedMeta(tool, locale);
                      return (
                        <li key={tool.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setSearchFocused(false);
                              navigate(tool.canonicalUrl);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {loc.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {loc.shortDescription}
                              </div>
                            </div>
                            <span className="text-xs text-blue-700 dark:text-blue-400 font-medium shrink-0">
                              {getCategoryTitle(tool.category)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              <label htmlFor="language-selector" className="sr-only">
                {dict.language.label} ({SUPPORTED_LANGUAGES.length} languages)
              </label>
              <select
                id="language-selector"
                value={activeLangCode}
                onChange={(e) => handleLanguageSelect(e.target.value)}
                className="min-h-[40px] max-w-[165px] sm:max-w-[195px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                <optgroup label={`Verified & UI Packs (${primaryLanguages.length})`}>
                  {primaryLanguages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} — {l.englishName}{l.dir === 'rtl' ? ' (RTL)' : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={`World Languages — Intl & Override Ready (${worldLanguages.length})`}>
                  {worldLanguages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} — {l.englishName}{l.dir === 'rtl' ? ' (RTL)' : ''}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {onCurrencyChange && (
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <label htmlFor="currency-selector" className="sr-only">
                  Display Currency (36 currencies)
                </label>
                <select
                  id="currency-selector"
                  value={currencyCode}
                  onChange={(e) => onCurrencyChange(e.target.value)}
                  className="min-h-[40px] max-w-[135px] sm:max-w-[175px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  {WORLD_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol.trim()}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? dict.theme.switchToLight : dict.theme.switchToDark}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              <span>{theme === 'dark' ? dict.theme.light : dict.theme.dark}</span>
            </button>
          </div>
        </div>
      </div>

      {ownerNotice && ownerNotice.trim().length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 text-xs text-blue-900 dark:text-blue-200">
            {ownerNotice}
          </div>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {[
              ...navItems,
              { label: dict.nav.howToUse, path: '/how-to-use' },
              { label: dict.nav.reportProblem, path: '/report-problem' },
              { label: dict.nav.suggestTool, path: '/suggest-tool' },
            ].map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleNav(e, item.path)}
                className="min-h-[44px] px-3 flex items-center rounded-lg border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">{dict.nav.categories}</div>
            <div className="flex flex-wrap gap-2">
              {visibleCategories.slice(0, 10).map((cat) => (
                <a
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  onClick={(e) => handleNav(e, `/category/${cat.slug}`)}
                  className="text-xs px-2.5 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  {getCategoryTitle(cat.id)}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      {/* Complete Footer with all Information, Support & Legal Pages */}
      <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-6 gap-8 text-sm">
          <div className="md:col-span-2 space-y-2">
            <div className="font-display text-base font-bold text-slate-900 dark:text-white">{displaySiteName}</div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-md">{dict.tagline}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
              &copy; {new Date().getFullYear()} {dict.footer.copyright}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2.5">{dict.nav.categories}</h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {visibleCategories.slice(0, 8).map((cat) => (
                <li key={cat.id}>
                  <a href={localizeHref(`/category/${cat.slug}`)} onClick={(e) => handleNav(e, `/category/${cat.slug}`)} className="hover:text-blue-700 dark:hover:text-blue-400">
                    {getCategoryTitle(cat.id)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
              {locale === 'hi' ? 'प्लेटफ़ॉर्म और सहायता' : 'Platform & Help'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li><a href={localizeHref('/about')} onClick={(e) => handleNav(e, '/about')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.about}</a></li>
              <li><a href={localizeHref('/how-to-use')} onClick={(e) => handleNav(e, '/how-to-use')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.howToUse}</a></li>
              <li><a href={localizeHref('/features')} onClick={(e) => handleNav(e, '/features')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.features}</a></li>
              <li><a href={localizeHref('/why-choose-us')} onClick={(e) => handleNav(e, '/why-choose-us')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.whyChooseUs}</a></li>
              <li><a href={localizeHref('/faq')} onClick={(e) => handleNav(e, '/faq')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.faq}</a></li>
              <li><a href={localizeHref('/sitemap')} onClick={(e) => handleNav(e, '/sitemap')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.sitemap}</a></li>
              <li><a href={localizeHref('/suggest-tool')} onClick={(e) => handleNav(e, '/suggest-tool')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.suggestTool}</a></li>
              <li><a href={localizeHref('/contact')} onClick={(e) => handleNav(e, '/contact')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.contact}</a></li>
              <li><a href={localizeHref('/customer-care')} onClick={(e) => handleNav(e, '/customer-care')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.customerCare}</a></li>
              <li><a href={localizeHref('/report-problem')} onClick={(e) => handleNav(e, '/report-problem')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.nav.reportProblem}</a></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2.5">
              {locale === 'hi' ? 'कानूनी एवं नीति केंद्र' : 'Legal, Safety & Governance'}
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li><a href={localizeHref('/privacy')} onClick={(e) => handleNav(e, '/privacy')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.privacy}</a></li>
              <li><a href={localizeHref('/terms')} onClick={(e) => handleNav(e, '/terms')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.terms}</a></li>
              <li><a href={localizeHref('/disclaimer')} onClick={(e) => handleNav(e, '/disclaimer')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.disclaimer}</a></li>
              <li><a href={localizeHref('/cookies')} onClick={(e) => handleNav(e, '/cookies')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.cookies}</a></li>
              <li><a href={localizeHref('/accessibility')} onClick={(e) => handleNav(e, '/accessibility')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.accessibility}</a></li>
              <li><a href={localizeHref('/copyright-dmca')} onClick={(e) => handleNav(e, '/copyright-dmca')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.copyrightDmca}</a></li>
              <li><a href={localizeHref('/acceptable-use')} onClick={(e) => handleNav(e, '/acceptable-use')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.acceptableUse}</a></li>
              <li><a href={localizeHref('/security-policy')} onClick={(e) => handleNav(e, '/security-policy')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.securityPolicy}</a></li>
              <li><a href={localizeHref('/tool-guidelines')} onClick={(e) => handleNav(e, '/tool-guidelines')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.toolGuidelines}</a></li>
              <li><a href={localizeHref('/content-removal')} onClick={(e) => handleNav(e, '/content-removal')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.contentRemoval}</a></li>
              <li><a href={localizeHref('/disclosures')} onClick={(e) => handleNav(e, '/disclosures')} className="hover:text-blue-700 dark:hover:text-blue-400">{dict.footer.disclosures}</a></li>
              <li><a href="/admin" onClick={(e) => handleNav(e, '/admin')} className="hover:text-blue-700 dark:hover:text-blue-400 font-medium">Owner Console</a></li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4 items-center"
      >
        <a
          href={localizeHref('/')}
          onClick={(e) => handleNav(e, '/')}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
            currentPath === '/' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>{locale === 'hi' ? 'होम' : 'Home'}</span>
        </a>
        <a
          href={localizeHref('/calculators')}
          onClick={(e) => handleNav(e, '/calculators')}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-medium ${
            currentPath === '/calculators' ? 'text-blue-700 dark:text-blue-400' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Calculator className="w-5 h-5" />
          <span>{locale === 'hi' ? 'टूल' : 'Tools'}</span>
        </a>
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            searchInputRef.current?.focus();
          }}
          className="flex flex-col items-center justify-center h-full text-[11px] font-medium text-slate-600 dark:text-slate-400"
        >
          <Search className="w-5 h-5" />
          <span>{locale === 'hi' ? 'खोजें' : 'Search'}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="flex flex-col items-center justify-center h-full text-[11px] font-medium text-slate-600 dark:text-slate-400"
        >
          <Grid className="w-5 h-5" />
          <span>{locale === 'hi' ? 'मेनू' : 'Menu'}</span>
        </button>
      </nav>
    </div>
  );
};
