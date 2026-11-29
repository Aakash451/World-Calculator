import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Financial, Engineering & Health Disclaimer | World Calculator",
  description: "Financial, health, and engineering calculation estimates and scope disclaimers for World Calculator.",
  alternates: {
    canonical: '/disclaimer',
    languages: {
      en: '/disclaimer',
      hi: '/hi/disclaimer',
      'x-default': '/disclaimer',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="disclaimer" initialLocale="en" />;
}
