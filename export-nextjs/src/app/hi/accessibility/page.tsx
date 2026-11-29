import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "सुगम्यता वक्तव्य (WCAG 2.1 AA) | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर न्यूनतम 44px टच लक्ष्य, सिमैंटिक लैंडमार्क और कीबोर्ड नेविगेशन के साथ डिज़ाइन किया गया है।",
  alternates: {
    canonical: '/hi/accessibility',
    languages: {
      en: '/accessibility',
      hi: '/hi/accessibility',
      'x-default': '/accessibility',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="accessibility" initialLocale="hi" />;
}
