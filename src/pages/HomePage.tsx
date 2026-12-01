import React, { useMemo } from 'react';
import { ArrowRight, AtSign, Bookmark, Clock, FileText, Film, Image as ImageIcon, Keyboard, MessageCircle, Music, Sparkles, Youtube } from 'lucide-react';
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
  'typing-master',
  'omni-youtube-downloader',
  'omni-hd-song-editor',
  'omni-8d-audio-editor',
  'omni-background-remover',
  'emi-calculator',
  'percentage-calculator',
  'age-calculator',
  'bmi-calculator',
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

  const productivitySuites = [
    {
      title: locale === 'hi' ? 'टाइपिंग मास्टर' : 'Typing Master',
      desc: locale === 'hi' ? 'विज़ुअल कीबोर्ड, WPM और 13 पाठ' : 'Visual keyboard, live WPM & 13 lessons',
      path: '/typing-master',
      icon: Keyboard,
    },
    {
      title: locale === 'hi' ? 'YouTube क्रिएटर (35)' : 'YouTube Studio (35)',
      desc: locale === 'hi' ? 'शीर्षक, टैग, SEO और कमाई टूल' : 'Titles, tags, SEO & earnings tools',
      path: '/category/youtube-tools',
      icon: Youtube,
    },
    {
      title: locale === 'hi' ? 'Word और PDF (9+10)' : 'Word & PDF (9+10)',
      desc: locale === 'hi' ? 'PDF ⇄ DOCX, इमेज और कम्प्रेशन' : 'PDF ⇄ Word DOCX, image & compress',
      path: '/category/pdf-word-tools',
      icon: FileText,
    },
    {
      title: locale === 'hi' ? 'WhatsApp टूल (14)' : 'WhatsApp Tools (14)',
      desc: locale === 'hi' ? 'wa.me लिंक, QR कोड और फ़ॉन्ट्स' : 'wa.me links, QR codes & formatting',
      path: '/category/whatsapp-tools',
      icon: MessageCircle,
    },
    {
      title: locale === 'hi' ? 'यूज़रनेम टूल (18)' : 'Username Tools (18)',
      desc: locale === 'hi' ? 'Instagram, YouTube और गेमिंग हैंडल' : 'Instagram, YouTube & gaming handles',
      path: '/category/username-tools',
      icon: AtSign,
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
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold tracking-wider uppercase text-[#4C95D5]">
              <span className="w-2 h-2 rounded-full bg-[#F5B82E]" aria-hidden="true" />
              <span>
                {locale === 'hi'
                  ? `${publishedTools.length.toLocaleString('en-US')} सक्रिय टूल · ${activeCategories.length} श्रेणियाँ · ₹0 ब्राउज़र-निजी`
                  : `${publishedTools.length.toLocaleString('en-US')} Active Tools · ${activeCategories.length} Categories · ₹0 Browser-Local`}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl xl:text-4xl font-bold tracking-tight text-[#38678B] dark:text-white text-balance leading-tight">
              {dict.home.heroTitle}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#38678B]/90 dark:text-zinc-300">
              {dict.home.heroSubtitle}
            </p>
          </div>

          <div className="border-t border-[#4C95D5]/25 dark:border-zinc-800 pt-5">
            <h2 className="text-sm font-semibold text-[#38678B] dark:text-zinc-100 mb-3">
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
                    className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#4C95D5]/30 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0d1017] shadow-xs hover:border-[#4C95D5] hover:bg-[#EAF5FA]/50 transition-colors flex items-center justify-between gap-2 group"
                  >
                    <span className="text-[13px] leading-snug font-semibold text-[#38678B] dark:text-zinc-100 group-hover:text-[#4C95D5] truncate">
                      {loc.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#4C95D5] shrink-0" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Typing, YouTube, Word/PDF, WhatsApp & Username Quick Suites */}
      <section aria-labelledby="creator-suites-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#4C95D5]/25 dark:border-zinc-800 pb-3">
          <div>
            <h2 id="creator-suites-heading" className="font-display text-xl sm:text-2xl font-bold text-[#38678B] dark:text-white">
              {locale === 'hi' ? 'टाइपिंग, क्रिएटर, PDF और सोशल यूटिलिटी स्टूडियो' : 'Typing, Creator, Document & Social Suites'}
            </h2>
            <p className="text-xs sm:text-sm text-[#38678B]/85 dark:text-zinc-400 mt-1">
              {locale === 'hi'
                ? '77 नए ब्राउज़र-लोकल टूल: विज़ुअल टाइपिंग मास्टर, YouTube क्रिएटर सूट, Word ⇄ PDF, WhatsApp QR व यूज़रनेम स्टूडियो।'
                : '77 dedicated client-side tools covering Visual Typing Master, YouTube Creator SEO, Word ⇄ PDF conversion, WhatsApp links & QR, and social usernames.'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {productivitySuites.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLink(e, item.path)}
                className="rounded-2xl border border-[#4C95D5]/30 dark:border-zinc-800 bg-[#EAF5FA]/70 dark:bg-[#0d1017] hover:bg-[#EAF5FA] hover:border-[#4C95D5] p-4 flex flex-col justify-between gap-3 transition-colors group"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-[#FFFFFF] dark:bg-zinc-900 border border-[#4C95D5]/30 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#4C95D5]" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#38678B] dark:text-white group-hover:text-[#4C95D5]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#38678B]/85 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>
                <span className="text-xs font-semibold text-[#4C95D5] inline-flex items-center gap-1">
                  <span>{locale === 'hi' ? 'खोलें' : 'Launch'}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Dedicated 4-Studio Launch Grid */}
      <section aria-labelledby="studios-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#4C95D5]/25 dark:border-zinc-800 pb-3">
          <div>
            <h2 id="studios-heading" className="font-display text-xl sm:text-2xl font-bold text-[#38678B] dark:text-white">
              {locale === 'hi' ? 'वीडियो, ऑडियो व इमेज क्रिएटिव स्टूडियो' : 'Video, Audio & Image Creative Studios'}
            </h2>
            <p className="text-xs sm:text-sm text-[#38678B]/85 dark:text-zinc-400 mt-1">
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
                className="rounded-2xl border border-[#4C95D5]/30 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0d1017] p-5 flex flex-col justify-between gap-4 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#38678B] dark:text-white inline-flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#4C95D5] shrink-0" />
                      <span>{suite.title}</span>
                    </h3>
                    <a
                      href={suite.primaryPath}
                      onClick={(e) => handleLink(e, suite.primaryPath)}
                      className="text-xs font-semibold text-[#4C95D5] hover:text-[#38678B] hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>{locale === 'hi' ? 'खोलें' : 'Open Studio'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                  <p className="text-xs text-[#38678B]/85 dark:text-zinc-400 leading-relaxed">{suite.subtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#4C95D5]/20 dark:border-zinc-800/80">
                  {suite.links.map((lnk) => (
                    <a
                      key={lnk.path}
                      href={lnk.path}
                      onClick={(e) => handleLink(e, lnk.path)}
                      className="px-3 py-2 rounded-lg border border-[#4C95D5]/25 dark:border-zinc-800 bg-[#EAF5FA]/70 dark:bg-[#06070a] hover:border-[#4C95D5] text-xs font-semibold text-[#38678B] dark:text-zinc-200 hover:text-[#4C95D5] flex items-center justify-between gap-1.5 truncate transition-colors"
                    >
                      <span className="truncate">{lnk.label}</span>
                      <ArrowRight className="w-3 h-3 shrink-0 opacity-75 text-[#4C95D5]" />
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
            <div className="rounded-2xl border border-[#4C95D5]/30 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0d1017] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#4C95D5]/20 dark:border-zinc-800 pb-2.5">
                <h2 className="font-display text-base font-bold text-[#38678B] dark:text-white inline-flex items-center gap-2">
                  <Bookmark className="w-4 h-4 text-[#F5B82E]" />
                  <span>{locale === 'hi' ? 'सहेजे गए पसंदीदा टूल' : 'Saved Favorites'}</span>
                </h2>
                <span className="font-mono text-xs font-semibold text-[#38678B]/80 dark:text-zinc-400 tabular-nums">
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
                      className="px-3 py-2 rounded-lg border border-[#4C95D5]/25 dark:border-zinc-800 bg-[#EAF5FA]/70 dark:bg-[#06070a] hover:border-[#4C95D5] text-xs font-semibold text-[#38678B] dark:text-zinc-100 hover:text-[#4C95D5] flex items-center justify-between gap-2 truncate"
                    >
                      <span className="truncate">{loc.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#4C95D5] shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {recentTools.length > 0 && (
            <div className="rounded-2xl border border-[#4C95D5]/30 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0d1017] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#4C95D5]/20 dark:border-zinc-800 pb-2.5">
                <h2 className="font-display text-base font-bold text-[#38678B] dark:text-white inline-flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#4C95D5]" />
                  <span>{locale === 'hi' ? 'हाल ही में उपयोग किए गए' : 'Recently Used'}</span>
                </h2>
                <span className="font-mono text-xs font-semibold text-[#38678B]/80 dark:text-zinc-400 tabular-nums">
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
                      className="px-3 py-2 rounded-lg border border-[#4C95D5]/25 dark:border-zinc-800 bg-[#EAF5FA]/70 dark:bg-[#06070a] hover:border-[#4C95D5] text-xs font-semibold text-[#38678B] dark:text-zinc-100 hover:text-[#4C95D5] flex items-center justify-between gap-2 truncate"
                    >
                      <span className="truncate">{loc.name}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#4C95D5] shrink-0" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Full Category Directory */}
      <section aria-labelledby="directory-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#4C95D5]/25 dark:border-zinc-800 pb-4">
          <div>
            <h2 id="directory-heading" className="font-display text-xl sm:text-2xl font-bold text-[#38678B] dark:text-white">
              {dict.home.directoryTitle}
            </h2>
            <p className="text-sm text-[#38678B]/85 dark:text-zinc-400 mt-1">{dict.home.directorySubtitle}</p>
          </div>
          <a
            href="/calculators"
            onClick={(e) => handleLink(e, '/calculators')}
            className="text-sm font-semibold text-[#4C95D5] hover:text-[#38678B] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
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
                className="rounded-2xl border border-[#4C95D5]/30 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0d1017] p-5 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-[#4C95D5]/20 dark:border-zinc-800">
                    <a
                      href={`/category/${cat.slug}`}
                      onClick={(e) => handleLink(e, `/category/${cat.slug}`)}
                      className="font-display text-base font-bold text-[#38678B] dark:text-white hover:text-[#4C95D5]"
                    >
                      {dict.categories[cat.id]}
                    </a>
                    <span className="font-mono text-xs font-semibold text-[#4C95D5] dark:text-zinc-400 tabular-nums shrink-0">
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
                            className="block py-1 text-sm font-medium text-[#38678B] dark:text-zinc-300 hover:text-[#4C95D5] hover:underline truncate"
                          >
                            {loc.name}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-[#4C95D5]/20 dark:border-zinc-800">
                  <a
                    href={`/category/${cat.slug}`}
                    onClick={(e) => handleLink(e, `/category/${cat.slug}`)}
                    className="text-xs font-semibold text-[#4C95D5] hover:text-[#38678B] hover:underline inline-flex items-center gap-1"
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
