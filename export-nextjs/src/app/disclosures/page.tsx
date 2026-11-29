import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Legal, Translation & Local-Logic Disclosures | World Calculator",
  description: "Transparent disclosure of ₹0 model, deterministic local utilities, currency display formatting, and language fallback.",
  alternates: {
    canonical: '/disclosures',
    languages: {
      en: '/disclosures',
      hi: '/hi/disclosures',
      'x-default': '/disclosures',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="disclosures" initialLocale="en" />;
}
