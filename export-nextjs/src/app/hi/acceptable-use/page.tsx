import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "स्वीकार्य उपयोग नीति | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर के टूल, मीडिया स्टूडियो और सहायता फ़ॉर्म के सुरक्षित व वैध उपयोग के नियम।",
  alternates: {
    canonical: '/hi/acceptable-use',
    languages: {
      en: '/acceptable-use',
      hi: '/hi/acceptable-use',
      'x-default': '/acceptable-use',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="acceptable-use" initialLocale="hi" />;
}
