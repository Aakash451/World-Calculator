import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Suggest a Calculator or Utility | World Calculator",
  description: "Request a new financial, scientific, engineering, health, or developer calculator for World Calculator.",
  alternates: {
    canonical: '/suggest-tool',
    languages: {
      en: '/suggest-tool',
      hi: '/hi/suggest-tool',
      'x-default': '/suggest-tool',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="suggest-tool" initialLocale="en" />;
}
