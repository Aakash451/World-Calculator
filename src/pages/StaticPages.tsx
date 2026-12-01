import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode2,
  FolderTree,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Locale, ToolDefinition } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { getToolLocalizedMeta, getTranslationCoverage, SUPPORTED_LANGUAGES } from '../core/i18n';
import { CATEGORIES, searchTools, TOOL_REGISTRY } from '../core/registry';
import { buildLocalizedPath, buildPageJsonLd, STATIC_PUBLIC_PATHS } from '../core/seo';
import { useSeoHead } from '../hooks/useSeoHead';

interface StaticPageProps {
  locale: Locale;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
  allTools?: ToolDefinition[];
}

export const AboutPage: React.FC<StaticPageProps> = ({ locale, dict, allTools = [] }) => {
  const isHi = locale === 'hi';
  const published = allTools.filter((t) => t.status === 'published');
  const activeCategories = CATEGORIES.filter((c) => published.some((t) => t.category === c.id));

  const aboutTitle = isHi
    ? `${dict.siteName} के बारे में — संरचना और सटीकता मानक`
    : `About ${dict.siteName} — Architecture & Accuracy Standards`;
  const aboutDesc = isHi
    ? 'WORLD CALCULATOR के 1,398+ ब्राउज़र-लोकल कैलकुलेटर, टाइपिंग मास्टर, YouTube/PDF/WhatsApp टूल, वीडियो/ऑडियो/इमेज स्टूडियो के बारे में जानें।'
    : 'Learn about WORLD CALCULATOR’s 1,398+ client-side calculators, Typing Master, YouTube/Word-PDF/WhatsApp/Username suites, and media studios.';
  const aboutPath = buildLocalizedPath('/about', locale);

  useSeoHead({
    title: aboutTitle,
    description: aboutDesc,
    canonicalPath: aboutPath,
    jsonLd: buildPageJsonLd({
      title: aboutTitle,
      description: aboutDesc,
      canonicalPath: aboutPath,
      locale,
      pageType: 'AboutPage',
    }),
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#38678B] dark:text-white">
          {isHi ? `${dict.siteName} के बारे में` : `About ${dict.siteName}`}
        </h1>
        <p className="text-base text-[#38678B]/90 dark:text-slate-300 leading-relaxed">
          {isHi
            ? 'WORLD CALCULATOR को वित्तीय, गणितीय, वैज्ञानिक व डेवलपर गणनाओं तथा टाइपिंग मास्टर, YouTube, PDF/Word, WhatsApp, वीडियो, ऑडियो व इमेज एडिटिंग को 100% निजी और निःशुल्क बनाने के लिए डिज़ाइन किया गया है।'
            : 'WORLD CALCULATOR delivers 1,398+ client-side calculators alongside Typing Master, YouTube Creator tools, Word & PDF converters, WhatsApp & Username tools, video inspection, HD/3D/6D/8D audio mastering, and image editors.'}
        </p>
      </header>

      <section className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isHi ? 'मुख्य इंजीनियरिंग सिद्धांत' : 'Core Engineering Principles'}
        </h2>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>{isHi ? 'सुरक्षित एक्सप्रेशन पार्सिंग:' : 'Safe Expression Parsing:'}</strong>{' '}
            {isHi ? (
              <>
                हमारा रिकर्सिव-डिसेंट गणितीय पार्सर <code className="font-mono">eval()</code> या <code className="font-mono">new Function()</code> का उपयोग किए बिना DEG/RAD मोड में अंकगणित, घात, वर्गमूल, प्रतिशत, लॉग और त्रिकोणमिति की गणना करता है।
              </>
            ) : (
              <>
                Our recursive-descent mathematical parser evaluates arithmetic, powers, roots, percentages, logarithms, and trigonometry in DEG/RAD modes without ever calling <code className="font-mono">eval()</code> or <code className="font-mono">new Function()</code>.
              </>
            )}
          </li>
          <li>
            <strong>{isHi ? 'पारदर्शी चरण-दर-चरण गणना:' : 'Transparent Derivations:'}</strong>{' '}
            {isHi
              ? 'प्रत्येक कैलकुलेटर केवल एक संख्या देने के बजाय पूरा सूत्र, मान प्रतिस्थापन, मध्यवर्ती चरण, राउंडिंग नोट्स और सीमाएँ दिखाता है।'
              : 'Every calculator displays formulas, substituted values, intermediate steps, rounding notes, and explicit assumptions rather than a single unverified number.'}
          </li>
          <li>
            <strong>{isHi ? 'स्केलेबल टूल रजिस्ट्री:' : 'Scalable Registry Architecture:'}</strong>{' '}
            {isHi
              ? `${activeCategories.length} श्रेणियों में सभी ${published.length.toLocaleString('en-US')} प्रकाशित टूल स्वचालित सत्यापन और मल्टी-साइटमैप के साथ एक केंद्रीकृत TypeScript रजिस्ट्री से संचालित होते हैं।`
              : `All ${published.length.toLocaleString('en-US')} published tools across ${activeCategories.length} categories are driven by a centralized TypeScript registry with automated validation and multi-sitemap chunking.`}
          </li>
          <li>
            <strong>{isHi ? 'स्टैटिक-एक्सपोर्ट और ₹0 होस्टिंग:' : 'Static-Export & Zero-Cost Hosting Ready:'}</strong>{' '}
            {isHi
              ? 'सभी कैलकुलेटर, HTML5 Canvas इमेज कंप्रेसर और Web Crypto फ़ाइल हैशर क्लाइंट-साइड पर चलते हैं, जिससे Cloudflare Pages पर ₹0 लागत में होस्टिंग संभव होती है।'
              : 'Every calculator, Canvas image compressor, and Web Crypto file hasher runs deterministically on the client, enabling ₹0 hosting on Cloudflare Pages static exports.'}
          </li>
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isHi ? 'मल्टी-स्टूडियो मीडिया और इंडेक्सिंग तैयार प्लेटफ़ॉर्म' : 'Multi-Studio Media & Search-Ready Architecture'}
        </h2>
        <p className="text-sm text-[#38678B]/90 dark:text-zinc-300 leading-relaxed">
          {isHi
            ? 'WORLD CALCULATOR एकीकृत रूप से 1,398+ सटीक कैलकुलेटर व यूटिलिटी, Typing Master, 35 YouTube क्रिएटर टूल, Word व PDF कन्वर्टर, 14 WhatsApp व 18 Username टूल, 10 वीडियो डाउनलोडर, 20 Web Audio स्टूडियो और 10 Canvas इमेज एडिटर प्रदान करता है।'
            : 'WORLD CALCULATOR unifies 1,398+ precision calculators & utilities, Visual Typing Master, 35 YouTube Creator tools, Word & PDF converters, 14 WhatsApp & 18 Username utilities, 10 authorized Video Downloaders, 20 Web Audio Editors, and 10 HTML5 Canvas Image Editors with Google Search Console ready sitemaps.'}
        </p>
      </section>
    </div>
  );
};

export const FaqPage: React.FC<StaticPageProps> = ({ locale, dict, allTools = [] }) => {
  const isHi = locale === 'hi';
  const enCov = getTranslationCoverage('en');
  const hiCov = getTranslationCoverage('hi');
  const totalTools = allTools.length > 0 ? allTools.filter((t) => t.status === 'published').length : hiCov.totalPublishedTools;

  const faqs = isHi
    ? [
        {
          q: 'क्या मेरे इनपुट, फ़ोटो, फ़ाइलें या वित्तीय डेटा किसी सर्वर पर अपलोड होते हैं?',
          a: 'नहीं। प्रत्येक गणना, पासवर्ड जनरेशन, JSON जाँच, QR कोड, HTML5 Canvas इमेज कम्प्रेशन और Web Crypto फ़ाइल हैश पूरी तरह आपके ब्राउज़र में ही चलता है।',
        },
        {
          q: 'क्या आयु कैलकुलेटर लीप वर्ष और 29 फ़रवरी की सटीक गणना करता है?',
          a: 'हाँ। यह सटीक ग्रेगोरियन कैलेंडर माह-दिन अंतर (28/29/30/31 दिन) का उपयोग करता है और गैर-लीप वर्षों में 29 फ़रवरी के जन्मदिन को सही ढंग से संभालता है।',
        },
        {
          q: 'हिन्दी भाषा समर्थन कितना पूर्ण है?',
          a: `वर्तमान में ${hiCov.uiChromeCoveragePct}% UI नियंत्रण और सभी ${totalTools} टूल में से ${hiCov.toolSummariesTranslated} टूल के शीर्षक व विवरण हिन्दी में उपलब्ध हैं। विस्तृत तकनीकी उदाहरण अंग्रेज़ी फ़ॉलबैक में स्पष्ट सूचना के साथ दिखाए जाते हैं।`,
        },
        {
          q: 'वैज्ञानिक कैलकुलेटर को कोड इंजेक्शन से कैसे सुरक्षित रखा गया है?',
          a: 'यह TypeScript में लिखे गए सुरक्षित रिकर्सिव-डिसेंट लेक्सर और पार्सर का उपयोग करता है और कभी भी eval() या new Function() को कॉल नहीं करता।',
        },
        {
          q: 'स्टैटिक होस्टिंग पर /admin कैसे काम करता है?',
          a: 'Node/Express प्रीव्यू मोड में /admin टूल ओवरराइड और रिपोर्ट को सर्वर डिस्क (.data/) में सहेजता है। स्टैटिक एक्सपोर्ट होस्टिंग पर कोई राइट सर्वर नहीं होता—इसलिए स्थायी बदलाव Git और npm run build से किए जाते हैं।',
        },
      ]
    : [
        {
          q: 'Are my inputs, images, files, or financial numbers uploaded to a server?',
          a: 'No. Every calculation, password generation, JSON validation, QR code render, Canvas image compression, and Web Crypto file hash executes strictly inside your browser with zero file or calculation uploads.',
        },
        {
          q: 'Does the Age Calculator handle leap years and February 29 accurately?',
          a: 'Yes. It uses exact Gregorian calendar subtraction with month-length borrowing (28/29/30/31 days) and maps February 29 birthdays clearly in non-leap years.',
        },
        {
          q: 'How complete is the Hindi localization and language roadmap?',
          a: `Currently ${hiCov.uiChromeCoveragePct}% of UI navigation/controls and ${hiCov.toolSummariesTranslated} of ${totalTools} tool titles & summaries are translated into Hindi. Long-form technical articles honestly fall back to English with an explicit disclosure banner, and hreflang="hi" is emitted only for genuinely localized pages.`,
        },
        {
          q: 'How is the Scientific Calculator secured against code injection?',
          a: 'It uses a custom recursive-descent lexer and parser written in TypeScript. It never invokes eval() or new Function().',
        },
        {
          q: 'Why does /admin explain static-export limitations?',
          a: 'In full-stack Node/Express mode, /admin saves tool edits and problem reports to server disk (.data/). On a pure static host, there is no stateful write server—so changes should be synced back to Git or built via npm run build.',
        },
      ];

  const faqTitle = isHi ? `अक्सर पूछे जाने वाले प्रश्न (FAQ) | ${dict.siteName}` : `Frequently Asked Questions | ${dict.siteName}`;
  const faqDesc = isHi
    ? 'WORLD CALCULATOR की गणना सटीकता, ब्राउज़र गोपनीयता, Canvas इमेज प्रोसेसिंग, Web Crypto फ़ाइल हैशिंग और हिन्दी भाषा समर्थन से जुड़े उत्तर।'
    : 'Answers about WORLD CALCULATOR accuracy, browser privacy, Canvas image processing, Web Crypto file hashing, and language coverage.';
  const faqPath = buildLocalizedPath('/faq', locale);

  useSeoHead({
    title: faqTitle,
    description: faqDesc,
    canonicalPath: faqPath,
    jsonLd: buildPageJsonLd({
      title: faqTitle,
      description: faqDesc,
      canonicalPath: faqPath,
      locale,
      pageType: 'FAQPage',
      faqs: faqs.map((item) => ({ question: item.q, answer: item.a })),
    }),
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {isHi ? 'अक्सर पूछे जाने वाले प्रश्न (FAQ)' : 'Frequently Asked Questions'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {isHi
            ? 'सटीकता, ब्राउज़र गोपनीयता, हिन्दी भाषा समर्थन और प्लेटफ़ॉर्म आर्किटेक्चर से जुड़े सामान्य प्रश्न।'
            : 'Common questions on accuracy, privacy, language support, and Phase 2 platform architecture.'}
        </p>
      </header>

      <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-300 dark:border-slate-700 rounded-2xl bg-white dark:bg-slate-900">
        {faqs.map((item, idx) => (
          <div key={idx} className="p-5 space-y-1.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">{item.q}</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {isHi ? 'बहुभाषी और RTL आर्किटेक्चर कवरेज' : 'Multilingual & RTL Architecture Coverage'}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-300 dark:border-slate-700">
                <th className="py-2 pr-4">{isHi ? 'भाषा' : 'Language'}</th>
                <th className="py-2 px-4">{isHi ? 'दिशा' : 'Direction'}</th>
                <th className="py-2 px-4">{isHi ? 'स्थिति' : 'Status'}</th>
                <th className="py-2 px-4 text-right">{isHi ? 'UI कवरेज' : 'UI Chrome'}</th>
                <th className="py-2 pl-4 text-right">{isHi ? 'टूल सारांश' : 'Tool Summaries'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
              <tr>
                <td className="py-2 pr-4 font-sans font-medium">English (en)</td>
                <td className="py-2 px-4">LTR</td>
                <td className="py-2 px-4 font-sans text-emerald-700 dark:text-emerald-400">
                  {isHi ? 'सक्रिय (पूर्ण)' : 'Active (Full)'}
                </td>
                <td className="py-2 px-4 text-right">{enCov.uiChromeCoveragePct}%</td>
                <td className="py-2 pl-4 text-right">{enCov.toolSummariesTranslated}/{enCov.totalPublishedTools}</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-sans font-medium">हिन्दी / Hindi (hi)</td>
                <td className="py-2 px-4">LTR</td>
                <td className="py-2 px-4 font-sans text-blue-700 dark:text-blue-400">
                  {isHi ? 'सक्रिय (शीर्षक और UI)' : 'Active (Titles & UI)'}
                </td>
                <td className="py-2 px-4 text-right">{hiCov.uiChromeCoveragePct}%</td>
                <td className="py-2 pl-4 text-right">{hiCov.toolSummariesTranslated}/{hiCov.totalPublishedTools}</td>
              </tr>
              {SUPPORTED_LANGUAGES.filter((l) => l.code !== 'en' && l.code !== 'hi' && l.status === 'partially-translated').map((lang) => (
                <tr key={lang.code}>
                  <td className="py-2 pr-4 font-sans font-medium">{lang.nativeName} — {lang.englishName} ({lang.code})</td>
                  <td className="py-2 px-4 uppercase">{lang.dir}</td>
                  <td className="py-2 px-4 font-sans text-blue-700 dark:text-blue-400">
                    {isHi ? 'UI पैक सक्रिय' : 'Partial UI Pack'}
                  </td>
                  <td className="py-2 px-4 text-right">Nav + Home</td>
                  <td className="py-2 pl-4 text-right">EN fallback</td>
                </tr>
              ))}
              <tr>
                <td className="py-2 pr-4 font-sans font-medium">
                  {isHi
                    ? `अतिरिक्त ${SUPPORTED_LANGUAGES.filter((l) => l.status === 'not-supported').length} विश्व भाषाएँ (LTR + RTL)`
                    : `Additional ${SUPPORTED_LANGUAGES.filter((l) => l.status === 'not-supported').length} World Languages (incl. dv, ku, ps, sd, ug, yi RTL)`}
                </td>
                <td className="py-2 px-4">LTR / RTL</td>
                <td className="py-2 px-4 font-sans text-slate-700 dark:text-slate-300">
                  {isHi ? 'Intl प्रारूप + Owner ओवरराइड तैयार' : 'Intl formatting + Owner override ready (EN fallback)'}
                </td>
                <td className="py-2 px-4 text-right">Override</td>
                <td className="py-2 pl-4 text-right">EN fallback</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export type LegalPageType =
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'cookies'
  | 'accessibility'
  | 'copyright-dmca'
  | 'acceptable-use'
  | 'security-policy'
  | 'tool-guidelines'
  | 'content-removal'
  | 'disclosures';

export const LegalPage: React.FC<{
  type: LegalPageType;
  dict: TranslationDictionary;
}> = ({ type, dict }) => {
  const isHi = dict.locale === 'hi';
  const contactEmail = 'aakashsuryavanshi860@gmail.com';
  const metaMap: Record<LegalPageType, { title: string; path: string; body: string[] }> = {
    privacy: {
      title: isHi ? 'गोपनीयता नीति (Privacy Policy)' : 'Privacy Policy',
      path: '/privacy',
      body: isHi
        ? [
            'संचालक एवं संपर्क प्रकटीकरण: WORLD CALCULATOR एक स्वतंत्र वेब एप्लिकेशन के रूप में संचालित किया जाता है। गोपनीयता प्रश्नों या सबमिट किए गए डेटा को हटाने के अनुरोध के लिए संपर्क ईमेल: aakashsuryavanshi860@gmail.com या /contact पृष्ठ।',
            'ब्राउज़र-लोकल निष्पादन: WORLD CALCULATOR गणित, वित्त, तिथि, टेक्स्ट, QR, रंग, HTML5 Canvas इमेज/वीडियो/ऑडियो प्रोसेसिंग, pdf-lib PDF टूल और Web Crypto SHA-256 हैशिंग सीधे आपके डिवाइस पर चलाता है। कोई भी अपलोड की गई फ़ाइल, दस्तावेज़, चित्र या संवेदनशील गणना हमारे सर्वर पर प्रेषित नहीं की जाती।',
            'हम आपकी थीम ("wc-theme"), भाषा ("wc-ui-lang", "wc-locale") और मुद्रा ("wc-currency") वरीयताओं को सहेजने के लिए केवल स्थानीय browser localStorage का उपयोग करते हैं।',
            'केवल Contact / Report Problem / Suggest Tool फ़ॉर्म द्वारा स्वेच्छा से भेजे गए संदेश सर्वर इनबॉक्स में सहेजे जाते हैं। आप किसी भी समय डेटा हटाने या समीक्षा के लिए aakashsuryavanshi860@gmail.com पर अनुरोध कर सकते हैं।',
          ]
        : [
            'Operator & Contact Notice: WORLD CALCULATOR is maintained as an independent web utility platform. Privacy inquiries or data deletion requests can be submitted via the Contact page or directed to aakashsuryavanshi860@gmail.com.',
            '100% Client-Side Computation: All calculators, Canvas image/video tools, Web Audio synthesis, pdf-lib document editors, PII redactors, and Web Crypto SHA-256 hashers execute strictly inside your browser sandbox. Files, PDFs, audio tracks, and financial inputs never leave your device.',
            'Local Preferences Only: We store non-identifying preference keys in browser localStorage ("wc-theme", "wc-locale", "wc-ui-lang", "wc-currency"). No advertising pixels or cross-site tracking cookies are deployed.',
            'Voluntary Support Submissions: Only messages explicitly submitted through /contact, /report-problem, or /suggest-tool are persisted for maintainer review. Write to aakashsuryavanshi860@gmail.com to request correction or deletion of any submitted correspondence.',
          ],
    },
    terms: {
      title: isHi ? 'नियम और शर्तें (Terms and Conditions)' : 'Terms and Conditions',
      path: '/terms',
      body: isHi
        ? [
            'स्वीकृति एवं सेवा दायरा: WORLD CALCULATOR तक पहुँच बनाकर और इसका उपयोग करके, आप इन नियम और शर्तों ("जैसा है" और "जैसा उपलब्ध है" आधार पर) से सहमत होते हैं। संपर्क: aakashsuryavanshi860@gmail.com।',
            'WORLD CALCULATOR के सभी कैलकुलेटर और उपयोगिता टूल सूचनात्मक, शैक्षिक, इंजीनियरिंग आकलन और प्रारंभिक योजना के उद्देश्यों के लिए निःशुल्क ("जैसा है") प्रदान किए जाते हैं।',
            'कानूनी, कर, चिकित्सा या संरचनात्मक इंजीनियरिंग निर्णयों से पहले योग्य लाइसेंसधारी पेशेवर द्वारा स्वतंत्र सत्यापन आवश्यक है।',
            'स्वचालित स्क्रैपिंग, DDoS प्रयास, क्लोनिंग या सुरक्षा नियंत्रणों को दरकिनार करने वाले दुर्भावनापूर्ण अनुरोध निषिद्ध हैं। विवाद लागू अनिवार्य स्थानीय कानूनों के अधीन होंगे।',
          ]
        : [
            'Agreement & Scope of Service: By accessing WORLD CALCULATOR, you agree to these Terms and Conditions ("as is" and "as available" without implied warranties). Support and legal correspondence may be sent via /contact or aakashsuryavanshi860@gmail.com.',
            'Permitted Free Use: All calculators, converters, and browser-local media studios on WORLD CALCULATOR are provided free of charge for personal, educational, research, and lawful commercial calculation workflows.',
            'Prohibited Conduct: Automated scraping, abusive traffic floods targeting support endpoints, unauthorized mirroring of proprietary source code, or circumventing security or DRM controls is prohibited.',
            'Independent Verification & Applicable Law: Results are mathematical and technical aids only and must be verified before professional engineering, medical, tax, or financial decisions. Disputes are subject to applicable laws where the user or maintainer resides.',
          ],
    },
    disclaimer: {
      title: isHi ? 'वित्तीय, इंजीनियरिंग, स्वास्थ्य और कानूनी अस्वीकरण (Disclaimer)' : 'Financial, Engineering, Health & Legal Disclaimer',
      path: '/disclaimer',
      body: isHi
        ? [
            'वित्तीय और मुद्रा अस्वीकरण: EMI, मॉर्टगेज, SIP, चक्रवृद्धि ब्याज, GST, वेतन और मुद्रा प्रारूपण केवल गणितीय अनुमान देते हैं; यह लाइव विदेशी मुद्रा विनिमय दर (FX) या बैंक-विशिष्ट शुल्क लागू नहीं करते और वित्तीय सलाह नहीं हैं।',
            'स्वास्थ्य अस्वीकरण: BMI, BMR, TDEE, बॉडी फैट और मैक्रो उपकरण केवल शैक्षिक संकेतक हैं, चिकित्सकीय निदान नहीं।',
            'इंजीनियरिंग व निर्माण अस्वीकरण: किसी भी संरचनात्मक या इलेक्ट्रिकल कार्य से पहले प्रमाणित इंजीनियर द्वारा गणना की पुष्टि आवश्यक है।',
          ]
        : [
            'Financial & Currency Notice: Financial calculators and 36-currency formatting display standardized mathematical outputs only. Currency selection applies display symbols and Intl formatting without live FX conversion rates, bank fees, or tax-filing advice.',
            'Medical & Health Notice: BMI, BMR, TDEE, hydration, macro, and pregnancy tools provide educational estimates and must never substitute for licensed medical diagnosis.',
            'Engineering, Legal & Productivity Notice: Beam, concrete, electrical, PDF, and local writing tools are convenience aids; final structural drawings, contracts, or regulatory filings require certified professional review.',
          ],
    },
    cookies: {
      title: isHi ? 'कुकी और लोकल स्टोरेज नीति (Cookie Policy)' : 'Cookie Policy & Local Storage Notice',
      path: '/cookies',
      body: isHi
        ? [
            'WORLD CALCULATOR किसी भी तृतीय-पक्ष विज्ञापन ट्रैकर, बिहेवियरल एनालिटिक्स या क्रॉस-साइट ट्रैकिंग कुकी का उपयोग नहीं करता है।',
            'आवश्यक कार्यक्षमता हेतु localStorage कुंजियाँ: "wc-theme", "wc-locale", "wc-ui-lang", "wc-currency", और होम कैलकुलेटर इतिहास।',
            'Owner Console सत्र टोकन केवल मेमोरी में रहते हैं और साइन-आउट या निष्क्रियता पर अमान्य (revoke) किए जाते हैं।',
          ]
        : [
            'Zero Ad-Tech Cookies: WORLD CALCULATOR deploys zero advertising trackers, behavioral profiling beacons, or third-party tracking cookies.',
            'Essential Local Storage: Strictly functional keys stored on your own browser ("wc-theme", "wc-locale", "wc-ui-lang", "wc-currency", and local calculator history) preserve user-chosen preferences across page loads.',
            'Session Security: Owner Console bearer tokens are kept strictly in runtime memory and are revoked cryptographically on logout or security rotation.',
          ],
    },
    accessibility: {
      title: isHi ? 'सुगम्यता वक्तव्य (Accessibility Statement — WCAG 2.1 AA)' : 'Accessibility Statement (WCAG 2.1 AA)',
      path: '/accessibility',
      body: isHi
        ? [
            'WORLD CALCULATOR न्यूनतम 44px टच लक्ष्य, सिमैंटिक लैंडमार्क (<header>, <nav>, <main>, <article>, <footer>), RTL दिशा समर्थन और कीबोर्ड नेविगेशन के साथ बनाया गया है।',
            'यदि आपको स्क्रीन-रीडर लेबल या कंट्रास्ट संबंधी कोई समस्या दिखे, तो /report-problem या aakashsuryavanshi860@gmail.com पर लिखें।',
          ]
        : [
            'WORLD CALCULATOR targets WCAG 2.1 Level AA compliance with minimum 44px touch targets, semantic landmarks (<header>, <nav>, <main>, <article>, <footer>), <label htmlFor> input bindings, dir="rtl" script support, and role="alert" validation feedback.',
            'Report any assistive-technology barrier, focus trap, or contrast gap via /report-problem or aakashsuryavanshi860@gmail.com.',
          ],
    },
    'copyright-dmca': {
      title: isHi ? 'कॉपीराइट, बौद्धिक संपदा एवं DMCA नीति' : 'DMCA & Copyright Policy',
      path: '/copyright-dmca',
      body: isHi
        ? [
            'WORLD CALCULATOR का स्रोत कोड, रजिस्ट्री संरचना, गाइड और मूल विवरण WORLD CALCULATOR तथा लागू ओपन-सोर्स लाइसेंस के अधीन हैं।',
            'कॉपीराइट या DMCA टेकडाउन सूचना के लिए आवश्यक विवरण (पहचान, मूल कार्य का URL, अनधिकृत सामग्री का URL, संपर्क जानकारी और सद्भाव घोषणा) aakashsuryavanshi860@gmail.com पर भेजें।',
            'सभी मीडिया/वीडियो/PDF उपयोगिताएँ केवल उपयोगकर्ता के स्वामित्व वाली या Creative Commons / सार्वजनिक डोमेन सामग्री के लिए हैं—DRM बायपास या स्ट्रीम डाउनलोडिंग सख्त वर्जित है।',
          ]
        : [
            'Intellectual Property Notice: Site layout, registry schemas, tool documentation, and original utilities belong to WORLD CALCULATOR and its maintainers, subject to respective open-source library licenses (such as MIT/Apache for pdf-lib, Lucide, Tailwind).',
            'User-Owned & Permitted Media Strictly: Browser audio, video, image, and PDF tools exist solely for media you own, hold a license for, or confirm as Public Domain / Creative Commons. Circumventing DRM, paywalls, or copyrighted streaming services is strictly prohibited.',
            'DMCA / Copyright Notices: Send written copyright or takedown notices specifying the copyrighted work, exact URL on the site, contact details, and a good-faith statement under penalty of perjury via /contact or Email: aakashsuryavanshi860@gmail.com.',
          ],
    },
    'acceptable-use': {
      title: isHi ? 'स्वीकार्य उपयोग नीति (Acceptable Use Policy)' : 'Acceptable Use Policy',
      path: '/acceptable-use',
      body: isHi
        ? [
            'आप किसी भी टूल का उपयोग अवैध सामग्री बनाने, DRM हटाने, अन्य साइटों पर हमला करने, अनधिकृत डेटा स्क्रैप करने या भ्रामक चिकित्सा/वित्तीय दावे करने के लिए नहीं कर सकते।',
            'रिपोर्टिंग फ़ॉर्म में स्पैम, मैलवेयर लिंक या अपमानजनक सामग्री भेजना प्रतिबंधित है; ऐसे अनुरोधों को दर-सीमित (rate-limit) और ब्लॉक किया जाता है।',
          ]
        : [
            'Lawful Use Requirement: You may not use any calculator, text, media, PDF, or developer tool to bypass DRM, scrape protected platforms, fabricate fraudulent records, or violate applicable privacy/copyright statutes.',
            'Abuse Prevention: Automated flood traffic, injection payloads, or spam submissions targeting /api/report are rate-limited and logged securely without retaining raw client IP addresses in clear text.',
          ],
    },
    'security-policy': {
      title: isHi ? 'सुरक्षा एवं ज़िम्मेदार प्रकटीकरण नीति (Security Policy)' : 'Security & Responsible Vulnerability Disclosure Policy',
      path: '/security-policy',
      body: isHi
        ? [
            'WORLD CALCULATOR शून्य eval()/new Function() गणित पार्सिंग, RFC 6238 TOTP MFA, 8 एकल-उपयोग रिकवरी कोड, Same-Origin CSRF जाँच और सख्त फ़ाइल-आकार सीमा (25 MiB मीडिया / 50 MiB हैश) लागू करता है।',
            'सुरक्षा शोधकर्ता किसी भी संदिग्ध कमज़ोरी की ज़िम्मेदार सूचना सीधे aakashsuryavanshi860@gmail.com पर दे सकते हैं।',
          ]
        : [
            'Defense-in-Depth Architecture: WORLD CALCULATOR prohibits runtime eval()/new Function(), strips dangerous prototype keys (__proto__, constructor, prototype), enforces Same-Origin CSRF checks on mutations, caps client file buffers (25 MiB media / 50 MiB Web Crypto hash), and restricts administrative actions exclusively to Owner accounts protected by scrypt hashing, HMAC-SHA256 JTI-revocable tokens, and RFC 6238 TOTP MFA.',
            'Responsible Disclosure: Please report suspected security vulnerabilities privately to aakashsuryavanshi860@gmail.com with reproduction steps. Do not test destructive payloads or attempt unauthorized access against live user data.',
          ],
    },
    'tool-guidelines': {
      title: isHi ? 'ऑडियो, वीडियो, PDF और स्थानीय उपयोगिता दिशानिर्देश' : 'Media, PDF & Local Utility Usage Guidelines',
      path: '/tool-guidelines',
      body: isHi
        ? [
            'ब्राउज़र-सीमित प्रदर्शन: बड़े वीडियो या उच्च-रिज़ॉल्यूशन PDF प्रसंस्करण से मोबाइल ब्राउज़र की मेमोरी प्रभावित हो सकती है; सर्वोत्तम प्रदर्शन के लिए मीडिया फ़ाइलें <= 25 MiB और वेब क्रिप्टो हैश <= 50 MiB रखें।',
            'DRM-मुक्त केवल: स्क्रीन रिकॉर्डिंग, सबटाइटल और ऑडियो संपादन केवल उपयोगकर्ता-निर्मित या लाइसेंस-प्राप्त फ़ाइलों पर करें।',
          ]
        : [
            'Browser Memory & File Size Caps: Client-side Canvas video/image processing, Web Audio WAV rendering, and pdf-lib PDF manipulation run inside browser RAM. Keep uploaded media under 25 MiB (50 MiB for streaming SHA-256 hashing) to preserve smooth mobile performance.',
            'Creative Commons & Provenance: Use the built-in License & Provenance Checklist before publishing or remixing third-party assets. Browser tools do not scrape external URLs or strip DRM encryption.',
          ],
    },
    'content-removal': {
      title: isHi ? 'सामग्री एवं टूल हटाने की नीति (Content Removal Policy)' : 'Content, Feedback & Tool Removal Policy',
      path: '/content-removal',
      body: isHi
        ? [
            'यदि किसी टूल, उदाहरण, सबमिट की गई प्रतिक्रिया या अनुवाद को सटीकता, सुरक्षा या कॉपीराइट कारणों से हटाने की आवश्यकता हो, तो आप /report-problem या aakashsuryavanshi860@gmail.com पर अनुरोध भेज सकते हैं।',
            'Owner Console के माध्यम से स्वामी तुरंत किसी टूल को आर्काइव (archive), पुनर्स्थापित (restore) या रिपोर्ट को स्थायी रूप से हटा सकते हैं।',
          ]
        : [
            'How to Request Removal: Any third-party rightsholder or user requesting removal or correction of an erroneous formula, inaccurate translation, or submitted support ticket may contact aakashsuryavanshi860@gmail.com or submit a notice at /report-problem.',
            'Owner Moderation & Tombstone Safety: Verified Owner accounts can softly archive/unpublish tools cleanly, purge stale user inbox submissions, and remove overridden translations without breaking existing public calculator references.',
          ],
    },
    disclosures: {
      title: isHi ? 'वैधानिक, संबद्ध और तकनीकी प्रकटीकरण (Disclosures)' : 'Legal, Translation, Currency & Local-Logic Disclosures',
      path: '/disclosures',
      body: isHi
        ? [
            'शून्य-लागत मॉडल: WORLD CALCULATOR बिना किसी पेड बिलिंग, विज्ञापन नेटवर्क ट्रैकर या सब्सक्रिप्शन के संचालित होता है। यदि भविष्य में कोई प्रायोजन या विज्ञापन जोड़ा जाता है, तो यहाँ स्पष्ट सूचना दी जाएगी।',
            'स्थानीय नियतात्मक तर्क (No Paid LLM Claims): लेखन, सारांश, PII गोपनीयता, अध्ययन और उत्पादकता टूल शुद्ध स्थानीय ब्राउज़र एल्गोरिदम (extractive scoring, regex redaction, AST heuristics) का उपयोग करते हैं—कोई बाहरी सशुल्क AI API कॉल नहीं।',
            'भाषा एवं मुद्रा ईमानदारी: जहाँ किसी टूल के विस्तृत अनुच्छेद अभी अनुवादित नहीं हैं, वहाँ स्पष्ट रूप से अंग्रेज़ी फ़ॉलबैक सूचना दिखाई जाती है। मुद्रा चयन केवल प्रतीक प्रारूपण बदलता है, लाइव FX दरें लागू नहीं करता।',
          ]
        : [
            'Independence Disclosure: WORLD CALCULATOR operates with zero paid external AI APIs, zero subscription billing, and zero undisclosed affiliate placements. Any future sponsorship or ad network change would be explicitly disclosed here.',
            'Deterministic Local Utilities (No Hidden AI APIs): Writing, summarization, PII redaction, interview/resume helpers, and developer productivity studios run 100% deterministically in browser JavaScript/TypeScript—no external paid LLM inference is claimed or invoked.',
            'Honest Translation & Currency Framing: Languages outside full/partial coverage display an explicit fallback notice and Owner-review support. All 36 currencies apply formatting symbols cleanly without pretending to fetch real-time FX conversion rates.',
          ],
    },
  };

  const meta = metaMap[type];
  const legalTitle = `${meta.title} | ${dict.siteName}`;
  const legalPath = buildLocalizedPath(meta.path, dict.locale);

  useSeoHead({
    title: legalTitle,
    description: meta.body[0],
    canonicalPath: legalPath,
    jsonLd: buildPageJsonLd({
      title: legalTitle,
      description: meta.body[0],
      canonicalPath: legalPath,
      locale: dict.locale,
      pageType: 'WebPage',
    }),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-1">
        <div className="text-xs font-mono uppercase tracking-wide text-blue-700 dark:text-blue-400">
          {isHi ? 'नीति एवं वैधानिक दस्तावेज़' : 'Legal & Governance Documentation'}
        </div>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">{meta.title}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {isHi ? 'संपर्क ईमेल:' : 'Designated Legal & Support Contact:'}{' '}
          <a href={`mailto:${contactEmail}`} className="text-blue-700 dark:text-blue-400 hover:underline font-mono">
            {contactEmail}
          </a>
        </p>
      </div>
      <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        {meta.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </div>
  );
};

export const HowToUsePage: React.FC<StaticPageProps> = ({ locale, dict, navigate }) => {
  const isHi = locale === 'hi';
  const howTitle = isHi ? `${dict.siteName} का उपयोग कैसे करें — चरण-दर-चरण मार्गदर्शिका` : `How to Use ${dict.siteName} — Step-by-Step Guide`;
  const howDesc = isHi
    ? 'जानें कि 1,398+ टूल कैसे खोजें, DEG/RAD वैज्ञानिक मोड कैसे बदलें, सूत्र व तालिकाएँ कैसे देखें और ब्राउज़र में इमेज/फ़ाइल टूल कैसे चलाएँ।'
    : 'Learn how to search 1,398+ tools, toggle DEG/RAD scientific math, practice Typing Master, and run client-side Word/PDF/image utilities.';
  const howPath = buildLocalizedPath('/how-to-use', locale);

  useSeoHead({
    title: howTitle,
    description: howDesc,
    canonicalPath: howPath,
    jsonLd: buildPageJsonLd({
      title: howTitle,
      description: howDesc,
      canonicalPath: howPath,
      locale,
      pageType: 'WebPage',
    }),
  });

  const steps = isHi
    ? [
        {
          title: '1. तुरंत कोई भी टूल खोजें',
          body: 'ऊपर दिए गए वैश्विक खोज बार का उपयोग करें, /calculators पर सभी टूल फ़िल्टर करें, या होमपेज की 21 श्रेणियों में से चुनें।',
        },
        {
          title: '2. मान दर्ज करें और लाइव जाँच देखें',
          body: 'प्रत्येक फ़ील्ड इकाइयों और सीमाओं की तुरंत जाँच करता है। डिफ़ॉल्ट मान वापस लाने के लिए कभी भी रीसेट पर क्लिक करें।',
        },
        {
          title: '3. केवल एक उत्तर से अधिक समझें',
          body: 'प्रत्येक परिणाम के साथ ब्रेकडाउन चार्ट, किश्त तालिका, प्रतिस्थापित सूत्र, चरण-दर-चरण हल, उदाहरण और सटीकता नोट्स मिलते हैं।',
        },
        {
          title: '4. छवियों और फ़ाइलों को स्थानीय रूप से प्रोसेस करें',
          body: 'इमेज कम्प्रेशन HTML5 Canvas का उपयोग करता है और फ़ाइल हैशर Web Crypto SHA-256 का—कोई फ़ाइल सर्वर पर अपलोड नहीं होती।',
        },
      ]
    : [
        {
          title: '1. Find Any Tool Instantly',
          body: 'Use the top global search bar, filter all calculators on /calculators, or open one of the 21 specialized disciplines from the homepage directory.',
        },
        {
          title: '2. Enter Inputs & Inspect Live Validation',
          body: 'Every field validates units and boundaries cleanly without alert popups. Use Reset anytime to restore verified defaults.',
        },
        {
          title: '3. Read Beyond a Single Number',
          body: 'Each result displays breakdown charts, amortization or schedule tables, substituted formulas, step-by-step derivations, worked examples, and rounding notes.',
        },
        {
          title: '4. Process Images & Files Locally',
          body: 'Image Compression/Conversion uses HTML5 Canvas and File Integrity tools use Web Crypto SHA-256 directly on your device—zero cloud upload.',
        },
      ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#38678B] dark:text-white">
          {isHi ? 'उपयोग कैसे करें (How to Use)' : `How to Use ${dict.siteName}`}
        </h1>
        <p className="text-sm sm:text-base text-[#38678B]/85 dark:text-slate-300">
          {isHi
            ? 'एंड्रॉइड मोबाइल या डेस्कटॉप पर पारदर्शी और सत्यापित परिणाम पाने के चार आसान चरण।'
            : 'Four fast steps to get transparent, verified outputs on Android mobile or desktop.'}
        </p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {steps.map((s) => (
          <div key={s.title} className="rounded-2xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-5 space-y-2">
            <h2 className="font-display text-base font-bold text-[#38678B] dark:text-white">{s.title}</h2>
            <p className="text-xs sm:text-sm text-[#38678B]/85 dark:text-slate-300 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
      <div>
        <a
          href="/calculators"
          onClick={(e) => {
            e.preventDefault();
            navigate('/calculators');
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C95D5] hover:bg-[#38678B] text-white text-sm font-semibold inline-flex items-center"
        >
          {isHi ? 'सभी कैलकुलेटर देखें' : 'Browse All Calculators'}
        </a>
      </div>
    </div>
  );
};

export const FeaturesPage: React.FC<StaticPageProps> = ({ locale, dict }) => {
  const isHi = locale === 'hi';
  const featTitle = isHi ? `प्लेटफ़ॉर्म विशेषताएँ | ${dict.siteName}` : `Platform Features | ${dict.siteName}`;
  const featDesc = isHi
    ? 'WORLD CALCULATOR के सुरक्षित पार्सर, 21 श्रेणियों के 1,398+ टूल, टाइपिंग मास्टर, YouTube/PDF/WhatsApp टूल और लाइट/डार्क मोड के बारे में जानें।'
    : 'Explore WORLD CALCULATOR’s safe expression parser, 1,398+ tools across 21 categories, Typing Master, media studios, and Light Theme speed.';
  const featPath = buildLocalizedPath('/features', locale);

  useSeoHead({
    title: featTitle,
    description: featDesc,
    canonicalPath: featPath,
    jsonLd: buildPageJsonLd({
      title: featTitle,
      description: featDesc,
      canonicalPath: featPath,
      locale,
      pageType: 'WebPage',
    }),
  });

  const items = isHi
    ? [
        { icon: Sparkles, title: '1,398+ कार्यात्मक टूल', desc: 'वित्त, कर, इंजीनियरिंग, स्वास्थ्य, गणित, टाइपिंग मास्टर, YouTube, Word/PDF, WhatsApp, Username और मीडिया स्टूडियो।' },
        { icon: ShieldCheck, title: 'शून्य eval() सुरक्षा', desc: 'सुरक्षित रिकर्सिव-डिसेंट गणित इंजन के साथ ब्राउज़र-लोकल Web Crypto हैशिंग और Canvas प्रोसेसिंग।' },
        { icon: FileCode2, title: 'चरण-दर-चरण पारदर्शिता', desc: 'हर टूल पृष्ठ पर सूत्र, मान प्रतिस्थापन, ब्रेकडाउन, उदाहरण और व्यावहारिक सीमाएँ।' },
        { icon: FolderTree, title: 'मल्टी-साइटमैप SEO संरचना', desc: 'विभाजित XML साइटमैप (<= 500 URL/फ़ाइल), Schema.org JSON-LD और सटीक hreflang टैग।' },
      ]
    : [
        { icon: Sparkles, title: '1,398+ Functional Tools', desc: 'Finance, Tax, Engineering, Health, Math, Typing Master, YouTube Creator, Word/PDF, WhatsApp, Username, Media & Dev SEO tools.' },
        { icon: ShieldCheck, title: 'Zero eval() Security', desc: 'Deterministic recursive-descent math engine plus client-only Web Crypto hashing and Canvas processing.' },
        { icon: FileCode2, title: 'Step-by-Step Transparency', desc: 'Formulas, substituted numbers, breakdowns, worked examples, and clinical/financial limitations on every tool page.' },
        { icon: FolderTree, title: 'Multi-Sitemap SEO Architecture', desc: 'Chunked XML sitemaps (<= 500 URLs/file), JSON-LD Schema.org graphs, and strict hreflang validation.' },
      ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {isHi ? 'प्लेटफ़ॉर्म विशेषताएँ' : 'Platform Features'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {isHi
            ? 'स्पष्टता, सटीकता और तेज़ ब्राउज़र प्रदर्शन प्रदान करने के लिए निर्मित।'
            : 'Built for browser-local speed, technical auditability, and institutional-grade clarity.'}
        </p>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-2">
              <Icon className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">{item.title}</h2>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const WhyChooseUsPage: React.FC<StaticPageProps> = ({ locale, dict }) => {
  const isHi = locale === 'hi';
  const whyTitle = isHi ? `${dict.siteName} क्यों चुनें?` : `Why Choose ${dict.siteName}?`;
  const whyDesc = isHi
    ? 'गोपनीयता-प्रथम, विज्ञापन-मुक्त, मोबाइल-अनुकूल और पारदर्शी गणितीय गणनाएँ।'
    : 'Privacy-first, ad-clean, mobile-friendly, open mathematical derivations at zero subscription cost.';
  const whyPath = buildLocalizedPath('/why-choose-us', locale);

  useSeoHead({
    title: whyTitle,
    description: whyDesc,
    canonicalPath: whyPath,
    jsonLd: buildPageJsonLd({
      title: whyTitle,
      description: whyDesc,
      canonicalPath: whyPath,
      locale,
      pageType: 'WebPage',
    }),
  });

  const rows = isHi
    ? [
        ['गोपनीयता और शून्य ट्रैकिंग', 'बिना किसी विज्ञापन ट्रैकर या इनपुट लॉगिंग के 100% ब्राउज़र-लोकल निष्पादन।'],
        ['सत्यापित परीक्षण कवरेज', 'स्वचालित रजिस्ट्री सत्यापन हर डिफ़ॉल्ट और उदाहरण गणना की पुष्टि करता है।'],
        ['मोबाइल-फ़र्स्ट डिज़ाइन', 'सिंगल-कॉलम रिस्पॉन्सिव कार्ड, 44px टच बटन और तेज़ नेविगेशन।'],
        ['हिन्दी भाषा समर्थन', '1,398+ टूल में हिन्दी नेविगेशन, त्रुटि संदेश और टूल शीर्षक व सारांश।'],
      ]
    : [
        ['Privacy & Zero Tracking', '100% browser-local execution with zero ad-tech pixels or input logging.'],
        ['Verified Test Coverage', 'Automated registry validation verifies every single default and worked example output.'],
        ['Mobile-First Responsive Design', 'Single-column responsive cards, 44px touch targets, and bottom quick bar without horizontal overflow.'],
        ['Hindi Accessibility', 'Native Hindi interface navigation and localized titles/summaries across 1,398+ tools.'],
      ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#38678B] dark:text-white">
          {isHi ? `${dict.siteName} क्यों चुनें` : `Why Choose ${dict.siteName}`}
        </h1>
        <p className="text-sm sm:text-base text-[#38678B]/85 dark:text-slate-300">
          {isHi
            ? 'मोबाइल और डेस्कटॉप पर गति, संख्यात्मक सत्यापन और दैनिक उपयोगिता के लिए निर्मित।'
            : 'Designed for speed, numerical auditability, and everyday usability on mobile and desktop.'}
        </p>
      </header>
      <div className="space-y-3">
        {rows.map(([title, desc]) => (
          <div key={title} className="rounded-2xl border border-[#4C95D5]/30 dark:border-slate-700 bg-[#FFFFFF] dark:bg-slate-900 p-5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-[#38678B] dark:text-white">{title}</h2>
              <p className="text-xs sm:text-sm text-[#38678B]/85 dark:text-slate-300 mt-1">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HtmlSitemapPage: React.FC<StaticPageProps> = ({ locale, dict, navigate, allTools = [] }) => {
  const isHi = locale === 'hi';
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 60;

  const published = useMemo(() => allTools.filter((t) => t.status === 'published'), [allTools]);
  const filtered = useMemo(
    () => (query.trim() ? searchTools(query, published) : published),
    [query, published]
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * perPage, safePage * perPage);
  const xmlToolChunks = Math.max(1, Math.ceil(published.length / 500));

  const sitemapTitle = isHi ? `HTML साइटमैप और निर्देशिका सूची | ${dict.siteName}` : `HTML Sitemap & Directory Index | ${dict.siteName}`;
  const sitemapDesc = isHi
    ? `WORLD CALCULATOR के सभी स्टैटिक पेज, ${CATEGORIES.length} श्रेणियाँ, ${published.length} टूल और विभाजित XML साइटमैप लिंक की संपूर्ण HTML साइटमैप सूची।`
    : `Complete WORLD CALCULATOR HTML sitemap covering all static pages, ${CATEGORIES.length} categories, ${published.length} tools, and chunked XML sitemap links.`;
  const sitemapPath = buildLocalizedPath('/sitemap', locale);

  useSeoHead({
    title: sitemapTitle,
    description: sitemapDesc,
    canonicalPath: sitemapPath,
    jsonLd: buildPageJsonLd({
      title: sitemapTitle,
      description: sitemapDesc,
      canonicalPath: sitemapPath,
      locale,
      pageType: 'CollectionPage',
    }),
  });

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {isHi ? 'साइटमैप निर्देशिका (HTML Sitemap)' : 'HTML Sitemap & Platform Index'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {isHi
            ? `सभी ${STATIC_PUBLIC_PATHS.length} मुख्य पृष्ठों, ${CATEGORIES.length} श्रेणियों और ${published.length.toLocaleString('en-US')} प्रकाशित कैलकुलेटर की प्रत्यक्ष सूची।`
            : `Direct index of all ${STATIC_PUBLIC_PATHS.length} core pages, ${CATEGORIES.length} categories, and ${published.length.toLocaleString('en-US')} published calculators.`}
        </p>
      </header>

      {/* XML Multi-Sitemap Links */}
      <section className="rounded-2xl border border-slate-300 dark:border-zinc-800 bg-white dark:bg-[#0d1017] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isHi ? 'सर्च इंजन XML साइटमैप (Google Search Console तैयार)' : 'Search Engine XML Sitemaps (Google Search Console Ready)'}
          </h2>
          <span className="font-mono text-xs text-sky-600 dark:text-sky-400">
            {typeof window !== 'undefined' ? `${window.location.origin}/sitemap.xml` : '/sitemap.xml'}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:border-sky-500">
            /sitemap.xml
          </a>
          <a href="/sitemap-index.xml" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:border-sky-500">
            /sitemap-index.xml
          </a>
          <a href="/sitemap-static.xml" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:border-sky-500">
            /sitemap-static.xml
          </a>
          <a href="/sitemap-categories.xml" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:border-sky-500">
            /sitemap-categories.xml
          </a>
          {Array.from({ length: xmlToolChunks }, (_, i) => (
            <a
              key={i}
              href={`/sitemap-tools-${i + 1}.xml`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:border-sky-500"
            >
              /sitemap-tools-{i + 1}.xml
            </a>
          ))}
          <a href="/robots.txt" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 hover:border-sky-500">
            /robots.txt
          </a>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isHi
              ? `जानकारी, सहायता और कानूनी पृष्ठ (${STATIC_PUBLIC_PATHS.length})`
              : `Information, Support & Legal Pages (${STATIC_PUBLIC_PATHS.length})`}
          </h2>
          <ul className="grid grid-cols-2 gap-2 text-xs sm:text-sm">
            {STATIC_PUBLIC_PATHS.map((p) => (
              <li key={p}>
                <a
                  href={p}
                  onClick={(e) => handleNav(e, p)}
                  className="text-blue-700 dark:text-blue-400 hover:underline font-mono"
                >
                  {p}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isHi ? `श्रेणियाँ (${CATEGORIES.length})` : `Categories (${CATEGORIES.length})`}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
            {CATEGORIES.map((c) => {
              const count = published.filter((t) => t.category === c.id).length;
              return (
                <li key={c.id} className="flex items-center justify-between gap-2">
                  <a
                    href={`/category/${c.slug}`}
                    onClick={(e) => handleNav(e, `/category/${c.slug}`)}
                    className="text-blue-700 dark:text-blue-400 hover:underline truncate"
                  >
                    {dict.categories[c.id]}
                  </a>
                  <span className="font-mono text-xs text-slate-500">{count}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Paginated All Tool URLs */}
      <section className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isHi
              ? `प्रकाशित टूल URL (${filtered.length.toLocaleString('en-US')})`
              : `Published Tool URLs (${filtered.length.toLocaleString('en-US')})`}
          </h2>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={isHi ? 'साइटमैप लिंक खोजें...' : 'Filter sitemap links...'}
            aria-label={isHi ? 'साइटमैप लिंक खोजें' : 'Filter sitemap links'}
            className="w-full sm:w-72 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm"
          />
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {visible.map((t) => {
            const loc = getToolLocalizedMeta(t, locale);
            return (
              <li key={t.id}>
                <a
                  href={t.canonicalUrl}
                  onClick={(e) => handleNav(e, t.canonicalUrl)}
                  className="text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 hover:underline block truncate py-1"
                >
                  {loc.name}
                </a>
              </li>
            );
          })}
        </ul>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 border-t border-slate-300 dark:border-slate-700 text-xs">
            <span className="font-mono text-slate-500">
              {dict.pagination.pageOf} {safePage} / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{dict.pagination.previous}</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <span>{dict.pagination.next}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export const NotFoundPage: React.FC<StaticPageProps> = ({ locale, dict, navigate, allTools = [] }) => {
  const isHi = locale === 'hi';
  const count = (allTools.length > 0 ? allTools : TOOL_REGISTRY).filter((t) => t.status === 'published').length;

  useSeoHead({
    title: isHi ? `पृष्ठ नहीं मिला (404) | ${dict.siteName}` : `Page Not Found (404) | ${dict.siteName}`,
    description: isHi ? 'अनुरोधित टूल, स्टूडियो या पृष्ठ उपलब्ध नहीं है।' : 'The requested tool, media studio, or page could not be found.',
    canonicalPath: '/404',
    noIndex: true,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
      <div className="font-mono text-sm font-semibold text-sky-600 dark:text-sky-400">
        {isHi ? '404 — पृष्ठ नहीं मिला' : '404 — Page Not Found'}
      </div>
      <h1 className="font-display text-3xl font-bold text-slate-950 dark:text-white">
        {isHi ? 'यह टूल या स्टूडियो मार्ग मौजूद नहीं है।' : 'That tool or studio route does not exist.'}
      </h1>
      <p className="text-sm text-slate-700 dark:text-zinc-300">
        {isHi
          ? `सभी ${count.toLocaleString('en-US')} सक्रिय वीडियो, ऑडियो, इमेज स्टूडियो और कैलकुलेटर देखने के लिए ऊपर खोज बार का उपयोग करें या निर्देशिका पर वापस जाएँ।`
          : `Use the search bar above or return to the directory to browse all ${count.toLocaleString('en-US')} active Video, Audio, Image, and Calculator tools.`}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C95D5] hover:bg-[#38678B] text-white text-sm font-semibold inline-flex items-center"
        >
          {isHi ? 'होमपेज पर जाएँ' : 'Back to Home'}
        </a>
        <a
          href="/typing-master"
          onClick={(e) => {
            e.preventDefault();
            navigate('/typing-master');
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#4C95D5]/40 dark:border-zinc-700 text-[#38678B] dark:text-zinc-200 text-sm font-semibold inline-flex items-center hover:border-[#4C95D5]"
        >
          {isHi ? 'टाइपिंग मास्टर खोलें' : 'Open Typing Master'}
        </a>
        <a
          href="/calculators"
          onClick={(e) => {
            e.preventDefault();
            navigate('/calculators');
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#4C95D5]/40 dark:border-zinc-700 text-[#38678B] dark:text-zinc-200 text-sm font-semibold inline-flex items-center hover:border-[#4C95D5]"
        >
          {isHi ? 'सभी टूल देखें' : 'Browse All Tools'}
        </a>
      </div>
    </div>
  );
};
