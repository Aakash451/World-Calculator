import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "About World Calculator — Architecture & Accuracy Standards",
  description: "Learn about World Calculator’s 1,000+ client-side tools, safe mathematical parser, transparent step-by-step formulas, and Cloudflare static-export readiness.",
  alternates: {
    canonical: '/about',
    languages: {
      en: '/about',
      hi: '/hi/about',
      'x-default': '/about',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="about" initialLocale="en" />;
}
