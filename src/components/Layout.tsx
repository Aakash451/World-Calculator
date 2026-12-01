import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  ChevronDown,
  ChevronRight,
  Coins,
  Film,
  Globe,
  Grid,
  Home,
  Image as ImageIcon,
  Keyboard,
  Menu,
  Moon,
  Music,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { CATEGORIES, searchTools } from '../core/registry';
import { CategoryOverride, Locale, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta, SUPPORTED_LANGUAGES } from '../core/i18n';
import { WORLD_CURRENCIES } from '../core/localization/currencies';
import { buildLocalizedPath } from '../core/seo';

interface LayoutProps {
  children: React.ReactNode;
  tools: ToolDefinition[];
  locale: Locale;
  onLocaleChange: (loc: Locale) => void;
  uiLanguage?: string;
  onUiLanguageChange?: (code: string) => void;
  currencyCode?: string;
  onCurrencyChange?: (code: string) => void;
  categoryOverrides?: Record<string, CategoryOverride>;
  ownerNotice?: string;
  siteNameOverride?: string;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentPath: string;
  navigate: (path: string) => void;
  dict: TranslationDictionary;
}

interface StudioNavSection {
  id: 'video' | 'audio' | 'effects' | 'image' | 'creator';
  titleEn: string;
  titleHi: string;
  icon: React.ComponentType<{ className?: string }>;
  items: { label: string; hiLabel: string; path: string }[];
}

const STUDIO_SIDEBAR_SECTIONS: StudioNavSection[] = [
  {
    id: 'video',
    titleEn: 'Video Downloaders',
    titleHi: 'वीडियो डाउनलोडर (10)',
    icon: Film,
    items: [
      { label: 'YouTube Video Downloader', hiLabel: 'YouTube डाउनलोडर', path: '/video-tools/youtube-downloader' },
      { label: 'Instagram Video & Reels', hiLabel: 'Instagram डाउनलोडर', path: '/video-tools/instagram-downloader' },
      { label: 'WhatsApp Video Saver', hiLabel: 'WhatsApp वीडियो सेवर', path: '/video-tools/whatsapp-downloader' },
      { label: 'Facebook Watch & Reels', hiLabel: 'Facebook डाउनलोडर', path: '/video-tools/facebook-downloader' },
      { label: 'Pinterest Video Pin', hiLabel: 'Pinterest वीडियो पिन', path: '/video-tools/pinterest-downloader' },
      { label: 'TikTok Video Downloader', hiLabel: 'TikTok डाउनलोडर', path: '/video-tools/tiktok-downloader' },
      { label: 'X (Twitter) Video', hiLabel: 'X (Twitter) वीडियो', path: '/video-tools/twitter-downloader' },
      { label: 'Public Direct Video URL', hiLabel: 'पब्लिक डायरेक्ट वीडियो', path: '/video-tools/public-video-downloader' },
      { label: 'Full-Length Video (1080p)', hiLabel: 'फुल-लेंथ वीडियो', path: '/video-tools/full-length-video-downloader' },
      { label: 'Video to Audio Extractor', hiLabel: 'वीडियो → ऑडियो', path: '/video-tools/video-audio-extractor' },
    ],
  },
  {
    id: 'audio',
    titleEn: 'Audio Editors',
    titleHi: 'ऑडियो एडिटर (10)',
    icon: Music,
    items: [
      { label: 'HD Song Editor & Master', hiLabel: 'HD सॉन्ग एडिटर', path: '/audio-tools/hd-song-editor' },
      { label: 'Audio Cutter & Trimmer', hiLabel: 'ऑडियो कटर व ट्रिमर', path: '/audio-tools/audio-cutter-trimmer' },
      { label: 'Audio Merger & Splitter', hiLabel: 'ऑडियो मर्जर व स्प्लिटर', path: '/audio-tools/audio-merger-splitter' },
      { label: 'Audio Format Converter', hiLabel: 'ऑडियो कन्वर्टर', path: '/audio-tools/audio-converter' },
      { label: 'Noise Reduction Gate', hiLabel: 'नॉइज़ रिडक्शन', path: '/audio-tools/noise-reduction-editor' },
      { label: 'HD Audio Enhancer', hiLabel: 'HD ऑडियो एन्हांसर', path: '/audio-tools/audio-enhancer' },
      { label: 'Multi-Track Song Mixer', hiLabel: 'मल्टी-ट्रैक मिक्सर', path: '/audio-tools/multitrack-mixer' },
      { label: 'Studio Mic Recorder', hiLabel: 'माइक रिकॉर्डर', path: '/audio-tools/music-recorder' },
      { label: 'Gain & Volume Controller', hiLabel: 'वॉल्यूम कंट्रोलर', path: '/audio-tools/volume-controller' },
      { label: 'Extract Song from Video', hiLabel: 'वीडियो सॉन्ग एक्सट्रैक्टर', path: '/audio-tools/video-to-audio-extractor' },
    ],
  },
  {
    id: 'effects',
    titleEn: 'Song Effects',
    titleHi: 'सॉन्ग इफ़ेक्ट्स (10)',
    icon: Sparkles,
    items: [
      { label: '3D Song Spatializer', hiLabel: '3D सॉन्ग एडिटर', path: '/audio-tools/3d-song-editor' },
      { label: '6D Spatial Audio', hiLabel: '6D स्पैशियल ऑडियो', path: '/audio-tools/6d-audio-editor' },
      { label: '8D Audio Orbit Panner', hiLabel: '8D ऑडियो एडिटर', path: '/audio-tools/8d-audio-editor' },
      { label: '120D Simulated Spatial', hiLabel: '120D सिमुलेटेड ऑडियो', path: '/audio-tools/120d-audio-editor' },
      { label: 'Vocal Remover (Karaoke)', hiLabel: 'वोकल रिमूवर', path: '/audio-tools/vocal-remover' },
      { label: '10-Band Bass Booster & EQ', hiLabel: 'बास बूस्टर और EQ', path: '/audio-tools/bass-booster-equalizer' },
      { label: 'Reverb & Hall Echo', hiLabel: 'रिवर्ब और इको', path: '/audio-tools/reverb-echo-editor' },
      { label: 'Pitch & Tempo Shifter', hiLabel: 'पिच और स्पीड', path: '/audio-tools/pitch-speed-editor' },
      { label: 'Voice Pitch Changer', hiLabel: 'वॉयस चेंजर', path: '/audio-tools/voice-changer-editor' },
      { label: 'Smooth Fade-In / Fade-Out', hiLabel: 'फ़ेड-इन / फ़ेड-आउट', path: '/audio-tools/fade-in-out-editor' },
    ],
  },
  {
    id: 'image',
    titleEn: 'Image Editors',
    titleHi: 'इमेज एडिटर (10)',
    icon: ImageIcon,
    items: [
      { label: 'Background Remover', hiLabel: 'बैकग्राउंड रिमूवर', path: '/image-tools/background-remover' },
      { label: 'Background Changer', hiLabel: 'बैकग्राउंड चेंजर', path: '/image-tools/background-changer' },
      { label: 'Pixel Image Resizer', hiLabel: 'इमेज रिसाइज़र', path: '/image-tools/image-resizer' },
      { label: 'KB Image Compressor', hiLabel: 'इमेज कंप्रेसर', path: '/image-tools/image-compressor' },
      { label: 'Photo & Social Cropper', hiLabel: 'इमेज क्रॉपर', path: '/image-tools/image-cropper' },
      { label: 'PNG / JPEG / WebP Convert', hiLabel: 'इमेज कन्वर्टर', path: '/image-tools/image-converter' },
      { label: 'Studio Photo Filters', hiLabel: 'फ़ोटो फ़िल्टर', path: '/image-tools/photo-filters' },
      { label: 'Text & Logo Watermark', hiLabel: 'वॉटरमार्क एडिटर', path: '/image-tools/watermark-editor' },
      { label: 'Color & Brightness Lab', hiLabel: 'कलर व ब्राइटनेस', path: '/image-tools/color-brightness-editor' },
      { label: 'Unsharp Image Enhancer', hiLabel: 'इमेज एन्हांसर', path: '/image-tools/image-enhancer' },
    ],
  },
  {
    id: 'creator',
    titleEn: 'Typing, YouTube, PDF & Social',
    titleHi: 'टाइपिंग, YouTube, PDF व सोशल',
    icon: Keyboard,
    items: [
      { label: 'Typing Master Studio', hiLabel: 'टाइपिंग मास्टर स्टूडियो', path: '/typing-master' },
      { label: 'YouTube Creator Tools (35)', hiLabel: 'YouTube क्रिएटर टूल (35)', path: '/category/youtube-tools' },
      { label: 'Word & PDF Converters (9)', hiLabel: 'Word व PDF कन्वर्टर (9)', path: '/category/pdf-word-tools' },
      { label: 'WhatsApp Links & QR (14)', hiLabel: 'WhatsApp लिंक व QR (14)', path: '/category/whatsapp-tools' },
      { label: 'Username & Social (18)', hiLabel: 'यूज़रनेम व सोशल (18)', path: '/category/username-tools' },
    ],
  },
];

export const Layout: React.FC<LayoutProps> = ({
  children,
  tools,
  locale,
  onLocaleChange,
  uiLanguage,
  onUiLanguageChange,
  currencyCode = 'USD',
  onCurrencyChange,
  categoryOverrides,
  ownerNotice,
  siteNameOverride,
  theme,
  onToggleTheme,
  currentPath,
  navigate,
  dict,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    creator: true,
    video: true,
    audio: false,
    effects: false,
    image: false,
    calculators: false,
  });
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const activeLangCode = uiLanguage || locale;
  const visibleCategories = CATEGORIES.filter((cat) => !categoryOverrides?.[cat.id]?.hidden);
  const getCategoryTitle = (catId: keyof typeof dict.categories) =>
    categoryOverrides?.[catId]?.name || dict.categories[catId];
  const displaySiteName =
    siteNameOverride &&
    siteNameOverride.trim() &&
    siteNameOverride.trim().toLowerCase() !== 'omni tools pro'
      ? siteNameOverride.trim()
      : dict.siteName;

  const primaryLanguages = SUPPORTED_LANGUAGES.filter((l) => l.status !== 'not-supported');
  const worldLanguages = SUPPORTED_LANGUAGES.filter((l) => l.status === 'not-supported');

  const published = tools.filter((t) => t.status === 'published');
  const searchResults = searchQuery.trim() ? searchTools(searchQuery, published).slice(0, 8) : [];

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchFocused(false);
  }, [currentPath]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const localizeHref = (p: string) => (p === '/admin' ? '/admin' : buildLocalizedPath(p, locale));

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  const handleLanguageSelect = (code: string) => {
    if (onUiLanguageChange) {
      onUiLanguageChange(code);
    } else if (code === 'en' || code === 'hi') {
      onLocaleChange(code);
    }
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const navItems = [
    { label: locale === 'hi' ? 'टाइपिंग मास्टर' : 'Typing Master', path: '/typing-master' },
    { label: locale === 'hi' ? 'वीडियो टूल' : 'Video Tools', path: '/video-tools/youtube-downloader' },
    { label: locale === 'hi' ? 'ऑडियो स्टूडियो' : 'Audio Studio', path: '/audio-tools/hd-song-editor' },
    { label: locale === 'hi' ? 'इमेज स्टूडियो' : 'Image Studio', path: '/image-tools/background-remover' },
    { label: dict.nav.calculators, path: '/calculators' },
    { label: dict.nav.faq, path: '/faq' },
  ];

  const renderSidebarContent = (compact = false) => (
    <div className="space-y-3">
      {STUDIO_SIDEBAR_SECTIONS.map((sec) => {
        const Icon = sec.icon;
        const isOpen = compact ? true : Boolean(openGroups[sec.id]);
        return (
          <div key={sec.id} className="rounded-xl border border-[#4C95D5]/25 dark:border-zinc-800/90 bg-[#EAF5FA]/70 dark:bg-[#0a0c12] overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGroup(sec.id)}
              aria-expanded={isOpen}
              className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-[#38678B] dark:text-zinc-100 hover:bg-[#EAF5FA] dark:hover:bg-zinc-900/80 transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon className="w-3.5 h-3.5 text-[#4C95D5] shrink-0" />
                <span className="truncate">{locale === 'hi' ? sec.titleHi : sec.titleEn}</span>
              </span>
              {!compact && (
                isOpen ? <ChevronDown className="w-3.5 h-3.5 text-[#38678B]/70 dark:text-zinc-500 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-[#38678B]/70 dark:text-zinc-500 shrink-0" />
              )}
            </button>
            {isOpen && (
              <ul className="border-t border-[#4C95D5]/20 dark:border-zinc-800/80 divide-y divide-[#4C95D5]/10 dark:divide-zinc-900 bg-[#FFFFFF]/80 dark:bg-transparent">
                {sec.items.map((item) => {
                  const active = currentPath === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={localizeHref(item.path)}
                        onClick={(e) => handleNav(e, item.path)}
                        className={`block px-3 py-2 text-xs truncate transition-colors ${
                          active
                            ? 'bg-[#4C95D5] text-white font-semibold'
                            : 'text-[#38678B] dark:text-zinc-400 hover:bg-[#EAF5FA] dark:hover:bg-zinc-900 hover:text-[#232428] dark:hover:text-zinc-100'
                        }`}
                      >
                        {locale === 'hi' ? item.hiLabel : item.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}

      {/* Collapsible Tool Categories */}
      <div className="rounded-xl border border-[#4C95D5]/25 dark:border-zinc-800/90 bg-[#EAF5FA]/70 dark:bg-[#0a0c12] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleGroup('calculators')}
          aria-expanded={Boolean(openGroups.calculators)}
          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-[#38678B] dark:text-zinc-100 hover:bg-[#EAF5FA] dark:hover:bg-zinc-900/80 transition-colors"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Calculator className="w-3.5 h-3.5 text-[#4C95D5] shrink-0" />
            <span className="truncate">
              {locale === 'hi' ? `${visibleCategories.length} टूल श्रेणियाँ` : `${visibleCategories.length} Tool Categories`}
            </span>
          </span>
          {openGroups.calculators ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#38678B]/70 dark:text-zinc-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[#38678B]/70 dark:text-zinc-500 shrink-0" />
          )}
        </button>
        {openGroups.calculators && (
          <ul className="border-t border-[#4C95D5]/20 dark:border-zinc-800/80 divide-y divide-[#4C95D5]/10 dark:divide-zinc-900 max-h-72 overflow-y-auto bg-[#FFFFFF]/80 dark:bg-transparent">
            {visibleCategories.map((cat) => {
              const catPath = `/category/${cat.slug}`;
              const active = currentPath === catPath;
              return (
                <li key={cat.id}>
                  <a
                    href={localizeHref(catPath)}
                    onClick={(e) => handleNav(e, catPath)}
                    className={`block px-3 py-2 text-xs truncate transition-colors ${
                      active
                        ? 'bg-[#4C95D5] text-white font-semibold'
                        : 'text-[#38678B] dark:text-zinc-400 hover:bg-[#EAF5FA] dark:hover:bg-zinc-900 hover:text-[#232428] dark:hover:text-zinc-100'
                    }`}
                  >
                    {getCategoryTitle(cat.id)}
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#38678B] dark:bg-[#0d1117] dark:text-zinc-100 pb-16 md:pb-0">
      {/* Charcoal Top Browser-Style Header Bar (#232428) */}
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-[#232428] text-white border-b border-[#38678B]/40 shadow-sm">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a
            href={localizeHref('/')}
            onClick={(e) => handleNav(e, '/')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 inline-flex items-center gap-2.5"
          >
            <svg viewBox="0 0 64 64" className="w-7 h-7 shrink-0" aria-hidden="true" fill="none">
              <rect width="64" height="64" rx="14" fill="#FFFFFF" />
              <rect x="2" y="2" width="60" height="60" rx="12" stroke="#4C95D5" strokeWidth="2.5" />
              <circle cx="32" cy="32" r="20" stroke="#38678B" strokeWidth="3" />
              <ellipse cx="32" cy="32" rx="10" ry="20" stroke="#4C95D5" strokeWidth="2.2" />
              <line x1="12" y1="32" x2="52" y2="32" stroke="#4C95D5" strokeWidth="2.2" />
              <rect x="23" y="22" width="18" height="6" rx="2" fill="#EAF5FA" stroke="#38678B" strokeWidth="1.2" />
              <circle cx="26" cy="39" r="2.3" fill="#4C95D5" />
              <circle cx="32" cy="39" r="2.3" fill="#38678B" />
              <circle cx="38" cy="39" r="2.3" fill="#F5B82E" />
            </svg>
            <span>{displaySiteName}</span>
          </a>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5 text-sm font-semibold text-white/90">
            {navItems.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={localizeHref(item.path)}
                  onClick={(e) => handleNav(e, item.path)}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#F5B82E] ${
                    active ? 'text-[#F5B82E] underline underline-offset-4' : ''
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={localizeHref('/calculators')}
              onClick={(e) => handleNav(e, '/calculators')}
              className="hidden sm:inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-lg bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {dict.nav.browseAll} ({published.length.toLocaleString('en-US')})
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close studio navigation menu' : 'Open studio navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border border-white/25 text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Utility Strip: Search + Languages + Currencies + Theme */}
      <div className="bg-[#EAF5FA] dark:bg-[#0b0d14] border-b border-[#4C95D5]/25 dark:border-zinc-800/90">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div ref={searchContainerRef} className="relative flex-1 max-w-xl">
            <label htmlFor="global-tool-search" className="sr-only">
              Search studio tools and calculators
            </label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#38678B] dark:text-zinc-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                id="global-tool-search"
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={dict.home.searchPlaceholder}
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-[#4C95D5]/35 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#06070a] text-sm text-[#38678B] dark:text-zinc-100 placeholder:text-[#38678B]/60 dark:placeholder:text-zinc-500 focus:border-[#4C95D5] focus:outline-none"
              />
            </div>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div
                role="listbox"
                aria-label="Matching tools"
                className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-[#0d1017] shadow-2xl overflow-hidden"
              >
                {searchResults.length === 0 ? (
                  <div className="p-4 space-y-3 text-sm text-slate-700 dark:text-zinc-300">
                    <div>
                      {locale === 'hi'
                        ? `"${searchQuery}" से कोई टूल नहीं मिला। श्रेणी चुनें या नया टूल सुझाएँ:`
                        : `No tools matched "${searchQuery}". Jump to a category or suggest a missing tool:`}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleCategories.slice(0, 5).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            setSearchQuery('');
                            navigate(`/category/${cat.slug}`);
                          }}
                          className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-zinc-700 text-xs font-medium hover:border-sky-500 text-slate-800 dark:text-zinc-200"
                        >
                          {getCategoryTitle(cat.id)}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          setSearchQuery('');
                          navigate('/suggest-tool');
                        }}
                        className="px-2.5 py-1 rounded-md bg-sky-600 text-white text-xs font-semibold hover:bg-sky-500"
                      >
                        {dict.nav.suggestTool}
                      </button>
                    </div>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-zinc-800 max-h-80 overflow-y-auto">
                    {searchResults.map((tool) => {
                      const loc = getToolLocalizedMeta(tool, locale);
                      return (
                        <li key={tool.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setSearchFocused(false);
                              navigate(tool.canonicalUrl);
                            }}
                            className="w-full text-left px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-zinc-900 transition-colors flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                {loc.name}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                                {loc.shortDescription}
                              </div>
                            </div>
                            <span className="text-xs text-sky-600 dark:text-sky-400 font-medium shrink-0">
                              {tool.subcategory || getCategoryTitle(tool.category)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#38678B] dark:text-zinc-400 shrink-0" aria-hidden="true" />
              <label htmlFor="language-selector" className="sr-only">
                {dict.language.label} ({SUPPORTED_LANGUAGES.length} languages)
              </label>
              <select
                id="language-selector"
                value={activeLangCode}
                onChange={(e) => handleLanguageSelect(e.target.value)}
                className="min-h-[38px] max-w-[165px] sm:max-w-[195px] px-2.5 py-1 rounded-lg border border-[#4C95D5]/35 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#06070a] text-xs font-semibold text-[#38678B] dark:text-zinc-100"
              >
                <optgroup label={`Verified & UI Packs (${primaryLanguages.length})`}>
                  {primaryLanguages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} — {l.englishName}{l.dir === 'rtl' ? ' (RTL)' : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={`World Languages — Intl & Override Ready (${worldLanguages.length})`}>
                  {worldLanguages.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} — {l.englishName}{l.dir === 'rtl' ? ' (RTL)' : ''}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {onCurrencyChange && (
              <div className="flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#38678B] dark:text-zinc-400 shrink-0" aria-hidden="true" />
                <label htmlFor="currency-selector" className="sr-only">
                  Display Currency (36 currencies)
                </label>
                <select
                  id="currency-selector"
                  value={currencyCode}
                  onChange={(e) => onCurrencyChange(e.target.value)}
                  className="min-h-[38px] max-w-[135px] sm:max-w-[175px] px-2 py-1 rounded-lg border border-[#4C95D5]/35 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#06070a] text-xs font-semibold text-[#38678B] dark:text-zinc-100"
                >
                  {WORLD_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol.trim()}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? dict.theme.switchToLight : dict.theme.switchToDark}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#4C95D5]/35 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#06070a] hover:bg-[#4C95D5]/10 dark:hover:bg-zinc-900 text-xs font-semibold text-[#38678B] dark:text-zinc-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#F5B82E]" /> : <Moon className="w-4 h-4 text-[#38678B]" />}
              <span>{theme === 'dark' ? dict.theme.light : dict.theme.dark}</span>
            </button>
          </div>
        </div>
      </div>

      {ownerNotice && ownerNotice.trim().length > 0 && (
        <div className="bg-[#EAF5FA] dark:bg-sky-950/40 border-b border-[#F5B82E]/60 dark:border-sky-900">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 text-xs font-medium text-[#38678B] dark:text-sky-200">
            {ownerNotice}
          </div>
        </div>
      )}

      {/* Mobile Drawer with Studio Sidebar + Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#4C95D5]/25 dark:border-zinc-800 bg-[#FFFFFF] dark:bg-[#0a0c12] px-4 py-4 space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {[
              ...navItems,
              { label: dict.nav.about, path: '/about' },
              { label: dict.nav.contact, path: '/contact' },
              { label: dict.nav.reportProblem, path: '/report-problem' },
            ].map((item) => (
              <a
                key={item.path}
                href={localizeHref(item.path)}
                onClick={(e) => handleNav(e, item.path)}
                className="min-h-[42px] px-3 flex items-center rounded-lg border border-[#4C95D5]/25 dark:border-zinc-800 bg-[#EAF5FA]/60 dark:bg-transparent text-xs font-semibold text-[#38678B] dark:text-zinc-200"
              >
                {item.label}
              </a>
            ))}
          </div>
          {renderSidebarContent(true)}
        </div>
      )}

      {/* Main Studio Shell: Sticky Left Studio Sidebar + Primary Content Area */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto flex items-start gap-0 lg:gap-6 px-0 lg:px-6">
        <aside
          aria-label={locale === 'hi' ? 'स्टूडियो साइडबार नेविगेशन' : 'Studio Sidebar Navigation'}
          className="hidden lg:block w-[260px] shrink-0 sticky top-[76px] max-h-[calc(100vh-88px)] overflow-y-auto py-6 pr-1"
        >
          <div className="pb-2 mb-3 border-b border-[#4C95D5]/25 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#38678B] dark:text-zinc-400">
              {locale === 'hi' ? 'स्टूडियो वर्कस्पेस' : 'Studio Sidebar'}
            </span>
            <span className="text-[11px] font-mono font-semibold text-[#4C95D5] dark:text-sky-400">
              {published.length.toLocaleString('en-US')} Tools
            </span>
          </div>
          {renderSidebarContent(false)}
        </aside>

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Complete Footer with all Information, Support & Legal Pages */}
      <footer className="mt-16 border-t border-[#4C95D5]/30 dark:border-zinc-800 bg-[#EAF5FA] dark:bg-[#0a0c12]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-6 gap-8 text-sm">
          <div className="md:col-span-2 space-y-2">
            <div className="font-display text-base font-bold text-[#38678B] dark:text-white inline-flex items-center gap-2">
              <svg viewBox="0 0 64 64" className="w-5 h-5 shrink-0" aria-hidden="true" fill="none">
                <rect width="64" height="64" rx="14" fill="#FFFFFF" stroke="#4C95D5" strokeWidth="3" />
                <circle cx="32" cy="32" r="20" stroke="#38678B" strokeWidth="3.2" />
                <ellipse cx="32" cy="32" rx="10" ry="20" stroke="#4C95D5" strokeWidth="2.4" />
                <line x1="12" y1="32" x2="52" y2="32" stroke="#4C95D5" strokeWidth="2.4" />
                <rect x="23" y="22" width="18" height="6" rx="2" fill="#EAF5FA" stroke="#38678B" strokeWidth="1.2" />
              </svg>
              <span>{displaySiteName}</span>
            </div>
            <p className="text-xs leading-relaxed text-[#38678B]/90 dark:text-zinc-400 max-w-md">{dict.tagline}</p>
            <p className="text-xs text-[#38678B]/80 dark:text-zinc-500 pt-2">
              &copy; {new Date().getFullYear()} {dict.footer.copyright}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#38678B] dark:text-white mb-2.5">
              {locale === 'hi' ? 'क्रिएटर व मीडिया स्टूडियो' : 'Creator & Media Studios'}
            </h3>
            <ul className="space-y-1.5 text-xs text-[#38678B]/90 dark:text-zinc-400">
              <li><a href={localizeHref('/typing-master')} onClick={(e) => handleNav(e, '/typing-master')} className="hover:text-[#4C95D5] font-semibold">Typing Master Studio</a></li>
              <li><a href={localizeHref('/category/youtube-tools')} onClick={(e) => handleNav(e, '/category/youtube-tools')} className="hover:text-[#4C95D5]">YouTube Creator Tools (35)</a></li>
              <li><a href={localizeHref('/category/pdf-word-tools')} onClick={(e) => handleNav(e, '/category/pdf-word-tools')} className="hover:text-[#4C95D5]">Word &amp; PDF Converters</a></li>
              <li><a href={localizeHref('/category/whatsapp-tools')} onClick={(e) => handleNav(e, '/category/whatsapp-tools')} className="hover:text-[#4C95D5]">WhatsApp Links &amp; QR (14)</a></li>
              <li><a href={localizeHref('/category/username-tools')} onClick={(e) => handleNav(e, '/category/username-tools')} className="hover:text-[#4C95D5]">Username &amp; Social (18)</a></li>
              <li><a href={localizeHref('/video-tools/youtube-downloader')} onClick={(e) => handleNav(e, '/video-tools/youtube-downloader')} className="hover:text-[#4C95D5]">YouTube Video Downloader</a></li>
              <li><a href={localizeHref('/audio-tools/hd-song-editor')} onClick={(e) => handleNav(e, '/audio-tools/hd-song-editor')} className="hover:text-[#4C95D5]">HD Song Editor</a></li>
              <li><a href={localizeHref('/image-tools/background-remover')} onClick={(e) => handleNav(e, '/image-tools/background-remover')} className="hover:text-[#4C95D5]">Background Remover</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#38678B] dark:text-white mb-2.5">
              {locale === 'hi' ? 'प्लेटफ़ॉर्म और सहायता' : 'Platform & Help'}
            </h3>
            <ul className="space-y-1.5 text-xs text-[#38678B]/90 dark:text-zinc-400">
              <li><a href={localizeHref('/about')} onClick={(e) => handleNav(e, '/about')} className="hover:text-[#4C95D5]">{dict.nav.about}</a></li>
              <li><a href={localizeHref('/how-to-use')} onClick={(e) => handleNav(e, '/how-to-use')} className="hover:text-[#4C95D5]">{dict.nav.howToUse}</a></li>
              <li><a href={localizeHref('/features')} onClick={(e) => handleNav(e, '/features')} className="hover:text-[#4C95D5]">{dict.nav.features}</a></li>
              <li><a href={localizeHref('/why-choose-us')} onClick={(e) => handleNav(e, '/why-choose-us')} className="hover:text-[#4C95D5]">{dict.footer.whyChooseUs}</a></li>
              <li><a href={localizeHref('/faq')} onClick={(e) => handleNav(e, '/faq')} className="hover:text-[#4C95D5]">{dict.nav.faq}</a></li>
              <li><a href={localizeHref('/sitemap')} onClick={(e) => handleNav(e, '/sitemap')} className="hover:text-[#4C95D5]">{dict.footer.sitemap}</a></li>
              <li><a href={localizeHref('/suggest-tool')} onClick={(e) => handleNav(e, '/suggest-tool')} className="hover:text-[#4C95D5]">{dict.nav.suggestTool}</a></li>
              <li><a href={localizeHref('/contact')} onClick={(e) => handleNav(e, '/contact')} className="hover:text-[#4C95D5]">{dict.nav.contact}</a></li>
              <li><a href={localizeHref('/customer-care')} onClick={(e) => handleNav(e, '/customer-care')} className="hover:text-[#4C95D5]">{dict.footer.customerCare}</a></li>
              <li><a href={localizeHref('/report-problem')} onClick={(e) => handleNav(e, '/report-problem')} className="hover:text-[#4C95D5]">{dict.nav.reportProblem}</a></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-bold text-[#38678B] dark:text-white mb-2.5">
              {locale === 'hi' ? 'कानूनी एवं नीति केंद्र' : 'Legal, Safety & Governance'}
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#38678B]/90 dark:text-zinc-400">
              <li><a href={localizeHref('/privacy')} onClick={(e) => handleNav(e, '/privacy')} className="hover:text-[#4C95D5]">{dict.footer.privacy}</a></li>
              <li><a href={localizeHref('/terms')} onClick={(e) => handleNav(e, '/terms')} className="hover:text-[#4C95D5]">{dict.footer.terms}</a></li>
              <li><a href={localizeHref('/disclaimer')} onClick={(e) => handleNav(e, '/disclaimer')} className="hover:text-[#4C95D5]">{dict.footer.disclaimer}</a></li>
              <li><a href={localizeHref('/cookies')} onClick={(e) => handleNav(e, '/cookies')} className="hover:text-[#4C95D5]">{dict.footer.cookies}</a></li>
              <li><a href={localizeHref('/accessibility')} onClick={(e) => handleNav(e, '/accessibility')} className="hover:text-[#4C95D5]">{dict.footer.accessibility}</a></li>
              <li><a href={localizeHref('/copyright-dmca')} onClick={(e) => handleNav(e, '/copyright-dmca')} className="hover:text-[#4C95D5]">{dict.footer.copyrightDmca}</a></li>
              <li><a href={localizeHref('/acceptable-use')} onClick={(e) => handleNav(e, '/acceptable-use')} className="hover:text-[#4C95D5]">{dict.footer.acceptableUse}</a></li>
              <li><a href={localizeHref('/security-policy')} onClick={(e) => handleNav(e, '/security-policy')} className="hover:text-[#4C95D5]">{dict.footer.securityPolicy}</a></li>
              <li><a href={localizeHref('/tool-guidelines')} onClick={(e) => handleNav(e, '/tool-guidelines')} className="hover:text-[#4C95D5]">{dict.footer.toolGuidelines}</a></li>
              <li><a href={localizeHref('/content-removal')} onClick={(e) => handleNav(e, '/content-removal')} className="hover:text-[#4C95D5]">{dict.footer.contentRemoval}</a></li>
              <li><a href={localizeHref('/disclosures')} onClick={(e) => handleNav(e, '/disclosures')} className="hover:text-[#4C95D5]">{dict.footer.disclosures}</a></li>
              <li><a href="/admin" onClick={(e) => handleNav(e, '/admin')} className="hover:text-[#4C95D5] font-semibold">Owner Console</a></li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#FFFFFF]/95 dark:bg-[#0a0c12]/95 backdrop-blur-md border-t border-[#4C95D5]/30 dark:border-zinc-800 grid grid-cols-4 items-center"
      >
        <a
          href={localizeHref('/')}
          onClick={(e) => handleNav(e, '/')}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-semibold ${
            currentPath === '/' ? 'text-[#4C95D5]' : 'text-[#38678B] dark:text-zinc-300'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>{locale === 'hi' ? 'होम' : 'Home'}</span>
        </a>
        <a
          href={localizeHref('/typing-master')}
          onClick={(e) => handleNav(e, '/typing-master')}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-semibold ${
            currentPath === '/typing-master' ? 'text-[#4C95D5]' : 'text-[#38678B] dark:text-zinc-300'
          }`}
        >
          <Keyboard className="w-5 h-5" />
          <span>{locale === 'hi' ? 'टाइपिंग' : 'Typing'}</span>
        </a>
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            searchInputRef.current?.focus();
          }}
          className="flex flex-col items-center justify-center h-full text-[11px] font-semibold text-[#38678B] dark:text-zinc-300"
        >
          <Search className="w-5 h-5" />
          <span>{locale === 'hi' ? 'खोजें' : 'Search'}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="flex flex-col items-center justify-center h-full text-[11px] font-semibold text-[#38678B] dark:text-zinc-300"
        >
          <Grid className="w-5 h-5" />
          <span>{locale === 'hi' ? 'स्टूडियो' : 'Studios'}</span>
        </button>
      </nav>
    </div>
  );
};
