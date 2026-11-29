import type { Metadata } from 'next';
import { AllCalculatorsClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: 'सभी कैलकुलेटर और टूल (1,167) | वर्ल्ड कैलकुलेटर',
  description: '1,000+ निःशुल्क सटीक कैलकुलेटर, यूनिट कन्वर्टर और डेवलपर टूल खोजें और फ़िल्टर करें।',
  alternates: {
    canonical: '/hi/calculators',
    languages: {
      en: '/calculators',
      hi: '/hi/calculators',
      'x-default': '/calculators',
    },
  },
};

export default function Page() {
  return <AllCalculatorsClient initialLocale="hi" />;
}
