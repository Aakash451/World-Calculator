import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "HTML Sitemap & Directory Index | World Calculator",
  description: "Complete HTML sitemap covering all static pages, 16 categories, 1,069+ tools, and chunked XML sitemap links.",
  alternates: {
    canonical: '/sitemap',
    languages: {
      en: '/sitemap',
      hi: '/hi/sitemap',
      'x-default': '/sitemap',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="sitemap" initialLocale="en" />;
}
