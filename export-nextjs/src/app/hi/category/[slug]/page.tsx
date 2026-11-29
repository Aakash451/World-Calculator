import { CATEGORIES, getCategoryBySlug } from '../../../../core/registry';
import { getDictionary } from '../../../../core/i18n';
import { CategoryPageClient } from '../../../../components/NextPageClients';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) return { title: 'श्रेणी नहीं मिली | वर्ल्ड कैलकुलेटर' };
  const dict = getDictionary('hi');
  const catNameHi = dict.categories[cat.id];
  const enPath = `/category/${cat.slug}`;
  const hiPath = `/hi/category/${cat.slug}`;
  return {
    title: `${catNameHi} | वर्ल्ड कैलकुलेटर`,
    description: `${catNameHi} से जुड़े निःशुल्क और सटीक ऑनलाइन कैलकुलेटर व कन्वर्टर ब्राउज़र में तुरंत चलाएँ।`,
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
  return <CategoryPageClient slug={slug} initialLocale="hi" />;
}
