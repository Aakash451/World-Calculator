import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "कुकी और लोकल स्टोरेज नीति | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर किसी विज्ञापन ट्रैकर का उपयोग नहीं करता और केवल थीम व भाषा पसंद localStorage में सहेजता है।",
  alternates: {
    canonical: '/hi/cookies',
    languages: {
      en: '/cookies',
      hi: '/hi/cookies',
      'x-default': '/cookies',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="cookies" initialLocale="hi" />;
}
