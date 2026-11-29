import { getPublishedTools, getToolBySlug } from '../../../../core/registry';
import { getToolLocalizedMeta } from '../../../../core/i18n';
import { ToolPageClient } from '../../../../components/NextPageClients';

export function generateStaticParams() {
  return getPublishedTools().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'टूल नहीं मिला | वर्ल्ड कैलकुलेटर' };
  const localized = getToolLocalizedMeta(tool, 'hi');
  const enPath = tool.canonicalUrl;
  const hiPath = `/hi${tool.canonicalUrl}`;
  return {
    title: `${localized.name} | वर्ल्ड कैलकुलेटर`,
    description: localized.shortDescription,
    alternates: {
      canonical: hiPath,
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
  return <ToolPageClient slug={slug} initialLocale="hi" />;
}
