import React, { useMemo } from 'react';
import { ArrowRight, Bookmark, Clock, Film, Image as ImageIcon, Music, Sparkles } from 'lucide-react';
import { CATEGORIES } from '../core/registry';
import { Locale, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta } from '../core/i18n';
import { HomeCalculatorWidget } from '../components/HomeCalculatorWidget';
import { buildLocalizedPath, buildPageJsonLd } from '../core/seo';
import { useSeoHead } from '../hooks/useSeoHead';
import { useToolPreferences } from '../hooks/useToolPreferences';

interface HomePageProps {
  tools: ToolDefinition[];
  locale: Locale;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
}

const POPULAR_IDS = [
  'omni-youtube-downloader',
  'omni-hd-song-editor',
  'omni-8d-audio-editor',
  'omni-background-remover',
  'emi-calculator',
  'percentage-calculator',
  'age-calculator',
  'bmi-calculator',
  'json-formatter',
  'qr-code-generator',
];

export const HomePage: React.FC<HomePageProps> = ({ tools, locale, dict, navigate }) => {
  const publishedTools = tools.filter((t) => t.status === 'published');
  const byId = new Map(publishedTools.map((t) => [t.id, t]));
  const activeCategories = CATEGORIES.filter((cat) => publishedTools.some((t) => t.category === cat.id));
  const popularTools = POPULAR_IDS.map((id) => byId.get(id)).filter((t): t is ToolDefinition => Boolean(t));
  const { favoriteIds, recentIds } = useToolPreferences();

  const favoriteTools = favoriteIds
    .map((id) => byId.get(id))
    .filter((t): t is ToolDefinition => Boolean(t))
    .slice(0, 8);
  const recentTools = recentIds
    .map((id) => byId.get(id))
    .filter((t): t is ToolDefinition => Boolean(t))
    .slice(0, 8);

  const seoTitle =
    locale === 'hi'
      ? `${dict.siteName} — ऑनलाइन कैलकुलेटर, कन्वर्टर, वीडियो, ऑडियो व इमेज टूल`
      : `${dict.siteName} — Online Calculators, Converters, Video, Audio & Image Tools`;
  const seoDesc =
    locale === 'hi'
      ? dict.home.heroSubtitle
      : `${publishedTools.length.toLocaleString('en-US')}+ free browser-local precision calculators, unit converters, authorized video downloaders, Web Audio HD/3D/6D/8D song editors, and image editors.`;
  const canonicalPath = buildLocalizedPath('/', locale);

  const jsonLd = useMemo(
    () =>
      buildPageJsonLd({
        title: seoTitle,
        description: seoDesc,
        canonicalPath,
        locale,
        pageType: 'WebPage',
        includeSoftwareApp: true,
        breadcrumbs: [{ name: locale === 'hi' ? 'होम' : 'Home', path: canonicalPath }],
      }),
    [seoTitle, seoDesc, canonicalPath, locale]
  );

  useSeoHead({
    title: seoTitle,
    description: seoDesc,
    canonicalPath,
    jsonLd,
  });

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  const studioSuites = [
    {
      title: locale === 'hi' ? 'वीडियो डाउनलोडर सूट (10)' : 'Video Downloader Suite (10)',
      subtitle:
        locale === 'hi'
          ? 'YouTube, Instagram, WhatsApp, Facebook, Pinterest, TikTok, X, Direct URLs व फुल-लेंथ MP4/WAV'
          : 'YouTube, Instagram, WhatsApp, Facebook, Pinterest, TikTok, X, Public URLs & 360p–1080p full-length streams.',
      icon: Film,
      primaryPath: '/video-tools/public-video-downloader',
      links: [
        { label: 'YouTube Downloader', path: '/video-tools/youtube-downloader' },
        { label: 'Public Direct MP4', path: '/video-tools/public-video-downloader' },
        { label: 'Full-Length 1080p', path: '/video-tools/full-length-video-downloader' },
        { label: 'Video → Audio', path: '/video-tools/video-audio-extractor' },
      ],
    },
    {
      title: locale === 'hi' ? 'ऑडियो व सॉन्ग एडिटिंग स्टूडियो (10)' : 'Audio & Song Editing Studio (10)',
      subtitle:
        locale === 'hi'
          ? 'HD मास्टरिंग, कटर/ट्रिमर, मर्जर/स्प्लिटर, फॉर्मेट कन्वर्टर, नॉइज़ गेट, मिक्सर व माइक रिकॉर्डर'
          : 'HD Mastering Console, Cutter/Trimmer, Merger/Splitter, Converter, Noise Gate, Multi-Track Mixer & Mic Recorder.',
      icon: Music,
      primaryPath: '/audio-tools/hd-song-editor',
      links: [
        { label: 'HD Song Editor', path: '/audio-tools/hd-song-editor' },
        { label: 'Audio Cutter', path: '/audio-tools/audio-cutter-trimmer' },
        { label: 'Merger & Splitter', path: '/audio-tools/audio-merger-splitter' },
        { label: 'Multi-Track Mixer', path: '/audio-tools/multitrack-mixer' },
      ],
    },
    {
      title: locale === 'hi' ? 'स्पैशियल सॉन्ग इफ़ेक्ट्स (10)' : 'Spatial Song Effects Studio (10)',
      subtitle:
        locale === 'hi'
          ? '3D, 6D, 8D ऑर्बिट, 120D सिमुलेटेड, वोकल रिमूवर, 10-बैंड बास EQ, रिवर्ब, पिच व वॉइस चेंजर'
          : '3D, 6D, 8D Orbit, 120D Simulated Spatial, Vocal Remover, 10-Band Bass EQ, Hall Reverb & Voice Changer.',
      icon: Sparkles,
      primaryPath: '/audio-tools/8d-audio-editor',
      links: [
        { label: '3D Song Editor', path: '/audio-tools/3d-song-editor' },
        { label: '8D Audio Orbit', path: '/audio-tools/8d-audio-editor' },
        { label: '120D Simulated', path: '/audio-tools/120d-audio-editor' },
        { label: 'Vocal Remover', path: '/audio-tools/vocal-remover' },
      ],
    },
    {
      title: locale === 'hi' ? 'इमेज एडिटिंग स्टूडियो (10)' : 'Image Editing Studio (10)',
      subtitle:
        locale === 'hi'
          ? 'बैकग्राउंड रिमूवर व चेंजर, रिसाइज़र, कंप्रेसर, क्रॉपर, कन्वर्टर, फ़िल्टर, वॉटरमार्क व शार्प एन्हांसर'
          : 'Background Remover & Changer, Resizer, KB Compressor, Cropper, PNG/WebP Converter, Watermark & Clarity Enhancer.',
      icon: ImageIcon,
      primaryPath: '/image-tools/background-remover',
      links: [
        { label: 'Background Remover', path: '/image-tools/background-remover' },
        { label: 'Background Changer', path: '/image-tools/background-changer' },
        { label: 'Watermark Editor', path: '/image-tools/watermark-editor' },
        { label: 'Image Enhancer', path: '/image-tools/image-enhancer' },
      ],
    },
  ];

  return (
    <div className="py-6 sm:py-8 px-4 sm:px-6 lg:px-0 space-y-10">
      {/* Above-the-fold Hero + Blank Calculator */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        <div className="xl:col-span-6">
          <HomeCalculatorWidget dict={dict} />
        </div>

        <div className="xl:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="text-xs font-mono font-semibold tracking-wider uppercase text-sky-600 dark:text-sky-400">
              {locale === 'hi'
                ? `${publishedTools.length.toLocaleString('en-US')} सक्रिय टूल · ${activeCategories.length} श्रेणियाँ · ₹0 ब्राउज़र-निजी`
                : `${publishedTools.length.toLocaleString('en-US')} Active Tools · 4 Media Studios · ₹0 Browser-Local`}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl xl:text-4xl font-bold tracking-tight text-slate-950 dark:text-white text-balance leading-tight">
              {dict.home.heroTitle}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-zinc-300">
              {dict.home.heroSubtitle}
            </p>
          </div>

          <div className="border-t border-slate-300 dark:border-zinc-800 pt-5">
            <h2 className="text-sm font-semibold text-slate-950 dark:text-zinc-100 mb-3">
              {dict.home.popularTools}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {popularTools.map((tool) => {
                const loc = getToolLocalizedMeta(tool, locale);
                return (
                  <a
                    key={tool.id}
                    href={tool.canonicalUrl}
                    onClick={(e) => handleLink(e, tool.canonicalUrl)}
                    className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] shadow-xs hover:border-sky-500 transition-colors flex items-center justify-between gap-2 group"
                  >
                    <span className="text-[13px] leading-snug font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 truncate">
                      {loc.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Dedicated 4-Studio Launch Grid */}
      <section aria-labelledby="studios-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-300 dark:border-zinc-800 pb-3">
          <div>
            <h2 id="studios-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              {locale === 'hi' ? 'वीडियो, ऑडियो व इमेज क्रिएटिव स्टूडियो' : 'Video, Audio & Image Creative Studios'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-400 mt-1">
              {locale === 'hi'
                ? '40 समर्पित मीडिया टूल — हर टूल अपने स्थायी SEO URL, लाइव प्रीव्यू और डाउनलोड बटन के साथ।'
                : '40 dedicated media studio tools — each with its own permanent URL, live browser preview, and working download output.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {studioSuites.map((suite) => {
            const Icon = suite.icon;
            return (
              <div
                key={suite.title}
                className="rounded-2xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-950 dark:text-white inline-flex items-center gap-2">
                      <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                      <span>{suite.title}</span>
                    </h3>
                    <a
                      href={suite.primaryPath}
                      onClick={(e) => handleLink(e, suite.primaryPath)}
                      className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>{locale === 'hi' ? 'खोलें' : 'Open Studio'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">{suite.subtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800/80">
                  {suite.links.map((lnk) => (
                    <a
                      key={lnk.path}
                      href={lnk.path}
                      onClick={(e) => handleLink(e, lnk.path)}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-[#06070a] hover:border-sky-500 text-xs font-semibold text-slate-800 dark:text-zinc-200 hover:text-sky-600 dark:hover:text-sky-400 flex items-center justify-between gap-1.5 truncate transition-colors"
                    >
                      <span className="truncate">{lnk.label}</span>
                      <ArrowRight className="w-3 h-3 shrink-0 opacity-70" />
                    </a>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Saved Favorites & Recently Used Quick Shelves */}
      {(favoriteTools.length > 0 || recentTools.length > 0) && (
        <section aria-label={locale === 'hi' ? 'सहेजे गए और हालिया टूल' : 'Saved and Recently Used Tools'} className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {favoriteTools.length > 0 && (
            <div className="rounded-2xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2.5">
                <h2 className="font-display text-base font-bold text-slate-950 dark:text-white inline-flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{locale === 'hi' ? 'सहेजे गए पसंदीदा टूल' : 'Saved Favorites'}</span>
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-zinc-400 tabular-nums">
                  {favoriteTools.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {favoriteTools.map((tool) => {
                  const loc = getToolLocalizedMeta(tool, locale);
                  return (
                    <a
                      key={tool.id}
                      href={tool.canonicalUrl}
                      onClick={(e) => handleLink(e, tool.canonicalUrl)}
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-zinc-800 bg-slate-50 dark:bg-[#06070a] hover:border-sky-500 text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-sky-600 dark:hover:text-sky-400 flex items-center justify-between gap-2 truncate"
                    >
                      <span className="truncate">{loc.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {recentTools.length > 0 && (
            <div className="rounded-2xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2.5">
                <h2 className="font-display text-base font-bold text-slate-950 dark:text-white inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>{locale === 'hi' ? 'हाल ही में उपयोग किए गए' : 'Recently Used'}</span>
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-zinc-400 tabular-nums">
                  {recentTools.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recentTools.map((tool) => {
                  const loc = getToolLocalizedMeta(tool, locale);
                  return (
                    <a
                      key={tool.id}
                      href={tool.canonicalUrl}
                      onClick={(e) => handleLink(e, tool.canonicalUrl)}
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-zinc-800 bg-slate-50 dark:bg-[#06070a] hover:border-sky-500 text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-sky-600 dark:hover:text-sky-400 flex items-center justify-between gap-2 truncate"
                    >
                      <span className="truncate">{loc.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 16-Discipline Category Directory */}
      <section aria-labelledby="directory-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-300 dark:border-zinc-800 pb-4">
          <div>
            <h2 id="directory-heading" className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white">
              {dict.home.directoryTitle}
            </h2>
            <p className="text-sm text-slate-700 dark:text-zinc-400 mt-1">{dict.home.directorySubtitle}</p>
          </div>
          <a
            href="/calculators"
            onClick={(e) => handleLink(e, '/calculators')}
            className="text-sm font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>
              {dict.home.viewAllCategory} ({publishedTools.length.toLocaleString('en-US')})
            </span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {activeCategories.map((cat) => {
            const catTools = publishedTools.filter((t) => t.category === cat.id);
            const preview = catTools.slice(0, 6);
            return (
              <div
                key={cat.id}
                className="rounded-2xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-zinc-800">
                    <a
                      href={`/category/${cat.slug}`}
                      onClick={(e) => handleLink(e, `/category/${cat.slug}`)}
                      className="font-display text-base font-bold text-slate-950 dark:text-white hover:text-sky-600 dark:hover:text-sky-400"
                    >
                      {dict.categories[cat.id]}
                    </a>
                    <span className="font-mono text-xs font-semibold text-slate-700 dark:text-zinc-400 tabular-nums shrink-0">
                      {catTools.length}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {preview.map((tool) => {
                      const loc = getToolLocalizedMeta(tool, locale);
                      return (
                        <li key={tool.id}>
                          <a
                            href={tool.canonicalUrl}
                            onClick={(e) => handleLink(e, tool.canonicalUrl)}
                            className="block py-1 text-sm font-medium text-slate-800 dark:text-zinc-300 hover:text-sky-600 dark:hover:text-sky-400 hover:underline truncate"
                          >
                            {loc.name}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-zinc-800">
                  <a
                    href={`/category/${cat.slug}`}
                    onClick={(e) => handleLink(e, `/category/${cat.slug}`)}
                    className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>
                      {catTools.length > preview.length
                        ? `+${catTools.length - preview.length} more in ${dict.categories[cat.id]}`
                        : `Explore ${dict.categories[cat.id]}`}
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
