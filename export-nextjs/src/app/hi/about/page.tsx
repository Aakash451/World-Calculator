import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "वर्ल्ड कैलकुलेटर के बारे में — संरचना और सटीकता मानक",
  description: "वर्ल्ड कैलकुलेटर के 1,000+ ब्राउज़र-लोकल टूल, सुरक्षित गणित पार्सर, चरण-दर-चरण सूत्र और ₹0 स्टैटिक-एक्सपोर्ट आर्किटेक्चर के बारे में जानें।",
  alternates: {
    canonical: '/hi/about',
    languages: {
      en: '/about',
      hi: '/hi/about',
      'x-default': '/about',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="about" initialLocale="hi" />;
}
