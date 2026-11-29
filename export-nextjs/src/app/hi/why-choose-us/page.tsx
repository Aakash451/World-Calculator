import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "वर्ल्ड कैलकुलेटर क्यों चुनें?",
  description: "गोपनीयता-प्रथम, विज्ञापन-मुक्त, एंड्रॉइड मोबाइल-अनुकूल और ₹0 लागत पर पारदर्शी गणितीय गणनाएँ।",
  alternates: {
    canonical: '/hi/why-choose-us',
    languages: {
      en: '/why-choose-us',
      hi: '/hi/why-choose-us',
      'x-default': '/why-choose-us',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="why-choose-us" initialLocale="hi" />;
}
