import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, Send, AlertTriangle, Lightbulb, Headphones } from 'lucide-react';
import { Locale } from '../core/types';
import { TranslationDictionary } from '../core/i18n/en';
import { buildLocalizedPath, buildPageJsonLd } from '../core/seo';
import { useSeoHead } from '../hooks/useSeoHead';

const TARGET_EMAIL = 'aakashsuryavanshi860@gmail.com';

interface ReportPageProps {
  locale: Locale;
  dict: TranslationDictionary;
  navigate: (path: string) => void;
}

interface ReportFormProps {
  type: 'contact' | 'problem' | 'suggest';
  locale: Locale;
  defaultCategory: string;
  categories: string[];
  heading: string;
  subtitle: string;
  submitLabel: string;
  prefillTool?: string;
  prefillUrl?: string;
}

interface ReportApiResponse {
  ok?: boolean;
  id?: string;
  persisted?: boolean;
  emailDelivered?: boolean;
  targetEmail?: string;
  note?: string;
  error?: string;
}

const ReportSubmissionForm: React.FC<ReportFormProps> = ({
  type,
  locale,
  defaultCategory,
  categories,
  heading,
  subtitle,
  submitLabel,
  prefillTool = '',
  prefillUrl = '',
}) => {
  const isHi = locale === 'hi';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState(defaultCategory);
  const [toolName, setToolName] = useState(prefillTool);
  const [pageUrl, setPageUrl] = useState(prefillUrl);
  const [description, setDescription] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ReportApiResponse | null>(null);

  useEffect(() => {
    if (prefillTool) setToolName(prefillTool);
    if (prefillUrl) setPageUrl(prefillUrl);
  }, [prefillTool, prefillUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanDesc = description.trim();
    if (cleanDesc.length < 10) {
      setError(
        isHi
          ? 'कृपया कम से कम 10 अक्षरों का विवरण लिखें।'
          : 'Please enter at least 10 characters describing your message or issue.'
      );
      return;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        isHi
          ? 'कृपया मान्य ईमेल पता दर्ज करें या इसे खाली छोड़ दें।'
          : 'Please enter a valid email address or leave the email field blank.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const resp = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          category,
          toolName: toolName.trim(),
          pageUrl: pageUrl.trim() || (typeof window !== 'undefined' ? window.location.pathname : '/'),
          name: name.trim() || 'Visitor',
          email: email.trim(),
          description: cleanDesc,
          website,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as ReportApiResponse;
      if (!resp.ok) {
        setError(
          data.error ||
            (isHi
              ? 'इस रनटाइम पर रिपोर्ट सबमिट नहीं हो सकी। नीचे दिए गए सीधे ईमेल लिंक का उपयोग करें।'
              : 'Could not submit report on this runtime. Use direct email below.')
        );
        return;
      }
      setResult(data);
    } catch {
      setResult({
        ok: true,
        persisted: false,
        emailDelivered: false,
        targetEmail: TARGET_EMAIL,
        note: isHi
          ? `स्टैटिक-एक्सपोर्ट रनटाइम मिला (बैकएंड API उपलब्ध नहीं)। अपना संदेश सीधे ${TARGET_EMAIL} पर भेजने के लिए नीचे दिए गए ईमेल बटन का उपयोग करें।`
          : `Static-export runtime detected (no backend API endpoint). Use the direct email link to send your submission to ${TARGET_EMAIL}.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoHref = `mailto:${TARGET_EMAIL}?subject=${encodeURIComponent(
    `[WORLD CALCULATOR ${type.toUpperCase()}] ${category}${toolName ? ` - ${toolName}` : ''}`
  )}&body=${encodeURIComponent(
    `Tool: ${toolName || 'N/A'}\nURL: ${pageUrl || '/'}\nFrom: ${name || 'Visitor'} (${email || 'no email provided'})\n\n${description}`
  )}`;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">{heading}</h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{subtitle}</p>
      </header>

      {result ? (
        <div
          role="status"
          className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-base">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>
              {isHi ? 'आपका संदेश सफलतापूर्वक दर्ज कर लिया गया है।' : 'Submission recorded cleanly.'}
            </span>
          </div>
          {result.id && (
            <div className="text-xs font-mono text-emerald-900 dark:text-emerald-200">
              {isHi ? 'संदर्भ संख्या:' : 'Reference ID:'} {result.id}
            </div>
          )}
          <p className="text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 leading-relaxed">
            {result.note}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={mailtoHref}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4C95D5] hover:bg-[#38678B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
            >
              <Mail className="w-4 h-4" />
              <span>{isHi ? `सीधा ईमेल: ${TARGET_EMAIL}` : `Email ${TARGET_EMAIL}`}</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setDescription('');
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-emerald-400 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-semibold"
            >
              {isHi ? 'नया संदेश भेजें' : 'Submit Another'}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {/* Honeypot field hidden from human users */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor={`hp-${type}`}>Website</label>
            <input
              id={`hp-${type}`}
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor={`rep-name-${type}`} className="block text-sm font-medium">
                {isHi ? 'आपका नाम' : 'Your Name'}
              </label>
              <input
                id={`rep-name-${type}`}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                placeholder={isHi ? 'आपका नाम' : 'Your name'}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor={`rep-email-${type}`} className="block text-sm font-medium">
                {isHi ? 'ईमेल (वैकल्पिक)' : 'Reply Email (optional)'}
              </label>
              <input
                id={`rep-email-${type}`}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor={`rep-cat-${type}`} className="block text-sm font-medium">
                {isHi ? 'विषय श्रेणी' : 'Topic / Issue Category'}
              </label>
              <select
                id={`rep-cat-${type}`}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor={`rep-tool-${type}`} className="block text-sm font-medium">
                {isHi ? 'संबंधित टूल / कैलकुलेटर' : 'Tool / Calculator Name (if applicable)'}
              </label>
              <input
                id={`rep-tool-${type}`}
                type="text"
                value={toolName}
                onChange={(e) => setToolName(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
                placeholder={isHi ? 'जैसे: EMI कैलकुलेटर' : 'e.g., Mortgage Calculator'}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor={`rep-url-${type}`} className="block text-sm font-medium">
              {isHi ? 'पेज URL (वैकल्पिक)' : 'Page URL (optional)'}
            </label>
            <input
              id={`rep-url-${type}`}
              type="text"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm font-mono"
              placeholder="/tools/mortgage-calculator"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor={`rep-desc-${type}`} className="block text-sm font-medium">
              {isHi ? 'विस्तृत विवरण *' : 'Detailed Message / Steps to Reproduce *'}
            </label>
            <textarea
              id={`rep-desc-${type}`}
              rows={5}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-950 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 text-sm"
              placeholder={
                isHi
                  ? 'सटीक इनपुट मान, अपेक्षित परिणाम या आवश्यक कैलकुलेटर विवरण लिखें...'
                  : 'Include exact input values, expected output, or desired calculator specifications...'
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4C95D5] hover:bg-[#38678B] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? (isHi ? 'भेजा जा रहा है...' : 'Submitting...') : submitLabel}</span>
            </button>
            <a
              href={`mailto:${TARGET_EMAIL}`}
              className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 inline-flex items-center gap-1.5"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isHi ? 'सीधा ईमेल सहायता:' : 'Direct support:'} {TARGET_EMAIL}</span>
            </a>
          </div>
        </form>
      )}
    </div>
  );
};

export const ContactPage: React.FC<ReportPageProps> = ({ locale, dict }) => {
  const isHi = locale === 'hi';
  const title = isHi ? `संपर्क करें | ${dict.siteName}` : `Contact ${dict.siteName} — Feedback & Support`;
  const description = isHi
    ? `प्रश्नों, सूत्र समीक्षा या सुझावों के लिए WORLD CALCULATOR सहायता (${TARGET_EMAIL}) से संपर्क करें।`
    : `Contact WORLD CALCULATOR support (${TARGET_EMAIL}) for questions, formula reviews, or general inquiries.`;
  const canonicalPath = buildLocalizedPath('/contact', locale);

  useSeoHead({
    title,
    description,
    canonicalPath,
    jsonLd: buildPageJsonLd({ title, description, canonicalPath, locale, pageType: 'ContactPage' }),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <ReportSubmissionForm
        type="contact"
        locale={locale}
        defaultCategory="General Inquiry"
        categories={['General Inquiry', 'Formula Verification Question', 'Hindi Translation Feedback', 'Partnership / Press']}
        heading={isHi ? 'संपर्क करें (Contact Us)' : 'Contact Us'}
        subtitle={
          isHi
            ? `प्रतिक्रिया, अनुवाद सुझाव या प्रश्न भेजें। सभी संदेश एडमिन इनबॉक्स में सहेजे जाते हैं और ${TARGET_EMAIL} पर सीधे ईमेल का विकल्प भी उपलब्ध है।`
            : `Send general inquiries, partnership notes, or translation feedback. Messages are stored in our Admin Inbox with direct email fallback to ${TARGET_EMAIL}.`
        }
        submitLabel={isHi ? 'संदेश भेजें' : 'Send Message'}
      />
    </div>
  );
};

export const ReportProblemPage: React.FC<ReportPageProps> = ({ locale, dict }) => {
  const isHi = locale === 'hi';
  const params =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const prefillTool = params.get('tool') || '';
  const prefillUrl = params.get('url') || '';

  const rpTitle = isHi ? `समस्या की रिपोर्ट करें | ${dict.siteName}` : `Report a Problem | ${dict.siteName}`;
  const rpDesc = isHi
    ? 'WORLD CALCULATOR पर गणना त्रुटियों, राउंडिंग अंतर, लेआउट समस्या या टूटे लिंक की रिपोर्ट करें।'
    : 'Report calculation bugs, rounding discrepancies, layout defects, or broken links on WORLD CALCULATOR.';
  const rpPath = buildLocalizedPath('/report-problem', locale);

  useSeoHead({
    title: rpTitle,
    description: rpDesc,
    canonicalPath: rpPath,
    jsonLd: buildPageJsonLd({ title: rpTitle, description: rpDesc, canonicalPath: rpPath, locale, pageType: 'WebPage' }),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
        <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
        <div>
          {isHi
            ? 'कोई गलत सूत्र, राउंडिंग त्रुटि या मोबाइल डिस्प्ले समस्या मिली? कृपया सटीक इनपुट मान शामिल करें ताकि हमारी टीम तुरंत सुधार कर सके।'
            : 'Found a wrong formula, edge-case rounding bug, or mobile display clipping? Include the exact input numbers so our engineering team can reproduce and patch the calculator immediately.'}
        </div>
      </div>

      <ReportSubmissionForm
        type="problem"
        locale={locale}
        defaultCategory="Calculation / Formula Discrepancy"
        categories={[
          'Calculation / Formula Discrepancy',
          'Input Validation Bug',
          'Mobile / Dark Mode UI Defect',
          'Broken Link or 404 Route',
          'Hindi Localization Issue',
        ]}
        heading={isHi ? 'समस्या की रिपोर्ट करें (Report a Problem)' : 'Report a Problem'}
        subtitle={
          isHi
            ? `रिपोर्ट सीधे WORLD CALCULATOR रखरखाव टीम (${TARGET_EMAIL}) की समीक्षा के लिए दर्ज की जाती हैं।`
            : `Reports are logged directly for review by the WORLD CALCULATOR maintainer (${TARGET_EMAIL}).`
        }
        submitLabel={isHi ? 'रिपोर्ट सबमिट करें' : 'Submit Problem Report'}
        prefillTool={prefillTool}
        prefillUrl={prefillUrl}
      />
    </div>
  );
};

export const SuggestToolPage: React.FC<ReportPageProps> = ({ locale, dict }) => {
  const isHi = locale === 'hi';
  const sgTitle = isHi ? `नया टूल सुझाएँ | ${dict.siteName}` : `Suggest a Calculator or Utility | ${dict.siteName}`;
  const sgDesc = isHi
    ? 'WORLD CALCULATOR के लिए एक नया वित्तीय, वैज्ञानिक, इंजीनियरिंग, स्वास्थ्य या डेवलपर कैलकुलेटर सुझाएँ।'
    : 'Request a new financial, scientific, engineering, health, or developer calculator for WORLD CALCULATOR.';
  const sgPath = buildLocalizedPath('/suggest-tool', locale);

  useSeoHead({
    title: sgTitle,
    description: sgDesc,
    canonicalPath: sgPath,
    jsonLd: buildPageJsonLd({ title: sgTitle, description: sgDesc, canonicalPath: sgPath, locale, pageType: 'WebPage' }),
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 flex items-start gap-3 text-xs sm:text-sm text-blue-900 dark:text-blue-200">
        <Lightbulb className="w-5 h-5 shrink-0 text-blue-600 mt-0.5" />
        <div>
          {isHi
            ? 'क्या आपको कोई विशेष इंजीनियरिंग समीकरण, कर गणना या डेवलपर कन्वर्टर चाहिए? कृपया आवश्यक इनपुट और सूत्र साझा करें।'
            : 'Need a specialized engineering equation, regional tax bracket calculator, or developer converter? Share the inputs and formula you need.'}
        </div>
      </div>

      <ReportSubmissionForm
        type="suggest"
        locale={locale}
        defaultCategory="Finance & Tax"
        categories={[
          'Mathematics & Geometry',
          'Finance & Tax',
          'Engineering & Physics',
          'Chemistry & Lab',
          'Health & Clinical',
          'Construction & DIY',
          'Developer & Web SEO',
          'Unit Conversion',
          'Everyday & Cooking',
        ]}
        heading={isHi ? 'नया टूल सुझाएँ (Suggest a Tool)' : 'Suggest a New Calculator or Tool'}
        subtitle={
          isHi
            ? 'हमें बताएँ कि कौन-सा सूत्र, इनपुट और आउटपुट आपके काम को तेज़ बनाएगा।'
            : 'Tell us what formula, inputs, and outputs would make your workflow faster.'
        }
        submitLabel={isHi ? 'सुझाव भेजें' : 'Submit Tool Suggestion'}
      />
    </div>
  );
};

export const CustomerCarePage: React.FC<ReportPageProps> = ({ locale, dict, navigate }) => {
  const isHi = locale === 'hi';
  const ccTitle = isHi ? `ग्राहक सहायता केंद्र | ${dict.siteName}` : `Customer Care & Support Desk | ${dict.siteName}`;
  const ccDesc = isHi
    ? `WORLD CALCULATOR सहायता माध्यम, समस्या निवारण और ${TARGET_EMAIL} पर सीधी मदद।`
    : `WORLD CALCULATOR support channels, troubleshooting steps, and direct assistance via ${TARGET_EMAIL}.`;
  const ccPath = buildLocalizedPath('/customer-care', locale);

  useSeoHead({
    title: ccTitle,
    description: ccDesc,
    canonicalPath: ccPath,
    jsonLd: buildPageJsonLd({ title: ccTitle, description: ccDesc, canonicalPath: ccPath, locale, pageType: 'WebPage' }),
  });

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
          {isHi ? 'ग्राहक सहायता केंद्र (Customer Care)' : 'Customer Care & User Support'}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          {isHi
            ? 'गणना संबंधी प्रश्नों, ब्राउज़र समस्या निवारण, सुगम्यता प्रतिक्रिया और नए टूल अनुरोधों के लिए त्वरित सहायता।'
            : 'Fast assistance for calculation questions, browser troubleshooting, accessibility feedback, and tool requests.'}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
          <Headphones className="w-6 h-6 text-blue-700 dark:text-blue-400" />
          <h2 className="font-display text-base font-bold">{isHi ? 'सीधा ईमेल समर्थन' : 'Direct Email Support'}</h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {isHi
              ? 'गणना समीक्षा या सुगम्यता सहायता के लिए हमारे सहायता मेलबॉक्स पर कभी भी संपर्क करें।'
              : 'Reach our support mailbox anytime for priority calculation reviews or accessibility assistance.'}
          </p>
          <a
            href={`mailto:${TARGET_EMAIL}`}
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline break-all block"
          >
            {TARGET_EMAIL}
          </a>
        </div>

        <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
          <AlertTriangle className="w-6 h-6 text-amber-600" />
          <h2 className="font-display text-base font-bold">{isHi ? 'त्रुटि रिपोर्ट करें' : 'Report a Bug'}</h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {isHi
              ? 'कोई राउंडिंग अंतर या लेआउट त्रुटि दिखी? इनपुट मानों के साथ सीधे रिपोर्ट दर्ज करें।'
              : 'Spotted a rounding difference or broken layout? Log it directly with input values.'}
          </p>
          <a
            href="/report-problem"
            onClick={(e) => handleNav(e, '/report-problem')}
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-block"
          >
            {isHi ? 'समस्या रिपोर्ट फ़ॉर्म खोलें →' : 'Open Problem Report Form →'}
          </a>
        </div>

        <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-3">
          <Lightbulb className="w-6 h-6 text-emerald-600" />
          <h2 className="font-display text-base font-bold">{isHi ? 'नया कैलकुलेटर माँगें' : 'Request a Calculator'}</h2>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {isHi
              ? 'हमें बताएँ कि आप आगे कौन-सा सूत्र या विषय टूल जुड़वाना चाहते हैं।'
              : 'Tell us what discipline or industry formula you want added next.'}
          </p>
          <a
            href="/suggest-tool"
            onClick={(e) => handleNav(e, '/suggest-tool')}
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-block"
          >
            {isHi ? 'टूल सुझाएँ →' : 'Suggest a Tool →'}
          </a>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isHi ? 'त्वरित ब्राउज़र समस्या निवारण' : 'Quick Browser Troubleshooting'}
        </h2>
        <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm">
          {isHi ? (
            <>
              <li><strong>परिणाम अपडेट नहीं हुआ?</strong> जाँचें कि किसी इनपुट के नीचे लाल त्रुटि संदेश न हो और "गणना करें" बटन दबाएँ।</li>
              <li><strong>त्रिकोणमिति मान अलग लग रहे हैं?</strong> होमपेज या वैज्ञानिक कैलकुलेटर पैनल में DEG / RAD टॉगल जाँचें।</li>
              <li><strong>इमेज कंप्रेसर या फ़ाइल हैशर काम नहीं कर रहा?</strong> दोनों बिना अपलोड के HTML5 Canvas और Web Crypto (<code className="font-mono">crypto.subtle</code>) से ब्राउज़र में ही चलते हैं।</li>
            </>
          ) : (
            <>
              <li><strong>Result did not update?</strong> Verify no red validation message appears beneath any input field and click Calculate.</li>
              <li><strong>Trigonometry looks off?</strong> Check the DEG / RAD toggle in the homepage or scientific calculator panel.</li>
              <li><strong>Image Compressor or File Hasher idle?</strong> Both process files locally via HTML5 Canvas and Web Crypto without uploading; verify your browser supports modern Canvas and <code className="font-mono">crypto.subtle</code>.</li>
            </>
          )}
        </ul>
      </section>
    </div>
  );
};
