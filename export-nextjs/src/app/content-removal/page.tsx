import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Content & Tool Removal Policy | World Calculator",
  description: "Request correction or removal of inaccurate formulas, translations, or support tickets.",
  alternates: {
    canonical: '/content-removal',
    languages: {
      en: '/content-removal',
      hi: '/hi/content-removal',
      'x-default': '/content-removal',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="content-removal" initialLocale="en" />;
}
