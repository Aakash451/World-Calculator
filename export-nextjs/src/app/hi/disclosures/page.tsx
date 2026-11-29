import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "वैधानिक, अनुवाद और स्थानीय तर्क प्रकटीकरण | वर्ल्ड कैलकुलेटर",
  description: "₹0 संरचना, नियतात्मक स्थानीय उपयोगिताओं, मुद्रा प्रतीक और भाषा फ़ॉलबैक से जुड़े प्रकटीकरण।",
  alternates: {
    canonical: '/hi/disclosures',
    languages: {
      en: '/disclosures',
      hi: '/hi/disclosures',
      'x-default': '/disclosures',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="disclosures" initialLocale="hi" />;
}
