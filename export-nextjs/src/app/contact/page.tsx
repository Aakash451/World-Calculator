import type { Metadata } from 'next';
import { StaticRouteClient } from '../../components/NextPageClients';

export const metadata: Metadata = {
  title: "Contact World Calculator — Feedback & Support",
  description: "Contact World Calculator support for questions, formula reviews, or partnerships.",
  alternates: {
    canonical: '/contact',
    languages: {
      en: '/contact',
      hi: '/hi/contact',
      'x-default': '/contact',
    },
  },
};

export default function Page() {
  return <StaticRouteClient route="contact" initialLocale="en" />;
}
