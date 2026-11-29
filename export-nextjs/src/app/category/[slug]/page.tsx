import { CATEGORIES, getCategoryBySlug } from '../../../core/registry';
import { CategoryPageClient } from '../../../components/NextPageClients';

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) return { title: 'Category Not Found | World Calculator' };
  const enPath = `/category/${cat.slug}`;
  const hiPath = `/hi/category/${cat.slug}`;
  return {
    title: `${cat.name} | World Calculator`,
    description: cat.description,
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
  return <CategoryPageClient slug={slug} initialLocale="en" />;
}
