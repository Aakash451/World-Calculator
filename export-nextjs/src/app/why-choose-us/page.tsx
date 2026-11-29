import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Why Choose World Calculator?",
  description: "Privacy-first, ad-clean, Android mobile-friendly, open mathematical derivations at zero subscription cost.",
  alternates: {
    canonical: '/why-choose-us',
    languages: {
      en: '/why-choose-us',
      hi: '/hi/why-choose-us',
      'x-default': '/why-choose-us',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="why-choose-us" initialLocale="en" />;
}
