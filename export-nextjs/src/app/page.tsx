import type { Metadata } from 'next';
import { HomeClient } from '../components/NextPageClients';

export const metadata: Metadata = {
  title: 'World Calculator — 1,167+ Free Precision Calculators & Converters',
  description:
    '1,000+ free precision calculators, unit converters, scientific, financial, health, color, image, file, and developer utilities with transparent formulas.',
  alternates: {
    canonical: '/',
    languages: {
      en: '/',
      hi: '/hi',
      'x-default': '/',
    },
  },
};

export default function Page() {
  return <HomeClient initialLocale="en" />;
}
