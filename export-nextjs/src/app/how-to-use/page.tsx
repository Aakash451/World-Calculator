import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "How to Use World Calculator — Step-by-Step Guide",
  description: "Learn how to search 1,000+ tools, toggle DEG/RAD scientific math, inspect formulas & amortization schedules, and run client-side image/file utilities.",
  alternates: {
    canonical: '/how-to-use',
    languages: {
      en: '/how-to-use',
      hi: '/hi/how-to-use',
      'x-default': '/how-to-use',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="how-to-use" initialLocale="en" />;
}
