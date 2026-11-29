import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Copyright & DMCA Policy | World Calculator",
  description: "Intellectual property notice, user-owned media boundary, and DMCA takedown instructions for World Calculator.",
  alternates: {
    canonical: '/copyright-dmca',
    languages: {
      en: '/copyright-dmca',
      hi: '/hi/copyright-dmca',
      'x-default': '/copyright-dmca',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="copyright-dmca" initialLocale="en" />;
}
