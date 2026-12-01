export interface CountryDialCode {
  iso: string;
  country: string;
  dial: string;
  exampleLength: string;
}

export const WHATSAPP_COUNTRY_CODES: CountryDialCode[] = [
  { iso: 'IN', country: 'India', dial: '91', exampleLength: '10 digits' },
  { iso: 'US', country: 'United States / Canada', dial: '1', exampleLength: '10 digits' },
  { iso: 'GB', country: 'United Kingdom', dial: '44', exampleLength: '10 digits' },
  { iso: 'AE', country: 'United Arab Emirates', dial: '971', exampleLength: '9 digits' },
  { iso: 'AU', country: 'Australia', dial: '61', exampleLength: '9 digits' },
  { iso: 'SG', country: 'Singapore', dial: '65', exampleLength: '8 digits' },
  { iso: 'SA', country: 'Saudi Arabia', dial: '966', exampleLength: '9 digits' },
  { iso: 'DE', country: 'Germany', dial: '49', exampleLength: '10–11 digits' },
  { iso: 'FR', country: 'France', dial: '33', exampleLength: '9 digits' },
  { iso: 'BR', country: 'Brazil', dial: '55', exampleLength: '11 digits' },
  { iso: 'ID', country: 'Indonesia', dial: '62', exampleLength: '9–12 digits' },
  { iso: 'PK', country: 'Pakistan', dial: '92', exampleLength: '10 digits' },
  { iso: 'BD', country: 'Bangladesh', dial: '880', exampleLength: '10 digits' },
  { iso: 'NP', country: 'Nepal', dial: '977', exampleLength: '10 digits' },
  { iso: 'LK', country: 'Sri Lanka', dial: '94', exampleLength: '9 digits' },
  { iso: 'MY', country: 'Malaysia', dial: '60', exampleLength: '9–10 digits' },
  { iso: 'PH', country: 'Philippines', dial: '63', exampleLength: '10 digits' },
  { iso: 'ZA', country: 'South Africa', dial: '27', exampleLength: '9 digits' },
  { iso: 'NG', country: 'Nigeria', dial: '234', exampleLength: '10 digits' },
  { iso: 'KE', country: 'Kenya', dial: '254', exampleLength: '9 digits' },
  { iso: 'MX', country: 'Mexico', dial: '52', exampleLength: '10 digits' },
  { iso: 'ES', country: 'Spain', dial: '34', exampleLength: '9 digits' },
  { iso: 'IT', country: 'Italy', dial: '39', exampleLength: '9–10 digits' },
  { iso: 'JP', country: 'Japan', dial: '81', exampleLength: '10 digits' },
];

export function normalizeWhatsappPhone(countryDial: string, rawPhone: string): {
  valid: boolean;
  e164Digits: string;
  formattedDisplay: string;
  error?: string;
} {
  const dial = countryDial.replace(/\D/g, '');
  let local = rawPhone.replace(/\D/g, '').replace(/^0+/, '');
  if (!local) {
    return { valid: false, e164Digits: '', formattedDisplay: '', error: 'Enter a phone number with digits.' };
  }
  if (dial && local.startsWith(dial) && local.length > 10) {
    local = local.slice(dial.length);
  }
  const combined = `${dial}${local}`;
  if (combined.length < 7 || combined.length > 15) {
    return {
      valid: false,
      e164Digits: combined,
      formattedDisplay: `+${combined}`,
      error: `International phone numbers must be 7 to 15 digits (currently ${combined.length}).`,
    };
  }
  return {
    valid: true,
    e164Digits: combined,
    formattedDisplay: dial ? `+${dial} ${local}` : `+${combined}`,
  };
}

export function buildWhatsappChatLink(e164Digits: string, prefilledMessage = ''): string {
  const cleanDigits = e164Digits.replace(/\D/g, '');
  if (!cleanDigits) return '';
  const msg = prefilledMessage.trim();
  if (!msg) return `https://wa.me/${cleanDigits}`;
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(msg)}`;
}

export type WhatsappTextStyle = 'bold' | 'italic' | 'strikethrough' | 'monospace' | 'bold-italic' | 'status-clean';

export function formatWhatsappMarkdown(text: string, style: WhatsappTextStyle): string {
  const clean = text.trim();
  if (!clean) return '';
  const lines = clean.split('\n').map((l) => l.trimEnd());
  switch (style) {
    case 'bold':
      return lines.map((l) => (l ? `*${l}*` : '')).join('\n');
    case 'italic':
      return lines.map((l) => (l ? `_${l}_` : '')).join('\n');
    case 'strikethrough':
      return lines.map((l) => (l ? `~${l}~` : '')).join('\n');
    case 'monospace':
      return `\`\`\`\n${clean}\n\`\`\``;
    case 'bold-italic':
      return lines.map((l) => (l ? `*_${l}_*` : '')).join('\n');
    case 'status-clean':
      return lines
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => `• ${l}`)
        .join('\n');
  }
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

function mapCharsByCodePoint(input: string, upperStart: number, lowerStart: number, digitStart?: number): string {
  let out = '';
  for (const ch of input) {
    const uIdx = UPPER.indexOf(ch);
    if (uIdx >= 0) {
      out += String.fromCodePoint(upperStart + uIdx);
      continue;
    }
    const lIdx = LOWER.indexOf(ch);
    if (lIdx >= 0) {
      out += String.fromCodePoint(lowerStart + lIdx);
      continue;
    }
    if (digitStart !== undefined) {
      const dIdx = DIGITS.indexOf(ch);
      if (dIdx >= 0) {
        out += String.fromCodePoint(digitStart + dIdx);
        continue;
      }
    }
    out += ch;
  }
  return out;
}

export function generateStylishTextVariants(input: string): { label: string; value: string }[] {
  const clean = input.trim() || 'World Calculator';
  return [
    { label: 'Bold Sans (Unicode)', value: mapCharsByCodePoint(clean, 0x1d5d4, 0x1d5ee, 0x1d7ec) },
    { label: 'Italic Sans (Unicode)', value: mapCharsByCodePoint(clean, 0x1d608, 0x1d622) },
    { label: 'Bold Italic Serif', value: mapCharsByCodePoint(clean, 0x1d468, 0x1d482) },
    { label: 'Monospace Typewriter', value: mapCharsByCodePoint(clean, 0x1d670, 0x1d68a, 0x1d7f6) },
    { label: 'Wide Fullwidth', value: clean.replace(/[!-~]/g, (c) => String.fromCodePoint(c.charCodeAt(0) + 0xfee0)) },
  ];
}

export function validateWhatsappGroupInviteUrl(rawUrl: string): {
  valid: boolean;
  inviteCode?: string;
  canonicalInviteUrl?: string;
  note: string;
} {
  const trimmed = rawUrl.trim();
  const match = trimmed.match(/^(?:https?:\/\/)?chat\.whatsapp\.com\/([A-Za-z0-9]{18,26})\/?(?:\?.*)?$/i);
  if (!match) {
    return {
      valid: false,
      note: 'Paste a real WhatsApp Group Invite URL starting with https://chat.whatsapp.com/ (22-character official invite code). Never use fake generated invite links.',
    };
  }
  const code = match[1];
  return {
    valid: true,
    inviteCode: code,
    canonicalInviteUrl: `https://chat.whatsapp.com/${code}`,
    note: 'Valid official chat.whatsapp.com invite link normalized cleanly.',
  };
}

export function buildWhatsappMessageTemplate(
  scenario: 'order' | 'appointment' | 'support' | 'invoice' | 'welcome',
  customerName: string,
  businessName: string,
  detail: string
): string {
  const cust = customerName.trim() || 'Customer';
  const biz = businessName.trim() || 'World Calculator Store';
  const det = detail.trim() || '#ORD-2026';

  switch (scenario) {
    case 'order':
      return `Hello *${cust}*,\nThank you for shopping with *${biz}*!\nYour order *${det}* is confirmed and will ship soon.\nReply here anytime for tracking help.`;
    case 'appointment':
      return `Hi *${cust}*,\nFriendly reminder from *${biz}* regarding your upcoming appointment: *${det}*.\nPlease reply *YES* to confirm or let us know if you need to reschedule.`;
    case 'support':
      return `Hello *${cust}*,\nThanks for reaching out to *${biz}* support regarding *${det}*.\nOur team is reviewing your request and will update you shortly.`;
    case 'invoice':
      return `Hi *${cust}*,\nHere is your billing reference from *${biz}*: *${det}*.\nPlease reply if you need a PDF receipt copy.`;
    case 'welcome':
      return `Welcome to *${biz}*, *${cust}*!\nSaved topic: _${det}_.\nSend *MENU* anytime to view quick options.`;
  }
}
