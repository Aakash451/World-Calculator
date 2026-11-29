import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "उपयोग की शर्तें (Terms of Use) | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर के सभी टूल सूचनात्मक, शैक्षिक, इंजीनियरिंग आकलन और प्रारंभिक योजना के उद्देश्यों के लिए ₹0 शुल्क पर निःशुल्क प्रदान किए जाते हैं।",
  alternates: {
    canonical: '/hi/terms',
    languages: {
      en: '/terms',
      hi: '/hi/terms',
      'x-default': '/terms',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="terms" initialLocale="hi" />;
}
