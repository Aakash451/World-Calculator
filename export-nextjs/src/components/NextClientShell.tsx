'use client';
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
