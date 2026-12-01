import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';
import {
  buildWhatsappChatLink,
  buildWhatsappMessageTemplate,
  formatWhatsappMarkdown,
  generateStylishTextVariants,
  normalizeWhatsappPhone,
  validateWhatsappGroupInviteUrl,
} from './whatsappHelpers';

interface WhatsappToolSpec {
  id: string;
  name: string;
  hiName: string;
  shortDescription: string;
  hiShort: string;
  keywords: string[];
}

const WHATSAPP_SPECS: WhatsappToolSpec[] = [
  { id: 'whatsapp-link-generator', name: 'WhatsApp Link Generator', hiName: 'WhatsApp लिंक जनरेटर', shortDescription: 'Create clean official wa.me click-to-chat links for any international number.', hiShort: 'किसी भी अंतर्राष्ट्रीय नंबर के लिए आधिकारिक wa.me लिंक बनाएँ।', keywords: ['whatsapp link generator', 'wa.me link maker'] },
  { id: 'whatsapp-click-to-chat-generator', name: 'WhatsApp Click-to-Chat Builder', hiName: 'WhatsApp क्लिक-टू-चैट बिल्डर', shortDescription: 'Build instant click-to-chat URLs and test links without saving phone contacts.', hiShort: 'फ़ोन नंबर सेव किए बिना सीधे चैट शुरू करने का लिंक बनाएँ।', keywords: ['whatsapp click to chat', 'chat without saving number'] },
  { id: 'whatsapp-pre-filled-message-builder', name: 'WhatsApp Pre-Filled Message Link', hiName: 'WhatsApp प्री-फ़िल्ड संदेश लिंक', shortDescription: 'URL-encode custom greeting or inquiry text directly inside a wa.me link.', hiShort: 'पूर्व-लिखित संदेश के साथ URL-एन्कोडेड WhatsApp चैट लिंक बनाएँ।', keywords: ['whatsapp message link', 'prefilled whatsapp url'] },
  { id: 'whatsapp-business-link-generator', name: 'WhatsApp Business Link Maker', hiName: 'WhatsApp बिज़नेस लिंक निर्माता', shortDescription: 'Generate customer support, catalog, and booking wa.me links with HTML embed snippet.', hiShort: 'बिज़नेस सहायता और ऑर्डर बुकिंग के लिए WhatsApp लिंक व HTML बटन बनाएँ।', keywords: ['whatsapp business link', 'customer support link'] },
  { id: 'whatsapp-qr-code-generator', name: 'WhatsApp QR Code Generator', hiName: 'WhatsApp QR कोड जनरेटर', shortDescription: 'Generate scannable PNG and SVG QR codes linked straight to your WhatsApp chat.', hiShort: 'अपनी WhatsApp चैट के लिए स्कैन करने योग्य PNG और SVG QR कोड बनाएँ।', keywords: ['whatsapp qr code', 'wa.me qr generator'] },
  { id: 'whatsapp-number-formatter', name: 'WhatsApp E.164 Number Formatter', hiName: 'WhatsApp फ़ोन नंबर फ़ॉर्मेटर', shortDescription: 'Clean dashes, spaces, and leading zeroes into strict E.164 international format.', hiShort: 'अंतर्राष्ट्रीय WhatsApp नंबर को सटीक E.164 प्रारूप में साफ़ करें।', keywords: ['whatsapp number formatter', 'e164 phone format'] },
  { id: 'whatsapp-country-code-helper', name: 'WhatsApp Country Code Helper', hiName: 'WhatsApp देश कोड सहायक', shortDescription: 'Look up international calling codes (+91, +1, +44, +971) and validate digit counts.', hiShort: 'प्रमुख देशों के अंतर्राष्ट्रीय डायलिंग कोड और अंक सीमा जांचें।', keywords: ['country code helper', 'whatsapp dialing code'] },
  { id: 'whatsapp-group-invite-formatter', name: 'WhatsApp Group Invite Checker', hiName: 'WhatsApp ग्रुप आमंत्रण लिंक जाँचकर्ता', shortDescription: 'Validate and normalize real chat.whatsapp.com group invite URLs without faking links.', hiShort: 'असली chat.whatsapp.com ग्रुप आमंत्रण लिंक की संरचना जाँचें।', keywords: ['whatsapp group invite link', 'validate group link'] },
  { id: 'whatsapp-status-text-formatter', name: 'WhatsApp Status Text Formatter', hiName: 'WhatsApp स्टेटस टेक्स्ट फ़ॉर्मेटर', shortDescription: 'Format multi-line WhatsApp Status updates with clean bullets and crisp line breaks.', hiShort: 'WhatsApp स्टेटस के लिए स्वच्छ बुलेट और लाइन-ब्रेक फ़ॉर्मेटिंग बनाएँ।', keywords: ['whatsapp status text', 'status formatter'] },
  { id: 'whatsapp-bold-text-generator', name: 'WhatsApp Bold Text Generator', hiName: 'WhatsApp बोल्ड टेक्स्ट जनरेटर', shortDescription: 'Wrap words cleanly with WhatsApp *bold* markdown syntax.', hiShort: 'अपने संदेशों को WhatsApp *बोल्ड* फ़ॉर्मेटिंग में बदलें।', keywords: ['whatsapp bold text', 'bold font whatsapp'] },
  { id: 'whatsapp-italic-text-generator', name: 'WhatsApp Italic Text Generator', hiName: 'WhatsApp इटैलिक टेक्स्ट जनरेटर', shortDescription: 'Format phrases in WhatsApp _italic_ emphasis syntax ready to paste.', hiShort: 'टेक्स्ट को WhatsApp _इटैलिक_ शैली में बदलें।', keywords: ['whatsapp italic text', 'italic formatting'] },
  { id: 'whatsapp-strikethrough-text-generator', name: 'WhatsApp Strikethrough Text Maker', hiName: 'WhatsApp स्ट्राइकथ्रू टेक्स्ट निर्माता', shortDescription: 'Apply ~strikethrough~ tilde syntax for price drops and completed checklists.', hiShort: 'छूट या पूर्ण कार्यों के लिए ~स्ट्राइकथ्रू~ टेक्स्ट बनाएँ।', keywords: ['whatsapp strikethrough', 'cross out text whatsapp'] },
  { id: 'whatsapp-stylish-text-generator', name: 'WhatsApp Stylish Font Generator', hiName: 'WhatsApp स्टाइलिश फ़ॉन्ट जनरेटर', shortDescription: 'Convert plain text into copyable Unicode bold sans, script, and monospace styles.', hiShort: 'सामान्य टेक्स्ट को कॉपी करने योग्य स्टाइलिश यूनिकोड फ़ॉन्ट में बदलें।', keywords: ['whatsapp stylish text', 'unicode fonts whatsapp'] },
  { id: 'whatsapp-message-template-generator', name: 'WhatsApp Business Template Builder', hiName: 'WhatsApp संदेश टेम्पलेट बिल्डर', shortDescription: 'Compose ready order confirmation, appointment, and support reply templates.', hiShort: 'ऑर्डर कन्फर्मेशन, अपॉइंटमेंट और सहायता के लिए संदेश टेम्पलेट बनाएँ।', keywords: ['whatsapp message template', 'business reply template'] },
];

export function buildWhatsappTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, { name: string; shortDescription: string }>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  for (const spec of WHATSAPP_SPECS) {
    hiEntries[spec.id] = { name: spec.hiName, shortDescription: spec.hiShort };
    const tool = buildTool({
      id: spec.id,
      name: spec.name,
      category: 'whatsapp-tools',
      subcategory: 'WhatsApp Utilities',
      resultLayout: 'developer-utilities',
      shortDescription: spec.shortDescription,
      fullDescription: `${spec.name} runs 100% locally in your browser using official wa.me links, E.164 rules, and WhatsApp markdown formatting.`,
      purpose: spec.shortDescription,
      whatIsItUsedFor: 'Creating scannable WhatsApp chat links, clean formatted messages, and QR posters for businesses and creators.',
      whyIsItUseful: 'Avoids mistyped country codes, broken URL encoding, or sketchy third-party link shorteners.',
      whoShouldUseIt: 'Small businesses, online sellers, support teams, freelancers, and everyday WhatsApp users.',
      howItWorks: 'Normalizes digits to E.164, applies encodeURIComponent() for messages, and generates local SVG/PNG QR codes or formatted copy.',
      howToUseIt: 'Adjust country code, phone number, or text below and click Calculate, or use the live WhatsApp Studio widget.',
      formula: 'https://wa.me/<CountryCode><LocalDigits>?text=<URL_Encoded_Message>',
      calculationExplanation: 'Follows official WhatsApp wa.me universal link specification.',
      resultInterpretation: 'Copy the generated link/text or scan the rendered QR code directly.',
      inputs: [
        { name: 'countryCode', label: 'Country Dial Code', type: 'text', defaultValue: '91', required: true },
        { name: 'phone', label: 'Phone Number', type: 'text', defaultValue: '9876543210', required: true },
        { name: 'messageText', label: 'Message / Text Input', type: 'textarea', defaultValue: 'Hello! I would like more details.', required: true },
        { name: 'extraUrl', label: 'Optional Group Invite URL', type: 'text', defaultValue: 'https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv' },
      ],
      outputDefinitions: [{ name: 'WhatsApp Utility Output', description: 'Validated link, QR payload, or styled message.' }],
      validate: (inp) => {
        const norm = normalizeWhatsappPhone(String(inp.countryCode || '91'), String(inp.phone || ''));
        if (!norm.valid) return { valid: false, errors: { phone: norm.error || 'Enter a valid phone number.' } };
        return { valid: true, errors: {} };
      },
      calculate: (inp) => {
        const dial = String(inp.countryCode || '91');
        const phone = String(inp.phone || '9876543210');
        const msg = String(inp.messageText || '');
        const norm = normalizeWhatsappPhone(dial, phone);
        const waLink = buildWhatsappChatLink(norm.e164Digits, spec.id === 'whatsapp-link-generator' ? '' : msg);

        let primaryVal = waLink;
        let formattedOut = waLink;

        if (spec.id === 'whatsapp-bold-text-generator') {
          formattedOut = formatWhatsappMarkdown(msg, 'bold');
          primaryVal = formattedOut;
        } else if (spec.id === 'whatsapp-italic-text-generator') {
          formattedOut = formatWhatsappMarkdown(msg, 'italic');
          primaryVal = formattedOut;
        } else if (spec.id === 'whatsapp-strikethrough-text-generator') {
          formattedOut = formatWhatsappMarkdown(msg, 'strikethrough');
          primaryVal = formattedOut;
        } else if (spec.id === 'whatsapp-status-text-formatter') {
          formattedOut = formatWhatsappMarkdown(msg, 'status-clean');
          primaryVal = `${formattedOut.split('\n').length} formatted status line(s)`;
        } else if (spec.id === 'whatsapp-stylish-text-generator') {
          const variants = generateStylishTextVariants(msg);
          primaryVal = variants[0].value;
          formattedOut = variants.map((v) => `${v.label}: ${v.value}`).join('\n');
        } else if (spec.id === 'whatsapp-group-invite-formatter') {
          const chk = validateWhatsappGroupInviteUrl(String(inp.extraUrl || ''));
          primaryVal = chk.valid ? chk.canonicalInviteUrl! : 'Invalid Invite Link Syntax';
          formattedOut = `${chk.canonicalInviteUrl || 'Not valid'}\n${chk.note}`;
        } else if (spec.id === 'whatsapp-message-template-generator') {
          formattedOut = buildWhatsappMessageTemplate('order', 'Customer', 'World Calculator Store', msg.slice(0, 40));
          primaryVal = 'Order & Business Templates Ready';
        } else if (spec.id === 'whatsapp-number-formatter' || spec.id === 'whatsapp-country-code-helper') {
          primaryVal = norm.formattedDisplay;
          formattedOut = `E.164 Digits: ${norm.e164Digits}\nDisplay: ${norm.formattedDisplay}\nChat Link: ${waLink}`;
        }

        return {
          layoutCategory: 'developer-utilities',
          primary: {
            label: spec.name,
            value: primaryVal,
            subtitle: `E.164: +${norm.e164Digits}`,
          },
          secondaryMetrics: [
            { label: 'Formatted Number', value: norm.formattedDisplay },
            { label: 'E.164 Digits', value: norm.e164Digits },
            { label: 'Link Length', value: `${waLink.length} chars` },
          ],
          formula: 'wa.me/<E164Digits>?text=<EncodedText>',
          substitutedFormula: `dial=+${dial.replace(/\D/g, '')}, digits=${norm.e164Digits}`,
          steps: [{ step: 1, title: `Run ${spec.name}`, expression: norm.e164Digits, result: primaryVal }],
          intermediateValues: [{ label: 'Privacy', value: 'Never stores or sends contacts' }],
          interpretation: 'Copy output or test/scan your official wa.me link inside the interactive WhatsApp Studio below.',
          roundingNote: 'Strict E.164 (7–15 digits) phone syntax check.',
          assumptions: ['Phone numbers must be registered on WhatsApp to open a chat thread.'],
          limitations: ['Group invite links cannot be generated externally; only real chat.whatsapp.com invite links are validated.'],
          qrPayload: { text: waLink, errorCorrection: 'M', size: 220 },
          developerPayload: {
            formattedOutput: formattedOut,
            isValid: true,
            stats: [{ label: 'E.164', value: norm.e164Digits }],
          },
          interactiveWidget: 'whatsapp-studio',
          interactivePreset: spec.id,
        };
      },
      exampleInputs: [
        {
          title: 'India (+91) Support Link',
          inputs: { countryCode: '91', phone: '9876543210', messageText: 'Hello! I would like more details.', extraUrl: 'https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv' },
          explanation: 'Formats +91 9876543210 into an official wa.me link and QR.',
        },
        {
          title: 'US (+1) Business Inquiry',
          inputs: { countryCode: '1', phone: '4155550199', messageText: 'Hi, checking appointment availability.', extraUrl: 'https://chat.whatsapp.com/AbCdEfGhIjKlMnOpQrStUv' },
          explanation: 'Formats US +1 number cleanly without parentheses or dashes.',
        },
      ],
      benefits: ['Official wa.me links with zero third-party redirects', 'Instant PNG/SVG QR download', 'Full text styling + Unicode fonts'],
      applications: ['E-commerce checkout links', 'Freelance contact buttons', 'Print QR flyers'],
      limitations: ['Does not check if a private user has an active WhatsApp account.'],
      accuracyNotes: ['Uses standard encodeURIComponent() UTF-8 URL encoding.'],
      commonMistakes: ['Including a leading 0 or "+" sign inside wa.me URLs (both should be stripped).'],
      faqs: [{ question: 'Are WhatsApp links free forever?', answer: 'Yes. Official https://wa.me/ links are open WhatsApp universal links with zero subscription fees or expiry.' }],
      relatedTools: ['qr-code-generator', 'whatsapp-qr-code-generator', 'whatsapp-link-generator'].filter((r) => r !== spec.id),
      keywords: spec.keywords,
    });
    tool.toolKind = 'utility';
    tools.push(tool);
  }

  return { tools, hiEntries };
}
