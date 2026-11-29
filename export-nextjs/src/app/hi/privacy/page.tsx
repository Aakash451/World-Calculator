import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "गोपनीयता नीति (Privacy Policy) | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर गणित, वित्त, तिथि, टेक्स्ट, QR, रंग, Canvas इमेज कम्प्रेशन और Web Crypto फ़ाइल हैशिंग सीधे आपके ब्राउज़र में चलाता है।",
  alternates: {
    canonical: '/hi/privacy',
    languages: {
      en: '/privacy',
      hi: '/hi/privacy',
      'x-default': '/privacy',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="privacy" initialLocale="hi" />;
}
