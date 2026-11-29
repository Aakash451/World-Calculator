import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "सुरक्षा एवं प्रकटीकरण नीति | वर्ल्ड कैलकुलेटर",
  description: "ब्राउज़र-लोकल सुरक्षा मानक, शून्य eval() नियम और ज़िम्मेदार भेद्यता रिपोर्टिंग नीति।",
  alternates: {
    canonical: '/hi/security-policy',
    languages: {
      en: '/security-policy',
      hi: '/hi/security-policy',
      'x-default': '/security-policy',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="security-policy" initialLocale="hi" />;
}
