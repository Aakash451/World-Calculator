import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "नया टूल सुझाएँ | वर्ल्ड कैलकुलेटर",
  description: "वर्ल्ड कैलकुलेटर के लिए एक नया वित्तीय, वैज्ञानिक, इंजीनियरिंग, स्वास्थ्य या डेवलपर कैलकुलेटर सुझाएँ।",
  alternates: {
    canonical: '/hi/suggest-tool',
    languages: {
      en: '/suggest-tool',
      hi: '/hi/suggest-tool',
      'x-default': '/suggest-tool',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="suggest-tool" initialLocale="hi" />;
}
