import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Security & Vulnerability Disclosure Policy | World Calculator",
  description: "Client-side sandbox guarantees, TOTP MFA owner protection, and responsible disclosure contact.",
  alternates: {
    canonical: '/security-policy',
    languages: {
      en: '/security-policy',
      hi: '/hi/security-policy',
      'x-default': '/security-policy',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="security-policy" initialLocale="en" />;
}
