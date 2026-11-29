import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "संपर्क करें | वर्ल्ड कैलकुलेटर",
  description: "प्रश्नों, सूत्र समीक्षा या सुझावों के लिए वर्ल्ड कैलकुलेटर सहायता से संपर्क करें।",
  alternates: {
    canonical: '/hi/contact',
    languages: {
      en: '/contact',
      hi: '/hi/contact',
      'x-default': '/contact',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="contact" initialLocale="hi" />;
}
