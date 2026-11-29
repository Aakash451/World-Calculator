import type { Metadata } from 'next';
import { AllCalculatorsClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: 'All Calculators (1,167) | World Calculator',
  description: 'Browse, filter, and paginate through 1,000+ free precision calculators, unit converters, and developer utilities.',
  alternates: {
    canonical: '/calculators',
    languages: {
      en: '/calculators',
      hi: '/hi/calculators',
      'x-default': '/calculators',
    },
  },
};

export default function Page() {
  return <AllCalculatorsClient initialLocale="en" />;
}
