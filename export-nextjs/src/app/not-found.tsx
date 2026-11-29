'use client';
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
