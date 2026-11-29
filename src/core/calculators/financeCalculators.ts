import { cleanFloat, formatMathNumber } from '../mathParser';
import { DetailedCalculationResult, ToolInputs, ValidationResult } from '../types';

function num(val: string | number | boolean | undefined): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') return Number(val.trim());
  return NaN;
}

export function fmtMoney(n: number, symbol = '$'): string {
  const val = cleanFloat(n, 12);
  return `${symbol}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// 8. EMI Calculator
export function validateEmiCalc(inputs: ToolInputs): ValidationResult {
  const p = num(inputs.principal);
  const r = num(inputs.annualRate);
  const t = num(inputs.tenureMonths);
  const errors: Record<string, string> = {};
  if (Number.isNaN(p) || p <= 0) errors.principal = 'Loan principal must be greater than 0.';
  if (Number.isNaN(r) || r < 0 || r > 100) errors.annualRate = 'Annual interest rate must be between 0% and 100%.';
  if (Number.isNaN(t) || !Number.isInteger(t) || t < 1 || t > 600) errors.tenureMonths = 'Tenure must be a whole number between 1 and 600 months.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateEmiCalc(inputs: ToolInputs): DetailedCalculationResult {
  const P = num(inputs.principal);
  const annualRate = num(inputs.annualRate);
  const n = Math.round(num(inputs.tenureMonths));
  const currency = String(inputs.currency ?? '₹');

  const r = annualRate / 12 / 100;
  let emi = 0;
  if (r === 0) {
    emi = P / n;
  } else {
    const pow = Math.pow(1 + r, n);
    emi = (P * r * pow) / (pow - 1);
  }

  const totalPayment = emi * n;
  const totalInterest = totalPayment - P;
  const interestSharePct = (totalInterest / totalPayment) * 100;

  // Build amortization schedule (first 12 months or yearly summary if > 24 months, plus first 12 exact rows)
  const rows: (string | number)[][] = [];
  let balance = P;
  const maxRows = Math.min(n, 24);
  for (let m = 1; m <= maxRows; m++) {
    const interestForMonth = balance * r;
    const principalForMonth = emi - interestForMonth;
    balance = Math.max(0, balance - principalForMonth);
    rows.push([
      `Month ${m}`,
      fmtMoney(emi, currency),
      fmtMoney(principalForMonth, currency),
      fmtMoney(interestForMonth, currency),
      fmtMoney(balance, currency),
    ]);
  }

  return {
    layoutCategory: 'financial',
    primary: {
      label: 'Monthly EMI',
      value: fmtMoney(emi, currency),
      subtitle: `${n} monthly installments at ${annualRate}% p.a.`,
    },
    secondaryMetrics: [
      { label: 'Principal Amount', value: fmtMoney(P, currency) },
      { label: 'Total Interest Payable', value: fmtMoney(totalInterest, currency), highlight: true },
      { label: 'Total Payment (P + I)', value: fmtMoney(totalPayment, currency) },
      { label: 'Interest Share of Total', value: `${interestSharePct.toFixed(2)}%` },
      { label: 'Monthly Interest Rate (r)', value: `${(r * 100).toFixed(4)}%` },
      { label: 'Total Installments', value: `${n} months` },
    ],
    formula: 'EMI = [P × r × (1 + r)^n] / [(1 + r)^n − 1]',
    substitutedFormula:
      r === 0
        ? `EMI = ${P} / ${n}`
        : `EMI = [${P} × ${r.toFixed(6)} × (1 + ${r.toFixed(6)})^${n}] / [(1 + ${r.toFixed(6)})^${n} − 1]`,
    steps: [
      { step: 1, title: 'Convert annual rate to monthly rate', expression: `${annualRate}% ÷ 12 ÷ 100`, result: r.toFixed(6) },
      {
        step: 2,
        title: 'Compute compounding factor (1 + r)^n',
        expression: `(1 + ${r.toFixed(6)})^${n}`,
        result: Math.pow(1 + r, n).toFixed(6),
      },
      { step: 3, title: 'Calculate monthly EMI', expression: 'P × r × factor ÷ (factor − 1)', result: fmtMoney(emi, currency) },
      { step: 4, title: 'Calculate total repayment & interest', expression: `${fmtMoney(emi, currency)} × ${n} − ${fmtMoney(P, currency)}`, result: fmtMoney(totalInterest, currency) },
    ],
    intermediateValues: [
      { label: 'Principal-to-Interest Ratio', value: `${((P / totalPayment) * 100).toFixed(1)}% / ${interestSharePct.toFixed(1)}%` },
      { label: 'First Month Interest', value: fmtMoney(P * r, currency) },
      { label: 'First Month Principal', value: fmtMoney(emi - P * r, currency) },
    ],
    breakdownChart: [
      { label: 'Principal', value: P, formattedValue: fmtMoney(P, currency), colorClass: 'bg-blue-600' },
      { label: 'Total Interest', value: totalInterest, formattedValue: fmtMoney(totalInterest, currency), colorClass: 'bg-amber-500' },
    ],
    scheduleTable: {
      title: n > 24 ? `Amortization Schedule (First 24 of ${n} Months)` : `Full Amortization Schedule (${n} Months)`,
      columns: ['Period', 'EMI', 'Principal', 'Interest', 'Closing Balance'],
      rows,
    },
    interpretation: `On a loan of ${fmtMoney(P, currency)} at ${annualRate}% annual interest for ${n} months, your fixed monthly EMI is ${fmtMoney(emi, currency)}. Over the full term, you pay ${fmtMoney(totalInterest, currency)} in interest (${interestSharePct.toFixed(1)}% of total outflow).`,
    roundingNote: 'Currency values are rounded to 2 decimal places for display; intermediate amortization uses unrounded monthly factors.',
    assumptions: ['Fixed interest rate throughout tenure on a reducing-balance basis.', 'Equal monthly payments made at the end of each month.'],
    limitations: ['Excludes processing fees, GST on charges, insurance, and prepayment penalties.'],
  };
}

// 9. Loan Calculator
export function validateLoanCalc(inputs: ToolInputs): ValidationResult {
  const amount = num(inputs.loanAmount);
  const rate = num(inputs.interestRate);
  const years = num(inputs.years);
  const errors: Record<string, string> = {};
  if (Number.isNaN(amount) || amount <= 0) errors.loanAmount = 'Loan amount must be positive.';
  if (Number.isNaN(rate) || rate < 0 || rate > 100) errors.interestRate = 'Interest rate must be between 0% and 100%.';
  if (Number.isNaN(years) || years <= 0 || years > 50) errors.years = 'Loan term must be between 0.1 and 50 years.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateLoanCalc(inputs: ToolInputs): DetailedCalculationResult {
  const P = num(inputs.loanAmount);
  const annualRate = num(inputs.interestRate);
  const years = num(inputs.years);
  const currency = String(inputs.currency ?? '$');
  const freq = String(inputs.paymentFrequency ?? 'monthly');

  const periodsPerYear = freq === 'biweekly' ? 26 : freq === 'weekly' ? 52 : 12;
  const totalPayments = Math.max(1, Math.round(years * periodsPerYear));
  const periodicRate = annualRate / 100 / periodsPerYear;

  const payment =
    periodicRate === 0
      ? P / totalPayments
      : (P * periodicRate * Math.pow(1 + periodicRate, totalPayments)) / (Math.pow(1 + periodicRate, totalPayments) - 1);

  const totalCost = payment * totalPayments;
  const totalInterest = totalCost - P;

  const yearlyRows: (string | number)[][] = [];
  let bal = P;
  const totalYears = Math.ceil(totalPayments / periodsPerYear);
  for (let y = 1; y <= Math.min(totalYears, 30); y++) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    const count = y === totalYears ? totalPayments - (y - 1) * periodsPerYear : periodsPerYear;
    for (let k = 0; k < count; k++) {
      const iPart = bal * periodicRate;
      const pPart = payment - iPart;
      yearInterest += iPart;
      yearPrincipal += pPart;
      bal = Math.max(0, bal - pPart);
    }
    yearlyRows.push([
      `Year ${y}`,
      fmtMoney(yearPrincipal, currency),
      fmtMoney(yearInterest, currency),
      fmtMoney(yearPrincipal + yearInterest, currency),
      fmtMoney(bal, currency),
    ]);
  }

  return {
    layoutCategory: 'financial',
    primary: {
      label: `${freq.charAt(0).toUpperCase() + freq.slice(1)} Payment`,
      value: fmtMoney(payment, currency),
      subtitle: `${totalPayments} payments over ${years} years`,
    },
    secondaryMetrics: [
      { label: 'Loan Principal', value: fmtMoney(P, currency) },
      { label: 'Total Interest', value: fmtMoney(totalInterest, currency), highlight: true },
      { label: 'Total Repayment', value: fmtMoney(totalCost, currency) },
      { label: 'Annualized Payment', value: fmtMoney(payment * periodsPerYear, currency) },
      { label: 'Total Payments', value: String(totalPayments) },
      { label: 'Interest-to-Principal', value: `${((totalInterest / P) * 100).toFixed(2)}%` },
    ],
    formula: 'Payment = P × [r(1 + r)^N] / [(1 + r)^N − 1]',
    substitutedFormula: `P = ${P}, r = ${periodicRate.toFixed(6)}, N = ${totalPayments}`,
    steps: [
      { step: 1, title: 'Determine periodic interest rate', expression: `${annualRate}% ÷ ${periodsPerYear} ÷ 100`, result: periodicRate.toFixed(6) },
      { step: 2, title: 'Determine total payment periods', expression: `${years} × ${periodsPerYear}`, result: String(totalPayments) },
      { step: 3, title: 'Compute periodic payment', expression: 'Standard annuity formula', result: fmtMoney(payment, currency) },
      { step: 4, title: 'Compute cumulative interest', expression: `${fmtMoney(totalCost, currency)} − ${fmtMoney(P, currency)}`, result: fmtMoney(totalInterest, currency) },
    ],
    intermediateValues: [
      { label: 'Periods per year', value: String(periodsPerYear) },
      { label: 'Effective annual rate (EAR)', value: `${((Math.pow(1 + periodicRate, periodsPerYear) - 1) * 100).toFixed(3)}%` },
    ],
    breakdownChart: [
      { label: 'Principal', value: P, formattedValue: fmtMoney(P, currency), colorClass: 'bg-blue-600' },
      { label: 'Total Interest', value: totalInterest, formattedValue: fmtMoney(totalInterest, currency), colorClass: 'bg-amber-500' },
    ],
    scheduleTable: {
      title: 'Year-by-Year Loan Amortization Summary',
      columns: ['Year', 'Principal Paid', 'Interest Paid', 'Total Paid', 'Ending Balance'],
      rows: yearlyRows,
    },
    interpretation: `Each ${freq} installment is ${fmtMoney(payment, currency)}. Total interest accounts for ${((totalInterest / totalCost) * 100).toFixed(1)}% of all payments over ${years} years.`,
    roundingNote: 'Rounded to 2 decimal places per standard banking display conventions.',
    assumptions: ['Fixed interest rate with constant periodic installments.'],
    limitations: ['Origination fees, escrow taxes, and late payment penalties are not included.'],
  };
}

// 10. Compound Interest Calculator
export function validateCompoundInterest(inputs: ToolInputs): ValidationResult {
  const p = num(inputs.principal);
  const r = num(inputs.annualRate);
  const t = num(inputs.years);
  const errors: Record<string, string> = {};
  if (Number.isNaN(p) || p < 0) errors.principal = 'Principal must be 0 or greater.';
  if (Number.isNaN(r) || r < 0 || r > 100) errors.annualRate = 'Rate must be between 0% and 100%.';
  if (Number.isNaN(t) || t <= 0 || t > 100) errors.years = 'Duration must be between 0.1 and 100 years.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateCompoundInterest(inputs: ToolInputs): DetailedCalculationResult {
  const P = num(inputs.principal);
  const annualRate = num(inputs.annualRate);
  const t = num(inputs.years);
  const n = Number(inputs.compoundingFrequency ?? 12); // 1, 2, 4, 12, 365
  const currency = String(inputs.currency ?? '$');

  const r = annualRate / 100;
  const A = P * Math.pow(1 + r / n, n * t);
  const interest = A - P;
  const ear = (Math.pow(1 + r / n, n) - 1) * 100;

  const freqLabel =
    n === 1 ? 'Annually (1×/yr)' : n === 2 ? 'Semi-Annually (2×/yr)' : n === 4 ? 'Quarterly (4×/yr)' : n === 12 ? 'Monthly (12×/yr)' : 'Daily (365×/yr)';

  const rows: (string | number)[][] = [];
  const wholeYears = Math.ceil(t);
  for (let y = 1; y <= Math.min(wholeYears, 50); y++) {
    const elapsed = Math.min(y, t);
    const startBal = P * Math.pow(1 + r / n, n * (y - 1));
    const endBal = P * Math.pow(1 + r / n, n * elapsed);
    const yearGain = endBal - startBal;
    rows.push([
      `Year ${y}`,
      fmtMoney(startBal, currency),
      fmtMoney(yearGain, currency),
      fmtMoney(endBal - P, currency),
      fmtMoney(endBal, currency),
    ]);
  }

  return {
    layoutCategory: 'financial',
    primary: {
      label: 'Future Maturity Value',
      value: fmtMoney(A, currency),
      subtitle: `Compounded ${freqLabel} over ${t} years`,
    },
    secondaryMetrics: [
      { label: 'Initial Principal (P)', value: fmtMoney(P, currency) },
      { label: 'Total Compound Interest', value: fmtMoney(interest, currency), highlight: true },
      { label: 'Compounding Frequency', value: freqLabel },
      { label: 'Effective Annual Rate (EAR)', value: `${ear.toFixed(3)}%` },
      { label: 'Total Growth Multiple', value: P > 0 ? `${(A / P).toFixed(3)}×` : 'N/A' },
      { label: 'Simple Interest Comparison', value: fmtMoney(P * r * t, currency) },
    ],
    formula: 'A = P × (1 + r / n)^(n × t)',
    substitutedFormula: `A = ${P} × (1 + ${r.toFixed(4)} / ${n})^(${n} × ${t})`,
    steps: [
      { step: 1, title: 'Compute rate per compounding period', expression: `${r.toFixed(4)} ÷ ${n}`, result: (r / n).toFixed(6) },
      { step: 2, title: 'Compute total compounding periods', expression: `${n} × ${t}`, result: formatMathNumber(n * t) },
      { step: 3, title: 'Calculate maturity amount (A)', expression: `${P} × (1 + ${(r / n).toFixed(6)})^${formatMathNumber(n * t)}`, result: fmtMoney(A, currency) },
      { step: 4, title: 'Subtract principal for interest earned', expression: `${fmtMoney(A, currency)} − ${fmtMoney(P, currency)}`, result: fmtMoney(interest, currency) },
    ],
    intermediateValues: [
      { label: 'Compounding advantage over simple interest', value: fmtMoney(interest - P * r * t, currency) },
      { label: 'Doubling time (Rule of 72 approx.)', value: annualRate > 0 ? `${(72 / annualRate).toFixed(1)} years` : 'N/A' },
    ],
    breakdownChart: [
      { label: 'Principal', value: P, formattedValue: fmtMoney(P, currency), colorClass: 'bg-blue-600' },
      { label: 'Compound Interest', value: interest, formattedValue: fmtMoney(interest, currency), colorClass: 'bg-emerald-600' },
    ],
    scheduleTable: {
      title: 'Year-Wise Compounding Growth Schedule',
      columns: ['Year', 'Opening Balance', 'Year Interest', 'Cumulative Interest', 'Closing Balance'],
      rows,
    },
    interpretation: `Your initial deposit of ${fmtMoney(P, currency)} grows to ${fmtMoney(A, currency)} in ${t} years at ${annualRate}% compounded ${freqLabel.toLowerCase()}, earning ${fmtMoney(interest - P * r * t, currency)} more than simple interest alone.`,
    roundingNote: 'Calculated continuously in IEEE-754 double precision and rounded to 2 decimal places.',
    assumptions: ['Constant nominal interest rate and reinvested interest every period.', 'No additional deposits or withdrawals during the term.'],
    limitations: ['Does not adjust for inflation, taxes, or account maintenance fees.'],
  };
}

// 11. Simple Interest Calculator
export function validateSimpleInterest(inputs: ToolInputs): ValidationResult {
  const p = num(inputs.principal);
  const r = num(inputs.annualRate);
  const t = num(inputs.years);
  const errors: Record<string, string> = {};
  if (Number.isNaN(p) || p < 0) errors.principal = 'Principal must be non-negative.';
  if (Number.isNaN(r) || r < 0 || r > 100) errors.annualRate = 'Rate must be between 0% and 100%.';
  if (Number.isNaN(t) || t <= 0 || t > 100) errors.years = 'Duration must be between 0.01 and 100 years.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateSimpleInterest(inputs: ToolInputs): DetailedCalculationResult {
  const P = num(inputs.principal);
  const R = num(inputs.annualRate);
  const T = num(inputs.years);
  const currency = String(inputs.currency ?? '$');

  const SI = (P * R * T) / 100;
  const total = P + SI;
  const annualInterest = (P * R) / 100;

  return {
    layoutCategory: 'financial',
    primary: {
      label: 'Simple Interest',
      value: fmtMoney(SI, currency),
      subtitle: `Total Maturity Value: ${fmtMoney(total, currency)}`,
    },
    secondaryMetrics: [
      { label: 'Principal (P)', value: fmtMoney(P, currency) },
      { label: 'Total Amount (P + SI)', value: fmtMoney(total, currency), highlight: true },
      { label: 'Annual Interest', value: fmtMoney(annualInterest, currency) },
      { label: 'Monthly Equivalent Interest', value: fmtMoney(annualInterest / 12, currency) },
    ],
    formula: 'SI = (P × R × T) / 100',
    substitutedFormula: `SI = (${P} × ${R} × ${T}) / 100`,
    steps: [
      { step: 1, title: 'Compute yearly interest', expression: `(${P} × ${R}) ÷ 100`, result: fmtMoney(annualInterest, currency) },
      { step: 2, title: 'Multiply by duration in years', expression: `${fmtMoney(annualInterest, currency)} × ${T}`, result: fmtMoney(SI, currency) },
      { step: 3, title: 'Add to principal', expression: `${fmtMoney(P, currency)} + ${fmtMoney(SI, currency)}`, result: fmtMoney(total, currency) },
    ],
    intermediateValues: [
      { label: 'Total Return %', value: P > 0 ? `${((SI / P) * 100).toFixed(2)}%` : '0%' },
      { label: 'Daily Accrual (365-day year)', value: fmtMoney(annualInterest / 365, currency) },
    ],
    breakdownChart: [
      { label: 'Principal', value: P, formattedValue: fmtMoney(P, currency), colorClass: 'bg-blue-600' },
      { label: 'Simple Interest', value: SI, formattedValue: fmtMoney(SI, currency), colorClass: 'bg-emerald-600' },
    ],
    interpretation: `At ${R}% simple annual interest over ${T} years, ${fmtMoney(P, currency)} accrues ${fmtMoney(SI, currency)} linearly, yielding a final total of ${fmtMoney(total, currency)}.`,
    roundingNote: 'Rounded to 2 decimal places.',
    assumptions: ['Interest is calculated strictly on the original principal without compounding.'],
    limitations: ['Most bank savings and long-term loans compound interest rather than using simple interest.'],
  };
}

// 12. Discount Calculator
export function validateDiscountCalc(inputs: ToolInputs): ValidationResult {
  const price = num(inputs.originalPrice);
  const d1 = num(inputs.discountPercent);
  const d2 = num(inputs.extraDiscountPercent ?? 0);
  const tax = num(inputs.taxPercent ?? 0);
  const errors: Record<string, string> = {};
  if (Number.isNaN(price) || price < 0) errors.originalPrice = 'Original price must be 0 or greater.';
  if (Number.isNaN(d1) || d1 < 0 || d1 > 100) errors.discountPercent = 'Discount must be between 0% and 100%.';
  if (Number.isNaN(d2) || d2 < 0 || d2 > 100) errors.extraDiscountPercent = 'Extra discount must be between 0% and 100%.';
  if (Number.isNaN(tax) || tax < 0 || tax > 100) errors.taxPercent = 'Tax percentage must be between 0% and 100%.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateDiscountCalc(inputs: ToolInputs): DetailedCalculationResult {
  const price = num(inputs.originalPrice);
  const d1 = num(inputs.discountPercent);
  const d2 = num(inputs.extraDiscountPercent ?? 0);
  const tax = num(inputs.taxPercent ?? 0);
  const currency = String(inputs.currency ?? '$');

  const afterD1 = price * (1 - d1 / 100);
  const afterD2 = afterD1 * (1 - d2 / 100);
  const totalSavings = price - afterD2;
  const effectiveDiscountPct = price > 0 ? (totalSavings / price) * 100 : 0;
  const taxAmount = afterD2 * (tax / 100);
  const finalPayable = afterD2 + taxAmount;

  return {
    layoutCategory: 'financial',
    primary: {
      label: 'Final Price',
      value: fmtMoney(finalPayable, currency),
      subtitle: `You save ${fmtMoney(totalSavings, currency)} (${effectiveDiscountPct.toFixed(2)}% off before tax)`,
    },
    secondaryMetrics: [
      { label: 'Original Price', value: fmtMoney(price, currency) },
      { label: 'Total Discount Saved', value: fmtMoney(totalSavings, currency), highlight: true },
      { label: 'Discounted Pre-Tax Price', value: fmtMoney(afterD2, currency) },
      { label: 'Effective Combined Discount', value: `${effectiveDiscountPct.toFixed(2)}%` },
      { label: 'Tax Added', value: fmtMoney(taxAmount, currency) },
    ],
    formula: 'Sale Price = Original × (1 − d₁/100) × (1 − d₂/100); Final = Sale Price × (1 + tax/100)',
    substitutedFormula: `${price} × (1 − ${d1}/100) × (1 − ${d2}/100) × (1 + ${tax}/100)`,
    steps: [
      { step: 1, title: `Apply primary discount (${d1}%)`, expression: `${price} × ${(1 - d1 / 100).toFixed(4)}`, result: fmtMoney(afterD1, currency) },
      { step: 2, title: `Apply stacked discount (${d2}%)`, expression: `${fmtMoney(afterD1, currency)} × ${(1 - d2 / 100).toFixed(4)}`, result: fmtMoney(afterD2, currency) },
      { step: 3, title: `Add sales tax (${tax}%)`, expression: `${fmtMoney(afterD2, currency)} + ${fmtMoney(taxAmount, currency)}`, result: fmtMoney(finalPayable, currency) },
    ],
    intermediateValues: [
      { label: 'First discount amount', value: fmtMoney(price - afterD1, currency) },
      { label: 'Second discount amount', value: fmtMoney(afterD1 - afterD2, currency) },
    ],
    breakdownChart: [
      { label: 'Net Pre-Tax Price', value: afterD2, formattedValue: fmtMoney(afterD2, currency), colorClass: 'bg-blue-600' },
      { label: 'Total Saved', value: totalSavings, formattedValue: fmtMoney(totalSavings, currency), colorClass: 'bg-emerald-600' },
    ],
    interpretation: `Stacked discounts of ${d1}% and ${d2}% equal a combined ${effectiveDiscountPct.toFixed(2)}% discount (not ${d1 + d2}%), saving ${fmtMoney(totalSavings, currency)} before ${tax}% tax.`,
    roundingNote: 'Currency values are rounded to 2 decimal places.',
    assumptions: ['Sequential discounts apply multiplicatively on the remaining price.', 'Sales tax applies to the post-discount selling price.'],
    limitations: ['Shipping fees or fixed coupon minimums are not modeled.'],
  };
}

// 13. GST Calculator
export function validateGstCalc(inputs: ToolInputs): ValidationResult {
  const amount = num(inputs.amount);
  const rate = num(inputs.gstRate);
  const errors: Record<string, string> = {};
  if (Number.isNaN(amount) || amount < 0) errors.amount = 'Amount must be 0 or greater.';
  if (Number.isNaN(rate) || rate < 0 || rate > 100) errors.gstRate = 'GST rate must be between 0% and 100%.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateGstCalc(inputs: ToolInputs): DetailedCalculationResult {
  const amount = num(inputs.amount);
  const rate = num(inputs.gstRate);
  const mode = String(inputs.mode ?? 'exclusive'); // exclusive | inclusive
  const currency = String(inputs.currency ?? '₹');

  let baseAmount = 0;
  let gstAmount = 0;
  let totalAmount = 0;
  let formula = '';
  let substituted = '';

  if (mode === 'exclusive') {
    baseAmount = amount;
    gstAmount = amount * (rate / 100);
    totalAmount = baseAmount + gstAmount;
    formula = 'GST = Base × (Rate / 100); Total = Base + GST';
    substituted = `GST = ${amount} × (${rate} / 100)`;
  } else {
    totalAmount = amount;
    baseAmount = amount / (1 + rate / 100);
    gstAmount = totalAmount - baseAmount;
    formula = 'Base = Gross / (1 + Rate / 100); GST = Gross − Base';
    substituted = `Base = ${amount} / (1 + ${rate} / 100)`;
  }

  const halfGst = gstAmount / 2;

  return {
    layoutCategory: 'financial',
    primary: {
      label: mode === 'exclusive' ? 'GST-Inclusive Total' : 'Pre-GST Base Amount',
      value: fmtMoney(mode === 'exclusive' ? totalAmount : baseAmount, currency),
      subtitle: `GST (${rate}%): ${fmtMoney(gstAmount, currency)}`,
    },
    secondaryMetrics: [
      { label: 'Net Base Price', value: fmtMoney(baseAmount, currency) },
      { label: `Total GST (${rate}%)`, value: fmtMoney(gstAmount, currency), highlight: true },
      { label: 'Gross Total (Incl. GST)', value: fmtMoney(totalAmount, currency) },
      { label: `CGST (${rate / 2}%)`, value: fmtMoney(halfGst, currency) },
      { label: `SGST (${rate / 2}%)`, value: fmtMoney(halfGst, currency) },
      { label: `IGST (${rate}%)`, value: fmtMoney(gstAmount, currency) },
    ],
    formula,
    substitutedFormula: substituted,
    steps:
      mode === 'exclusive'
        ? [
            { step: 1, title: 'Calculate GST amount', expression: `${amount} × ${rate}%`, result: fmtMoney(gstAmount, currency) },
            { step: 2, title: 'Add GST to base price', expression: `${fmtMoney(baseAmount, currency)} + ${fmtMoney(gstAmount, currency)}`, result: fmtMoney(totalAmount, currency) },
            { step: 3, title: 'Split intra-state tax', expression: `${fmtMoney(gstAmount, currency)} ÷ 2 each`, result: `${fmtMoney(halfGst, currency)} CGST + ${fmtMoney(halfGst, currency)} SGST` },
          ]
        : [
            { step: 1, title: 'Extract pre-tax base amount', expression: `${amount} ÷ ${(1 + rate / 100).toFixed(4)}`, result: fmtMoney(baseAmount, currency) },
            { step: 2, title: 'Subtract base from gross price', expression: `${fmtMoney(totalAmount, currency)} − ${fmtMoney(baseAmount, currency)}`, result: fmtMoney(gstAmount, currency) },
            { step: 3, title: 'Split intra-state tax', expression: `${fmtMoney(gstAmount, currency)} ÷ 2 each`, result: `${fmtMoney(halfGst, currency)} CGST + ${fmtMoney(halfGst, currency)} SGST` },
          ],
    intermediateValues: [
      { label: 'Tax multiplier', value: (1 + rate / 100).toFixed(4) },
      { label: 'GST share of gross price', value: totalAmount > 0 ? `${((gstAmount / totalAmount) * 100).toFixed(2)}%` : '0%' },
    ],
    breakdownChart: [
      { label: 'Base Price', value: baseAmount, formattedValue: fmtMoney(baseAmount, currency), colorClass: 'bg-blue-600' },
      { label: 'GST Tax', value: gstAmount, formattedValue: fmtMoney(gstAmount, currency), colorClass: 'bg-amber-500' },
    ],
    interpretation:
      mode === 'exclusive'
        ? `Adding ${rate}% GST to ${fmtMoney(baseAmount, currency)} adds ${fmtMoney(gstAmount, currency)} in tax for a total invoice value of ${fmtMoney(totalAmount, currency)}.`
        : `A GST-inclusive price of ${fmtMoney(totalAmount, currency)} at ${rate}% breaks down into a base price of ${fmtMoney(baseAmount, currency)} plus ${fmtMoney(gstAmount, currency)} GST.`,
    roundingNote: 'Amounts are rounded to 2 decimal places per standard GST invoice conventions.',
    assumptions: ['Intra-state supply splits total GST equally into CGST and SGST; inter-state supply uses IGST.'],
    limitations: ['Cess or multi-rate mixed invoice line items require separate line-level calculations.'],
  };
}

// 14. Profit and Loss Calculator
export function validateProfitLoss(inputs: ToolInputs): ValidationResult {
  const cp = num(inputs.costPrice);
  const sp = num(inputs.sellingPrice);
  const qty = num(inputs.quantity ?? 1);
  const errors: Record<string, string> = {};
  if (Number.isNaN(cp) || cp <= 0) errors.costPrice = 'Cost price must be greater than 0.';
  if (Number.isNaN(sp) || sp < 0) errors.sellingPrice = 'Selling price must be 0 or greater.';
  if (Number.isNaN(qty) || qty <= 0) errors.quantity = 'Quantity must be positive.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateProfitLoss(inputs: ToolInputs): DetailedCalculationResult {
  const cp = num(inputs.costPrice);
  const sp = num(inputs.sellingPrice);
  const qty = num(inputs.quantity ?? 1);
  const currency = String(inputs.currency ?? '$');

  const totalCost = cp * qty;
  const totalRevenue = sp * qty;
  const diff = totalRevenue - totalCost;
  const isProfit = diff >= 0;
  const absDiff = Math.abs(diff);
  const markupPct = (diff / totalCost) * 100;
  const marginPct = totalRevenue > 0 ? (diff / totalRevenue) * 100 : -100;

  return {
    layoutCategory: 'financial',
    primary: {
      label: isProfit ? 'Net Profit' : 'Net Loss',
      value: fmtMoney(absDiff, currency),
      subtitle: `${isProfit ? 'Markup' : 'Loss on Cost'}: ${Math.abs(markupPct).toFixed(2)}% · Margin: ${marginPct.toFixed(2)}%`,
    },
    secondaryMetrics: [
      { label: 'Total Cost (CP × Qty)', value: fmtMoney(totalCost, currency) },
      { label: 'Total Revenue (SP × Qty)', value: fmtMoney(totalRevenue, currency) },
      { label: isProfit ? 'Profit % (Markup on Cost)' : 'Loss % (on Cost)', value: `${Math.abs(markupPct).toFixed(2)}%`, highlight: true },
      { label: 'Gross Profit Margin (on Revenue)', value: `${marginPct.toFixed(2)}%` },
      { label: 'Per-Unit Gain / Loss', value: fmtMoney(sp - cp, currency) },
    ],
    formula: 'Profit/Loss = (SP − CP) × Qty; Markup % = ((SP − CP) / CP) × 100; Margin % = ((SP − CP) / SP) × 100',
    substitutedFormula: `(${sp} − ${cp}) × ${qty} = ${formatMathNumber(diff)}`,
    steps: [
      { step: 1, title: 'Compute total cost & revenue', expression: `Cost = ${cp}×${qty}, Rev = ${sp}×${qty}`, result: `${fmtMoney(totalCost, currency)} vs ${fmtMoney(totalRevenue, currency)}` },
      { step: 2, title: 'Compute net difference', expression: `${fmtMoney(totalRevenue, currency)} − ${fmtMoney(totalCost, currency)}`, result: fmtMoney(diff, currency) },
      { step: 3, title: 'Compute percentage on cost', expression: `(${formatMathNumber(diff)} ÷ ${formatMathNumber(totalCost)}) × 100`, result: `${markupPct.toFixed(2)}%` },
    ],
    intermediateValues: [
      { label: 'Break-even selling price per unit', value: fmtMoney(cp, currency) },
      { label: 'Revenue-to-Cost Ratio', value: `${(totalRevenue / totalCost).toFixed(3)}×` },
    ],
    breakdownChart: [
      { label: 'Cost Basis', value: totalCost, formattedValue: fmtMoney(totalCost, currency), colorClass: 'bg-blue-600' },
      { label: isProfit ? 'Profit' : 'Loss', value: absDiff, formattedValue: fmtMoney(absDiff, currency), colorClass: isProfit ? 'bg-emerald-600' : 'bg-rose-600' },
    ],
    interpretation: isProfit
      ? `Selling ${qty} unit(s) at ${fmtMoney(sp, currency)} each against a cost of ${fmtMoney(cp, currency)} generates ${fmtMoney(absDiff, currency)} profit (${markupPct.toFixed(2)}% markup on cost, ${marginPct.toFixed(2)}% margin on revenue).`
      : `Selling ${qty} unit(s) at ${fmtMoney(sp, currency)} against a cost of ${fmtMoney(cp, currency)} results in a net loss of ${fmtMoney(absDiff, currency)} (${Math.abs(markupPct).toFixed(2)}% loss on cost).`,
    roundingNote: 'Currency values are rounded to 2 decimal places; percentages to 2 decimal places.',
    assumptions: ['Unit cost price includes all direct product acquisition costs entered.'],
    limitations: ['Indirect overhead, shipping, and taxes are excluded unless factored into cost price.'],
  };
}
