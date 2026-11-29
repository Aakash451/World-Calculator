import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Accessibility Statement (WCAG 2.1 AA) | World Calculator",
  description: "World Calculator is engineered mobile-first with 44px touch targets, semantic landmarks, and keyboard-operable controls.",
  alternates: {
    canonical: '/accessibility',
    languages: {
      en: '/accessibility',
      hi: '/hi/accessibility',
      'x-default': '/accessibility',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="accessibility" initialLocale="en" />;
}
