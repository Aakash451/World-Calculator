import { describe, it, expect } from 'vitest';
import { calculateEmiCalc, calculateCompoundInterest, calculateGstCalc, calculateDiscountCalc } from '../src/core/calculators/financeCalculators';
import { calculateAgeCalc, calculateDateDiff, calculateDateAddSub } from '../src/core/calculators/dateTimeCalculators';
import { calculateBmiCalc } from '../src/core/calculators/healthCalculators';
import { calculateLengthConverter, calculateTemperatureConverter, calculateAreaCalc, calculateVolumeCalc } from '../src/core/calculators/conversionCalculators';
import { calculateFractionCalc, calculatePercentageCalc, calculateRatioCalc } from '../src/core/calculators/mathCalculators';
import { calculateAverageCalc, calculateJsonFormatter, calculatePasswordGenerator, calculateTextCaseConverter, calculateWordCounter } from '../src/core/calculators/statsTextDevCalculators';

describe('Financial Logic', () => {
  it('computes accurate EMI and amortization schedule', () => {
    const res = calculateEmiCalc({ currency: '₹', principal: 500000, annualRate: 8.5, tenureMonths: 60 });
    expect(res.primary.value).toBe('₹10,258.27');
    expect(res.scheduleTable?.rows.length).toBe(24);
  });

  it('computes compound interest maturity and year-wise schedule', () => {
    const res = calculateCompoundInterest({ currency: '$', principal: 10000, annualRate: 8, years: 10, compoundingFrequency: '12' });
    expect(res.primary.value).toBe('$22,196.40');
    expect(res.scheduleTable?.rows.length).toBe(10);
  });

  it('handles forward and reverse GST accurately', () => {
    const excl = calculateGstCalc({ currency: '₹', mode: 'exclusive', amount: 10000, gstRate: 18 });
    expect(excl.primary.value).toBe('₹11,800.00');

    const incl = calculateGstCalc({ currency: '₹', mode: 'inclusive', amount: 11800, gstRate: 18 });
    expect(incl.primary.value).toBe('₹10,000.00');
  });

  it('computes stacked retail discounts correctly', () => {
    const res = calculateDiscountCalc({ currency: '$', originalPrice: 200, discountPercent: 25, extraDiscountPercent: 10, taxPercent: 0 });
    expect(res.primary.value).toBe('$135.00');
  });
});

describe('Exact Calendar Date & Time Logic', () => {
  it('calculates exact calendar age with Feb 29 leap-year handling', () => {
    const res = calculateAgeCalc({ birthDate: '1996-02-29', targetDate: '2026-11-25' });
    expect(res.primary.value).toBe('30y 8m 27d');
    const totalDays = res.secondaryMetrics.find((m) => m.label === 'Total Days')?.value;
    expect(totalDays).toBe('11,227');
    const weekday = res.secondaryMetrics.find((m) => m.label === 'Birth Weekday')?.value;
    expect(weekday).toBe('Thursday');
    const leap = res.secondaryMetrics.find((m) => m.label === 'Leap-Year Handling')?.value;
    expect(leap).toContain('Feb 29');
  });

  it('computes date difference and weekdays', () => {
    const res = calculateDateDiff({ startDate: '2026-11-02', endDate: '2026-11-08', includeEndDay: true });
    expect(res.primary.value).toBe('7 days');
  });

  it('clamps month-end overflow cleanly when adding months', () => {
    const res = calculateDateAddSub({ baseDate: '2026-01-31', operation: 'add', years: 0, months: 1, weeks: 0, days: 0 });
    expect(res.primary.value).toBe('2026-02-28');
  });
});

describe('Health, Conversions, Math & Utilities', () => {
  it('calculates metric and imperial BMI', () => {
    const res = calculateBmiCalc({ unitSystem: 'metric', weightKg: 70, heightCm: 175 });
    expect(res.primary.value).toBe('22.9');
    expect(res.disclaimer).toBeTruthy();
  });

  it('converts lengths and temperatures accurately', () => {
    expect(calculateLengthConverter({ value: 6, fromUnit: 'ft', toUnit: 'cm' }).primary.value).toBe('182.88');
    expect(calculateTemperatureConverter({ value: 100, fromUnit: 'C', toUnit: 'F' }).primary.value).toBe('212 °F');
    expect(calculateTemperatureConverter({ value: -40, fromUnit: 'C', toUnit: 'F' }).primary.value).toBe('-40 °F');
  });

  it('computes geometry area and volume', () => {
    expect(calculateAreaCalc({ shape: 'rectangle', dimA: 12, dimB: 8, unit: 'm' }).primary.value).toBe('96 m²');
    expect(calculateVolumeCalc({ shape: 'box', dimA: 2, dimB: 1.5, dimC: 1, unit: 'ft' }).primary.value).toBe('3 ft³');
  });

  it('computes fractions, ratios, percentages, and statistics', () => {
    expect(calculateFractionCalc({ num1: 3, den1: 4, operation: 'add', num2: 5, den2: 6 }).primary.value).toBe('19/12');
    expect(calculateRatioCalc({ mode: 'simplify', a: 1920, b: 1080 }).primary.value).toBe('16 : 9');
    expect(calculatePercentageCalc({ mode: 'percentChange', valueA: 400, valueB: 500 }).primary.value).toBe('25%');
    expect(calculateAverageCalc({ numbers: '12, 18, 24, 24, 30, 42' }).primary.value).toBe('25');
  });

  it('processes text, JSON, passwords, and case conversions', () => {
    expect(calculateWordCounter({ text: 'Hello world from World Calculator' }).primary.value).toBe('5');
    expect(calculateJsonFormatter({ jsonInput: '{"a":1}', mode: 'pretty2' }).developerPayload?.isValid).toBe(true);
    expect(calculateJsonFormatter({ jsonInput: '{bad}', mode: 'pretty2' }).developerPayload?.isValid).toBe(false);
    expect(calculatePasswordGenerator({ length: 20, includeUpper: true, includeLower: true, includeDigits: true, includeSymbols: true }).primary.value.length).toBe(20);
    expect(calculateTextCaseConverter({ text: 'world_calculator phaseOne', targetCase: 'camel' }).primary.value).toBe('worldCalculatorPhaseOne');
  });
});
