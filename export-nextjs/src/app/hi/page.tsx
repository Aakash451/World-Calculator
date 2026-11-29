import type { Metadata } from 'next';
import { HomeClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: 'वर्ल्ड कैलकुलेटर — 1,167+ निःशुल्क ऑनलाइन कैलकुलेटर और कन्वर्टर',
  description:
    '1,000+ निःशुल्क गणित, वित्त EMI, आयु, स्वास्थ्य BMI, रंग, इमेज, फ़ाइल और डेवलपर टूल सीधे आपके ब्राउज़र में।',
  alternates: {
    canonical: '/hi',
    languages: {
      en: '/',
      hi: '/hi',
      'x-default': '/',
    },
  },
};

export default function Page() {
  return <HomeClient initialLocale="hi" />;
}
