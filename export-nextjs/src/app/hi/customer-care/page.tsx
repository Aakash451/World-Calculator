import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "ग्राहक सहायता केंद्र | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर सहायता माध्यम, समस्या निवारण और सीधी मदद।",
  alternates: {
    canonical: '/hi/customer-care',
    languages: {
      en: '/customer-care',
      hi: '/hi/customer-care',
      'x-default': '/customer-care',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="customer-care" initialLocale="hi" />;
}
