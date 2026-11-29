import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Acceptable Use Policy | World Calculator",
  description: "Lawful usage expectations, anti-DRM compliance, and abuse prevention guidelines for World Calculator.",
  alternates: {
    canonical: '/acceptable-use',
    languages: {
      en: '/acceptable-use',
      hi: '/hi/acceptable-use',
      'x-default': '/acceptable-use',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="acceptable-use" initialLocale="en" />;
}
