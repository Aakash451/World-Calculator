import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "वर्ल्ड कैलकुलेटर का उपयोग कैसे करें — चरण-दर-चरण मार्गदर्शिका",
  description: "जानें कि 1,000+ टूल कैसे खोजें, DEG/RAD वैज्ञानिक मोड कैसे बदलें, सूत्र व तालिकाएँ कैसे देखें और ब्राउज़र में इमेज/फ़ाइल टूल कैसे चलाएँ।",
  alternates: {
    canonical: '/hi/how-to-use',
    languages: {
      en: '/how-to-use',
      hi: '/hi/how-to-use',
      'x-default': '/how-to-use',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="how-to-use" initialLocale="hi" />;
}
