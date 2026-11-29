import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "मीडिया, PDF और स्थानीय उपयोगिता दिशानिर्देश | वर्ल्ड कैलकुलेटर",
  description: "ब्राउज़र-लोकल ऑडियो, वीडियो, PDF प्रोसेसिंग और फ़ाइल आकार सीमा से जुड़े दिशानिर्देश।",
  alternates: {
    canonical: '/hi/tool-guidelines',
    languages: {
      en: '/tool-guidelines',
      hi: '/hi/tool-guidelines',
      'x-default': '/tool-guidelines',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="tool-guidelines" initialLocale="hi" />;
}
