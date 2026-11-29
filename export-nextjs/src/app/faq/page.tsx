import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Frequently Asked Questions | World Calculator",
  description: "Answers about calculation accuracy, browser privacy, Canvas image processing, Web Crypto file hashing, Hindi language coverage, and Cloudflare static export.",
  alternates: {
    canonical: '/faq',
    languages: {
      en: '/faq',
      hi: '/hi/faq',
      'x-default': '/faq',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="faq" initialLocale="en" />;
}
