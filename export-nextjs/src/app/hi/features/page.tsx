import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "प्लेटफ़ॉर्म विशेषताएँ | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर के सुरक्षित पार्सर, 16 श्रेणियों के 1,000+ टूल, हिन्दी भाषा समर्थन, डार्क मोड और ₹0 स्टैटिक-एक्सपोर्ट प्रदर्शन के बारे में जानें।",
  alternates: {
    canonical: '/hi/features',
    languages: {
      en: '/features',
      hi: '/hi/features',
      'x-default': '/features',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="features" initialLocale="hi" />;
}
