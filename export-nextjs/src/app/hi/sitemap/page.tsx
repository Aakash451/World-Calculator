import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "HTML साइटमैप और निर्देशिका सूची | वर्ल्ड कैलकुलेटर",
  description: "सभी स्टैटिक पेज, 16 श्रेणियाँ, 1,069+ टूल और विभाजित XML साइटमैप लिंक की संपूर्ण HTML साइटमैप सूची।",
  alternates: {
    canonical: '/hi/sitemap',
    languages: {
      en: '/sitemap',
      hi: '/hi/sitemap',
      'x-default': '/sitemap',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="sitemap" initialLocale="hi" />;
}
