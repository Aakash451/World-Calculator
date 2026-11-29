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
  id: 'video' | 'audio' | 'effects' | 'image';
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
    video: true,
    audio: true,
    effects: true,
    image: true,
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
          <div key={sec.id} className="rounded-xl border border-slate-200 dark:border-zinc-800/90 bg-slate-50/70 dark:bg-[#0a0c12] overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGroup(sec.id)}
              aria-expanded={isOpen}
              className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900/80 transition-colors"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Icon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className="truncate">{locale === 'hi' ? sec.titleHi : sec.titleEn}</span>
              </span>
              {!compact && (
                isOpen ? <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              )}
            </button>
            {isOpen && (
              <ul className="border-t border-slate-200 dark:border-zinc-800/80 divide-y divide-slate-200/50 dark:divide-zinc-900">
                {sec.items.map((item) => {
                  const active = currentPath === item.path;
                  return (
                    <li key={item.path}>
                      <a
                        href={localizeHref(item.path)}
                        onClick={(e) => handleNav(e, item.path)}
                        className={`block px-3 py-2 text-xs truncate transition-colors ${
                          active
                            ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold'
                            : 'text-slate-700 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 hover:text-slate-950 dark:hover:text-zinc-100'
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

      {/* Collapsible 16 Calculator Categories */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800/90 bg-slate-50/70 dark:bg-[#0a0c12] overflow-hidden">
        <button
          type="button"
          onClick={() => toggleGroup('calculators')}
          aria-expanded={Boolean(openGroups.calculators)}
          className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900/80 transition-colors"
        >
          <span className="inline-flex items-center gap-2 truncate">
            <Calculator className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            <span className="truncate">
              {locale === 'hi' ? '16 कैलकुलेटर श्रेणियाँ' : '16 Calculator Categories'}
            </span>
          </span>
          {openGroups.calculators ? (
            <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
          )}
        </button>
        {openGroups.calculators && (
          <ul className="border-t border-slate-200 dark:border-zinc-800/80 divide-y divide-slate-200/50 dark:divide-zinc-900 max-h-72 overflow-y-auto">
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
                        ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold'
                        : 'text-slate-700 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 hover:text-slate-950 dark:hover:text-zinc-100'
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
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] text-slate-950 dark:bg-[#06070a] dark:text-zinc-100 pb-16 md:pb-0">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-white/95 dark:bg-[#0a0c12]/95 backdrop-blur-md border-b border-slate-300 dark:border-zinc-800">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <a
            href={localizeHref('/')}
            onClick={(e) => handleNav(e, '/')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 inline-flex items-center gap-2.5"
          >
            <svg viewBox="0 0 64 64" className="w-7 h-7 shrink-0" aria-hidden="true" fill="none">
              <rect width="64" height="64" rx="14" fill="#06070a" />
              <rect x="2" y="2" width="60" height="60" rx="12" stroke="#1e293b" strokeWidth="2.5" />
              <circle cx="32" cy="32" r="20" stroke="#0ea5e9" strokeWidth="3" />
              <ellipse cx="32" cy="32" rx="10" ry="20" stroke="#38bdf8" strokeWidth="2.2" />
              <line x1="12" y1="32" x2="52" y2="32" stroke="#38bdf8" strokeWidth="2.2" />
              <rect x="23" y="22" width="18" height="6" rx="2" fill="#e0f2fe" />
              <circle cx="26" cy="39" r="2.2" fill="#38bdf8" />
              <circle cx="32" cy="39" r="2.2" fill="#e0f2fe" />
              <circle cx="38" cy="39" r="2.2" fill="#8b5cf6" />
            </svg>
            <span>{displaySiteName}</span>
          </a>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-700 dark:text-zinc-300">
            {navItems.map((item) => {
              const active = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={localizeHref(item.path)}
                  onClick={(e) => handleNav(e, item.path)}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-sky-600 dark:hover:text-sky-400 ${
                    active ? 'text-sky-600 dark:text-sky-400 underline underline-offset-4' : ''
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
              className="hidden sm:inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {dict.nav.browseAll} ({published.length.toLocaleString('en-US')})
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close studio navigation menu' : 'Open studio navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-zinc-700 text-slate-900 dark:text-zinc-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Utility Strip: Search + 105+ Languages + 36 Currencies + Light/Dark Theme */}
      <div className="bg-white dark:bg-[#0b0d14] border-b border-slate-300 dark:border-zinc-800/90">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div ref={searchContainerRef} className="relative flex-1 max-w-xl">
            <label htmlFor="global-tool-search" className="sr-only">
              Search studio tools and calculators
            </label>
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-600 dark:text-zinc-400 absolute left-3 pointer-events-none" />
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
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#06070a] text-sm text-slate-950 dark:text-zinc-100 placeholder:text-slate-500 dark:placeholder:text-zinc-500 focus:border-sky-500 focus:outline-none"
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
              <Globe className="w-4 h-4 text-slate-700 dark:text-zinc-400 shrink-0" aria-hidden="true" />
              <label htmlFor="language-selector" className="sr-only">
                {dict.language.label} ({SUPPORTED_LANGUAGES.length} languages)
              </label>
              <select
                id="language-selector"
                value={activeLangCode}
                onChange={(e) => handleLanguageSelect(e.target.value)}
                className="min-h-[38px] max-w-[165px] sm:max-w-[195px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#06070a] text-xs font-semibold text-slate-900 dark:text-zinc-100"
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
                <Coins className="w-4 h-4 text-slate-700 dark:text-zinc-400 shrink-0" aria-hidden="true" />
                <label htmlFor="currency-selector" className="sr-only">
                  Display Currency (36 currencies)
                </label>
                <select
                  id="currency-selector"
                  value={currencyCode}
                  onChange={(e) => onCurrencyChange(e.target.value)}
                  className="min-h-[38px] max-w-[135px] sm:max-w-[175px] px-2 py-1 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#06070a] text-xs font-semibold text-slate-900 dark:text-zinc-100"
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
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#06070a] hover:bg-slate-100 dark:hover:bg-zinc-900 text-xs font-semibold text-slate-900 dark:text-zinc-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
              <span>{theme === 'dark' ? dict.theme.light : dict.theme.dark}</span>
            </button>
          </div>
        </div>
      </div>

      {ownerNotice && ownerNotice.trim().length > 0 && (
        <div className="bg-sky-50 dark:bg-sky-950/40 border-b border-sky-200 dark:border-sky-900">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 text-xs text-sky-900 dark:text-sky-200">
            {ownerNotice}
          </div>
        </div>
      )}

      {/* Mobile Drawer with Studio Sidebar + Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0a0c12] px-4 py-4 space-y-4 max-h-[80vh] overflow-y-auto">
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
                className="min-h-[42px] px-3 flex items-center rounded-lg border border-slate-200 dark:border-zinc-800 text-xs font-semibold text-slate-800 dark:text-zinc-200"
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
          <div className="pb-2 mb-3 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {locale === 'hi' ? 'स्टूडियो वर्कस्पेस' : 'Studio Sidebar'}
            </span>
            <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
              40 Media
            </span>
          </div>
          {renderSidebarContent(false)}
        </aside>

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Complete Footer with all Information, Support & Legal Pages */}
      <footer className="mt-16 border-t border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0a0c12]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-6 gap-8 text-sm">
          <div className="md:col-span-2 space-y-2">
            <div className="font-display text-base font-bold text-slate-950 dark:text-white inline-flex items-center gap-2">
              <svg viewBox="0 0 64 64" className="w-5 h-5 shrink-0" aria-hidden="true" fill="none">
                <rect width="64" height="64" rx="14" fill="#06070a" />
                <circle cx="32" cy="32" r="20" stroke="#0ea5e9" strokeWidth="3.2" />
                <ellipse cx="32" cy="32" rx="10" ry="20" stroke="#38bdf8" strokeWidth="2.4" />
                <line x1="12" y1="32" x2="52" y2="32" stroke="#38bdf8" strokeWidth="2.4" />
                <rect x="23" y="22" width="18" height="6" rx="2" fill="#e0f2fe" />
              </svg>
              <span>{displaySiteName}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700 dark:text-zinc-400 max-w-md">{dict.tagline}</p>
            <p className="text-xs text-slate-600 dark:text-zinc-500 pt-2">
              &copy; {new Date().getFullYear()} {dict.footer.copyright}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-950 dark:text-white mb-2.5">
              {locale === 'hi' ? 'मीडिया स्टूडियो' : 'Media Studios'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-zinc-400">
              <li><a href={localizeHref('/video-tools/youtube-downloader')} onClick={(e) => handleNav(e, '/video-tools/youtube-downloader')} className="hover:text-sky-500">YouTube Video Downloader</a></li>
              <li><a href={localizeHref('/video-tools/public-video-downloader')} onClick={(e) => handleNav(e, '/video-tools/public-video-downloader')} className="hover:text-sky-500">Public Direct Video URLs</a></li>
              <li><a href={localizeHref('/audio-tools/hd-song-editor')} onClick={(e) => handleNav(e, '/audio-tools/hd-song-editor')} className="hover:text-sky-500">HD Song Editor</a></li>
              <li><a href={localizeHref('/audio-tools/8d-audio-editor')} onClick={(e) => handleNav(e, '/audio-tools/8d-audio-editor')} className="hover:text-sky-500">8D Audio Orbit Studio</a></li>
              <li><a href={localizeHref('/audio-tools/vocal-remover')} onClick={(e) => handleNav(e, '/audio-tools/vocal-remover')} className="hover:text-sky-500">Vocal Remover (Mid/Side)</a></li>
              <li><a href={localizeHref('/image-tools/background-remover')} onClick={(e) => handleNav(e, '/image-tools/background-remover')} className="hover:text-sky-500">Background Remover</a></li>
              <li><a href={localizeHref('/image-tools/watermark-editor')} onClick={(e) => handleNav(e, '/image-tools/watermark-editor')} className="hover:text-sky-500">Watermark &amp; Logo Editor</a></li>
              <li><a href={localizeHref('/image-tools/image-enhancer')} onClick={(e) => handleNav(e, '/image-tools/image-enhancer')} className="hover:text-sky-500">Image Clarity Enhancer</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-950 dark:text-white mb-2.5">
              {locale === 'hi' ? 'प्लेटफ़ॉर्म और सहायता' : 'Platform & Help'}
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700 dark:text-zinc-400">
              <li><a href={localizeHref('/about')} onClick={(e) => handleNav(e, '/about')} className="hover:text-sky-500">{dict.nav.about}</a></li>
              <li><a href={localizeHref('/how-to-use')} onClick={(e) => handleNav(e, '/how-to-use')} className="hover:text-sky-500">{dict.nav.howToUse}</a></li>
              <li><a href={localizeHref('/features')} onClick={(e) => handleNav(e, '/features')} className="hover:text-sky-500">{dict.nav.features}</a></li>
              <li><a href={localizeHref('/why-choose-us')} onClick={(e) => handleNav(e, '/why-choose-us')} className="hover:text-sky-500">{dict.footer.whyChooseUs}</a></li>
              <li><a href={localizeHref('/faq')} onClick={(e) => handleNav(e, '/faq')} className="hover:text-sky-500">{dict.nav.faq}</a></li>
              <li><a href={localizeHref('/sitemap')} onClick={(e) => handleNav(e, '/sitemap')} className="hover:text-sky-500">{dict.footer.sitemap}</a></li>
              <li><a href={localizeHref('/suggest-tool')} onClick={(e) => handleNav(e, '/suggest-tool')} className="hover:text-sky-500">{dict.nav.suggestTool}</a></li>
              <li><a href={localizeHref('/contact')} onClick={(e) => handleNav(e, '/contact')} className="hover:text-sky-500">{dict.nav.contact}</a></li>
              <li><a href={localizeHref('/customer-care')} onClick={(e) => handleNav(e, '/customer-care')} className="hover:text-sky-500">{dict.footer.customerCare}</a></li>
              <li><a href={localizeHref('/report-problem')} onClick={(e) => handleNav(e, '/report-problem')} className="hover:text-sky-500">{dict.nav.reportProblem}</a></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-bold text-slate-950 dark:text-white mb-2.5">
              {locale === 'hi' ? 'कानूनी एवं नीति केंद्र' : 'Legal, Safety & Governance'}
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-700 dark:text-zinc-400">
              <li><a href={localizeHref('/privacy')} onClick={(e) => handleNav(e, '/privacy')} className="hover:text-sky-500">{dict.footer.privacy}</a></li>
              <li><a href={localizeHref('/terms')} onClick={(e) => handleNav(e, '/terms')} className="hover:text-sky-500">{dict.footer.terms}</a></li>
              <li><a href={localizeHref('/disclaimer')} onClick={(e) => handleNav(e, '/disclaimer')} className="hover:text-sky-500">{dict.footer.disclaimer}</a></li>
              <li><a href={localizeHref('/cookies')} onClick={(e) => handleNav(e, '/cookies')} className="hover:text-sky-500">{dict.footer.cookies}</a></li>
              <li><a href={localizeHref('/accessibility')} onClick={(e) => handleNav(e, '/accessibility')} className="hover:text-sky-500">{dict.footer.accessibility}</a></li>
              <li><a href={localizeHref('/copyright-dmca')} onClick={(e) => handleNav(e, '/copyright-dmca')} className="hover:text-sky-500">{dict.footer.copyrightDmca}</a></li>
              <li><a href={localizeHref('/acceptable-use')} onClick={(e) => handleNav(e, '/acceptable-use')} className="hover:text-sky-500">{dict.footer.acceptableUse}</a></li>
              <li><a href={localizeHref('/security-policy')} onClick={(e) => handleNav(e, '/security-policy')} className="hover:text-sky-500">{dict.footer.securityPolicy}</a></li>
              <li><a href={localizeHref('/tool-guidelines')} onClick={(e) => handleNav(e, '/tool-guidelines')} className="hover:text-sky-500">{dict.footer.toolGuidelines}</a></li>
              <li><a href={localizeHref('/content-removal')} onClick={(e) => handleNav(e, '/content-removal')} className="hover:text-sky-500">{dict.footer.contentRemoval}</a></li>
              <li><a href={localizeHref('/disclosures')} onClick={(e) => handleNav(e, '/disclosures')} className="hover:text-sky-500">{dict.footer.disclosures}</a></li>
              <li><a href="/admin" onClick={(e) => handleNav(e, '/admin')} className="hover:text-sky-500 font-semibold">Owner Console</a></li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 dark:bg-[#0a0c12]/95 backdrop-blur-md border-t border-slate-300 dark:border-zinc-800 grid grid-cols-4 items-center"
      >
        <a
          href={localizeHref('/')}
          onClick={(e) => handleNav(e, '/')}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-semibold ${
            currentPath === '/' ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-zinc-300'
          }`}
        >
          <Home className="w-5 h-5" />
          <span>{locale === 'hi' ? 'होम' : 'Home'}</span>
        </a>
        <a
          href={localizeHref('/video-tools/youtube-downloader')}
          onClick={(e) => handleNav(e, '/video-tools/youtube-downloader')}
          className={`flex flex-col items-center justify-center h-full text-[11px] font-semibold ${
            currentPath.startsWith('/video-tools/') ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-zinc-300'
          }`}
        >
          <Film className="w-5 h-5" />
          <span>{locale === 'hi' ? 'वीडियो' : 'Video'}</span>
        </a>
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            searchInputRef.current?.focus();
          }}
          className="flex flex-col items-center justify-center h-full text-[11px] font-semibold text-slate-700 dark:text-zinc-300"
        >
          <Search className="w-5 h-5" />
          <span>{locale === 'hi' ? 'खोजें' : 'Search'}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="flex flex-col items-center justify-center h-full text-[11px] font-semibold text-slate-700 dark:text-zinc-300"
        >
          <Grid className="w-5 h-5" />
          <span>{locale === 'hi' ? 'स्टूडियो' : 'Studios'}</span>
        </button>
      </nav>
    </div>
  );
};
