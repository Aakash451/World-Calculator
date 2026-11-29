import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { applyAdminOverrides, getAllTools, getCategoryBySlug, getToolByPath } from './core/registry';
import { getDictionary, getLanguageInfo } from './core/i18n';
import { setGlobalCurrencyCode } from './core/localization/currencies';
import {
  AdminToolOverride,
  CategoryOverride,
  CustomExpressionToolSpec,
  Locale,
  OwnerSiteConfig,
  TranslationOverrideEntry,
} from './core/types';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';

const ToolPage = lazy(() => import('./pages/ToolPage').then((m) => ({ default: m.ToolPage })));
const AllCalculatorsPage = lazy(() => import('./pages/CategoryPage').then((m) => ({ default: m.AllCalculatorsPage })));
const CategoryPage = lazy(() => import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const AboutPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.AboutPage })));
const FaqPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.FaqPage })));
const FeaturesPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.FeaturesPage })));
const HowToUsePage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.HowToUsePage })));
const HtmlSitemapPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.HtmlSitemapPage })));
const LegalPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.LegalPage })));
const NotFoundPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.NotFoundPage })));
const WhyChooseUsPage = lazy(() => import('./pages/StaticPages').then((m) => ({ default: m.WhyChooseUsPage })));
const ContactPage = lazy(() => import('./pages/ReportPages').then((m) => ({ default: m.ContactPage })));
const CustomerCarePage = lazy(() => import('./pages/ReportPages').then((m) => ({ default: m.CustomerCarePage })));
const ReportProblemPage = lazy(() => import('./pages/ReportPages').then((m) => ({ default: m.ReportProblemPage })));
const SuggestToolPage = lazy(() => import('./pages/ReportPages').then((m) => ({ default: m.SuggestToolPage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));

function stripLocalePrefix(pathname: string): { localeFromPath: Locale | null; cleanPath: string } {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized === '/hi') return { localeFromPath: 'hi', cleanPath: '/' };
  if (normalized.startsWith('/hi/')) {
    return { localeFromPath: 'hi', cleanPath: normalized.slice(3) || '/' };
  }
  return { localeFromPath: null, cleanPath: normalized };
}

interface OverridesPayload {
  overrides: Record<string, AdminToolOverride>;
  customTools: CustomExpressionToolSpec[];
}

interface SiteExtensionPayload {
  siteConfig?: OwnerSiteConfig;
  categoryOverrides: Record<string, CategoryOverride>;
  translations: TranslationOverrideEntry[];
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname || '/';
    }
    return '/';
  });
  const [locationSearch, setLocationSearch] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return window.location.search || '';
    }
    return '';
  });

  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window !== 'undefined') {
      const { localeFromPath } = stripLocalePrefix(window.location.pathname);
      return localeFromPath ?? 'en';
    }
    return 'en';
  });

  const [uiLanguage, setUiLanguage] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const { localeFromPath } = stripLocalePrefix(window.location.pathname);
      if (localeFromPath === 'hi') return 'hi';
      try {
        return window.localStorage.getItem('wc-ui-lang') || 'en';
      } catch {
        return 'en';
      }
    }
    return 'en';
  });

  const [currencyCode, setCurrencyCode] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      try {
        return window.localStorage.getItem('wc-currency') || 'USD';
      } catch {
        return 'USD';
      }
    }
    return 'USD';
  });
  const [currencyUserSelected, setCurrencyUserSelected] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      try {
        return Boolean(window.localStorage.getItem('wc-currency'));
      } catch {
        return false;
      }
    }
    return false;
  });

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'dark';
  });

  const [overridesData, setOverridesData] = useState<OverridesPayload>({ overrides: {}, customTools: [] });
  const [overridesLoaded, setOverridesLoaded] = useState(false);
  const [siteExtension, setSiteExtension] = useState<SiteExtensionPayload>({
    categoryOverrides: {},
    translations: [],
  });

  const loadOverrides = useCallback(async () => {
    try {
      const [ovResp, siteResp] = await Promise.all([
        fetch('/api/tools/overrides'),
        fetch('/api/site/config'),
      ]);
      if (ovResp.ok) {
        const data = (await ovResp.json()) as OverridesPayload;
        setOverridesData({
          overrides: data.overrides || {},
          customTools: Array.isArray(data.customTools) ? data.customTools : [],
        });
      }
      if (siteResp.ok) {
        const sData = (await siteResp.json()) as SiteExtensionPayload;
        setSiteExtension({
          siteConfig: sData.siteConfig,
          categoryOverrides: sData.categoryOverrides || {},
          translations: Array.isArray(sData.translations) ? sData.translations : [],
        });
      }
    } catch {
      // Pure static-export hosts do not expose /api/*; fallback silently
    } finally {
      setOverridesLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadOverrides();
  }, [loadOverrides]);

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname || '/';
      setPathname(nextPath);
      setLocationSearch(window.location.search || '');
      const { localeFromPath } = stripLocalePrefix(nextPath);
      const nextLoc = localeFromPath ?? 'en';
      setLocale(nextLoc);
      if (nextLoc === 'hi') setUiLanguage('hi');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const langInfo = getLanguageInfo(uiLanguage);
    document.documentElement.lang = langInfo.code;
    document.documentElement.dir = langInfo.dir;
    try {
      window.localStorage.setItem('wc-locale', locale);
      window.localStorage.setItem('wc-ui-lang', langInfo.code);
    } catch {}
  }, [locale, uiLanguage]);

  useEffect(() => {
    setGlobalCurrencyCode(currencyCode);
  }, [currencyCode]);

  const effectiveTools = useMemo(
    () => applyAdminOverrides(getAllTools(), overridesData.overrides, overridesData.customTools),
    [overridesData]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (next === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      try {
        window.localStorage.setItem('wc-theme', next);
      } catch {}
      return next;
    });
  }, []);

  const navigate = useCallback(
    (targetPath: string) => {
      const [rawPath, rawSearch] = targetPath.split('?');
      const normalized = (rawPath.startsWith('/') ? rawPath : `/${rawPath}`).replace(/\/+$/, '') || '/';
      const keepPlain = normalized === '/admin';
      const localizedPath =
        !keepPlain && locale === 'hi' ? (normalized === '/' ? '/hi' : `/hi${normalized}`) : normalized;
      const nextSearch = rawSearch ? `?${rawSearch}` : '';
      const fullUrl = `${localizedPath}${nextSearch}`;
      if (window.location.pathname + window.location.search !== fullUrl) {
        window.history.pushState({}, '', fullUrl);
      }
      setPathname(localizedPath);
      setLocationSearch(nextSearch);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [locale]
  );

  const handleLocaleChange = useCallback(
    (nextLocale: Locale) => {
      setLocale(nextLocale);
      setUiLanguage(nextLocale);
      const { cleanPath } = stripLocalePrefix(pathname);
      if (cleanPath === '/admin') return;
      const urlPath = nextLocale === 'hi' ? (cleanPath === '/' ? '/hi' : `/hi${cleanPath}`) : cleanPath;
      const search = typeof window !== 'undefined' ? window.location.search : '';
      window.history.replaceState({}, '', `${urlPath}${search}`);
      setPathname(urlPath);
    },
    [pathname]
  );

  const handleUiLanguageChange = useCallback(
    (code: string) => {
      setUiLanguage(code);
      if (code === 'hi') {
        handleLocaleChange('hi');
      } else if (locale === 'hi') {
        // Leave /hi/ route when choosing any non-Hindi language
        setLocale('en');
        const { cleanPath } = stripLocalePrefix(pathname);
        if (cleanPath !== '/admin') {
          const search = typeof window !== 'undefined' ? window.location.search : '';
          window.history.replaceState({}, '', `${cleanPath}${search}`);
          setPathname(cleanPath);
        }
      }
    },
    [handleLocaleChange, locale, pathname]
  );

  const handleCurrencyChange = useCallback((code: string) => {
    setCurrencyCode(code);
    setCurrencyUserSelected(true);
    setGlobalCurrencyCode(code);
    try {
      window.localStorage.setItem('wc-currency', code);
    } catch {}
  }, []);

  const { cleanPath } = stripLocalePrefix(pathname);
  const dict = useMemo(
    () => getDictionary(uiLanguage, siteExtension.translations),
    [uiLanguage, siteExtension.translations]
  );

  let content: React.ReactNode;

  if (cleanPath === '/') {
    content = <HomePage tools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/calculators') {
    content = <AllCalculatorsPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/about') {
    content = <AboutPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/contact') {
    content = <ContactPage locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/customer-care') {
    content = <CustomerCarePage locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/report-problem') {
    content = <ReportProblemPage locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/suggest-tool') {
    content = <SuggestToolPage locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/faq') {
    content = <FaqPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/sitemap') {
    content = <HtmlSitemapPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/how-to-use') {
    content = <HowToUsePage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/features') {
    content = <FeaturesPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/why-choose-us') {
    content = <WhyChooseUsPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  } else if (cleanPath === '/privacy') {
    content = <LegalPage type="privacy" dict={dict} />;
  } else if (cleanPath === '/terms') {
    content = <LegalPage type="terms" dict={dict} />;
  } else if (cleanPath === '/disclaimer') {
    content = <LegalPage type="disclaimer" dict={dict} />;
  } else if (cleanPath === '/cookies') {
    content = <LegalPage type="cookies" dict={dict} />;
  } else if (cleanPath === '/accessibility') {
    content = <LegalPage type="accessibility" dict={dict} />;
  } else if (cleanPath === '/copyright-dmca') {
    content = <LegalPage type="copyright-dmca" dict={dict} />;
  } else if (cleanPath === '/acceptable-use') {
    content = <LegalPage type="acceptable-use" dict={dict} />;
  } else if (cleanPath === '/security-policy') {
    content = <LegalPage type="security-policy" dict={dict} />;
  } else if (cleanPath === '/tool-guidelines') {
    content = <LegalPage type="tool-guidelines" dict={dict} />;
  } else if (cleanPath === '/content-removal') {
    content = <LegalPage type="content-removal" dict={dict} />;
  } else if (cleanPath === '/disclosures') {
    content = <LegalPage type="disclosures" dict={dict} />;
  } else if (cleanPath === '/admin') {
    content = (
      <Suspense fallback={<div className="max-w-4xl mx-auto p-10 text-sm text-slate-500">Loading Owner Console...</div>}>
        <AdminPage
          allTools={effectiveTools}
          overridesMap={overridesData.overrides}
          customTools={overridesData.customTools}
          onOverridesUpdated={loadOverrides}
          navigate={navigate}
        />
      </Suspense>
    );
  } else if (
    cleanPath.startsWith('/tools/') ||
    cleanPath.startsWith('/video-tools/') ||
    cleanPath.startsWith('/audio-tools/') ||
    cleanPath.startsWith('/image-tools/')
  ) {
    const tool = getToolByPath(cleanPath, effectiveTools);
    const ov = tool ? overridesData.overrides[tool.id] : undefined;
    const customSpec = tool ? overridesData.customTools.find((c) => c.id === tool.id) : undefined;
    const adminHiOverride = ov || customSpec
      ? {
          name: ov?.hiName || customSpec?.hiName,
          shortDescription: ov?.hiShortDescription || customSpec?.hiShortDescription,
        }
      : undefined;

    content =
      tool && tool.status === 'published' ? (
        <ToolPage
          tool={tool}
          allTools={effectiveTools}
          locale={locale}
          uiLanguage={uiLanguage}
          currencyCode={currencyCode}
          currencyUserSelected={currencyUserSelected}
          dict={dict}
          navigate={navigate}
          adminHiOverride={adminHiOverride}
        />
      ) : !overridesLoaded ? (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-500">
          Loading calculator...
        </div>
      ) : (
        <NotFoundPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />
      );
  } else if (cleanPath.startsWith('/category/')) {
    const slug = cleanPath.slice('/category/'.length);
    const cat = getCategoryBySlug(slug);
    content = cat ? (
      <CategoryPage category={cat} allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />
    ) : (
      <NotFoundPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />
    );
  } else {
    content = <NotFoundPage allTools={effectiveTools} locale={locale} dict={dict} navigate={navigate} />;
  }

  return (
    <Layout
      tools={effectiveTools}
      locale={locale}
      onLocaleChange={handleLocaleChange}
      uiLanguage={uiLanguage}
      onUiLanguageChange={handleUiLanguageChange}
      currencyCode={currencyCode}
      onCurrencyChange={handleCurrencyChange}
      categoryOverrides={siteExtension.categoryOverrides}
      ownerNotice={siteExtension.siteConfig?.maintenanceNotice}
      siteNameOverride={siteExtension.siteConfig?.siteName}
      theme={theme}
      onToggleTheme={toggleTheme}
      currentPath={cleanPath}
      navigate={navigate}
      dict={dict}
    >
      <ErrorBoundary key={`${pathname}${locationSearch}`} onGoHome={() => navigate('/')}>
        <Suspense fallback={<div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center text-sm text-slate-500">Loading...</div>}>
          {content}
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}
