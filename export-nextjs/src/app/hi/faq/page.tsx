import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "अक्सर पूछे जाने वाले प्रश्न (FAQ) | वर्ल्ड कैलकुलेटर",
  description: "गणना सटीकता, ब्राउज़र गोपनीयता, Canvas इमेज प्रोसेसिंग, Web Crypto फ़ाइल हैशिंग, हिन्दी भाषा समर्थन और Cloudflare स्टैटिक एक्सपोर्ट के उत्तर।",
  alternates: {
    canonical: '/hi/faq',
    languages: {
      en: '/faq',
      hi: '/hi/faq',
      'x-default': '/faq',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="faq" initialLocale="hi" />;
}
