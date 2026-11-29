import { useEffect } from 'react';
import { buildCanonicalUrl, buildHreflangLinks, SITE_BRAND_NAME } from '../core/seo';

interface SeoHeadOptions {
  title: string;
  description: string;
  canonicalPath: string;
  jsonLd?: Record<string, unknown>;
  noIndex?: boolean;
  ogType?: 'website' | 'article';
}

export function useSeoHead({ title, description, canonicalPath, jsonLd, noIndex, ogType = 'website' }: SeoHeadOptions) {
  useEffect(() => {
    document.title = title;

    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('name', 'description', description);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:site_name', SITE_BRAND_NAME);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    const canonicalUrl = buildCanonicalUrl(canonicalPath);
    let linkCanonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!linkCanonical) {
      linkCanonical = document.createElement('link');
      linkCanonical.rel = 'canonical';
      document.head.appendChild(linkCanonical);
    }
    linkCanonical.href = canonicalUrl;
    setMeta('property', 'og:url', canonicalUrl);

    // Emit hreflang alternates only on genuinely localized routes
    document.querySelectorAll('link[data-wc-hreflang="true"]').forEach((n) => n.remove());
    if (!noIndex) {
      for (const alt of buildHreflangLinks(canonicalPath)) {
        const link = document.createElement('link');
        link.rel = 'alternate';
        link.hreflang = alt.hrefLang;
        link.href = alt.href;
        link.setAttribute('data-wc-hreflang', 'true');
        document.head.appendChild(link);
      }
    }

    // Update dynamic page JSON-LD (removing initial fallback when dynamic graph mounts)
    document
      .querySelectorAll('script[data-wc-jsonld="true"], script[data-wc-initial-jsonld="true"]')
      .forEach((n) => n.remove());
    if (jsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-wc-jsonld', 'true');
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [title, description, canonicalPath, jsonLd, noIndex, ogType]);
}
