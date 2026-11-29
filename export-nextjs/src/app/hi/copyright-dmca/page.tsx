import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "कॉपीराइट और DMCA नीति | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर की बौद्धिक संपदा, उपयोगकर्ता स्वामित्व मीडिया नियम और DMCA सूचना प्रक्रिया।",
  alternates: {
    canonical: '/hi/copyright-dmca',
    languages: {
      en: '/copyright-dmca',
      hi: '/hi/copyright-dmca',
      'x-default': '/copyright-dmca',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="copyright-dmca" initialLocale="hi" />;
}
