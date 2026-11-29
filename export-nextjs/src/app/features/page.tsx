import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Platform Features | World Calculator",
  description: "Explore World Calculator’s safe expression parser, 1,000+ tools across 16 categories, Hindi localization, dark mode, and static-export performance.",
  alternates: {
    canonical: '/features',
    languages: {
      en: '/features',
      hi: '/hi/features',
      'x-default': '/features',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="features" initialLocale="en" />;
}
