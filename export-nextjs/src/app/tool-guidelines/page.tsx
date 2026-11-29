import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Media, PDF & Local Utility Guidelines | World Calculator",
  description: "Client file-size caps, no-DRM rules, and offline browser memory best practices.",
  alternates: {
    canonical: '/tool-guidelines',
    languages: {
      en: '/tool-guidelines',
      hi: '/hi/tool-guidelines',
      'x-default': '/tool-guidelines',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="tool-guidelines" initialLocale="en" />;
}
