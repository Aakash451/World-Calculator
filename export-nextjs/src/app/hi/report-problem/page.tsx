import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "समस्या की रिपोर्ट करें | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर पर गणना त्रुटियों, राउंडिंग अंतर, लेआउट समस्या या टूटे लिंक की रिपोर्ट करें।",
  alternates: {
    canonical: '/hi/report-problem',
    languages: {
      en: '/report-problem',
      hi: '/hi/report-problem',
      'x-default': '/report-problem',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="report-problem" initialLocale="hi" />;
}
