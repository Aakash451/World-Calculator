import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Terms of Use | World Calculator",
  description: "World Calculator tools are provided free of charge (₹0) for informational, educational, engineering estimation, and preliminary planning purposes.",
  alternates: {
    canonical: '/terms',
    languages: {
      en: '/terms',
      hi: '/hi/terms',
      'x-default': '/terms',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="terms" initialLocale="en" />;
}
