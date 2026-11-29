export interface CurrencySpec {
  code: string;
  symbol: string;
  name: string;
  locale: string;
  decimals: number;
}

export const WORLD_CURRENCIES: CurrencySpec[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', decimals: 2 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', decimals: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE', decimals: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', decimals: 2 },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', decimals: 0 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU', decimals: 2 },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA', decimals: 2 },
  { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', locale: 'de-CH', decimals: 2 },
  { code: 'CNY', symbol: 'CN¥', name: 'Chinese Yuan', locale: 'zh-CN', decimals: 2 },
  { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', locale: 'ar-AE', decimals: 2 },
  { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', locale: 'ar-SA', decimals: 2 },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG', decimals: 2 },
  { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', locale: 'zh-HK', decimals: 2 },
  { code: 'KRW', symbol: '₩', name: 'South Korean Won', locale: 'ko-KR', decimals: 0 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', locale: 'pt-BR', decimals: 2 },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', locale: 'es-MX', decimals: 2 },
  { code: 'RUB', symbol: '₽', name: 'Russian Ruble', locale: 'ru-RU', decimals: 2 },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand', locale: 'en-ZA', decimals: 2 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', locale: 'tr-TR', decimals: 2 },
  { code: 'IDR', symbol: 'Rp ', name: 'Indonesian Rupiah', locale: 'id-ID', decimals: 0 },
  { code: 'MYR', symbol: 'RM ', name: 'Malaysian Ringgit', locale: 'ms-MY', decimals: 2 },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', locale: 'th-TH', decimals: 2 },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', locale: 'en-PH', decimals: 2 },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', locale: 'vi-VN', decimals: 0 },
  { code: 'PKR', symbol: 'Rs ', name: 'Pakistani Rupee', locale: 'en-PK', decimals: 2 },
  { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', locale: 'bn-BD', decimals: 2 },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', locale: 'en-NG', decimals: 2 },
  { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', locale: 'ar-EG', decimals: 2 },
  { code: 'PLN', symbol: 'zł ', name: 'Polish Zloty', locale: 'pl-PL', decimals: 2 },
  { code: 'SEK', symbol: 'SEK ', name: 'Swedish Krona', locale: 'sv-SE', decimals: 2 },
  { code: 'NOK', symbol: 'NOK ', name: 'Norwegian Krone', locale: 'nb-NO', decimals: 2 },
  { code: 'DKK', symbol: 'DKK ', name: 'Danish Krone', locale: 'da-DK', decimals: 2 },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', locale: 'en-NZ', decimals: 2 },
  { code: 'ILS', symbol: '₪', name: 'Israeli Shekel', locale: 'he-IL', decimals: 2 },
  { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar', locale: 'zh-TW', decimals: 0 },
  { code: 'KWD', symbol: 'KWD ', name: 'Kuwaiti Dinar', locale: 'ar-KW', decimals: 3 },
];

const CURRENCY_BY_CODE = new Map(WORLD_CURRENCIES.map((c) => [c.code, c]));

let activeCurrencyCode = 'USD';

export function setGlobalCurrencyCode(code: string): void {
  const upper = code.trim().toUpperCase();
  if (CURRENCY_BY_CODE.has(upper)) {
    activeCurrencyCode = upper;
  }
}

export function getGlobalCurrencyCode(): string {
  return activeCurrencyCode;
}

export function getCurrencySpec(codeOrSymbol?: string): CurrencySpec {
  if (!codeOrSymbol) return CURRENCY_BY_CODE.get(activeCurrencyCode) ?? WORLD_CURRENCIES[0];
  const byCode = CURRENCY_BY_CODE.get(codeOrSymbol.trim().toUpperCase());
  if (byCode) return byCode;
  const bySymbol = WORLD_CURRENCIES.find((c) => c.symbol.trim() === codeOrSymbol.trim());
  return bySymbol ?? CURRENCY_BY_CODE.get(activeCurrencyCode) ?? WORLD_CURRENCIES[0];
}

export function formatMoneyIntl(amount: number, codeOrSymbol?: string): string {
  if (!Number.isFinite(amount)) return '—';
  const spec = codeOrSymbol ? getCurrencySpec(codeOrSymbol) : getCurrencySpec(activeCurrencyCode);
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const localeWithLatn = spec.locale.includes('-u-') ? spec.locale : `${spec.locale}-u-nu-latn`;
  const formattedNum = abs.toLocaleString(localeWithLatn, {
    minimumFractionDigits: spec.decimals,
    maximumFractionDigits: spec.decimals,
  });
  return `${sign}${spec.symbol}${formattedNum}`;
}
