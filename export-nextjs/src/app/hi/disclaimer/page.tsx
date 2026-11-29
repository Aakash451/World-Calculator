import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "वित्तीय, इंजीनियरिंग और स्वास्थ्य अस्वीकरण | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर के वित्तीय, स्वास्थ्य और इंजीनियरिंग अनुमानों से जुड़े महत्वपूर्ण अस्वीकरण।",
  alternates: {
    canonical: '/hi/disclaimer',
    languages: {
      en: '/disclaimer',
      hi: '/hi/disclaimer',
      'x-default': '/disclaimer',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="disclaimer" initialLocale="hi" />;
}
