import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Cookie & Local Storage Policy | World Calculator",
  description: "World Calculator uses zero advertising trackers and stores only theme and language preferences in localStorage.",
  alternates: {
    canonical: '/cookies',
    languages: {
      en: '/cookies',
      hi: '/hi/cookies',
      'x-default': '/cookies',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="cookies" initialLocale="en" />;
}
