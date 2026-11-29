import { getPublishedTools, getToolBySlug } from '../../../core/registry';
import { ToolPageClient } from '../../../components/NextPageClients';

export function generateStaticParams() {
  return getPublishedTools().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'Tool Not Found | World Calculator' };
  const enPath = tool.canonicalUrl;
  const hiPath = `/hi${tool.canonicalUrl}`;
  return {
    title: tool.seoTitle,
    description: tool.seoDescription,
    alternates: {
      canonical: enPath,
      languages: {
        en: enPath,
        hi: hiPath,
        'x-default': enPath,
      },
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ToolPageClient slug={slug} initialLocale="en" />;
}
