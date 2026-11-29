import { describe, it, expect } from 'vitest';
import { CATEGORIES, applyAdminOverrides, createCustomExpressionTool, getAllTools, getToolById } from '../src/core/registry';
import { SUPPORTED_LANGUAGES, getLanguageInfo } from '../src/core/i18n';
import {
  SlidingRateLimiter,
  hashPasscodeScrypt,
  sanitizeField,
  signAdminToken,
  verifyAdminToken,
  verifyEnvPasscode,
  verifyPasscodeScrypt,
} from '../src/core/serverSecurity';

describe('Phase 2 Platform Capabilities, Categories & Security', () => {
  it('populates all 16 categories with published calculators', () => {
    const tools = getAllTools();
    for (const cat of CATEGORIES) {
      const catTools = tools.filter((t) => t.category === cat.id && t.status === 'published');
      expect(catTools.length, `Category ${cat.id} should contain published tools`).toBeGreaterThan(0);
    }
  });

  it('computes Phase 2 specialized calculators accurately', () => {
    const mortgage = getToolById('mortgage-calculator')!;
    const mRes = mortgage.calculate({
      currency: '$',
      homePrice: 500000,
      downPaymentPct: 20,
      annualRate: 6.5,
      termYears: 30,
      annualTax: 4800,
      annualInsurance: 1500,
    });
    expect(mRes.layoutCategory).toBe('financial');
    expect(mRes.scheduleTable?.rows.length).toBeGreaterThan(0);

    const wcag = getToolById('wcag-contrast-checker')!;
    const wRes = wcag.calculate({ fg: '#0f172a', bg: '#ffffff' });
    expect(wRes.primary.value).toContain(': 1');
    expect(wRes.colorPayload?.hex).toBe('#0F172A');

    const imgTool = getToolById('client-image-compressor')!;
    const imgRes = imgTool.calculate({ width: 1920, height: 1080, quality: 80 });
    expect(imgRes.interactiveWidget).toBe('image-processor');

    const hashTool = getToolById('client-file-hash-inspector')!;
    const hRes = hashTool.calculate({ sizeMb: 500, speedMbps: 50 });
    expect(hRes.interactiveWidget).toBe('file-hasher');
  });

  it('builds safe custom expression tools without eval() and applies admin overrides cleanly', () => {
    const custom = createCustomExpressionTool({
      id: 'custom-margin-test',
      name: 'Custom Margin Test',
      category: 'finance',
      subcategory: 'Custom',
      shortDescription: 'Computes margin percentage.',
      expression: '((x - y) / x) * 100',
      varALabel: 'Revenue (x)',
      varBLabel: 'Cost (y)',
      defaultA: 200,
      defaultB: 150,
    });
    const out = custom.calculate({ x: 200, y: 150 });
    expect(out.primary.value).toBe('25');

    const overridden = applyAdminOverrides(
      getAllTools(),
      { 'emi-calculator': { id: 'emi-calculator', name: 'EMI Loan Planner (Edited)', updatedAt: '2026-11-25' } },
      [
        {
          id: 'custom-margin-test',
          name: 'Custom Margin Test',
          category: 'finance',
          subcategory: 'Custom',
          shortDescription: 'Computes margin percentage.',
          expression: '((x - y) / x) * 100',
        },
      ]
    );
    expect(overridden.find((t) => t.id === 'emi-calculator')?.name).toBe('EMI Loan Planner (Edited)');
    expect(overridden.some((t) => t.id === 'custom-margin-test')).toBe(true);
  });

  it('provides RTL-ready language registry metadata alongside active LTR locales', () => {
    expect(getLanguageInfo('en').dir).toBe('ltr');
    expect(getLanguageInfo('hi').dir).toBe('ltr');
    const ar = SUPPORTED_LANGUAGES.find((l) => l.code === 'ar');
    expect(ar?.dir).toBe('rtl');
    expect(ar?.enabled).toBe(true);
    expect(ar?.status).toBe('partially-translated');
  });

  it('verifies scrypt hashing, HMAC bearer tokens, input sanitization, and rate limiting', () => {
    const hash = hashPasscodeScrypt('SuperSecret123!');
    expect(verifyPasscodeScrypt('SuperSecret123!', hash)).toBe(true);
    expect(verifyPasscodeScrypt('WrongPass!', hash)).toBe(false);
    expect(verifyEnvPasscode('alpha1234', 'alpha1234')).toBe(true);
    expect(verifyEnvPasscode('alpha1234', 'alpha1235')).toBe(false);

    const secret = 'unit-test-hmac-secret-32-chars-min';
    const token = signAdminToken(secret, 60);
    expect(verifyAdminToken(token, secret)?.role).toBe('owner');
    expect(verifyAdminToken(token + 'x', secret)).toBeNull();

    expect(sanitizeField('  hello\x00\x07world  ', 100)).toBe('helloworld');

    const limiter = new SlidingRateLimiter(2, 60_000);
    expect(limiter.consume('1.2.3.4', 1000).allowed).toBe(true);
    expect(limiter.consume('1.2.3.4', 2000).allowed).toBe(true);
    expect(limiter.consume('1.2.3.4', 3000).allowed).toBe(false);
  });
});
