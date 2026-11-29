import type { Metadata } from 'next';
import { StaticRouteClient } from '../../../components/NextPageClients';

export const metadata: Metadata = {
  title: "सामग्री हटाने की नीति | वर्ल्ड कैलकुलेटर",
  description: "अशुद्ध सूत्र, अनुवाद या सबमिट की गई सामग्री को हटाने और सुधारने का अनुरोध करें।",
  alternates: {
    canonical: '/hi/content-removal',
    languages: {
      en: '/content-removal',
      hi: '/hi/content-removal',
      'x-default': '/content-removal',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="content-removal" initialLocale="hi" />;
}
