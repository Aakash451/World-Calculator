import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Customer Care & Support Desk | World Calculator",
  description: "World Calculator support channels, troubleshooting steps, and direct assistance.",
  alternates: {
    canonical: '/customer-care',
    languages: {
      en: '/customer-care',
      hi: '/hi/customer-care',
      'x-default': '/customer-care',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="customer-care" initialLocale="en" />;
}
