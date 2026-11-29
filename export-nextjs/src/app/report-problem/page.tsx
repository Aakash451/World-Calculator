import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Report a Problem | World Calculator",
  description: "Report calculation bugs, rounding discrepancies, layout defects, or broken links on World Calculator.",
  alternates: {
    canonical: '/report-problem',
    languages: {
      en: '/report-problem',
      hi: '/hi/report-problem',
      'x-default': '/report-problem',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="report-problem" initialLocale="en" />;
}
