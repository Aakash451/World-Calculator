import type { Metadata } from 'next';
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
