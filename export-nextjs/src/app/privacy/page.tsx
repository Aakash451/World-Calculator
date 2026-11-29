import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Privacy Policy | World Calculator",
  description: "World Calculator executes mathematical, financial, date, text, QR, color, Canvas image compression, and Web Crypto file hashing locally inside your browser.",
  alternates: {
    canonical: '/privacy',
    languages: {
      en: '/privacy',
      hi: '/hi/privacy',
      'x-default': '/privacy',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="privacy" initialLocale="en" />;
}
