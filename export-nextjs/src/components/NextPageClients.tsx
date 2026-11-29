'use client';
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
      currentPath={`/tools/${slug}`}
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
      currentPath={`/category/${slug}`}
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
      currentPath={`/${route}`}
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
