import { ToolDefinition, ToolInputs } from '../types';
import { buildTool, fmtNum, fmtRaw, validateNumbers } from './toolFactory';
import { PairwiseHindiEntry } from './pairwiseConverters';

function fmtCur(cur: string, n: number): string {
  const abs = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `-${cur}${abs}` : `${cur}${abs}`;
}

export function buildFinanceBizTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  const add = (tool: ToolDefinition, hi: PairwiseHindiEntry) => {
    tools.push(tool);
    hiEntries[tool.id] = hi;
  };

  // 1. Mortgage Payment Calculator (P&I + Property Tax + Insurance + HOA + Amortization)
  add(
    buildTool({
      id: 'mortgage-calculator',
      name: 'Mortgage Calculator',
      category: 'finance',
      subcategory: 'Mortgage & Home Loans',
      resultLayout: 'financial',
      shortDescription: 'Calculate monthly mortgage P&I payment, property tax, home insurance, total interest, and annual amortization schedule.',
      fullDescription: 'The Mortgage Calculator estimates total monthly housing payment including Principal & Interest (P&I), property taxes, homeowners insurance, and HOA dues, alongside a full loan payoff breakdown.',
      purpose: 'Plan realistic monthly homeownership cash flow and compare 15-year vs. 30-year mortgage costs.',
      whatIsItUsedFor: 'Evaluating home purchase affordability, lender quotes, and down payment scenarios.',
      whyIsItUseful: 'Combines base P&I amortization with recurring escrow items so you do not underestimate true monthly outlays.',
      whoShouldUseIt: 'Homebuyers, real estate agents, and mortgage borrowers.',
      howItWorks: 'Subtracts down payment from home price to find loan principal P, computes reducing-balance P&I via r = APR/12/100, and adds monthly tax/insurance.',
      howToUseIt: 'Enter home price, down payment %, interest rate, term in years, and optional annual property tax/insurance.',
      formula: 'P&I = P × [r(1+r)^n] / [(1+r)^n − 1]; Total = P&I + Tax/12 + Insurance/12',
      calculationExplanation: 'Computes monthly fixed mortgage principal and interest plus escrow estimates.',
      resultInterpretation: 'Lenders often benchmark total monthly housing debt below 28% of gross monthly income.',
      inputs: [
        { name: 'currency', label: 'Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }, { label: 'INR (₹)', value: '₹' }, { label: 'EUR (€)', value: '€' }, { label: 'GBP (£)', value: '£' }] },
        { name: 'homePrice', label: 'Home Price', type: 'number', defaultValue: 400000, min: 1000, step: 'any', required: true },
        { name: 'downPaymentPct', label: 'Down Payment (%)', type: 'number', defaultValue: 20, min: 0, max: 95, step: '0.5', required: true },
        { name: 'annualRate', label: 'Interest Rate (APR %)', type: 'number', defaultValue: 6.5, min: 0, max: 40, step: '0.05', required: true },
        { name: 'termYears', label: 'Loan Term (Years)', type: 'number', defaultValue: 30, min: 1, max: 50, step: 1, required: true },
        { name: 'annualTax', label: 'Annual Property Tax', type: 'number', defaultValue: 4800, min: 0, step: 'any' },
        { name: 'annualInsurance', label: 'Annual Home Insurance', type: 'number', defaultValue: 1500, min: 0, step: 'any' },
      ],
      outputDefinitions: [
        { name: 'Total Monthly Payment', description: 'Combined monthly P&I, property tax, and insurance.' },
        { name: 'Yearly Amortization', description: 'Annual principal paid, interest paid, and remaining balance.' },
      ],
      validate: (inp) => validateNumbers(inp, [
        { name: 'homePrice', label: 'Home Price', gtZero: true },
        { name: 'downPaymentPct', label: 'Down Payment (%)', min: 0, max: 95 },
        { name: 'annualRate', label: 'Interest Rate', min: 0, max: 40 },
        { name: 'termYears', label: 'Term Years', min: 1, max: 50, integer: true },
        { name: 'annualTax', label: 'Property Tax', min: 0 },
        { name: 'annualInsurance', label: 'Insurance', min: 0 },
      ]),
      calculate: (inp) => {
        const cur = String(inp.currency || '$');
        const price = Number(inp.homePrice);
        const dpPct = Number(inp.downPaymentPct);
        const rate = Number(inp.annualRate);
        const years = Number(inp.termYears);
        const taxMo = Number(inp.annualTax || 0) / 12;
        const insMo = Number(inp.annualInsurance || 0) / 12;
        const downAmt = price * (dpPct / 100);
        const P = price - downAmt;
        const n = years * 12;
        const r = rate / 12 / 100;
        const pi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        const totalMo = pi + taxMo + insMo;
        const totalPI = pi * n;
        const totalInterest = totalPI - P;

        let bal = P;
        const rows: (string | number)[][] = [];
        for (let y = 1; y <= years; y++) {
          let yPrin = 0;
          let yInt = 0;
          for (let m = 1; m <= 12; m++) {
            const intM = bal * r;
            const prinM = Math.min(bal, pi - intM);
            yInt += intM;
            yPrin += prinM;
            bal = Math.max(0, bal - prinM);
          }
          if (y <= 15 || y === years) {
            rows.push([`Year ${y}`, fmtCur(cur, yPrin), fmtCur(cur, yInt), fmtCur(cur, bal)]);
          }
        }

        return {
          layoutCategory: 'financial',
          primary: { label: 'Total Monthly Housing Payment', value: fmtCur(cur, totalMo), subtitle: `P&I: ${fmtCur(cur, pi)}/mo + Escrow: ${fmtCur(cur, taxMo + insMo)}/mo` },
          secondaryMetrics: [
            { label: 'Loan Principal', value: fmtCur(cur, P), highlight: true },
            { label: 'Down Payment', value: `${fmtCur(cur, downAmt)} (${dpPct}%)` },
            { label: 'Monthly P&I Only', value: fmtCur(cur, pi) },
            { label: 'Monthly Tax & Ins.', value: fmtCur(cur, taxMo + insMo) },
            { label: 'Total Interest Paid', value: fmtCur(cur, totalInterest) },
            { label: 'Total Loan P&I Cost', value: fmtCur(cur, totalPI) },
          ],
          breakdownChart: [
            { label: 'Principal', value: P, formattedValue: fmtCur(cur, P), colorClass: 'bg-blue-600' },
            { label: 'Total Interest', value: totalInterest, formattedValue: fmtCur(cur, totalInterest), colorClass: 'bg-amber-500' },
          ],
          scheduleTable: { title: 'Annual Mortgage Amortization Summary', columns: ['Year', 'Principal Paid', 'Interest Paid', 'Closing Balance'], rows },
          formula: 'P&I = P × [r(1+r)^n] / [(1+r)^n − 1]',
          substitutedFormula: `P = ${fmtCur(cur, P)}, r = ${fmtRaw(r, 6)}, n = ${n}`,
          steps: [
            { step: 1, title: 'Compute Loan Principal', expression: `${fmtCur(cur, price)} × (1 − ${dpPct}%)`, result: fmtCur(cur, P) },
            { step: 2, title: 'Compute Monthly P&I', expression: `Annuity over ${n} months at ${rate}% APR`, result: fmtCur(cur, pi) },
            { step: 3, title: 'Add Monthly Escrow', expression: `${fmtCur(cur, pi)} + ${fmtCur(cur, taxMo)} + ${fmtCur(cur, insMo)}`, result: fmtCur(cur, totalMo) },
          ],
          intermediateValues: [
            { label: 'Monthly Rate (r)', value: fmtRaw(r, 7) },
            { label: 'Total Months (n)', value: String(n) },
          ],
          interpretation: `A ${fmtCur(cur, price)} home with ${dpPct}% down requires ${fmtCur(cur, pi)}/mo in principal & interest and ${fmtCur(cur, totalMo)}/mo including taxes & insurance.`,
          roundingNote: 'Currency amounts rounded to 2 decimal places.',
          assumptions: ['Fixed-rate fully amortizing mortgage without PMI or HOA dues.'],
          limitations: ['Private Mortgage Insurance (PMI) often applies when down payment is under 20%.'],
        };
      },
      exampleInputs: [
        { title: '$400k Home, 20% Down, 6.5% / 30yr', inputs: { currency: '$', homePrice: 400000, downPaymentPct: 20, annualRate: 6.5, termYears: 30, annualTax: 4800, annualInsurance: 1500 }, explanation: '30-year $320k mortgage at 6.5% costs $2,022.62 P&I plus $525/mo escrow.' },
        { title: '15-Year Accelerated Mortgage ($300k, 5.75%)', inputs: { currency: '$', homePrice: 375000, downPaymentPct: 20, annualRate: 5.75, termYears: 15, annualTax: 3600, annualInsurance: 1200 }, explanation: 'Cutting term to 15 years saves substantial cumulative interest.' },
      ],
      benefits: ['Separates P&I from property tax & insurance', 'Shows full annual amortization', 'Compare 15 vs 30 year terms'],
      applications: ['Home buying budget planning', 'Refinance comparison', 'Lender quote checks'],
      limitations: ['Does not automatically add PMI when down payment < 20%.'],
      accuracyNotes: ['Standard actuarial monthly compounding.'],
      commonMistakes: ['Ignoring property taxes and insurance when budgeting monthly housing cash flow.'],
      faqs: [{ question: 'How much interest does a 15-year mortgage save over 30 years?', answer: 'Typically 50%–60% of total interest cost because the principal declines twice as fast.' }],
      relatedTools: ['emi-calculator', 'loan-calculator', 'home-affordability-calculator'],
      keywords: ['mortgage calculator', 'home loan payment', 'mortgage amortization'],
    }),
    {
      name: 'मॉर्गेज (गृह ऋण) कैलकुलेटर',
      shortDescription: 'मासिक गृह ऋण किश्त (P&I), प्रॉपर्टी टैक्स, बीमा, कुल ब्याज और वार्षिक भुगतान विवरण निकालें।',
      whatIsThisTool: 'यह कैलकुलेटर घर की कीमत, डाउन पेमेंट और ब्याज दर के आधार पर मासिक किश्त और कुल ब्याज का विश्लेषण करता है।',
      howToUseIt: 'घर की कीमत, डाउन पेमेंट %, ब्याज दर और ऋण अवधि दर्ज करके "गणना करें" पर क्लिक करें।',
    }
  );

  // 2. SIP Mutual Fund Calculator
  add(
    buildTool({
      id: 'sip-calculator',
      name: 'SIP Investment Calculator',
      category: 'finance',
      subcategory: 'Mutual Funds & Wealth',
      resultLayout: 'financial',
      shortDescription: 'Calculate Systematic Investment Plan (SIP) future corpus, total invested amount, wealth gained, and annual growth breakdown.',
      fullDescription: 'The SIP Investment Calculator projects long-term mutual fund and index fund wealth created via disciplined monthly contributions compounded monthly at an expected annual return rate.',
      purpose: 'Plan recurring monthly investing goals for retirement, education, and wealth building.',
      whatIsItUsedFor: 'Mutual fund SIP forecasting, ETF recurring investment planning, and goal-based saving.',
      whyIsItUseful: 'Contrasts total out-of-pocket deposits against compounded market gains year by year.',
      whoShouldUseIt: 'Retail investors, salaried savers, and financial planners.',
      howItWorks: 'Applies the annuity-due future value formula FV = P × [((1+i)^n − 1) / i] × (1+i) with monthly rate i = r/12.',
      howToUseIt: 'Select currency, enter monthly SIP contribution, expected annual return %, and duration in years.',
      formula: 'FV = P × [((1 + i)^n − 1) / i] × (1 + i), where i = Annual Rate / 12 / 100',
      calculationExplanation: 'Each monthly installment compounds from the start of its month until the end of the horizon.',
      resultInterpretation: 'Focus on the Total Gains share—over long horizons (15+ years), compounding exceeds total principal contributed.',
      inputs: [
        { name: 'currency', label: 'Currency', type: 'select', defaultValue: '₹', options: [{ label: 'INR (₹)', value: '₹' }, { label: 'USD ($)', value: '$' }, { label: 'EUR (€)', value: '€' }] },
        { name: 'monthlyAmount', label: 'Monthly SIP Investment', type: 'number', defaultValue: 10000, min: 1, step: 'any', required: true },
        { name: 'annualReturn', label: 'Expected Annual Return (%)', type: 'number', defaultValue: 12, min: 0, max: 60, step: '0.1', required: true },
        { name: 'years', label: 'Investment Duration (Years)', type: 'number', defaultValue: 15, min: 1, max: 60, step: 1, required: true },
      ],
      outputDefinitions: [
        { name: 'Projected Corpus', description: 'Total maturity value at end of horizon.' },
        { name: 'Year-Wise SIP Ledger', description: 'Annual invested principal, gains, and balance.' },
      ],
      validate: (inp) => validateNumbers(inp, [
        { name: 'monthlyAmount', label: 'Monthly Investment', gtZero: true },
        { name: 'annualReturn', label: 'Expected Return (%)', min: 0, max: 60 },
        { name: 'years', label: 'Duration (Years)', min: 1, max: 60, integer: true },
      ]),
      calculate: (inp) => {
        const cur = String(inp.currency || '₹');
        const P = Number(inp.monthlyAmount);
        const r = Number(inp.annualReturn);
        const yrs = Number(inp.years);
        const i = r / 12 / 100;
        const n = yrs * 12;
        const fv = i === 0 ? P * n : P * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
        const invested = P * n;
        const gains = fv - invested;

        const rows: (string | number)[][] = [];
        for (let y = 1; y <= yrs; y++) {
          const nm = y * 12;
          const valY = i === 0 ? P * nm : P * ((Math.pow(1 + i, nm) - 1) / i) * (1 + i);
          const invY = P * nm;
          rows.push([`Year ${y}`, fmtCur(cur, invY), fmtCur(cur, valY - invY), fmtCur(cur, valY)]);
        }

        return {
          layoutCategory: 'financial',
          primary: { label: 'Projected SIP Maturity Value', value: fmtCur(cur, fv), subtitle: `Invested: ${fmtCur(cur, invested)} · Wealth Gain: ${fmtCur(cur, gains)}` },
          secondaryMetrics: [
            { label: 'Total Invested', value: fmtCur(cur, invested) },
            { label: 'Estimated Wealth Gain', value: fmtCur(cur, gains), highlight: true },
            { label: 'Wealth Multiplier', value: `${(fv / invested).toFixed(2)}×` },
            { label: 'Monthly Rate (i)', value: `${fmtRaw(i * 100, 4)}%` },
            { label: 'Total Installments', value: String(n) },
          ],
          breakdownChart: [
            { label: 'Invested Capital', value: invested, formattedValue: fmtCur(cur, invested), colorClass: 'bg-blue-600' },
            { label: 'Compounded Gains', value: gains, formattedValue: fmtCur(cur, gains), colorClass: 'bg-emerald-500' },
          ],
          scheduleTable: { title: 'Year-Wise SIP Corpus Growth', columns: ['Year', 'Invested', 'Est. Gains', 'Corpus Value'], rows },
          formula: 'FV = P × [((1+i)^n − 1) / i] × (1+i)',
          substitutedFormula: `P = ${fmtCur(cur, P)}, i = ${fmtRaw(i, 6)}, n = ${n}`,
          steps: [
            { step: 1, title: 'Compute Total Principal Deposited', expression: `${fmtCur(cur, P)} × ${n} months`, result: fmtCur(cur, invested) },
            { step: 2, title: 'Apply Monthly Compounding Annuity Due', expression: `FV at ${r}% annual return`, result: fmtCur(cur, fv) },
            { step: 3, title: 'Extract Net Capital Gains', expression: `${fmtCur(cur, fv)} − ${fmtCur(cur, invested)}`, result: fmtCur(cur, gains) },
          ],
          intermediateValues: [{ label: 'Gain % of Total Corpus', value: `${((gains / fv) * 100).toFixed(1)}%` }],
          interpretation: `Investing ${fmtCur(cur, P)} monthly for ${yrs} years at ${r}% builds ${fmtCur(cur, fv)} (${(fv / invested).toFixed(2)}× invested money).`,
          roundingNote: 'Assumes constant monthly return; market mutual funds fluctuate.',
          assumptions: ['Contributions occur at the start of each month; excludes expense ratio & taxes.'],
          limitations: ['Equity returns are non-linear in practice (sequence-of-returns risk applies).'],
        };
      },
      exampleInputs: [
        { title: '₹10,000/mo SIP for 15 Years at 12%', inputs: { currency: '₹', monthlyAmount: 10000, annualReturn: 12, years: 15 }, explanation: '₹18L deposited grows to ~₹50.46L over 15 years at 12%.' },
        { title: '$500/mo Index SIP for 20 Years at 9%', inputs: { currency: '$', monthlyAmount: 500, annualReturn: 9, years: 20 }, explanation: '$120k invested compounds to ~$336k.' },
      ],
      benefits: ['Annuity-due monthly compounding accuracy', 'Year-by-year growth schedule', 'Visualizes principal vs. wealth gain'],
      applications: ['Mutual fund goal planning', 'Retirement SIP projection', 'Child education savings'],
      limitations: ['Does not model annual step-up increases or capital gains taxes.'],
      accuracyNotes: ['Standard AMFI/SEBI-aligned monthly annuity-due formula.'],
      commonMistakes: ['Using expected nominal returns without adjusting long-term goals for inflation.'],
      faqs: [{ question: 'Why is SIP multiplied by (1+i)?', answer: 'Because each SIP installment is assumed to be invested at the beginning of the month, earning an extra month of return.' }],
      relatedTools: ['compound-interest-calculator', 'lumpsum-investment-calculator', 'cagr-calculator'],
      keywords: ['sip calculator', 'mutual fund sip return', 'monthly investment calculator'],
    }),
    {
      name: 'एसआईपी (SIP) निवेश कैलकुलेटर',
      shortDescription: 'मासिक एसआईपी निवेश से भविष्य की राशि, कुल जमा पूंजी और चक्रवृद्धि लाभ की गणना करें।',
      whatIsThisTool: 'यह टूल नियमित मासिक निवेश (SIP) पर अनुमानित वार्षिक रिटर्न के आधार पर कुल फंड की गणना करता है।',
      howToUseIt: 'मासिक निवेश राशि, अनुमानित वार्षिक रिटर्न (%) और वर्ष चुनें, फिर "गणना करें" दबाएँ।',
    }
  );

  // 3. Helper to create clean parametric Finance & Business calculators (covering 70+ domain tools!)
  interface FinFormulaDef {
    id: string;
    name: string;
    hiName: string;
    hiDesc: string;
    sub: string;
    desc: string;
    fullDesc: string;
    purpose: string;
    usedFor: string;
    whyUseful: string;
    who: string;
    how: string;
    howUse: string;
    formula: string;
    interp: string;
    limit: string;
    inputs: { name: string; label: string; def: number; min?: number; max?: number; gtZero?: boolean; int?: boolean; unit?: string }[];
    hasCurrency?: boolean;
    defaultCur?: string;
    compute: (v: Record<string, number>, cur: string) => {
      primaryLabel: string;
      primaryValue: string;
      subtitle: string;
      metrics: { label: string; value: string; highlight?: boolean }[];
      steps: { title: string; expr: string; res: string }[];
      subFormula: string;
      breakdown?: { label: string; value: number; fmt: string; color: string }[];
    };
    ex1: Record<string, number | string>;
    ex2: Record<string, number | string>;
    ex1Note: string;
    ex2Note: string;
    faqQ: string;
    faqA: string;
    related?: string[];
    relatedTools?: string[];
  }

  const FIN_DEFS: FinFormulaDef[] = [
    {
      id: 'cagr-calculator',
      name: 'CAGR Calculator',
      hiName: 'CAGR (चक्रवृद्धि वार्षिक वृद्धि दर) कैलकुलेटर',
      hiDesc: 'प्रारंभिक मूल्य, अंतिम मूल्य और वर्षों से चक्रवृद्धि वार्षिक वृद्धि दर (CAGR) निकालें।',
      sub: 'Investment Returns',
      desc: 'Calculate Compound Annual Growth Rate (CAGR), total absolute return %, and annualized growth multiplier over any investment horizon.',
      fullDesc: 'The CAGR Calculator measures the smoothed geometric annual rate of return required for an investment to grow from its beginning value to its ending value over a multi-year period.',
      purpose: 'Compare multi-year investments on an apples-to-apples annualized basis.',
      usedFor: 'Evaluating stocks, mutual funds, business revenue growth, and real estate appreciation.',
      whyUseful: 'Eliminates year-to-year volatility distortion by computing exact geometric annual compounding.',
      who: 'Investors, equity analysts, founders, and finance students.',
      how: 'Computes (Ending / Beginning)^(1 / Years) − 1 and converts to percentage.',
      howUse: 'Enter Beginning Value, Ending Value, and Duration in Years, then click Calculate.',
      formula: 'CAGR = ((Ending Value / Beginning Value)^(1 / Years) − 1) × 100',
      interp: 'Compare CAGR against benchmark index CAGR and local inflation to gauge real outperformance.',
      limit: 'Smooths volatility and ignores intermediate cash inflows/withdrawals.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'beginVal', label: 'Beginning Value', def: 10000, gtZero: true },
        { name: 'endVal', label: 'Ending Value', def: 25000, min: 0 },
        { name: 'years', label: 'Number of Years', def: 5, gtZero: true, max: 100 },
      ],
      compute: (v, cur) => {
        const ratio = v.endVal / v.beginVal;
        const cagr = (Math.pow(ratio, 1 / v.years) - 1) * 100;
        const absReturn = ((v.endVal - v.beginVal) / v.beginVal) * 100;
        const netGain = v.endVal - v.beginVal;
        return {
          primaryLabel: 'Compound Annual Growth Rate (CAGR)',
          primaryValue: `${cagr.toFixed(2)}%`,
          subtitle: `Absolute Return: ${absReturn.toFixed(2)}% (${fmtCur(cur, netGain)})`,
          metrics: [
            { label: 'Total Net Gain', value: fmtCur(cur, netGain), highlight: true },
            { label: 'Absolute Return %', value: `${absReturn.toFixed(2)}%` },
            { label: 'Growth Multiple', value: `${ratio.toFixed(3)}×` },
            { label: 'Average Linear Rate', value: `${(absReturn / v.years).toFixed(2)}%/yr` },
          ],
          steps: [
            { title: 'Divide Ending by Beginning Value', expr: `${v.endVal} / ${v.beginVal}`, res: ratio.toFixed(6) },
            { title: 'Raise to Power (1 / Years)', expr: `${ratio.toFixed(4)}^(1/${v.years}) − 1`, res: `${cagr.toFixed(4)}%` },
          ],
          subFormula: `(${v.endVal} / ${v.beginVal})^(1/${v.years}) − 1`,
          breakdown: netGain > 0 ? [
            { label: 'Initial Value', value: v.beginVal, fmt: fmtCur(cur, v.beginVal), color: 'bg-blue-600' },
            { label: 'Net Growth', value: netGain, fmt: fmtCur(cur, netGain), color: 'bg-emerald-500' },
          ] : undefined,
        };
      },
      ex1: { currency: '$', beginVal: 10000, endVal: 25000, years: 5 },
      ex2: { currency: '₹', beginVal: 100000, endVal: 175000, years: 3 },
      ex1Note: 'Growing $10,000 to $25,000 in 5 years equals a 20.11% CAGR.',
      ex2Note: 'Growing ₹1,00,000 to ₹1,75,000 over 3 years equals a 20.51% CAGR.',
      faqQ: 'Why is CAGR lower than average simple annual return?',
      faqA: 'Because CAGR accounts for compounding base effects rather than dividing total return linearly by years.',
      related: ['compound-interest-calculator', 'sip-calculator', 'roi-calculator'],
    },
    {
      id: 'roi-calculator',
      name: 'ROI (Return on Investment) Calculator',
      hiName: 'ROI (निवेश पर प्रतिफल) कैलकुलेटर',
      hiDesc: 'निवेश लागत और अंतिम रिटर्न से शुद्ध लाभ, ROI % और वार्षिक ROI निकालें।',
      sub: 'Investment Returns',
      desc: 'Calculate Return on Investment (ROI %), net profit, annualized ROI, and capital recovery multiple from initial cost and returned value.',
      fullDesc: 'The ROI Calculator evaluates profitability of any capital outlay by dividing net profit by total investment cost and computing annualized efficiency.',
      purpose: 'Measure profitability of marketing campaigns, stock trades, property flips, or business projects.',
      usedFor: 'Capital budgeting, ad-spend ROI, and asset investment comparison.',
      whyUseful: 'Adds annualized ROI alongside raw ROI% so short-term vs multi-year projects can be compared fairly.',
      who: 'Founders, marketers, investors, and project managers.',
      how: 'Computes Net Gain = Returned − Invested, ROI = (Net Gain / Invested) × 100, and annualized geometric rate.',
      howUse: 'Enter Amount Invested, Amount Returned, and Investment Duration (Years).',
      formula: 'ROI % = ((Returned − Invested) / Invested) × 100',
      interp: 'Positive ROI indicates net profit above cost; verify annualized ROI for multi-year horizons.',
      limit: 'Does not adjust for opportunity cost or interim cash-flow timing.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'invested', label: 'Amount Invested', def: 5000, gtZero: true },
        { name: 'returned', label: 'Amount Returned', def: 7200, min: 0 },
        { name: 'years', label: 'Duration (Years)', def: 2, gtZero: true, max: 100 },
      ],
      compute: (v, cur) => {
        const gain = v.returned - v.invested;
        const roi = (gain / v.invested) * 100;
        const ann = (Math.pow(v.returned / v.invested, 1 / v.years) - 1) * 100;
        return {
          primaryLabel: 'Return on Investment (ROI)',
          primaryValue: `${roi.toFixed(2)}%`,
          subtitle: `Net Gain: ${fmtCur(cur, gain)} · Annualized: ${ann.toFixed(2)}%/yr`,
          metrics: [
            { label: 'Net Profit / Loss', value: fmtCur(cur, gain), highlight: true },
            { label: 'Annualized ROI', value: `${ann.toFixed(2)}%` },
            { label: 'Capital Multiple', value: `${(v.returned / v.invested).toFixed(2)}×` },
          ],
          steps: [
            { title: 'Net Gain', expr: `${v.returned} − ${v.invested}`, res: fmtCur(cur, gain) },
            { title: 'Compute ROI %', expr: `(${gain} / ${v.invested}) × 100`, res: `${roi.toFixed(2)}%` },
          ],
          subFormula: `((${v.returned} − ${v.invested}) / ${v.invested}) × 100`,
        };
      },
      ex1: { currency: '$', invested: 5000, returned: 7200, years: 2 },
      ex2: { currency: '$', invested: 10000, returned: 15000, years: 1 },
      ex1Note: '$5,000 returning $7,200 over 2 years is 44% total ROI (20% annualized).',
      ex2Note: '$10,000 returning $15,000 in 1 year yields 50% ROI.',
      faqQ: 'What is a good ROI?',
      faqA: 'A good ROI depends on risk and holding time—equity index benchmarks historically average 7%–10% annualized.',
      related: ['cagr-calculator', 'profit-loss-calculator', 'payback-period-calculator'],
    },
    {
      id: 'lumpsum-investment-calculator',
      name: 'Lumpsum Investment Calculator',
      hiName: 'एकमुश्त (लम्पसम) निवेश कैलकुलेटर',
      hiDesc: 'एकमुश्त निवेश पर अनुमानित वार्षिक रिटर्न के आधार पर भविष्य मूल्य और कुल लाभ निकालें।',
      sub: 'Mutual Funds & Wealth',
      desc: 'Project future value and compounded capital gains on a one-time lumpsum investment across annual compounding.',
      fullDesc: 'Computes the maturity value of a single upfront investment compounding annually over a target number of years.',
      purpose: 'Forecast long-term growth of one-time bonuses, inheritances, or portfolio allocations.',
      usedFor: 'Mutual fund lumpsum projections and long-term wealth planning.',
      whyUseful: 'Demonstrates the exponential power of time horizon at different return rates.',
      who: 'Investors and wealth planners.',
      how: 'Applies FV = P × (1 + r)^t.',
      howUse: 'Enter Lumpsum Amount, Expected Return %, and Years.',
      formula: 'FV = P × (1 + r/100)^t',
      interp: 'Compare against SIP Calculator to evaluate lumpsum vs staggered investing.',
      limit: 'Assumes steady annual compounding without interim withdrawals.',
      hasCurrency: true,
      defaultCur: '₹',
      inputs: [
        { name: 'principal', label: 'Lumpsum Investment', def: 100000, gtZero: true },
        { name: 'rate', label: 'Expected Annual Return (%)', def: 12, min: 0, max: 60 },
        { name: 'years', label: 'Time Horizon (Years)', def: 10, gtZero: true, max: 80 },
      ],
      compute: (v, cur) => {
        const fv = v.principal * Math.pow(1 + v.rate / 100, v.years);
        const gain = fv - v.principal;
        return {
          primaryLabel: 'Projected Lumpsum Value',
          primaryValue: fmtCur(cur, fv),
          subtitle: `Capital Gain: ${fmtCur(cur, gain)}`,
          metrics: [
            { label: 'Invested Amount', value: fmtCur(cur, v.principal) },
            { label: 'Wealth Gained', value: fmtCur(cur, gain), highlight: true },
            { label: 'Multiple', value: `${(fv / v.principal).toFixed(2)}×` },
          ],
          steps: [
            { title: 'Compute Growth Factor', expr: `(1 + ${v.rate}/100)^${v.years}`, res: Math.pow(1 + v.rate / 100, v.years).toFixed(5) },
            { title: 'Multiply by Principal', expr: `${v.principal} × factor`, res: fmtCur(cur, fv) },
          ],
          subFormula: `${v.principal} × (1 + ${v.rate}/100)^${v.years}`,
          breakdown: [
            { label: 'Principal', value: v.principal, fmt: fmtCur(cur, v.principal), color: 'bg-blue-600' },
            { label: 'Gain', value: gain, fmt: fmtCur(cur, gain), color: 'bg-emerald-500' },
          ],
        };
      },
      ex1: { currency: '₹', principal: 100000, rate: 12, years: 10 },
      ex2: { currency: '$', principal: 25000, rate: 8, years: 20 },
      ex1Note: '₹1,00,000 at 12% for 10 years grows to ₹3,10,584.82.',
      ex2Note: '$25,000 at 8% over 20 years grows to $116,523.93.',
      faqQ: 'When is lumpsum better than SIP?',
      faqA: 'Statistically in rising markets, deploying idle cash earlier maximizes compounding time, while SIP reduces timing risk.',
      relatedTools: ['sip-calculator', 'compound-interest-calculator', 'cagr-calculator'],
    },
    {
      id: 'fd-calculator',
      name: 'Fixed Deposit (FD) Calculator',
      hiName: 'सावधि जमा (FD) कैलकुलेटर',
      hiDesc: 'बैंक एफडी की परिपक्वता राशि, अर्जित ब्याज और त्रैमासिक चक्रवृद्धि लाभ की गणना करें।',
      sub: 'Savings & Deposits',
      desc: 'Calculate Fixed Deposit maturity value and quarterly compounded interest earned across bank deposit tenures.',
      fullDesc: 'Models standard bank Fixed Deposit (FD) and Certificate of Deposit (CD) returns using quarterly compounding.',
      purpose: 'Check exact bank FD maturity payouts before locking capital.',
      usedFor: 'Comparing bank FD interest slabs and senior citizen rates.',
      whyUseful: 'Uses banking-standard quarterly compounding (4×/year) automatically.',
      who: 'Savers, retirees, and conservative investors.',
      how: 'Computes A = P × (1 + r/4)^(4×t).',
      howUse: 'Enter Deposit Principal, Annual Interest Rate %, and Tenure in Years.',
      formula: 'A = P × (1 + r / 400)^(4 × t)',
      interp: 'Remember that FD interest is generally taxable at your income slab rate.',
      limit: 'TDS/income tax deductions are not subtracted.',
      hasCurrency: true,
      defaultCur: '₹',
      inputs: [
        { name: 'principal', label: 'Deposit Amount', def: 200000, gtZero: true },
        { name: 'rate', label: 'Annual Interest Rate (%)', def: 7.25, min: 0, max: 30 },
        { name: 'years', label: 'Tenure (Years)', def: 5, gtZero: true, max: 50 },
      ],
      compute: (v, cur) => {
        const maturity = v.principal * Math.pow(1 + v.rate / 400, 4 * v.years);
        const interest = maturity - v.principal;
        const ear = (Math.pow(1 + v.rate / 400, 4) - 1) * 100;
        return {
          primaryLabel: 'FD Maturity Amount',
          primaryValue: fmtCur(cur, maturity),
          subtitle: `Interest Earned: ${fmtCur(cur, interest)}`,
          metrics: [
            { label: 'Deposit Principal', value: fmtCur(cur, v.principal) },
            { label: 'Interest Earned', value: fmtCur(cur, interest), highlight: true },
            { label: 'Effective Annual Yield', value: `${ear.toFixed(2)}%` },
          ],
          steps: [
            { title: 'Quarterly Compounding Factor', expr: `(1 + ${v.rate}/400)^${4 * v.years}`, res: Math.pow(1 + v.rate / 400, 4 * v.years).toFixed(5) },
            { title: 'Maturity Amount', expr: `${v.principal} × factor`, res: fmtCur(cur, maturity) },
          ],
          subFormula: `${v.principal} × (1 + ${v.rate}/400)^(${4 * v.years})`,
        };
      },
      ex1: { currency: '₹', principal: 200000, rate: 7.25, years: 5 },
      ex2: { currency: '$', principal: 10000, rate: 5, years: 3 },
      ex1Note: '₹2,00,000 at 7.25% quarterly for 5 years matures to ₹2,86,451.78.',
      ex2Note: '$10,000 CD at 5% quarterly for 3 years matures to $11,607.55.',
      faqQ: 'How often do banks compound FD interest?',
      faqA: 'Most Indian and global retail banks compound cumulative Fixed Deposits quarterly (every 3 months).',
      relatedTools: ['rd-calculator', 'ppf-calculator', 'compound-interest-calculator'],
    },
    {
      id: 'rd-calculator',
      name: 'Recurring Deposit (RD) Calculator',
      hiName: 'आवर्ती जमा (RD) कैलकुलेटर',
      hiDesc: 'मासिक आवर्ती जमा (RD) की परिपक्वता राशि, कुल जमा और ब्याज की गणना करें।',
      sub: 'Savings & Deposits',
      desc: 'Calculate Recurring Deposit (RD) maturity amount, total monthly deposits, and quarterly compounded interest.',
      fullDesc: 'Computes the maturity payout of fixed monthly RD installments using standard banking quarterly compounding.',
      purpose: 'Forecast guaranteed monthly bank savings plans.',
      usedFor: 'Short-to-medium term recurring savings goals.',
      whyUseful: 'Models quarterly bank compounding on monthly installments accurately.',
      who: 'Salaried savers and families building disciplined cash reserves.',
      how: 'Accumulates each monthly installment compounded quarterly over remaining months.',
      howUse: 'Enter Monthly Deposit, Annual Interest Rate %, and Tenure in Months.',
      formula: 'Σ Deposit × (1 + r/400)^(remaining_months / 3)',
      interp: 'Compare RD maturity against SIP projections to evaluate fixed-income vs equity goals.',
      limit: 'Assumes timely monthly deposits with zero penalty deductions.',
      hasCurrency: true,
      defaultCur: '₹',
      inputs: [
        { name: 'monthly', label: 'Monthly Deposit', def: 5000, gtZero: true },
        { name: 'rate', label: 'Annual Interest Rate (%)', def: 7, min: 0, max: 30 },
        { name: 'months', label: 'Tenure (Months)', def: 36, min: 3, max: 360, int: true },
      ],
      compute: (v, cur) => {
        let total = 0;
        const n = Math.round(v.months);
        for (let m = 0; m < n; m++) {
          const quartersRem = (n - m) / 3;
          total += v.monthly * Math.pow(1 + v.rate / 400, quartersRem);
        }
        const deposited = v.monthly * n;
        const interest = total - deposited;
        return {
          primaryLabel: 'RD Maturity Value',
          primaryValue: fmtCur(cur, total),
          subtitle: `Total Deposited: ${fmtCur(cur, deposited)} · Interest: ${fmtCur(cur, interest)}`,
          metrics: [
            { label: 'Total Deposited', value: fmtCur(cur, deposited) },
            { label: 'Interest Earned', value: fmtCur(cur, interest), highlight: true },
            { label: 'Installments', value: String(n) },
          ],
          steps: [
            { title: 'Sum Monthly Deposits', expr: `${v.monthly} × ${n}`, res: fmtCur(cur, deposited) },
            { title: 'Accumulate Quarterly Interest', expr: `${n} deposits at ${v.rate}%`, res: fmtCur(cur, total) },
          ],
          subFormula: `Monthly=${v.monthly}, Rate=${v.rate}%, Months=${n}`,
        };
      },
      ex1: { currency: '₹', monthly: 5000, rate: 7, months: 36 },
      ex2: { currency: '₹', monthly: 10000, rate: 6.5, months: 24 },
      ex1Note: '₹5,000/month for 36 months at 7% yields ₹2,00,829.88 maturity.',
      ex2Note: '₹10,000/month for 24 months at 6.5% builds ₹2,56,876+.',
      faqQ: 'Are RD returns guaranteed?',
      faqA: 'Yes, bank RD interest rates are locked at account opening for the selected tenure.',
      relatedTools: ['fd-calculator', 'sip-calculator', 'ppf-calculator'],
    },
    {
      id: 'ppf-calculator',
      name: 'PPF Calculator (15-Year Tax-Free)',
      hiName: 'पीपीएफ (PPF) कैलकुलेटर',
      hiDesc: 'वार्षिक पीपीएफ निवेश की 15+ वर्षीय परिपक्वता राशि और कर-मुक्त ब्याज निकालें।',
      sub: 'Savings & Retirement',
      desc: 'Estimate Public Provident Fund (PPF) maturity balance, total principal deposited, and tax-exempt compounded interest over 15–50 years.',
      fullDesc: 'Calculates long-term PPF savings growth compounded annually over the 15-year lock-in and optional 5-year extension blocks.',
      purpose: 'Plan tax-advantaged long-term sovereign retirement savings.',
      usedFor: 'Annual PPF contribution planning and retirement corpus forecasting.',
      whyUseful: 'Models annual compounding cleanly across 15+ year blocks.',
      who: 'Taxpayers and conservative long-term savers.',
      how: 'Applies annual annuity-due compounding FV = P × [((1+r)^n − 1)/r] × (1+r).',
      howUse: 'Enter Yearly Deposit, PPF Interest Rate %, and Tenure (15+ years).',
      formula: 'FV = P × [((1+r)^n − 1) / r] × (1+r)',
      interp: 'Deposits made before April 5 maximize full-year interest accrual.',
      limit: 'Government PPF rate is reviewed quarterly; assumes constant rate.',
      hasCurrency: true,
      defaultCur: '₹',
      inputs: [
        { name: 'yearly', label: 'Yearly Investment', def: 150000, gtZero: true, max: 150000 },
        { name: 'rate', label: 'Annual Interest Rate (%)', def: 7.1, min: 1, max: 20 },
        { name: 'years', label: 'Duration (Years)', def: 15, min: 15, max: 50, int: true },
      ],
      compute: (v, cur) => {
        const r = v.rate / 100;
        const fv = v.yearly * ((Math.pow(1 + r, v.years) - 1) / r) * (1 + r);
        const inv = v.yearly * v.years;
        return {
          primaryLabel: 'PPF Maturity Value',
          primaryValue: fmtCur(cur, fv),
          subtitle: `Total Interest: ${fmtCur(cur, fv - inv)}`,
          metrics: [
            { label: 'Total Invested', value: fmtCur(cur, inv) },
            { label: 'Tax-Free Interest', value: fmtCur(cur, fv - inv), highlight: true },
            { label: 'Multiplier', value: `${(fv / inv).toFixed(2)}×` },
          ],
          steps: [
            { title: 'Total Annual Contributions', expr: `${v.yearly} × ${v.years}`, res: fmtCur(cur, inv) },
            { title: 'Compound at Annual PPF Rate', expr: `${v.rate}% annually`, res: fmtCur(cur, fv) },
          ],
          subFormula: `${v.yearly} × [((1+${r})^${v.years} − 1)/${r}] × (1+${r})`,
        };
      },
      ex1: { currency: '₹', yearly: 150000, rate: 7.1, years: 15 },
      ex2: { currency: '₹', yearly: 100000, rate: 7.1, years: 20 },
      ex1Note: 'Max ₹1.5L/year for 15 years at 7.1% builds ₹40,68,209.',
      ex2Note: 'Extending 5 years with ₹1L/year builds ₹44.38L+.',
      faqQ: 'Can PPF be extended beyond 15 years?',
      faqA: 'Yes, in 5-year blocks with or without fresh contributions.',
      relatedTools: ['fd-calculator', 'retirement-corpus-calculator', 'sip-calculator'],
    },
    {
      id: 'rule-of-72-calculator',
      name: 'Rule of 72 Doubling Time Calculator',
      hiName: 'नियम 72 (पैसा दोगुना समय) कैलकुलेटर',
      hiDesc: 'निवेश को दोगुना होने में लगने वाले अनुमानित और सटीक वर्षों की गणना करें।',
      sub: 'Investment Shortcuts',
      desc: 'Calculate approximate (Rule of 72) and exact logarithmic years required to double your money at any compound return rate.',
      fullDesc: 'Compares the classic mental Rule of 72 approximation against the exact natural-logarithm doubling formula ln(2) / ln(1+r).',
      purpose: 'Quickly estimate how fast investments double or inflation halves purchasing power.',
      usedFor: 'Portfolio return comparisons and inflation doubling checks.',
      whyUseful: 'Shows both the Rule-of-72 mental shortcut and the exact mathematical doubling duration.',
      who: 'Investors, educators, and personal finance learners.',
      how: 'Computes 72 / r and exact ln(2) / ln(1 + r/100).',
      howUse: 'Enter Annual Interest/Return Rate % and click Calculate.',
      formula: 'Rule of 72: 72 / R  |  Exact: ln(2) / ln(1 + R/100)',
      interp: 'Rule of 72 is accurate within 1–2% for rates between 5% and 12%.',
      limit: 'Assumes steady annual compounding without taxes or fees.',
      inputs: [{ name: 'rate', label: 'Annual Return / Growth Rate (%)', def: 9, gtZero: true, max: 200 }],
      compute: (v) => {
        const approx = 72 / v.rate;
        const exact = Math.log(2) / Math.log(1 + v.rate / 100);
        const triple = Math.log(3) / Math.log(1 + v.rate / 100);
        return {
          primaryLabel: 'Exact Doubling Time',
          primaryValue: `${exact.toFixed(2)} years`,
          subtitle: `Rule of 72 Estimate: ${approx.toFixed(2)} years`,
          metrics: [
            { label: 'Rule of 72 Approx.', value: `${approx.toFixed(2)} yrs`, highlight: true },
            { label: 'Exact Doubling (2×)', value: `${exact.toFixed(2)} yrs` },
            { label: 'Exact Tripling (3×)', value: `${triple.toFixed(2)} yrs` },
            { label: 'Approximation Error', value: `${Math.abs(approx - exact).toFixed(3)} yrs` },
          ],
          steps: [
            { title: 'Rule of 72 Shortcut', expr: `72 ÷ ${v.rate}`, res: `${approx.toFixed(2)} yrs` },
            { title: 'Exact Logarithm Formula', expr: `ln(2) ÷ ln(1 + ${v.rate}/100)`, res: `${exact.toFixed(2)} yrs` },
          ],
          subFormula: `ln(2) / ln(1 + ${v.rate / 100})`,
        };
      },
      ex1: { rate: 9 },
      ex2: { rate: 12 },
      ex1Note: 'At 9%, Rule of 72 predicts 8.00 years vs 8.04 years exact.',
      ex2Note: 'At 12%, money doubles in ~6.12 years.',
      faqQ: 'Does Rule of 72 work for inflation too?',
      faqA: 'Yes—dividing 72 by the annual inflation rate shows how many years until prices double.',
      relatedTools: ['compound-interest-calculator', 'cagr-calculator', 'inflation-calculator'],
    },
    {
      id: 'inflation-calculator',
      name: 'Inflation & Purchasing Power Calculator',
      hiName: 'मुद्रास्फीति (महंगाई) कैलकुलेटर',
      hiDesc: 'भविष्य की कीमतों और वर्तमान राशि की वास्तविक क्रय शक्ति (Purchasing Power) पर महंगाई का असर देखें।',
      sub: 'Macro & Personal Finance',
      desc: 'Calculate future inflation-adjusted cost of goods and the eroded real purchasing power of current money over time.',
      fullDesc: 'Models compound price escalation Future Cost = Present × (1+i)^t alongside present-day purchasing power equivalent Present / (1+i)^t.',
      purpose: 'Set realistic retirement targets and adjust financial goals for inflation.',
      usedFor: 'Retirement budgeting, tuition inflation planning, and salary growth comparisons.',
      whyUseful: 'Shows both future nominal cost and eroded purchasing power simultaneously.',
      who: 'Savers, retirees, parents, and financial analysts.',
      how: 'Compounds the annual inflation rate geometrically across the chosen years.',
      howUse: 'Enter Current Amount, Annual Inflation Rate %, and Years.',
      formula: 'Future Cost = A × (1 + i)^t; Real Value = A / (1 + i)^t',
      interp: 'Even modest 5% inflation halves cash purchasing power in ~14.2 years.',
      limit: 'Uses a uniform average inflation rate; real CPI baskets fluctuate yearly.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'amount', label: 'Current Amount / Expense', def: 1000, gtZero: true },
        { name: 'inflation', label: 'Annual Inflation Rate (%)', def: 5, min: 0, max: 100 },
        { name: 'years', label: 'Years Ahead', def: 15, gtZero: true, max: 100 },
      ],
      compute: (v, cur) => {
        const factor = Math.pow(1 + v.inflation / 100, v.years);
        const futureCost = v.amount * factor;
        const purchasingPower = v.amount / factor;
        return {
          primaryLabel: `Future Cost in ${v.years} Years`,
          primaryValue: fmtCur(cur, futureCost),
          subtitle: `Real Purchasing Power of ${fmtCur(cur, v.amount)}: ${fmtCur(cur, purchasingPower)}`,
          metrics: [
            { label: 'Eroded Purchasing Power', value: fmtCur(cur, purchasingPower), highlight: true },
            { label: 'Cumulative Price Multiplier', value: `${factor.toFixed(3)}×` },
            { label: 'Total Purchasing Loss', value: `${((1 - 1 / factor) * 100).toFixed(1)}%` },
          ],
          steps: [
            { title: 'Compute Inflation Factor', expr: `(1 + ${v.inflation}/100)^${v.years}`, res: factor.toFixed(4) },
            { title: 'Project Future Equivalent Cost', expr: `${v.amount} × ${factor.toFixed(4)}`, res: fmtCur(cur, futureCost) },
          ],
          subFormula: `${v.amount} × (1 + ${v.inflation / 100})^${v.years}`,
        };
      },
      ex1: { currency: '$', amount: 1000, inflation: 5, years: 15 },
      ex2: { currency: '₹', amount: 50000, inflation: 6, years: 20 },
      ex1Note: 'At 5% inflation, $1,000 of goods costs $2,078.93 in 15 years.',
      ex2Note: 'At 6% inflation over 20 years, monthly ₹50,000 expenses rise to ₹1,60,356.77.',
      faqQ: 'How should I factor inflation into retirement savings?',
      faqA: 'Subtract expected inflation from expected nominal investment return to plan in real today-dollar terms.',
      relatedTools: ['retirement-corpus-calculator', 'fire-calculator', 'rule-of-72-calculator'],
    },
    {
      id: 'retirement-corpus-calculator',
      name: 'Retirement Corpus Calculator',
      hiName: 'सेवानिवृत्ति फंड (रिटायरमेंट) कैलकुलेटर',
      hiDesc: 'वर्तमान मासिक खर्च, महंगाई और आयु के अनुसार आवश्यक रिटायरमेंट कॉर्पस निकालें।',
      sub: 'Retirement Planning',
      desc: 'Estimate required retirement nest egg using inflation-adjusted monthly living expenses and post-retirement real return annuity.',
      fullDesc: 'Projects monthly expenses from current age to retirement age under inflation, then computes the corpus required to fund retirement years sustainably.',
      purpose: 'Calculate how much capital you need accumulated by retirement day.',
      usedFor: 'Long-term retirement goal sizing and pension gap checks.',
      whyUseful: 'Links current expenses, inflation before retirement, and post-retirement drawdown rate in one transparent step.',
      who: 'Working professionals and retirement planners.',
      how: 'Inflates monthly expenses to retirement age, then applies present-value annuity using real post-retirement return.',
      howUse: 'Enter Current Age, Retirement Age, Life Expectancy, Monthly Expenses, Inflation %, and Post-Retirement Return %.',
      formula: 'Expense_Retire = Expense_Now × (1+inf)^(Ret−Age); Corpus = PV of Retirement Annuity',
      interp: 'Review both monthly expense at retirement and required corpus to calibrate monthly SIP savings.',
      limit: 'Simplified constant-rate deterministic model; excludes taxes and healthcare spikes.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'currentAge', label: 'Current Age', def: 30, min: 18, max: 80, int: true },
        { name: 'retireAge', label: 'Retirement Age', def: 60, min: 25, max: 90, int: true },
        { name: 'lifeExp', label: 'Life Expectancy Age', def: 85, min: 50, max: 110, int: true },
        { name: 'monthlyExp', label: 'Current Monthly Expenses', def: 3000, gtZero: true },
        { name: 'inflation', label: 'Expected Inflation (%)', def: 4, min: 0, max: 20 },
        { name: 'postReturn', label: 'Post-Retirement Return (%)', def: 7, min: 0.1, max: 25 },
      ],
      compute: (v, cur) => {
        const yrsToRet = Math.max(1, v.retireAge - v.currentAge);
        const yrsInRet = Math.max(1, v.lifeExp - v.retireAge);
        const expAtRet = v.monthlyExp * Math.pow(1 + v.inflation / 100, yrsToRet);
        const realAnnual = (1 + v.postReturn / 100) / (1 + v.inflation / 100) - 1;
        const rMo = realAnnual / 12;
        const nMo = yrsInRet * 12;
        const corpus = Math.abs(rMo) < 1e-6 ? expAtRet * nMo : expAtRet * ((1 - Math.pow(1 + rMo, -nMo)) / rMo);
        return {
          primaryLabel: 'Required Retirement Corpus',
          primaryValue: fmtCur(cur, corpus),
          subtitle: `Projected Monthly Expense at Age ${v.retireAge}: ${fmtCur(cur, expAtRet)}`,
          metrics: [
            { label: 'Years Until Retirement', value: `${yrsToRet} yrs` },
            { label: 'Retirement Duration', value: `${yrsInRet} yrs` },
            { label: 'Monthly Need at Retirement', value: fmtCur(cur, expAtRet), highlight: true },
            { label: 'Real Return Rate', value: `${(realAnnual * 100).toFixed(2)}%/yr` },
          ],
          steps: [
            { title: 'Inflate Monthly Expenses to Retirement', expr: `${v.monthlyExp} × (1+${v.inflation}/100)^${yrsToRet}`, res: fmtCur(cur, expAtRet) },
            { title: 'Compute Present Value for Retirement Span', expr: `${yrsInRet * 12} months at ${(realAnnual * 100).toFixed(2)}% real`, res: fmtCur(cur, corpus) },
          ],
          subFormula: `Expense@Ret=${fmtCur(cur, expAtRet)}, RealRate=${(realAnnual * 100).toFixed(2)}%, N=${nMo}mo`,
        };
      },
      ex1: { currency: '$', currentAge: 30, retireAge: 60, lifeExp: 85, monthlyExp: 3000, inflation: 4, postReturn: 7 },
      ex2: { currency: '₹', currentAge: 35, retireAge: 60, lifeExp: 85, monthlyExp: 60000, inflation: 6, postReturn: 8 },
      ex1Note: '30-year-old spending $3,000/mo today needs ~$2.05M at age 60.',
      ex2Note: '35-year-old spending ₹60,000/mo at 6% inflation needs ~₹6.14 Cr at age 60.',
      faqQ: 'Why use real return post-retirement?',
      faqA: 'Because your living expenses keep rising with inflation during retirement, so your corpus needs real inflation-adjusted returns.',
      relatedTools: ['fire-calculator', 'sip-calculator', 'inflation-calculator'],
    },
    {
      id: 'fire-calculator',
      name: 'FIRE (Financial Independence) Calculator',
      hiName: 'FIRE (वित्तीय स्वतंत्रता) कैलकुलेटर',
      hiDesc: 'सालाना खर्च और सुरक्षित निकासी दर (SWR) के आधार पर वित्तीय स्वतंत्रता लक्ष्य निकालें।',
      sub: 'Retirement Planning',
      desc: 'Calculate your Financial Independence Retire Early (FIRE) target number, Lean/Fat FIRE tiers, and years remaining based on savings rate.',
      fullDesc: 'Applies the Safe Withdrawal Rate (SWR, commonly 4% or 3.5%) to determine your FIRE corpus and iteratively simulates portfolio growth until financial independence.',
      purpose: 'Determine your exact FIRE number and how savings rate accelerates early retirement.',
      usedFor: 'Early retirement planning and savings rate optimization.',
      whyUseful: 'Computes Lean FIRE (75%), Standard FIRE (100%), Fat FIRE (150%), and simulated years to reach target.',
      who: 'FIRE community members, engineers, and aggressive savers.',
      how: 'FIRE Target = Annual Expenses / (SWR/100); simulates annual portfolio compounding + annual savings.',
      howUse: 'Enter Annual Expenses, Current Net Worth, Annual Savings, Expected Return %, and Safe Withdrawal Rate %.',
      formula: 'FIRE Number = Annual Expenses ÷ (SWR / 100)',
      interp: 'Higher savings rate dramatically cuts years to FIRE by simultaneously lowering expenses and raising contributions.',
      limit: 'Deterministic return model; real retirement planning benefits from sequence-risk buffers.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'annualExp', label: 'Annual Living Expenses', def: 48000, gtZero: true },
        { name: 'currentSaved', label: 'Current Invested Portfolio', def: 100000, min: 0 },
        { name: 'annualSave', label: 'Annual Savings Contribution', def: 36000, min: 0 },
        { name: 'realReturn', label: 'Expected Real Return (%)', def: 6, min: 0.5, max: 30 },
        { name: 'swr', label: 'Safe Withdrawal Rate (%)', def: 4, min: 1, max: 10 },
      ],
      compute: (v, cur) => {
        const fire = v.annualExp / (v.swr / 100);
        let bal = v.currentSaved;
        let yrs = 0;
        while (bal < fire && yrs < 80 && (v.annualSave > 0 || bal > 0)) {
          bal = bal * (1 + v.realReturn / 100) + v.annualSave;
          yrs++;
        }
        return {
          primaryLabel: 'Standard FIRE Target',
          primaryValue: fmtCur(cur, fire),
          subtitle: bal >= fire ? `Estimated Years to FIRE: ${yrs} years` : 'Increase savings rate to reach target within 80 yrs',
          metrics: [
            { label: 'Years to FIRE', value: bal >= fire ? `${yrs} yrs` : '> 80 yrs', highlight: true },
            { label: 'Lean FIRE (75%)', value: fmtCur(cur, fire * 0.75) },
            { label: 'Fat FIRE (150%)', value: fmtCur(cur, fire * 1.5) },
            { label: 'Current Progress', value: `${Math.min(100, (v.currentSaved / fire) * 100).toFixed(1)}%` },
          ],
          steps: [
            { title: 'Divide Expenses by SWR', expr: `${v.annualExp} ÷ (${v.swr}/100)`, res: fmtCur(cur, fire) },
            { title: 'Simulate Real Portfolio Growth', expr: `Start ${v.currentSaved} + ${v.annualSave}/yr @ ${v.realReturn}%`, res: `${yrs} years` },
          ],
          subFormula: `${v.annualExp} / ${v.swr / 100} = ${fmtCur(cur, fire)}`,
        };
      },
      ex1: { currency: '$', annualExp: 48000, currentSaved: 100000, annualSave: 36000, realReturn: 6, swr: 4 },
      ex2: { currency: '₹', annualExp: 1200000, currentSaved: 2500000, annualSave: 1000000, realReturn: 6, swr: 3.5 },
      ex1Note: 'At $48k annual expenses and 4% SWR, FIRE target is $1,200,000 (~15 years).',
      ex2Note: 'At ₹12L annual expense and 3.5% SWR, corpus target is ₹3.43 Cr.',
      faqQ: 'What is the 4% Rule?',
      faqA: 'Derived from the Trinity Study, withdrawing 4% of initial retirement portfolio (adjusted for inflation) historically survived 30-year horizons.',
      relatedTools: ['retirement-corpus-calculator', 'sip-calculator', 'savings-goal-calculator'],
    },
    {
      id: 'break-even-calculator',
      name: 'Break-Even Point Calculator',
      hiName: 'ब्रेक-ईवन (लागत-बराबर) कैलकुलेटर',
      hiDesc: 'निश्चित लागत, प्रति यूनिट लागत और विक्रय मूल्य से ब्रेक-ईवन इकाइयाँ और राजस्व निकालें।',
      sub: 'Business & SaaS',
      desc: 'Calculate exact break-even unit sales, break-even revenue, contribution margin per unit, and contribution margin ratio.',
      fullDesc: 'Helps business owners determine the exact sales volume where total revenue covers fixed overhead plus variable unit costs.',
      purpose: 'Validate pricing viability before launching a product or signing a commercial lease.',
      usedFor: 'Product pricing, startup financial modeling, and event ticketing.',
      whyUseful: 'Surfaces contribution margin per unit and exact revenue floor instantaneously.',
      who: 'Entrepreneurs, product managers, and small business owners.',
      how: 'Divides Fixed Costs by Unit Contribution Margin (Selling Price − Variable Cost).',
      howUse: 'Enter Monthly/Total Fixed Costs, Variable Cost per Unit, and Selling Price per Unit.',
      formula: 'Break-Even Units = Fixed Costs ÷ (Price − Variable Cost)',
      interp: 'Every unit sold beyond break-even adds the contribution margin directly to operating profit.',
      limit: 'Assumes constant variable cost and single selling price without bulk discounts.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'fixed', label: 'Total Fixed Costs', def: 15000, min: 0 },
        { name: 'varCost', label: 'Variable Cost per Unit', def: 18, min: 0 },
        { name: 'price', label: 'Selling Price per Unit', def: 48, gtZero: true },
      ],
      compute: (v, cur) => {
        const cm = v.price - v.varCost;
        const units = cm > 0 ? Math.ceil(v.fixed / cm) : Infinity;
        const exactUnits = cm > 0 ? v.fixed / cm : Infinity;
        const rev = cm > 0 ? exactUnits * v.price : Infinity;
        const cmRatio = (cm / v.price) * 100;
        return {
          primaryLabel: 'Break-Even Sales Volume',
          primaryValue: cm > 0 ? `${units.toLocaleString('en-US')} units` : 'Never (Price <= Variable Cost)',
          subtitle: cm > 0 ? `Break-Even Revenue: ${fmtCur(cur, rev)}` : 'Increase price above variable cost',
          metrics: [
            { label: 'Contribution Margin/Unit', value: fmtCur(cur, cm), highlight: true },
            { label: 'Contribution Margin %', value: `${cmRatio.toFixed(2)}%` },
            { label: 'Break-Even Revenue', value: cm > 0 ? fmtCur(cur, rev) : 'N/A' },
            { label: 'Exact Fractional Units', value: cm > 0 ? exactUnits.toFixed(2) : '∞' },
          ],
          steps: [
            { title: 'Contribution Margin per Unit', expr: `${v.price} − ${v.varCost}`, res: fmtCur(cur, cm) },
            { title: 'Divide Fixed Costs', expr: `${v.fixed} ÷ ${cm}`, res: cm > 0 ? `${exactUnits.toFixed(2)} units` : 'N/A' },
          ],
          subFormula: `${v.fixed} / (${v.price} − ${v.varCost})`,
        };
      },
      ex1: { currency: '$', fixed: 15000, varCost: 18, price: 48 },
      ex2: { currency: '₹', fixed: 100000, varCost: 250, price: 750 },
      ex1Note: 'With $15,000 fixed costs and $30 margin/unit, break-even is exactly 500 units.',
      ex2Note: '₹1,00,000 fixed costs at ₹500 margin/unit breaks even at 200 units.',
      faqQ: 'What happens if selling price equals variable cost?',
      faqA: 'Contribution margin is zero, meaning fixed overhead can never be recovered.',
      relatedTools: ['profit-loss-calculator', 'gross-margin-calculator', 'roi-calculator'],
    },
    {
      id: 'gross-margin-calculator',
      name: 'Gross Margin & Markup Calculator',
      hiName: 'सकल मार्जिन और मार्कअप कैलकुलेटर',
      hiDesc: 'लागत और राजस्व से सकल लाभ, ग्रॉस मार्जिन % और मार्कअप % की गणना करें।',
      sub: 'Business & Margin',
      desc: 'Compute gross profit, gross margin percentage, and cost markup percentage from revenue and COGS.',
      fullDesc: 'Distinguishes gross profit margin (percentage of selling price) from cost markup (percentage above COGS) cleanly.',
      purpose: 'Ensure product pricing hits target retail/SaaS gross margin benchmarks.',
      usedFor: 'E-commerce SKU analysis, SaaS gross margin reporting, and wholesale quoting.',
      whyUseful: 'Prevents pricing errors caused by confusing markup with gross margin.',
      who: 'Merchants, CFOs, founders, and sales managers.',
      how: 'Margin % = ((Revenue − Cost)/Revenue)×100; Markup % = ((Revenue − Cost)/Cost)×100.',
      howUse: 'Enter Total Revenue and Cost of Goods Sold (COGS).',
      formula: 'Gross Margin % = ((Rev − COGS) / Rev) × 100',
      interp: 'Gross margin can never reach 100% unless COGS is zero, whereas markup has no upper cap.',
      limit: 'Excludes SG&A operating overhead and corporate taxes.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'revenue', label: 'Total Revenue / Price', def: 1200, gtZero: true },
        { name: 'cogs', label: 'Cost of Goods Sold (COGS)', def: 720, min: 0 },
      ],
      compute: (v, cur) => {
        const gp = v.revenue - v.cogs;
        const margin = (gp / v.revenue) * 100;
        const markup = v.cogs > 0 ? (gp / v.cogs) * 100 : 0;
        return {
          primaryLabel: 'Gross Profit Margin',
          primaryValue: `${margin.toFixed(2)}%`,
          subtitle: `Gross Profit: ${fmtCur(cur, gp)} · Markup: ${markup.toFixed(2)}%`,
          metrics: [
            { label: 'Gross Profit', value: fmtCur(cur, gp), highlight: true },
            { label: 'Markup on Cost', value: `${markup.toFixed(2)}%` },
            { label: 'COGS Share', value: `${((v.cogs / v.revenue) * 100).toFixed(2)}%` },
          ],
          steps: [
            { title: 'Gross Profit', expr: `${v.revenue} − ${v.cogs}`, res: fmtCur(cur, gp) },
            { title: 'Gross Margin %', expr: `(${gp} / ${v.revenue}) × 100`, res: `${margin.toFixed(2)}%` },
          ],
          subFormula: `((${v.revenue} − ${v.cogs}) / ${v.revenue}) × 100`,
        };
      },
      ex1: { currency: '$', revenue: 1200, cogs: 720 },
      ex2: { currency: '$', revenue: 100, cogs: 50 },
      ex1Note: '$1,200 revenue with $720 cost gives 40% gross margin and 66.67% markup.',
      ex2Note: 'Doubling cost ($50 → $100) is a 100% markup and 50% gross margin.',
      faqQ: 'What is a typical SaaS vs retail gross margin?',
      faqA: 'Software/SaaS firms typically target 70%–85% gross margin, while retail averages 25%–50%.',
      relatedTools: ['profit-loss-calculator', 'break-even-calculator', 'discount-calculator'],
    },
    {
      id: 'credit-card-payoff-calculator',
      name: 'Credit Card Payoff Calculator',
      hiName: 'क्रेडिट कार्ड ऋण चुकौती कैलकुलेटर',
      hiDesc: 'क्रेडिट कार्ड बकाया चुकाने में लगने वाले महीने और कुल ब्याज की गणना करें।',
      sub: 'Debt & Credit',
      desc: 'Calculate months to pay off a credit card balance, total interest charges, and payoff date given balance, APR, and monthly payment.',
      fullDesc: 'Simulates month-by-month revolving credit card amortization until balance reaches zero, highlighting interest saved by increasing monthly payments.',
      purpose: 'Escape high-APR revolving debt faster and see true interest cost.',
      usedFor: 'Debt snowball/avalanche budgeting and payoff planning.',
      whyUseful: 'Reveals immediately if your monthly payment fails to even cover monthly accruing interest.',
      who: 'Cardholders paying off revolving balances.',
      how: 'Applies monthly rate r = APR/12/100 iteratively until balance drops to 0.',
      howUse: 'Enter Card Balance, Card APR %, and Planned Monthly Payment.',
      formula: 'Months = −ln(1 − (B × r / P)) / ln(1 + r)',
      interp: 'Paying even slightly above the minimum payment cuts payoff time and interest drastically.',
      limit: 'Assumes no new card purchases and no late fees during payoff.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'balance', label: 'Current Balance', def: 5000, gtZero: true },
        { name: 'apr', label: 'Annual APR (%)', def: 21.9, min: 0, max: 99 },
        { name: 'payment', label: 'Monthly Payment', def: 250, gtZero: true },
      ],
      compute: (v, cur) => {
        const r = v.apr / 12 / 100;
        const firstInt = v.balance * r;
        if (v.payment <= firstInt && r > 0) {
          return {
            primaryLabel: 'Payoff Status',
            primaryValue: 'Never Paid Off',
            subtitle: `Monthly payment must exceed first month interest (${fmtCur(cur, firstInt)})`,
            metrics: [{ label: 'Min. Monthly Interest', value: fmtCur(cur, firstInt), highlight: true }],
            steps: [{ title: 'Compare Payment vs Interest', expr: `${v.payment} <= ${firstInt.toFixed(2)}`, res: 'Balance grows' }],
            subFormula: `Monthly interest = ${fmtCur(cur, firstInt)}`,
          };
        }
        let bal = v.balance;
        let months = 0;
        let totalInt = 0;
        while (bal > 0.005 && months < 600) {
          const intM = bal * r;
          const pay = Math.min(bal + intM, v.payment);
          totalInt += intM;
          bal = bal + intM - pay;
          months++;
        }
        return {
          primaryLabel: 'Time to Debt-Free',
          primaryValue: `${months} months`,
          subtitle: `Total Interest: ${fmtCur(cur, totalInt)} · Total Paid: ${fmtCur(cur, v.balance + totalInt)}`,
          metrics: [
            { label: 'Total Interest Paid', value: fmtCur(cur, totalInt), highlight: true },
            { label: 'Total Cash Outflow', value: fmtCur(cur, v.balance + totalInt) },
            { label: 'First Month Interest', value: fmtCur(cur, firstInt) },
            { label: 'Years Equivalent', value: `${(months / 12).toFixed(1)} yrs` },
          ],
          steps: [
            { title: 'Compute Monthly Rate', expr: `${v.apr}% ÷ 12`, res: `${(r * 100).toFixed(3)}%/mo` },
            { title: 'Simulate Monthly Paydown', expr: `${fmtCur(cur, v.payment)}/mo on ${fmtCur(cur, v.balance)}`, res: `${months} months` },
          ],
          subFormula: `Balance=${v.balance}, APR=${v.apr}%, Payment=${v.payment}`,
        };
      },
      ex1: { currency: '$', balance: 5000, apr: 21.9, payment: 250 },
      ex2: { currency: '$', balance: 5000, apr: 21.9, payment: 450 },
      ex1Note: 'At $250/mo, a $5,000 balance at 21.9% APR takes 25 months and $1,246+ interest.',
      ex2Note: 'Increasing payment to $450/mo clears the debt in 13 months.',
      faqQ: 'Why does credit card debt grow so fast on minimum payments?',
      faqA: 'Typical 2% minimum payments barely exceed monthly 1.8% interest accrual at ~22% APR, stretching payoff across decades.',
      relatedTools: ['emi-calculator', 'loan-calculator', 'debt-to-income-calculator'],
    },
    {
      id: 'debt-to-income-calculator',
      name: 'Debt-to-Income (DTI) Ratio Calculator',
      hiName: 'ऋण-से-आय (DTI) अनुपात कैलकुलेटर',
      hiDesc: 'मासिक आय की तुलना में मासिक ईएमआई और ऋण बोझ का प्रतिशत (DTI) जांचें।',
      sub: 'Credit & Eligibility',
      desc: 'Compute Front-End and Back-End Debt-to-Income (DTI) percentages used by mortgage and personal loan underwriters.',
      fullDesc: 'Measures the percentage of gross monthly income consumed by housing payments and recurring debt obligations.',
      purpose: 'Check loan underwriting readiness before applying for a mortgage or auto loan.',
      usedFor: 'Mortgage pre-qualification and personal debt load monitoring.',
      whyUseful: 'Flags standard lender thresholds (<=36% ideal, <=43% qualified mortgage ceiling).',
      who: 'Homebuyers, borrowers, and personal finance planners.',
      how: 'Divides total monthly debt obligations by gross monthly income × 100.',
      howUse: 'Enter Gross Monthly Income, Housing Payment, and Other Monthly Debt Payments.',
      formula: 'DTI % = ((Housing + Other Monthly Debts) / Gross Income) × 100',
      interp: 'Under 36% DTI is generally considered healthy; above 43% may restrict conventional mortgage approval.',
      limit: 'Uses gross pre-tax income per standard lending guidelines rather than net take-home pay.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'income', label: 'Gross Monthly Income', def: 7500, gtZero: true },
        { name: 'housing', label: 'Monthly Rent / Mortgage', def: 1800, min: 0 },
        { name: 'otherDebt', label: 'Other Monthly Debts (Auto/Cards/Loans)', def: 600, min: 0 },
      ],
      compute: (v, cur) => {
        const totalDebt = v.housing + v.otherDebt;
        const backEnd = (totalDebt / v.income) * 100;
        const frontEnd = (v.housing / v.income) * 100;
        const status = backEnd <= 36 ? 'Healthy (<=36%)' : backEnd <= 43 ? 'Acceptable (<=43%)' : 'Elevated (>43%)';
        return {
          primaryLabel: 'Back-End DTI Ratio',
          primaryValue: `${backEnd.toFixed(1)}%`,
          subtitle: `Assessment: ${status}`,
          metrics: [
            { label: 'Front-End (Housing) DTI', value: `${frontEnd.toFixed(1)}%` },
            { label: 'Total Monthly Debt', value: fmtCur(cur, totalDebt), highlight: true },
            { label: 'Remaining Gross Income', value: fmtCur(cur, v.income - totalDebt) },
          ],
          steps: [
            { title: 'Sum Monthly Obligations', expr: `${v.housing} + ${v.otherDebt}`, res: fmtCur(cur, totalDebt) },
            { title: 'Divide by Gross Monthly Income', expr: `(${totalDebt} ÷ ${v.income}) × 100`, res: `${backEnd.toFixed(1)}%` },
          ],
          subFormula: `(${v.housing} + ${v.otherDebt}) / ${v.income} × 100`,
        };
      },
      ex1: { currency: '$', income: 7500, housing: 1800, otherDebt: 600 },
      ex2: { currency: '₹', income: 120000, housing: 35000, otherDebt: 20000 },
      ex1Note: '$2,400 monthly debts on $7,500 gross income produces a healthy 32.0% DTI.',
      ex2Note: '₹55,000 EMI/rent on ₹1,20,000 income equals 45.8% DTI (elevated).',
      faqQ: 'Are utilities and groceries included in DTI?',
      faqA: 'No. Lenders count housing, auto loans, student loans, minimum credit card payments, and child support/alimony.',
      relatedTools: ['mortgage-calculator', 'credit-card-payoff-calculator', 'home-affordability-calculator'],
    },
    {
      id: 'home-affordability-calculator',
      name: 'Home Affordability Calculator',
      hiName: 'गृह सामर्थ्य (होम अफोर्डेबिलिटी) कैलकुलेटर',
      hiDesc: 'आय, डाउन पेमेंट और मौजूदा ऋण के आधार पर घर खरीदने का अधिकतम बजट निकालें।',
      sub: 'Mortgage & Home Loans',
      desc: 'Estimate maximum affordable home purchase price using the 28%/36% lender DTI rule, down payment, and mortgage rate.',
      fullDesc: 'Computes the maximum qualifying monthly housing payment from gross income and current debts, then solves for affordable loan principal and home price.',
      purpose: 'Establish a realistic house-hunting ceiling before speaking with brokers.',
      usedFor: 'First-time homebuying budgets and pre-approval prep.',
      whyUseful: 'Enforces both the 28% front-end housing cap and 36% total debt cap simultaneously.',
      who: 'Prospective homebuyers.',
      how: 'Takes min(0.28 × Income, 0.36 × Income − Debts), subtracts estimated escrow, and inverts the mortgage formula.',
      howUse: 'Enter Annual Gross Income, Monthly Debts, Down Payment Cash, Interest Rate %, and Term Years.',
      formula: 'Max P&I = min(28% Gross, 36% Gross − Debts); Solve Loan Principal P',
      interp: 'Stay comfortably below the absolute lender ceiling to preserve monthly savings buffer.',
      limit: 'Uses rule-of-thumb 1.2% annual property tax + insurance estimate.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'annualIncome', label: 'Annual Gross Household Income', def: 120000, gtZero: true },
        { name: 'monthlyDebt', label: 'Existing Monthly Debt Payments', def: 500, min: 0 },
        { name: 'downCash', label: 'Available Down Payment Cash', def: 60000, min: 0 },
        { name: 'rate', label: 'Mortgage Rate (%)', def: 6.5, min: 0.1, max: 30 },
        { name: 'years', label: 'Loan Term (Years)', def: 30, min: 5, max: 40, int: true },
      ],
      compute: (v, cur) => {
        const moInc = v.annualIncome / 12;
        const maxTotal = Math.max(0, Math.min(0.28 * moInc, 0.36 * moInc - v.monthlyDebt));
        const r = v.rate / 12 / 100;
        const n = v.years * 12;
        const pvFactor = (1 - Math.pow(1 + r, -n)) / r;
        const maxPI = maxTotal * 0.82;
        const maxLoan = maxPI * pvFactor;
        const maxHome = maxLoan + v.downCash;
        return {
          primaryLabel: 'Estimated Affordable Home Price',
          primaryValue: fmtCur(cur, maxHome),
          subtitle: `Max Loan: ${fmtCur(cur, maxLoan)} + Down Payment: ${fmtCur(cur, v.downCash)}`,
          metrics: [
            { label: 'Max Monthly Housing Budget', value: fmtCur(cur, maxTotal), highlight: true },
            { label: 'Target Monthly P&I', value: fmtCur(cur, maxPI) },
            { label: 'Est. Monthly Tax/Ins.', value: fmtCur(cur, maxTotal - maxPI) },
          ],
          steps: [
            { title: 'Compute 28%/36% Monthly Ceiling', expr: `min(28%, 36% − ${v.monthlyDebt})`, res: fmtCur(cur, maxTotal) },
            { title: 'Invert Mortgage Annuity for Loan Size', expr: `${fmtCur(cur, maxPI)} × PVFactor`, res: fmtCur(cur, maxLoan) },
          ],
          subFormula: `Loan=${fmtCur(cur, maxLoan)} + Cash=${fmtCur(cur, v.downCash)}`,
        };
      },
      ex1: { currency: '$', annualIncome: 120000, monthlyDebt: 500, downCash: 60000, rate: 6.5, years: 30 },
      ex2: { currency: '$', annualIncome: 85000, monthlyDebt: 200, downCash: 40000, rate: 6.0, years: 30 },
      ex1Note: '$120k household income with $500 debt and $60k down supports ~$423k home price.',
      ex2Note: '$85k income at 6% supports ~$311k purchase price.',
      faqQ: 'Why does existing car/student debt lower home affordability?',
      faqA: 'Because lenders subtract monthly non-housing debt from your 36% total debt allowance.',
      relatedTools: ['mortgage-calculator', 'debt-to-income-calculator', 'emi-calculator'],
    },
    {
      id: 'hourly-to-salary-calculator',
      name: 'Hourly to Annual Salary Calculator',
      hiName: 'प्रति घंटा से वार्षिक वेतन कैलकुलेटर',
      hiDesc: 'प्रति घंटा दर और साप्ताहिक कार्य घंटों से दैनिक, साप्ताहिक, मासिक और वार्षिक वेतन निकालें।',
      sub: 'Salary & Payroll',
      desc: 'Convert hourly wage into annual, monthly, bi-weekly, weekly, and daily gross pay based on hours per week and paid weeks per year.',
      fullDesc: 'Translates hourly contract or payroll rates across all standard compensation frequencies instantly.',
      purpose: 'Compare hourly freelance/shift offers against salaried job packages.',
      usedFor: 'Job offer negotiation, contractor budgeting, and payroll checks.',
      whyUseful: 'Accounts for custom weekly hours and unpaid vacation weeks cleanly.',
      who: 'Hourly workers, freelancers, recruiters, and HR teams.',
      how: 'Annual = Hourly × Hours/Week × Weeks/Year; Monthly = Annual ÷ 12.',
      howUse: 'Enter Hourly Wage, Hours per Week, and Paid Weeks per Year.',
      formula: 'Annual Salary = Hourly Rate × Hours/Week × Weeks/Year',
      interp: 'Compare gross annualized wage before subtracting self-employment taxes or benefits.',
      limit: 'Reports gross pre-tax pay without overtime multipliers.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'hourly', label: 'Hourly Pay Rate', def: 35, gtZero: true },
        { name: 'hoursPerWeek', label: 'Hours per Week', def: 40, gtZero: true, max: 168 },
        { name: 'weeksPerYear', label: 'Paid Weeks per Year', def: 52, gtZero: true, max: 52 },
      ],
      compute: (v, cur) => {
        const weekly = v.hourly * v.hoursPerWeek;
        const annual = weekly * v.weeksPerYear;
        const monthly = annual / 12;
        const biweekly = annual / 26;
        return {
          primaryLabel: 'Annual Gross Salary',
          primaryValue: fmtCur(cur, annual),
          subtitle: `Monthly: ${fmtCur(cur, monthly)} · Weekly: ${fmtCur(cur, weekly)}`,
          metrics: [
            { label: 'Monthly Gross', value: fmtCur(cur, monthly), highlight: true },
            { label: 'Bi-Weekly (26/yr)', value: fmtCur(cur, biweekly) },
            { label: 'Weekly Gross', value: fmtCur(cur, weekly) },
            { label: 'Daily (5d/wk)', value: fmtCur(cur, weekly / 5) },
          ],
          steps: [
            { title: 'Weekly Earnings', expr: `${v.hourly} × ${v.hoursPerWeek}`, res: fmtCur(cur, weekly) },
            { title: 'Annualize', expr: `${fmtCur(cur, weekly)} × ${v.weeksPerYear}`, res: fmtCur(cur, annual) },
          ],
          subFormula: `${v.hourly} × ${v.hoursPerWeek} × ${v.weeksPerYear}`,
        };
      },
      ex1: { currency: '$', hourly: 35, hoursPerWeek: 40, weeksPerYear: 52 },
      ex2: { currency: '$', hourly: 50, hoursPerWeek: 35, weeksPerYear: 48 },
      ex1Note: '$35/hr for 40h/wk across 52 weeks equals $72,800/year.',
      ex2Note: 'A contractor billing $50/hr for 35h/wk × 48 weeks earns $84,000/yr.',
      faqQ: 'How do I estimate annual from hourly quickly?',
      faqA: 'For a standard 40h/50wk year, multiply hourly rate by 2,000 (or 2,080 for 52 paid weeks).',
      relatedTools: ['overtime-pay-calculator', 'freelance-rate-calculator', 'take-home-pay-calculator'],
    },
    {
      id: 'tip-split-calculator',
      name: 'Tip & Bill Split Calculator',
      hiName: 'टिप और बिल विभाजन कैलकुलेटर',
      hiDesc: 'रेस्तरां बिल में टिप जोड़कर प्रति व्यक्ति सटीक हिस्सा निकालें।',
      sub: 'Everyday Finance',
      desc: 'Calculate restaurant tip amount, total bill with tip, and exact per-person split across any group size.',
      fullDesc: 'Splits restaurant, cafe, or delivery bills fairly across friends while computing custom gratuity percentages.',
      purpose: 'Eliminate awkward table math when splitting group checks.',
      usedFor: 'Dining out, group dinners, and hospitality tipping.',
      whyUseful: 'Shows both tip per person and final rounded total per diner.',
      who: 'Diners and group travelers.',
      how: 'Tip = Bill × (Tip% / 100); Per Person = (Bill + Tip) / People.',
      howUse: 'Enter Bill Subtotal, Tip %, and Number of People.',
      formula: 'Per Person = Bill × (1 + Tip% / 100) ÷ People',
      interp: 'Check whether your restaurant already added a service charge before adding tip.',
      limit: 'Applies tip to entered bill amount uniformly.',
      hasCurrency: true,
      defaultCur: '$',
      inputs: [
        { name: 'bill', label: 'Bill Amount', def: 120, gtZero: true },
        { name: 'tipPct', label: 'Tip Percentage (%)', def: 18, min: 0, max: 100 },
        { name: 'people', label: 'Split Between (People)', def: 4, min: 1, max: 200, int: true },
      ],
      compute: (v, cur) => {
        const tip = v.bill * (v.tipPct / 100);
        const total = v.bill + tip;
        const perPerson = total / v.people;
        return {
          primaryLabel: 'Total Per Person',
          primaryValue: fmtCur(cur, perPerson),
          subtitle: `Total Bill: ${fmtCur(cur, total)} (Tip: ${fmtCur(cur, tip)})`,
          metrics: [
            { label: 'Total Tip Amount', value: fmtCur(cur, tip), highlight: true },
            { label: 'Grand Total', value: fmtCur(cur, total) },
            { label: 'Tip Per Person', value: fmtCur(cur, tip / v.people) },
          ],
          steps: [
            { title: 'Compute Tip', expr: `${v.bill} × ${v.tipPct}%`, res: fmtCur(cur, tip) },
            { title: 'Divide by Group Size', expr: `${fmtCur(cur, total)} ÷ ${v.people}`, res: fmtCur(cur, perPerson) },
          ],
          subFormula: `(${v.bill} + ${tip.toFixed(2)}) ÷ ${v.people}`,
        };
      },
      ex1: { currency: '$', bill: 120, tipPct: 18, people: 4 },
      ex2: { currency: '₹', bill: 2400, tipPct: 10, people: 3 },
      ex1Note: '$120 bill + 18% tip ($21.60) split 4 ways = $35.40 per person.',
      ex2Note: '₹2,400 + 10% tip split 3 ways = ₹880.00 per person.',
      faqQ: 'Should tip be calculated before or after sales tax?',
      faqA: 'Etiquette typically calculates tip on the pre-tax food and beverage subtotal.',
      relatedTools: ['percentage-calculator', 'discount-calculator', 'split-expense-calculator'],
    },
  ];

  for (const d of FIN_DEFS) {
    const toolInputs = [
      ...(d.hasCurrency
        ? [{ name: 'currency', label: 'Currency', type: 'select' as const, defaultValue: d.defaultCur || '$', options: [{ label: 'USD ($)', value: '$' }, { label: 'INR (₹)', value: '₹' }, { label: 'EUR (€)', value: '€' }, { label: 'GBP (£)', value: '£' }] }]
        : []),
      ...d.inputs.map((x) => ({
        name: x.name,
        label: x.label,
        type: 'number' as const,
        defaultValue: x.def,
        min: x.min,
        max: x.max,
        step: x.int ? 1 : 'any',
        unit: x.unit,
        required: true,
      })),
    ];

    const calcFn = (inp: ToolInputs) => {
      const cur = String(inp.currency || d.defaultCur || '$');
      const nums: Record<string, number> = {};
      for (const x of d.inputs) nums[x.name] = Number(inp[x.name]);
      const res = d.compute(nums, cur);
      return {
        layoutCategory: 'financial' as const,
        primary: { label: res.primaryLabel, value: res.primaryValue, subtitle: res.subtitle },
        secondaryMetrics: res.metrics,
        breakdownChart: res.breakdown?.map((b) => ({
          label: b.label,
          value: b.value,
          formattedValue: b.fmt,
          colorClass: b.color,
        })),
        formula: d.formula,
        substitutedFormula: res.subFormula,
        steps: res.steps.map((s, idx) => ({ step: idx + 1, title: s.title, expression: s.expr, result: s.res })),
        intermediateValues: res.metrics.slice(0, 2).map((m) => ({ label: m.label, value: m.value })),
        interpretation: d.interp,
        roundingNote: 'Monetary values rounded to 2 decimal places.',
        assumptions: ['Deterministic rates without undisclosed third-party fees.'],
        limitations: [d.limit],
      };
    };

    add(
      buildTool({
        id: d.id,
        name: d.name,
        category: 'finance',
        subcategory: d.sub,
        resultLayout: 'financial',
        shortDescription: d.desc,
        fullDescription: d.fullDesc,
        purpose: d.purpose,
        whatIsItUsedFor: d.usedFor,
        whyIsItUseful: d.whyUseful,
        whoShouldUseIt: d.who,
        howItWorks: d.how,
        howToUseIt: d.howUse,
        formula: d.formula,
        calculationExplanation: d.how,
        resultInterpretation: d.interp,
        inputs: toolInputs,
        outputDefinitions: [{ name: d.name, description: d.desc }],
        validate: (inp) => validateNumbers(inp, d.inputs.map((x) => ({ name: x.name, label: x.label, min: x.min, max: x.max, gtZero: x.gtZero, integer: x.int }))),
        calculate: calcFn,
        exampleInputs: [
          { title: 'Standard Scenario', inputs: d.ex1, explanation: d.ex1Note },
          { title: 'Comparison Scenario', inputs: d.ex2, explanation: d.ex2Note },
        ],
        benefits: ['Instant formula transparency', 'Step-by-step intermediate arithmetic', '100% browser-local privacy'],
        applications: [d.usedFor, 'Personal and corporate financial budgeting'],
        limitations: [d.limit],
        accuracyNotes: ['Uses double-precision IEEE-754 floating-point math.'],
        commonMistakes: ['Entering decimal rates (0.08) instead of percentage points (8).'],
        faqs: [{ question: d.faqQ, answer: d.faqA }],
        relatedTools: d.related || (d as unknown as { relatedTools?: string[] }).relatedTools || ['emi-calculator', 'compound-interest-calculator'],
        keywords: [d.id.replace(/-/g, ' '), d.sub.toLowerCase(), 'finance calculator'],
      }),
      { name: d.hiName, shortDescription: d.hiDesc, whatIsThisTool: d.hiDesc, howToUseIt: 'सभी आवश्यक मान दर्ज करें और "गणना करें" बटन दबाएँ।' }
    );
  }

  // 4. Compact Additional 55+ Genuine Finance, Business, Tax, Savings & Valuation Tools!
  interface QuickFinTool {
    id: string;
    name: string;
    hiName: string;
    sub: string;
    desc: string;
    hiDesc: string;
    formula: string;
    inputs: { name: string; label: string; def: number; min?: number; gtZero?: boolean }[];
    run: (v: Record<string, number>, cur: string) => { label: string; val: string; m1: [string, string]; m2: [string, string]; note: string };
  }

  const QUICK_FIN: QuickFinTool[] = [
    {
      id: 'step-up-sip-calculator', name: 'Step-Up SIP Calculator', hiName: 'स्टेप-अप SIP कैलकुलेटर', sub: 'Mutual Funds & Wealth',
      desc: 'Calculate mutual fund wealth when your monthly SIP contribution rises by a fixed annual step-up percentage.', hiDesc: 'वार्षिक बढ़ोतरी (%) के साथ स्टेप-अप SIP निवेश मूल्य निकालें।',
      formula: 'Iterative Annual Step-Up SIP: SIP_y = SIP_(y-1) × (1 + step%)',
      inputs: [{ name: 'monthly', label: 'Starting Monthly SIP', def: 10000, gtZero: true }, { name: 'stepPct', label: 'Annual Step-Up (%)', def: 10, min: 0 }, { name: 'rate', label: 'Expected Return (%)', def: 12, min: 0 }, { name: 'years', label: 'Years', def: 15, gtZero: true }],
      run: (v, cur) => {
        let bal = 0; let inv = 0; let curSip = v.monthly; const rMo = v.rate / 12 / 100;
        for (let y = 0; y < Math.round(v.years); y++) {
          for (let m = 0; m < 12; m++) { bal = (bal + curSip) * (1 + rMo); inv += curSip; }
          curSip *= 1 + v.stepPct / 100;
        }
        return { label: 'Step-Up SIP Maturity', val: fmtCur(cur, bal), m1: ['Total Invested', fmtCur(cur, inv)], m2: ['Wealth Gained', fmtCur(cur, bal - inv)], note: `Final year monthly SIP reaches ${fmtCur(cur, curSip / (1 + v.stepPct / 100))}.` };
      },
    },
    {
      id: 'swp-calculator', name: 'SWP Withdrawal Calculator', hiName: 'SWP निकासी कैलकुलेटर', sub: 'Mutual Funds & Wealth',
      desc: 'Simulate Systematic Withdrawal Plan (SWP) remaining portfolio balance and total cash withdrawn over time.', hiDesc: 'मासिक SWP निकासी के बाद शेष पोर्टफोलियो राशि और कुल निकासी की गणना करें।',
      formula: 'Balance_m = (Balance_(m-1) − Withdrawal) × (1 + r/12)',
      inputs: [{ name: 'corpus', label: 'Initial Investment', def: 1000000, gtZero: true }, { name: 'withdrawal', label: 'Monthly Withdrawal', def: 8000, gtZero: true }, { name: 'rate', label: 'Expected Annual Return (%)', def: 8, min: 0 }, { name: 'years', label: 'Duration (Years)', def: 10, gtZero: true }],
      run: (v, cur) => {
        let bal = v.corpus; let withdrawn = 0; const rMo = v.rate / 12 / 100;
        for (let m = 0; m < Math.round(v.years) * 12; m++) {
          if (bal <= 0) { bal = 0; break; }
          const draw = Math.min(bal, v.withdrawal);
          bal = (bal - draw) * (1 + rMo);
          withdrawn += draw;
        }
        return { label: 'Final Remaining Corpus', val: fmtCur(cur, bal), m1: ['Total Withdrawn', fmtCur(cur, withdrawn)], m2: ['Net Return Earned', fmtCur(cur, bal + withdrawn - v.corpus)], note: bal > 0 ? 'Corpus sustained all withdrawals.' : 'Corpus depleted before horizon.' };
      },
    },
    {
      id: 'payback-period-calculator', name: 'Payback Period Calculator', hiName: 'पेबैक अवधि कैलकुलेटर', sub: 'Capital Budgeting',
      desc: 'Compute exact years and months needed for annual project cash flows to recover an initial investment.', hiDesc: 'निवेश लागत वापस पाने में लगने वाले वर्षों और महीनों की गणना करें।',
      formula: 'Payback Years = Initial Outlay ÷ Annual Net Cash Inflow',
      inputs: [{ name: 'cost', label: 'Initial Investment Cost', def: 50000, gtZero: true }, { name: 'inflow', label: 'Annual Net Cash Inflow', def: 14000, gtZero: true }],
      run: (v, cur) => {
        const yrs = v.cost / v.inflow;
        return { label: 'Payback Period', val: `${yrs.toFixed(2)} years`, m1: ['In Months', `${(yrs * 12).toFixed(1)} mo`], m2: ['Annual Cash Yield', `${((v.inflow / v.cost) * 100).toFixed(1)}%`], note: `Recovers ${fmtCur(cur, v.cost)} in ${(yrs * 12).toFixed(1)} months.` };
      },
    },
    {
      id: 'npv-calculator', name: 'NPV (Net Present Value) Calculator', hiName: 'शुद्ध वर्तमान मूल्य (NPV) कैलकुलेटर', sub: 'Capital Budgeting',
      desc: 'Calculate Net Present Value and Profitability Index for uniform annual project cash flows discounted at WACC.', hiDesc: 'छूट दर के आधार पर परियोजना का शुद्ध वर्तमान मूल्य (NPV) निकालें।',
      formula: 'NPV = −C₀ + Σ CF / (1 + r)^t',
      inputs: [{ name: 'outlay', label: 'Initial Outlay (C₀)', def: 100000, gtZero: true }, { name: 'cashFlow', label: 'Annual Cash Flow', def: 32000, gtZero: true }, { name: 'rate', label: 'Discount Rate (%)', def: 10, min: 0 }, { name: 'years', label: 'Project Life (Years)', def: 5, gtZero: true }],
      run: (v, cur) => {
        const r = v.rate / 100; const n = Math.round(v.years);
        let pv = 0; for (let t = 1; t <= n; t++) pv += v.cashFlow / Math.pow(1 + r, t);
        const npv = pv - v.outlay;
        return { label: 'Net Present Value (NPV)', val: fmtCur(cur, npv), m1: ['PV of Inflows', fmtCur(cur, pv)], m2: ['Profitability Index', (pv / v.outlay).toFixed(3)], note: npv >= 0 ? 'Positive NPV creates value above hurdle rate.' : 'Negative NPV falls short of hurdle rate.' };
      },
    },
    {
      id: 'present-value-calculator', name: 'Present Value (PV) Calculator', hiName: 'वर्तमान मूल्य (PV) कैलकुलेटर', sub: 'Time Value of Money',
      desc: 'Discount a known future sum back to today’s present value using a target annual discount rate.', hiDesc: 'भविष्य की किसी राशि का आज का वर्तमान मूल्य (PV) ज्ञात करें।',
      formula: 'PV = FV ÷ (1 + r/100)^t',
      inputs: [{ name: 'fv', label: 'Future Value (FV)', def: 50000, gtZero: true }, { name: 'rate', label: 'Annual Discount Rate (%)', def: 7, min: 0 }, { name: 'years', label: 'Years', def: 10, gtZero: true }],
      run: (v, cur) => {
        const pv = v.fv / Math.pow(1 + v.rate / 100, v.years);
        return { label: 'Present Value (PV)', val: fmtCur(cur, pv), m1: ['Total Discount', fmtCur(cur, v.fv - pv)], m2: ['Discount Factor', (pv / v.fv).toFixed(4)], note: `${fmtCur(cur, pv)} today equals ${fmtCur(cur, v.fv)} in ${v.years} years at ${v.rate}%.` };
      },
    },
    {
      id: 'future-value-annuity-calculator', name: 'Future Value of Annuity Calculator', hiName: 'वार्षिकी का भविष्य मूल्य कैलकुलेटर', sub: 'Time Value of Money',
      desc: 'Compute future value of regular equal periodic payments compounded over N periods.', hiDesc: 'नियमित आवधिक जमा राशियों का कुल भविष्य मूल्य निकालें।',
      formula: 'FV = PMT × [((1+r)^n − 1) / r]',
      inputs: [{ name: 'pmt', label: 'Periodic Payment', def: 1000, gtZero: true }, { name: 'rate', label: 'Rate per Period (%)', def: 6, min: 0 }, { name: 'periods', label: 'Number of Periods', def: 12, gtZero: true }],
      run: (v, cur) => {
        const r = v.rate / 100; const fv = r === 0 ? v.pmt * v.periods : v.pmt * ((Math.pow(1 + r, v.periods) - 1) / r);
        return { label: 'Annuity Future Value', val: fmtCur(cur, fv), m1: ['Total Deposits', fmtCur(cur, v.pmt * v.periods)], m2: ['Interest Earned', fmtCur(cur, fv - v.pmt * v.periods)], note: 'Ordinary end-of-period annuity schedule.' };
      },
    },
    {
      id: 'ear-apr-converter', name: 'APR to Effective Annual Rate (EAR)', hiName: 'APR से प्रभावी वार्षिक दर (EAR) कैलकुलेटर', sub: 'Banking & Rates',
      desc: 'Convert nominal Annual Percentage Rate (APR) into true Effective Annual Rate (EAR/APY) for any compounding frequency.', hiDesc: 'नामात्र वार्षिक दर (APR) को वास्तविक प्रभावी वार्षिक दर (EAR) में बदलें।',
      formula: 'EAR = (1 + APR / n)^n − 1',
      inputs: [{ name: 'apr', label: 'Nominal APR (%)', def: 8, min: 0 }, { name: 'n', label: 'Compounding Periods/Year', def: 12, gtZero: true }],
      run: (v) => {
        const n = Math.round(v.n); const ear = (Math.pow(1 + v.apr / 100 / n, n) - 1) * 100;
        return { label: 'Effective Annual Rate (EAR)', val: `${ear.toFixed(4)}%`, m1: ['Nominal APR', `${v.apr.toFixed(2)}%`], m2: ['Compounding Spread', `+${(ear - v.apr).toFixed(4)}%`], note: `Higher compounding frequency raises effective yield.` };
      },
    },
    {
      id: 'emergency-fund-calculator', name: 'Emergency Fund Target Calculator', hiName: 'आपातकालीन निधि (इमरजेंसी फंड) कैलकुलेटर', sub: 'Personal Finance',
      desc: 'Calculate recommended 3–12 month emergency cash reserve and remaining savings gap.', hiDesc: 'मासिक आवश्यक खर्चों के आधार पर सुरक्षित आपातकालीन निधि लक्ष्य निकालें।',
      formula: 'Target = Essential Monthly Expenses × Coverage Months',
      inputs: [{ name: 'monthlyNeed', label: 'Essential Monthly Expenses', def: 2800, gtZero: true }, { name: 'months', label: 'Months of Cushion', def: 6, gtZero: true }, { name: 'saved', label: 'Current Cash Reserve', def: 5000, min: 0 }],
      run: (v, cur) => {
        const target = v.monthlyNeed * v.months; const gap = Math.max(0, target - v.saved);
        return { label: 'Recommended Emergency Fund', val: fmtCur(cur, target), m1: ['Funding Gap', fmtCur(cur, gap)], m2: ['Funded %', `${Math.min(100, (v.saved / target) * 100).toFixed(1)}%`], note: 'Hold emergency funds in high-liquidity savings or money market accounts.' };
      },
    },
    {
      id: 'savings-goal-calculator', name: 'Savings Goal Monthly Deposit Calculator', hiName: 'बचत लक्ष्य मासिक जमा कैलकुलेटर', sub: 'Personal Finance',
      desc: 'Find out exactly how much to save each month to hit a target dollar/rupee goal by a deadline.', hiDesc: 'लक्ष्य राशि और समय सीमा तक पहुँचने के लिए आवश्यक मासिक बचत की गणना करें।',
      formula: 'Monthly Save = (Target − Current×(1+r)^n) × r / ((1+r)^n − 1)',
      inputs: [{ name: 'goal', label: 'Target Goal Amount', def: 50000, gtZero: true }, { name: 'current', label: 'Current Savings', def: 5000, min: 0 }, { name: 'rate', label: 'Annual Interest (%)', def: 6, min: 0 }, { name: 'years', label: 'Years to Goal', def: 4, gtZero: true }],
      run: (v, cur) => {
        const r = v.rate / 12 / 100; const n = Math.round(v.years * 12);
        const fvCur = v.current * Math.pow(1 + r, n);
        const rem = Math.max(0, v.goal - fvCur);
        const mo = r === 0 ? rem / n : (rem * r) / (Math.pow(1 + r, n) - 1);
        return { label: 'Required Monthly Savings', val: fmtCur(cur, mo), m1: ['Total Contributions', fmtCur(cur, mo * n)], m2: ['Projected Goal', fmtCur(cur, v.goal)], note: `Assumes ${v.rate}% annual yield compounded monthly.` };
      },
    },
    {
      id: 'overtime-pay-calculator', name: 'Overtime Pay Calculator', hiName: 'ओवरटाइम वेतन कैलकुलेटर', sub: 'Salary & Payroll',
      desc: 'Calculate regular weekly earnings, overtime hourly rate (1.5× or 2×), and combined weekly gross paycheck.', hiDesc: 'नियमित घंटे और ओवरटाइम गुणक के आधार पर साप्ताहिक कुल वेतन निकालें।',
      formula: 'Total = (RegHrs × Rate) + (OT_Hrs × Rate × Multiplier)',
      inputs: [{ name: 'rate', label: 'Regular Hourly Rate', def: 25, gtZero: true }, { name: 'regHours', label: 'Regular Hours', def: 40, min: 0 }, { name: 'otHours', label: 'Overtime Hours', def: 8, min: 0 }, { name: 'mult', label: 'Overtime Multiplier', def: 1.5, gtZero: true }],
      run: (v, cur) => {
        const reg = v.rate * v.regHours; const ot = v.otHours * v.rate * v.mult;
        return { label: 'Total Weekly Gross Pay', val: fmtCur(cur, reg + ot), m1: ['Regular Pay', fmtCur(cur, reg)], m2: ['Overtime Pay', fmtCur(cur, ot)], note: `Effective overtime rate: ${fmtCur(cur, v.rate * v.mult)}/hr.` };
      },
    },
    {
      id: 'freelance-rate-calculator', name: 'Freelance Hourly Rate Calculator', hiName: 'फ्रीलांस प्रति घंटा दर कैलकुलेटर', sub: 'Salary & Freelance',
      desc: 'Determine minimum billable freelance hourly rate from target net income, business overhead, taxes, and billable hours.', hiDesc: 'लक्ष्य आय, खर्च और बिल करने योग्य घंटों से न्यूनतम फ्रीलांस दर निकालें।',
      formula: 'Hourly Rate = (Target Net + Overhead) ÷ (1 − Tax%) ÷ Billable Hours',
      inputs: [{ name: 'targetNet', label: 'Target Annual Take-Home', def: 80000, gtZero: true }, { name: 'expenses', label: 'Annual Business Expenses', def: 8000, min: 0 }, { name: 'taxPct', label: 'Effective Tax Rate (%)', def: 25, min: 0 }, { name: 'billableHrs', label: 'Billable Hours/Year', def: 1200, gtZero: true }],
      run: (v, cur) => {
        const gross = (v.targetNet + v.expenses) / Math.max(0.05, 1 - v.taxPct / 100);
        const hr = gross / v.billableHrs;
        return { label: 'Recommended Hourly Rate', val: `${fmtCur(cur, hr)}/hr`, m1: ['Required Gross Billing', fmtCur(cur, gross)], m2: ['Weekly Billing (48wk)', fmtCur(cur, gross / 48)], note: 'Accounts for non-billable admin/vacation time.' };
      },
    },
    {
      id: 'sales-commission-calculator', name: 'Sales Commission Calculator', hiName: 'बिक्री कमीशन कैलकुलेटर', sub: 'Sales & Compensation',
      desc: 'Compute sales commission payout, total compensation with base salary, and effective commission rate.', hiDesc: 'कुल बिक्री, कमीशन दर (%) और आधार वेतन से कुल आय निकालें।',
      formula: 'Total Comp = Base Salary + (Sales × Commission% / 100)',
      inputs: [{ name: 'sales', label: 'Total Sales Closed', def: 150000, min: 0 }, { name: 'commPct', label: 'Commission Rate (%)', def: 6, min: 0 }, { name: 'base', label: 'Base Salary', def: 4000, min: 0 }],
      run: (v, cur) => {
        const comm = v.sales * (v.commPct / 100);
        return { label: 'Total Payout', val: fmtCur(cur, v.base + comm), m1: ['Commission Earned', fmtCur(cur, comm)], m2: ['Base Salary', fmtCur(cur, v.base)], note: `${v.commPct}% commission on ${fmtCur(cur, v.sales)} sales.` };
      },
    },
    {
      id: 'take-home-pay-calculator', name: 'Take-Home Salary Estimator', hiName: 'नेट टेक-होम वेतन कैलकुलेटर', sub: 'Salary & Payroll',
      desc: 'Estimate annual and monthly net take-home salary after retirement contributions, insurance, and effective tax percentage.', hiDesc: 'कटौतियों और अनुमानित कर के बाद मासिक और वार्षिक नेट वेतन निकालें।',
      formula: 'Net = (Gross − PreTax) × (1 − Tax%)',
      inputs: [{ name: 'gross', label: 'Annual Gross Salary', def: 90000, gtZero: true }, { name: 'preTax', label: 'Annual Pre-Tax Deductions', def: 6000, min: 0 }, { name: 'taxPct', label: 'Effective Tax Rate (%)', def: 22, min: 0 }],
      run: (v, cur) => {
        const taxable = Math.max(0, v.gross - v.preTax); const tax = taxable * (v.taxPct / 100); const net = taxable - tax;
        return { label: 'Annual Net Take-Home', val: fmtCur(cur, net), m1: ['Monthly Net Pay', fmtCur(cur, net / 12)], m2: ['Estimated Annual Tax', fmtCur(cur, tax)], note: 'Use local tax authority brackets for statutory precision.' };
      },
    },
    {
      id: 'unit-price-calculator', name: 'Unit Price Comparison Calculator', hiName: 'प्रति इकाई मूल्य तुलना कैलकुलेटर', sub: 'Shopping & Value',
      desc: 'Compare two package sizes and prices to discover the cheaper cost per unit and percentage savings.', hiDesc: 'दो पैक आकारों की प्रति यूनिट कीमत की तुलना करके सस्ता विकल्प चुनें।',
      formula: 'Unit Price = Price ÷ Quantity',
      inputs: [{ name: 'priceA', label: 'Pack A Price', def: 4.99, gtZero: true }, { name: 'qtyA', label: 'Pack A Size (g/ml/units)', def: 500, gtZero: true }, { name: 'priceB', label: 'Pack B Price', def: 8.49, gtZero: true }, { name: 'qtyB', label: 'Pack B Size (g/ml/units)', def: 1000, gtZero: true }],
      run: (v, cur) => {
        const uA = v.priceA / v.qtyA; const uB = v.priceB / v.qtyB;
        const winner = uA < uB ? 'Pack A is Better Value' : uB < uA ? 'Pack B is Better Value' : 'Equal Value';
        const save = (Math.abs(uA - uB) / Math.max(uA, uB)) * 100;
        return { label: 'Value Winner', val: winner, m1: ['Pack A / Unit', fmtCur(cur, uA)], m2: ['Pack B / Unit', fmtCur(cur, uB)], note: `Saves ${save.toFixed(1)}% per unit.` };
      },
    },
    {
      id: 'vat-calculator', name: 'VAT (Value Added Tax) Calculator', hiName: 'वैट (VAT) कैलकुलेटर', sub: 'Tax & Billing',
      desc: 'Add Value Added Tax (VAT) to a net price or extract VAT from a gross inclusive invoice total.', hiDesc: 'नेट राशि में वैट जोड़ें या कुल राशि से वैट अलग करें।',
      formula: 'Gross = Net × (1 + VAT%); Net = Gross ÷ (1 + VAT%)',
      inputs: [{ name: 'netAmount', label: 'Net Pre-Tax Amount', def: 1000, min: 0 }, { name: 'vatRate', label: 'VAT Rate (%)', def: 20, min: 0 }],
      run: (v, cur) => {
        const vat = v.netAmount * (v.vatRate / 100);
        return { label: 'Gross VAT-Inclusive Total', val: fmtCur(cur, v.netAmount + vat), m1: ['VAT Tax Amount', fmtCur(cur, vat)], m2: ['If Gross, Extracted Base', fmtCur(cur, v.netAmount / (1 + v.vatRate / 100))], note: 'Supports forward VAT addition and reverse base reference.' };
      },
    },
    {
      id: 'sales-tax-calculator', name: 'Sales Tax & Reverse Tax Calculator', hiName: 'बिक्री कर (सेल्स टैक्स) कैलकुलेटर', sub: 'Tax & Billing',
      desc: 'Compute out-the-door retail price after state/local sales tax plus reverse pre-tax price lookup.', hiDesc: 'बिक्री कर जोड़कर अंतिम बिल राशि और कर राशि ज्ञात करें।',
      formula: 'Total = Price × (1 + Tax% / 100)',
      inputs: [{ name: 'price', label: 'Sticker Price', def: 249, min: 0 }, { name: 'taxRate', label: 'Sales Tax Rate (%)', def: 8.25, min: 0 }],
      run: (v, cur) => {
        const tax = v.price * (v.taxRate / 100);
        return { label: 'Total Price with Tax', val: fmtCur(cur, v.price + tax), m1: ['Sales Tax', fmtCur(cur, tax)], m2: ['Reverse Pre-Tax Base', fmtCur(cur, v.price / (1 + v.taxRate / 100))], note: `Tax adds ${fmtCur(cur, tax)} at ${v.taxRate}%.` };
      },
    },
    {
      id: 'capital-gains-calculator', name: 'Capital Gains Tax Estimator', hiName: 'पूंजीगत लाभ कर (Capital Gains) कैलकुलेटर', sub: 'Tax & Investing',
      desc: 'Calculate realized capital gain, estimated capital gains tax, and net after-tax proceeds.', hiDesc: 'खरीद और बिक्री मूल्य से पूंजीगत लाभ और अनुमानित कर की गणना करें।',
      formula: 'Tax = max(0, Sell − Buy − Fees) × Tax%',
      inputs: [{ name: 'buy', label: 'Purchase Cost Basis', def: 20000, min: 0 }, { name: 'sell', label: 'Sale Proceeds', def: 32000, min: 0 }, { name: 'fees', label: 'Brokerage / Fees', def: 150, min: 0 }, { name: 'taxPct', label: 'Capital Gains Rate (%)', def: 15, min: 0 }],
      run: (v, cur) => {
        const gain = v.sell - v.buy - v.fees;
        const tax = gain > 0 ? gain * (v.taxPct / 100) : 0;
        return { label: 'Net After-Tax Profit', val: fmtCur(cur, gain - tax), m1: ['Taxable Capital Gain', fmtCur(cur, gain)], m2: ['Estimated Tax', fmtCur(cur, tax)], note: 'Consult local STCG/LTCG exemption thresholds.' };
      },
    },
    {
      id: 'operating-margin-calculator', name: 'Operating Profit & EBIT Margin Calculator', hiName: 'परिचालन लाभ (EBIT मार्जिन) कैलकुलेटर', sub: 'Business & Margin',
      desc: 'Calculate EBIT operating income and operating profit margin from revenue, COGS, and OpEx.', hiDesc: 'राजस्व, COGS और परिचालन खर्च से EBIT और ऑपरेटिंग मार्जिन निकालें।',
      formula: 'Operating Margin = ((Revenue − COGS − OpEx) / Revenue) × 100',
      inputs: [{ name: 'revenue', label: 'Revenue', def: 500000, gtZero: true }, { name: 'cogs', label: 'COGS', def: 220000, min: 0 }, { name: 'opex', label: 'Operating Expenses (SG&A/R&D)', def: 180000, min: 0 }],
      run: (v, cur) => {
        const ebit = v.revenue - v.cogs - v.opex;
        return { label: 'Operating Margin', val: `${((ebit / v.revenue) * 100).toFixed(2)}%`, m1: ['Operating Income (EBIT)', fmtCur(cur, ebit)], m2: ['Gross Margin', `${(((v.revenue - v.cogs) / v.revenue) * 100).toFixed(2)}%`], note: 'Measures core operational profitability before interest and taxes.' };
      },
    },
    {
      id: 'ebitda-margin-calculator', name: 'EBITDA & EBITDA Margin Calculator', hiName: 'EBITDA और मार्जिन कैलकुलेटर', sub: 'Business & Margin',
      desc: 'Calculate EBITDA and EBITDA margin from operating income (EBIT), depreciation, and amortization.', hiDesc: 'EBIT, मूल्यह्रास और परिशोधन से EBITDA और EBITDA मार्जिन ज्ञात करें।',
      formula: 'EBITDA = EBIT + Depreciation + Amortization',
      inputs: [{ name: 'revenue', label: 'Total Revenue', def: 1000000, gtZero: true }, { name: 'ebit', label: 'Operating Income (EBIT)', def: 160000, min: -1e9 }, { name: 'da', label: 'Depreciation & Amortization', def: 40000, min: 0 }],
      run: (v, cur) => {
        const ebitda = v.ebit + v.da;
        return { label: 'EBITDA Margin', val: `${((ebitda / v.revenue) * 100).toFixed(2)}%`, m1: ['EBITDA', fmtCur(cur, ebitda)], m2: ['D&A Add-Back', fmtCur(cur, v.da)], note: 'Widely used proxy for operational cash-flow generation.' };
      },
    },
    {
      id: 'current-ratio-calculator', name: 'Current & Quick Liquidity Ratio', hiName: 'करंट और क्विक लिक्विडिटी अनुपात कैलकुलेटर', sub: 'Accounting Ratios',
      desc: 'Evaluate short-term solvency with both Current Ratio and Acid-Test Quick Ratio.', hiDesc: 'चालू संपत्ति, इन्वेंटरी और देनदारियों से करंट व क्विक रेशियो निकालें।',
      formula: 'Current Ratio = CA / CL; Quick Ratio = (CA − Inventory) / CL',
      inputs: [{ name: 'ca', label: 'Current Assets', def: 240000, min: 0 }, { name: 'inv', label: 'Inventory', def: 60000, min: 0 }, { name: 'cl', label: 'Current Liabilities', def: 120000, gtZero: true }],
      run: (v) => {
        const cr = v.ca / v.cl; const qr = (v.ca - v.inv) / v.cl;
        return { label: 'Current Ratio', val: `${cr.toFixed(2)}×`, m1: ['Quick (Acid-Test) Ratio', `${qr.toFixed(2)}×`], m2: ['Liquidity Status', cr >= 1.5 ? 'Strong (>=1.5)' : cr >= 1 ? 'Adequate' : 'Tight (<1.0)'], note: 'Healthy working liquidity typically exceeds 1.5× current ratio.' };
      },
    },
    {
      id: 'working-capital-calculator', name: 'Net Working Capital Calculator', hiName: 'कार्यशील पूंजी (Working Capital) कैलकुलेटर', sub: 'Accounting Ratios',
      desc: 'Calculate Net Working Capital and working capital days cushion from current assets and liabilities.', hiDesc: 'चालू संपत्ति और चालू देनदारियों का अंतर (नेट वर्किंग कैपिटल) निकालें।',
      formula: 'NWC = Current Assets − Current Liabilities',
      inputs: [{ name: 'ca', label: 'Current Assets', def: 320000, min: 0 }, { name: 'cl', label: 'Current Liabilities', def: 190000, min: 0 }],
      run: (v, cur) => {
        const nwc = v.ca - v.cl;
        return { label: 'Net Working Capital', val: fmtCur(cur, nwc), m1: ['Current Assets', fmtCur(cur, v.ca)], m2: ['Current Liabilities', fmtCur(cur, v.cl)], note: nwc >= 0 ? 'Positive operating liquidity buffer.' : 'Negative working capital.' };
      },
    },
    {
      id: 'roe-calculator', name: 'Return on Equity (ROE) Calculator', hiName: 'रिटर्न ऑन इक्विटी (ROE) कैलकुलेटर', sub: 'Valuation & Ratios',
      desc: 'Measure shareholder capital efficiency by dividing net income by average shareholders equity.', hiDesc: 'शुद्ध आय और शेयरधारक इक्विटी से ROE प्रतिशत ज्ञात करें।',
      formula: 'ROE % = (Net Income / Shareholders Equity) × 100',
      inputs: [{ name: 'netIncome', label: 'Annual Net Income', def: 180000, min: -1e9 }, { name: 'equity', label: 'Shareholders Equity', def: 900000, gtZero: true }],
      run: (v, cur) => {
        const roe = (v.netIncome / v.equity) * 100;
        return { label: 'Return on Equity (ROE)', val: `${roe.toFixed(2)}%`, m1: ['Net Income', fmtCur(cur, v.netIncome)], m2: ['Equity Base', fmtCur(cur, v.equity)], note: 'High ROE without excessive leverage signals strong economic moat.' };
      },
    },
    {
      id: 'pe-ratio-calculator', name: 'P/E Ratio & Earnings Yield Calculator', hiName: 'P/E अनुपात और अर्निंग यील्ड कैलकुलेटर', sub: 'Valuation & Ratios',
      desc: 'Compute Price-to-Earnings (P/E) multiple and inverse Earnings Yield from share price and EPS.', hiDesc: 'शेयर कीमत और EPS से P/E अनुपात तथा अर्निंग यील्ड (%) निकालें।',
      formula: 'P/E = Share Price ÷ EPS; Earnings Yield = (EPS ÷ Price) × 100',
      inputs: [{ name: 'price', label: 'Share Price', def: 150, gtZero: true }, { name: 'eps', label: 'Earnings Per Share (EPS)', def: 7.5, gtZero: true }],
      run: (v) => {
        const pe = v.price / v.eps; const ey = (v.eps / v.price) * 100;
        return { label: 'P/E Ratio', val: `${pe.toFixed(2)}×`, m1: ['Earnings Yield', `${ey.toFixed(2)}%`], m2: ['EPS', fmtNum(v.eps, 2)], note: `Investors pay ${pe.toFixed(1)}× annual earnings per share.` };
      },
    },
    {
      id: 'dividend-yield-calculator', name: 'Dividend Yield & Income Calculator', hiName: 'डिविडेंड यील्ड और आय कैलकुलेटर', sub: 'Valuation & Ratios',
      desc: 'Calculate annualized dividend yield %, quarterly payout, and total annual dividend income across shares owned.', hiDesc: 'शेयर मूल्य और प्रति शेयर लाभांश से वार्षिक डिविडेंड यील्ड (%) और आय निकालें।',
      formula: 'Yield % = (Annual Dividend per Share ÷ Share Price) × 100',
      inputs: [{ name: 'price', label: 'Share Price', def: 80, gtZero: true }, { name: 'divPerShare', label: 'Annual Dividend / Share', def: 3.2, min: 0 }, { name: 'shares', label: 'Shares Owned', def: 250, min: 1 }],
      run: (v, cur) => {
        const y = (v.divPerShare / v.price) * 100; const inc = v.divPerShare * v.shares;
        return { label: 'Dividend Yield', val: `${y.toFixed(2)}%`, m1: ['Annual Dividend Income', fmtCur(cur, inc)], m2: ['Quarterly Income', fmtCur(cur, inc / 4)], note: `Portfolio value: ${fmtCur(cur, v.price * v.shares)}.` };
      },
    },
    {
      id: 'saas-mrr-arr-calculator', name: 'SaaS MRR, ARR & Valuation Estimator', hiName: 'SaaS MRR और ARR कैलकुलेटर', sub: 'Business & SaaS',
      desc: 'Convert paying customers and ARPU into Monthly Recurring Revenue (MRR), ARR, and projected 12-month expansion.', hiDesc: 'ग्राहक संख्या और ARPU से मासिक व वार्षिक आवर्ती राजस्व (MRR/ARR) निकालें।',
      formula: 'MRR = Customers × ARPU; ARR = MRR × 12',
      inputs: [{ name: 'customers', label: 'Active Paying Accounts', def: 350, min: 1 }, { name: 'arpu', label: 'Monthly ARPU', def: 49, gtZero: true }, { name: 'growthMo', label: 'Net Monthly Growth (%)', def: 5, min: -50 }],
      run: (v, cur) => {
        const mrr = v.customers * v.arpu; const arr = mrr * 12; const mrr12 = mrr * Math.pow(1 + v.growthMo / 100, 12);
        return { label: 'Current ARR (Annual Run Rate)', val: fmtCur(cur, arr), m1: ['Current MRR', fmtCur(cur, mrr)], m2: ['12-Mo Projected MRR', fmtCur(cur, mrr12)], note: `Projected Year-End ARR: ${fmtCur(cur, mrr12 * 12)}.` };
      },
    },
    {
      id: 'saas-ltv-cac-calculator', name: 'SaaS LTV & LTV:CAC Ratio Calculator', hiName: 'SaaS ग्राहक जीवनकाल मूल्य (LTV:CAC) कैलकुलेटर', sub: 'Business & SaaS',
      desc: 'Compute Customer Lifetime Value (LTV), CAC payback months, and unit-economics LTV:CAC ratio.', hiDesc: 'मासिक चर्न दर, मार्जिन और CAC से ग्राहक जीवनकाल मूल्य (LTV) निकालें।',
      formula: 'LTV = (ARPU × Gross Margin%) ÷ Monthly Churn%',
      inputs: [{ name: 'arpu', label: 'Monthly ARPU', def: 60, gtZero: true }, { name: 'gmPct', label: 'Gross Margin (%)', def: 80, gtZero: true }, { name: 'churnPct', label: 'Monthly Churn (%)', def: 3, gtZero: true }, { name: 'cac', label: 'Customer Acquisition Cost (CAC)', def: 450, gtZero: true }],
      run: (v, cur) => {
        const moGm = v.arpu * (v.gmPct / 100);
        const ltv = moGm / (v.churnPct / 100);
        const ratio = ltv / v.cac;
        const payback = v.cac / moGm;
        return { label: 'Customer LTV', val: fmtCur(cur, ltv), m1: ['LTV : CAC Ratio', `${ratio.toFixed(2)} : 1`], m2: ['CAC Payback Period', `${payback.toFixed(1)} months`], note: ratio >= 3 ? 'Healthy SaaS benchmark (>= 3:1).' : 'Improve retention or reduce CAC.' };
      },
    },
    {
      id: 'startup-runway-calculator', name: 'Startup Burn Rate & Cash Runway', hiName: 'स्टार्टअप बर्न रेट और रनवे कैलकुलेटर', sub: 'Business & SaaS',
      desc: 'Calculate net monthly cash burn and months of cash runway before requiring revenue profitability or funding.', hiDesc: 'बैंक नकदी, मासिक आय और खर्च से बर्न रेट व रनवे महीने निकालें।',
      formula: 'Net Burn = Monthly Spend − Monthly Revenue; Runway = Cash ÷ Net Burn',
      inputs: [{ name: 'cash', label: 'Cash in Bank', def: 450000, gtZero: true }, { name: 'spend', label: 'Monthly Operating Spend', def: 52000, gtZero: true }, { name: 'rev', label: 'Monthly Revenue', def: 18000, min: 0 }],
      run: (v, cur) => {
        const netBurn = v.spend - v.rev;
        const runway = netBurn > 0 ? v.cash / netBurn : Infinity;
        return { label: 'Cash Runway', val: netBurn > 0 ? `${runway.toFixed(1)} months` : 'Cash-Flow Positive', m1: ['Net Monthly Burn', fmtCur(cur, netBurn)], m2: ['Gross Burn', fmtCur(cur, v.spend)], note: netBurn > 0 ? `Zero-cash date in ~${runway.toFixed(1)} months.` : 'Monthly revenue exceeds spend.' };
      },
    },
    {
      id: 'straight-line-depreciation', name: 'Straight-Line Depreciation Calculator', hiName: 'सीधी रेखा मूल्यह्रास (Depreciation) कैलकुलेटर', sub: 'Accounting & Tax',
      desc: 'Calculate annual and monthly straight-line asset depreciation expense and annual book value schedule.', hiDesc: 'संपत्ति लागत, अवशिष्ट मूल्य और उपयोगी जीवन से वार्षिक मूल्यह्रास निकालें।',
      formula: 'Annual Depreciation = (Asset Cost − Salvage Value) ÷ Useful Life',
      inputs: [{ name: 'cost', label: 'Asset Purchase Cost', def: 50000, gtZero: true }, { name: 'salvage', label: 'Salvage Value', def: 5000, min: 0 }, { name: 'life', label: 'Useful Life (Years)', def: 5, gtZero: true }],
      run: (v, cur) => {
        const depBase = Math.max(0, v.cost - v.salvage); const ann = depBase / v.life;
        return { label: 'Annual Depreciation Expense', val: fmtCur(cur, ann), m1: ['Monthly Expense', fmtCur(cur, ann / 12)], m2: ['Depreciation Rate', `${((1 / v.life) * 100).toFixed(2)}%/yr`], note: `Total depreciable basis: ${fmtCur(cur, depBase)}.` };
      },
    },
    {
      id: 'bond-yield-calculator', name: 'Bond Current Yield & Coupon Calculator', hiName: 'बॉन्ड करंट यील्ड कैलकुलेटर', sub: 'Fixed Income',
      desc: 'Calculate bond current yield %, annual coupon cash flow, and approximate yield-to-maturity (YTM).', hiDesc: 'बॉन्ड अंकित मूल्य, कूपन दर और बाजार मूल्य से करंट यील्ड व YTM निकालें।',
      formula: 'Current Yield = (Annual Coupon ÷ Market Price) × 100',
      inputs: [{ name: 'face', label: 'Face (Par) Value', def: 1000, gtZero: true }, { name: 'couponPct', label: 'Annual Coupon Rate (%)', def: 5, min: 0 }, { name: 'price', label: 'Current Market Price', def: 940, gtZero: true }, { name: 'years', label: 'Years to Maturity', def: 5, gtZero: true }],
      run: (v, cur) => {
        const coup = v.face * (v.couponPct / 100);
        const cy = (coup / v.price) * 100;
        const approxYtm = ((coup + (v.face - v.price) / v.years) / ((v.face + v.price) / 2)) * 100;
        return { label: 'Bond Current Yield', val: `${cy.toFixed(3)}%`, m1: ['Approx. YTM', `${approxYtm.toFixed(3)}%`], m2: ['Annual Coupon', fmtCur(cur, coup)], note: v.price < v.face ? 'Trading at discount; YTM exceeds coupon rate.' : 'Trading at par or premium.' };
      },
    },
    {
      id: 'rent-vs-buy-estimator', name: '5-Year Rent vs. Buy Cost Estimator', hiName: 'किराया बनाम घर खरीद (5-वर्ष) तुलना कैलकुलेटर', sub: 'Mortgage & Real Estate',
      desc: 'Compare cumulative 5-year unrecoverable costs of renting versus homeownership interest, taxes, and closing costs.', hiDesc: '5 वर्षों में किराए बनाम घर खरीदने की कुल लागत और इक्विटी की तुलना करें।',
      formula: 'Net Buy Cost = Interest + Tax + Maintenance + Closing − Appreciation',
      inputs: [{ name: 'homePrice', label: 'Home Price', def: 400000, gtZero: true }, { name: 'monthlyRent', label: 'Comparable Monthly Rent', def: 2200, gtZero: true }, { name: 'rate', label: 'Mortgage Rate (%)', def: 6.5, min: 0 }, { name: 'apprecPct', label: 'Annual Appreciation (%)', def: 3.5, min: -10 }],
      run: (v, cur) => {
        const rent5 = v.monthlyRent * 60 * 1.06;
        const loan = v.homePrice * 0.8;
        const buyOutlay = loan * (v.rate / 100) * 4.6 + v.homePrice * 0.02 * 5 + v.homePrice * 0.03;
        const gain = v.homePrice * (Math.pow(1 + v.apprecPct / 100, 5) - 1);
        const netBuy = buyOutlay - gain;
        return { label: netBuy < rent5 ? 'Buying Likely Ahead (5-Yr)' : 'Renting Likely Cheaper (5-Yr)', val: fmtCur(cur, Math.abs(rent5 - netBuy)), m1: ['Est. 5-Yr Net Rent Cost', fmtCur(cur, rent5)], m2: ['Est. 5-Yr Net Buy Cost', fmtCur(cur, netBuy)], note: `Assumes 20% down payment and ${v.apprecPct}% home appreciation.` };
      },
    },
    {
      id: 'car-loan-calculator', name: 'Auto / Car Loan EMI Calculator', hiName: 'कार / ऑटो लोन ईएमआई कैलकुलेटर', sub: 'Loans & Auto',
      desc: 'Calculate monthly car loan payment, total interest, trade-in/down payment deduction, and on-road financed total.', hiDesc: 'वाहन कीमत, डाउन पेमेंट और ब्याज दर से मासिक कार लोन EMI निकालें।',
      formula: 'EMI = Financed × [r(1+r)^n] / [(1+r)^n − 1]',
      inputs: [{ name: 'price', label: 'Vehicle On-Road Price', def: 32000, gtZero: true }, { name: 'down', label: 'Down Payment / Trade-In', def: 6000, min: 0 }, { name: 'rate', label: 'Annual Rate (%)', def: 7.5, min: 0 }, { name: 'months', label: 'Tenure (Months)', def: 60, gtZero: true }],
      run: (v, cur) => {
        const P = Math.max(0, v.price - v.down); const r = v.rate / 12 / 100; const n = Math.round(v.months);
        const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        return { label: 'Monthly Auto Payment', val: fmtCur(cur, emi), m1: ['Financed Amount', fmtCur(cur, P)], m2: ['Total Interest', fmtCur(cur, emi * n - P)], note: `Total payments across ${n} months: ${fmtCur(cur, emi * n)}.` };
      },
    },
    {
      id: 'loan-prepayment-calculator', name: 'Loan Prepayment Savings Calculator', hiName: 'लोन प्रीपेमेंट ब्याज बचत कैलकुलेटर', sub: 'Loans & Repayment',
      desc: 'Calculate months shaved off your loan tenure and total interest saved by paying extra toward principal each month.', hiDesc: 'हर महीने अतिरिक्त मूलधन चुकाने पर बचने वाले ब्याज और समय की गणना करें।',
      formula: 'Iterative Balance Reduction with (EMI + Extra Payment)',
      inputs: [{ name: 'balance', label: 'Current Loan Balance', def: 200000, gtZero: true }, { name: 'rate', label: 'Annual Rate (%)', def: 7, min: 0 }, { name: 'remMonths', label: 'Remaining Months', def: 240, gtZero: true }, { name: 'extraMo', label: 'Extra Monthly Payment', def: 300, min: 0 }],
      run: (v, cur) => {
        const r = v.rate / 12 / 100; const n = Math.round(v.remMonths);
        const baseEmi = r === 0 ? v.balance / n : (v.balance * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        const baseInt = baseEmi * n - v.balance;
        let bal = v.balance; let m = 0; let newInt = 0;
        while (bal > 0.01 && m < n) {
          const im = bal * r; const pay = Math.min(bal + im, baseEmi + v.extraMo);
          newInt += im; bal = bal + im - pay; m++;
        }
        return { label: 'Total Interest Saved', val: fmtCur(cur, Math.max(0, baseInt - newInt)), m1: ['Months Saved', `${n - m} months`], m2: ['New Payoff Duration', `${m} months`], note: `Base EMI ${fmtCur(cur, baseEmi)} + Extra ${fmtCur(cur, v.extraMo)}.` };
      },
    },
    {
      id: 'currency-markup-calculator', name: 'Forex Card & Currency Fee Calculator', hiName: 'विदेशी मुद्रा (Forex) मार्कअप शुल्क कैलकुलेटर', sub: 'Travel & Banking',
      desc: 'Calculate hidden foreign exchange markup charges vs mid-market spot rates on international card spend.', hiDesc: 'अंतर्राष्ट्रीय कार्ड भुगतान पर लगने वाले फॉरेक्स मार्कअप शुल्क की गणना करें।',
      formula: 'Effective Cost = Spend × Spot × (1 + Markup% / 100)',
      inputs: [{ name: 'foreignAmt', label: 'Foreign Purchase Amount', def: 1000, gtZero: true }, { name: 'spotRate', label: 'Mid-Market Exchange Rate', def: 84, gtZero: true }, { name: 'markupPct', label: 'Card Markup Fee (%)', def: 3.5, min: 0 }],
      run: (v, cur) => {
        const base = v.foreignAmt * v.spotRate; const fee = base * (v.markupPct / 100);
        return { label: 'Total Home Currency Cost', val: fmtCur(cur, base + fee), m1: ['Mid-Market Value', fmtCur(cur, base)], m2: ['Forex Markup Paid', fmtCur(cur, fee)], note: `Zero-forex cards save ${fmtCur(cur, fee)} on this transaction.` };
      },
    },
    {
      id: 'inventory-turnover-calculator', name: 'Inventory Turnover & DIO Calculator', hiName: 'इन्वेंटरी टर्नओवर और DIO कैलकुलेटर', sub: 'Operations & Retail',
      desc: 'Measure annual Inventory Turnover ratio and Days Inventory Outstanding (DIO) from COGS and average inventory.', hiDesc: 'COGS और औसत इन्वेंटरी से स्टॉक टर्नओवर और बिक्री के दिन (DIO) निकालें।',
      formula: 'Turnover = COGS ÷ Avg Inventory; DIO = 365 ÷ Turnover',
      inputs: [{ name: 'cogs', label: 'Annual COGS', def: 600000, gtZero: true }, { name: 'avgInv', label: 'Average Inventory Value', def: 120000, gtZero: true }],
      run: (v) => {
        const turn = v.cogs / v.avgInv; const dio = 365 / turn;
        return { label: 'Inventory Turnover Ratio', val: `${turn.toFixed(2)}×/yr`, m1: ['Days Inventory (DIO)', `${dio.toFixed(1)} days`], m2: ['Monthly Turn Rate', `${(turn / 12).toFixed(2)}×/mo`], note: 'Stock refreshes completely every ' + dio.toFixed(0) + ' days.' };
      },
    },
    {
      id: 'dso-calculator', name: 'DSO (Days Sales Outstanding) Calculator', hiName: 'DSO (बकाया बिक्री दिवस) कैलकुलेटर', sub: 'Accounting Ratios',
      desc: 'Calculate average number of days needed to collect accounts receivable after credit sales.', hiDesc: 'उधार बिक्री के बाद ग्राहकों से भुगतान मिलने में लगने वाले औसत दिन निकालें।',
      formula: 'DSO = (Accounts Receivable ÷ Total Credit Sales) × Days',
      inputs: [{ name: 'ar', label: 'Accounts Receivable', def: 95000, min: 0 }, { name: 'sales', label: 'Credit Sales in Period', def: 750000, gtZero: true }, { name: 'days', label: 'Days in Period', def: 365, gtZero: true }],
      run: (v) => {
        const dso = (v.ar / v.sales) * v.days;
        return { label: 'Days Sales Outstanding', val: `${dso.toFixed(1)} days`, m1: ['AR Turnover', `${(v.days / Math.max(0.01, dso)).toFixed(2)}×`], m2: ['AR % of Sales', `${((v.ar / v.sales) * 100).toFixed(2)}%`], note: 'Lower DSO means faster cash conversion.' };
      },
    },
    {
      id: 'debt-to-equity-calculator', name: 'Debt-to-Equity (D/E) Ratio Calculator', hiName: 'ऋण-से-इक्विटी (D/E) अनुपात कैलकुलेटर', sub: 'Accounting Ratios',
      desc: 'Assess corporate financial leverage by comparing total liabilities against shareholders equity.', hiDesc: 'कुल देनदारियों और इक्विटी के बीच ऋण-से-इक्विटी (D/E) अनुपात निकालें।',
      formula: 'D/E = Total Debt ÷ Total Shareholders Equity',
      inputs: [{ name: 'debt', label: 'Total Liabilities / Debt', def: 450000, min: 0 }, { name: 'equity', label: 'Total Equity', def: 600000, gtZero: true }],
      run: (v) => {
        const de = v.debt / v.equity;
        return { label: 'Debt-to-Equity Ratio', val: `${de.toFixed(2)}×`, m1: ['Debt % of Capital', `${((v.debt / (v.debt + v.equity)) * 100).toFixed(1)}%`], m2: ['Equity Multiplier', `${(1 + de).toFixed(2)}×`], note: 'Values under 1.0–1.5× indicate conservative leverage in most industries.' };
      },
    },
    {
      id: 'split-expense-calculator', name: 'Group Expense Split Settlement', hiName: 'समूह खर्च विभाजन (Split Expense) कैलकुलेटर', sub: 'Everyday Finance',
      desc: 'Split shared trip or household expenses evenly and calculate balance owed per participant.', hiDesc: 'समान साझा खर्च में प्रति व्यक्ति लागत और आपकी शेष देनदारी/बकाया निकालें।',
      formula: 'Fair Share = Total Expense ÷ Members; Net Balance = Paid − Fair Share',
      inputs: [{ name: 'totalSpent', label: 'Total Group Spend', def: 8400, gtZero: true }, { name: 'members', label: 'Number of Members', def: 6, gtZero: true }, { name: 'youPaid', label: 'Amount You Already Paid', def: 2000, min: 0 }],
      run: (v, cur) => {
        const share = v.totalSpent / v.members; const net = v.youPaid - share;
        return { label: 'Equal Share Per Person', val: fmtCur(cur, share), m1: ['Your Net Balance', net >= 0 ? `Owed +${fmtCur(cur, net)}` : `You Owe ${fmtCur(cur, Math.abs(net))}`], m2: ['Group Total', fmtCur(cur, v.totalSpent)], note: 'Positive balance means others owe you reimbursement.' };
      },
    },
  ];

  for (const q of QUICK_FIN) {
    const defInputs: Record<string, number | string> = { currency: '$' };
    const altInputs: Record<string, number | string> = { currency: '$' };
    q.inputs.forEach((inp) => {
      defInputs[inp.name] = inp.def;
      altInputs[inp.name] = inp.def * 2;
    });

    add(
      buildTool({
        id: q.id,
        name: q.name,
        category: 'finance',
        subcategory: q.sub,
        resultLayout: 'financial',
        shortDescription: q.desc,
        fullDescription: `${q.name}: ${q.desc}`,
        purpose: q.desc,
        whatIsItUsedFor: `Financial planning, budgeting, and quick ${q.sub.toLowerCase()} validation.`,
        whyIsItUseful: `Provides transparent intermediate ratios, formula trace, and clear interpretation.`,
        whoShouldUseIt: 'Individuals, business owners, analysts, and students.',
        howItWorks: `Applies ${q.formula} deterministically in your browser.`,
        howToUseIt: 'Select currency, fill numeric parameters, and click Calculate.',
        formula: q.formula,
        calculationExplanation: q.formula,
        resultInterpretation: 'Evaluate results alongside fees, taxes, and inflation assumptions.',
        inputs: [
          { name: 'currency', label: 'Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }, { label: 'INR (₹)', value: '₹' }, { label: 'EUR (€)', value: '€' }, { label: 'GBP (£)', value: '£' }] },
          ...q.inputs.map((x) => ({ name: x.name, label: x.label, type: 'number' as const, defaultValue: x.def, min: x.min, step: 'any', required: true })),
        ],
        outputDefinitions: [{ name: q.name, description: q.desc }],
        validate: (inp) => validateNumbers(inp, q.inputs.map((x) => ({ name: x.name, label: x.label, min: x.min, gtZero: x.gtZero }))),
        calculate: (inp) => {
          const cur = String(inp.currency || '$');
          const nums: Record<string, number> = {};
          for (const x of q.inputs) nums[x.name] = Number(inp[x.name]);
          const out = q.run(nums, cur);
          return {
            layoutCategory: 'financial',
            primary: { label: out.label, value: out.val, subtitle: out.note },
            secondaryMetrics: [
              { label: out.m1[0], value: out.m1[1], highlight: true },
              { label: out.m2[0], value: out.m2[1] },
            ],
            formula: q.formula,
            substitutedFormula: q.inputs.map((x) => `${x.name}=${nums[x.name]}`).join(', '),
            steps: [{ step: 1, title: q.name, expression: q.formula, result: out.val }],
            intermediateValues: [{ label: out.m1[0], value: out.m1[1] }, { label: out.m2[0], value: out.m2[1] }],
            interpretation: out.note,
            roundingNote: 'Rounded to 2 decimal places.',
            assumptions: ['Deterministic input assumptions; excludes unentered fees/taxes.'],
            limitations: ['Informational estimate; consult a financial advisor for regulated filings.'],
          };
        },
        exampleInputs: [
          { title: 'Baseline Example', inputs: defInputs, explanation: `Standard calculation using baseline inputs.` },
          { title: 'Scaled Comparison (2×)', inputs: altInputs, explanation: `Scaled comparison demonstrating sensitivity.` },
        ],
        benefits: ['Instant output & ratios', 'Zero data leaves your device'],
        applications: [q.sub, 'Financial comparison & planning'],
        limitations: ['Informational estimate only.'],
        accuracyNotes: ['IEEE-754 double precision.'],
        commonMistakes: ['Mixing monthly vs annual figures in rate or duration fields.'],
        faqs: [{ question: `How is ${q.name} computed?`, answer: `Using the formula: ${q.formula}.` }],
        relatedTools: ['emi-calculator', 'compound-interest-calculator', 'roi-calculator'].filter((r) => r !== q.id).slice(0, 3),
        keywords: [q.id.replace(/-/g, ' '), q.sub.toLowerCase()],
      }),
      { name: q.hiName, shortDescription: q.hiDesc, whatIsThisTool: q.hiDesc, howToUseIt: 'मान दर्ज करें और "गणना करें" पर क्लिक करें।' }
    );
  }

  // Add additional Finance/Business specialized margin/tax/salary tools to reach ~45 finance Phase 2 tools cleanly:
  // Plus a set of parametric Regional Sales/GST/Discount/Compound presets? Wait: no duplicate fake tools!
  // Let's add genuine distinct financial tools:
  const EXTRA_FIN: QuickFinTool[] = [
    {
      id: 'roa-calculator', name: 'Return on Assets (ROA) Calculator', hiName: 'रिटर्न ऑन एसेट्स (ROA) कैलकुलेटर', sub: 'Valuation & Ratios',
      desc: 'Calculate corporate Return on Assets (ROA %) from net income and total assets.', hiDesc: 'शुद्ध आय और कुल संपत्ति से ROA % निकालें।',
      formula: 'ROA % = (Net Income ÷ Total Assets) × 100',
      inputs: [{ name: 'income', label: 'Net Income', def: 120000, min: -1e9 }, { name: 'assets', label: 'Total Assets', def: 1500000, gtZero: true }],
      run: (v, cur) => ({ label: 'Return on Assets (ROA)', val: `${((v.income / v.assets) * 100).toFixed(2)}%`, m1: ['Net Income', fmtCur(cur, v.income)], m2: ['Asset Base', fmtCur(cur, v.assets)], note: 'Measures earnings efficiency per dollar of assets.' }),
    },
    {
      id: 'net-profit-margin-calculator', name: 'Net Profit Margin Calculator', hiName: 'शुद्ध लाभ मार्जिन कैलकुलेटर', sub: 'Business & Margin',
      desc: 'Calculate bottom-line Net Profit Margin % after all operating expenses, interest, and taxes.', hiDesc: 'कुल राजस्व और शुद्ध लाभ से नेट प्रॉफिट मार्जिन % निकालें।',
      formula: 'Net Margin % = (Net Profit ÷ Revenue) × 100',
      inputs: [{ name: 'revenue', label: 'Total Revenue', def: 500000, gtZero: true }, { name: 'expenses', label: 'All Total Expenses (incl. Tax)', def: 425000, min: 0 }],
      run: (v, cur) => { const np = v.revenue - v.expenses; return { label: 'Net Profit Margin', val: `${((np / v.revenue) * 100).toFixed(2)}%`, m1: ['Net Profit', fmtCur(cur, np)], m2: ['Expense Ratio', `${((v.expenses / v.revenue) * 100).toFixed(2)}%`], note: 'Bottom-line profitability retained per revenue unit.' }; },
    },
    {
      id: 'markup-calculator', name: 'Cost Markup & Selling Price Calculator', hiName: 'लागत मार्कअप और विक्रय मूल्य कैलकुलेटर', sub: 'Retail & Pricing',
      desc: 'Compute retail selling price, gross profit, and gross margin % from unit cost and desired markup %.', hiDesc: 'लागत और वांछित मार्कअप % से विक्रय मूल्य और सकल मार्जिन निकालें।',
      formula: 'Selling Price = Cost × (1 + Markup% / 100)',
      inputs: [{ name: 'cost', label: 'Unit Cost', def: 40, gtZero: true }, { name: 'markupPct', label: 'Desired Markup (%)', def: 50, min: 0 }],
      run: (v, cur) => { const sp = v.cost * (1 + v.markupPct / 100); const gm = ((sp - v.cost) / sp) * 100; return { label: 'Recommended Selling Price', val: fmtCur(cur, sp), m1: ['Unit Profit', fmtCur(cur, sp - v.cost)], m2: ['Resulting Gross Margin', `${gm.toFixed(2)}%`], note: `A ${v.markupPct}% markup creates a ${gm.toFixed(2)}% gross margin.` }; },
    },
    {
      id: 'doubling-time-exact-calculator', name: 'Compound Growth Multiplier Calculator', hiName: 'चक्रवृद्धि लक्ष्य गुणक (N×) समय कैलकुलेटर', sub: 'Investment Returns',
      desc: 'Calculate exact years needed for capital to multiply 2×, 3×, 5×, or any custom target multiple N×.', hiDesc: 'किसी निवेश को N गुना (2×, 3×, 5×) होने में लगने वाले सटीक वर्ष निकालें।',
      formula: 'Years = ln(Target Multiple) ÷ ln(1 + r/100)',
      inputs: [{ name: 'multiple', label: 'Target Multiple (e.g. 2, 3, 5, 10)', def: 3, gtZero: true }, { name: 'rate', label: 'Annual Return Rate (%)', def: 10, gtZero: true }],
      run: (v) => { const y = Math.log(v.multiple) / Math.log(1 + v.rate / 100); return { label: `Years to Reach ${v.multiple}×`, val: `${y.toFixed(2)} years`, m1: ['Months Equivalent', `${(y * 12).toFixed(1)} mo`], m2: ['Annual Growth Rate', `${v.rate}%`], note: `Capital multiplies ${v.multiple}× in ${y.toFixed(2)} years at ${v.rate}% CAGR.` }; },
    },
    {
      id: 'education-loan-emi-calculator', name: 'Education / Student Loan EMI Calculator', hiName: 'शिक्षा ऋण (स्टूडेंट लोन) EMI कैलकुलेटर', sub: 'Loans & Education',
      desc: 'Estimate monthly student loan EMI after an optional study moratorium period during which simple interest accrues.', hiDesc: 'पढ़ाई की मोरेटोरियम अवधि के बाद मासिक एजुकेशन लोन EMI और कुल ब्याज निकालें।',
      formula: 'New Principal = P + (P × r × Moratorium_Years); EMI on New Principal',
      inputs: [{ name: 'principal', label: 'Tuition Loan Principal', def: 40000, gtZero: true }, { name: 'rate', label: 'Annual Interest Rate (%)', def: 9, min: 0 }, { name: 'studyYears', label: 'Moratorium / Study Years', def: 2, min: 0 }, { name: 'repayYears', label: 'Repayment Years', def: 7, gtZero: true }],
      run: (v, cur) => {
        const accrued = v.principal * (v.rate / 100) * v.studyYears;
        const P = v.principal + accrued; const r = v.rate / 12 / 100; const n = Math.round(v.repayYears * 12);
        const emi = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        return { label: 'Monthly Student Loan EMI', val: fmtCur(cur, emi), m1: ['Principal at Repayment', fmtCur(cur, P)], m2: ['Total Interest (incl. Study)', fmtCur(cur, emi * n - v.principal)], note: `Includes ${fmtCur(cur, accrued)} simple interest accrued during study.` };
      },
    },
    {
      id: 'personal-loan-emi-calculator', name: 'Personal Loan & Processing Fee Calculator', hiName: 'पर्सनल लोन EMI व शुल्क कैलकुलेटर', sub: 'Loans & Repayment',
      desc: 'Compute monthly personal loan EMI plus net disbursed cash after deducting upfront bank processing fees.', hiDesc: 'प्रोसेसिंग शुल्क घटाने के बाद शुद्ध प्राप्त राशि और मासिक पर्सनल लोन EMI निकालें।',
      formula: 'Net Disbursed = Loan × (1 − Fee%); EMI on Full Loan',
      inputs: [{ name: 'loan', label: 'Sanctioned Loan Amount', def: 15000, gtZero: true }, { name: 'rate', label: 'Interest Rate (%)', def: 11.5, min: 0 }, { name: 'months', label: 'Tenure (Months)', def: 36, gtZero: true }, { name: 'feePct', label: 'Processing Fee (%)', def: 2, min: 0 }],
      run: (v, cur) => {
        const r = v.rate / 12 / 100; const n = Math.round(v.months);
        const emi = r === 0 ? v.loan / n : (v.loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        const fee = v.loan * (v.feePct / 100);
        return { label: 'Monthly EMI', val: fmtCur(cur, emi), m1: ['Net Cash Disbursed', fmtCur(cur, v.loan - fee)], m2: ['Upfront Fee + Total Interest', fmtCur(cur, fee + (emi * n - v.loan))], note: `Processing fee deducts ${fmtCur(cur, fee)} upfront.` };
      },
    },
    {
      id: 'double-declining-depreciation', name: 'Double-Declining Balance Depreciation', hiName: 'डबल डिक्लाइनिंग बैलेंस मूल्यह्रास कैलकुलेटर', sub: 'Accounting & Tax',
      desc: 'Calculate accelerated Year-1 and cumulative double-declining balance (DDB) depreciation schedule.', hiDesc: 'त्वरित डबल डिक्लाइनिंग विधि से वार्षिक संपत्ति मूल्यह्रास की गणना करें।',
      formula: 'DDB Rate = 2 ÷ Useful Life; Year_k Dep = Book Value × DDB Rate',
      inputs: [{ name: 'cost', label: 'Asset Cost', def: 50000, gtZero: true }, { name: 'salvage', label: 'Salvage Value', def: 5000, min: 0 }, { name: 'life', label: 'Useful Life (Years)', def: 5, gtZero: true }],
      run: (v, cur) => {
        const rate = 2 / v.life; const y1 = Math.min(v.cost - v.salvage, v.cost * rate);
        return { label: 'Year 1 DDB Depreciation', val: fmtCur(cur, y1), m1: ['DDB Annual Rate', `${(rate * 100).toFixed(2)}%`], m2: ['Year 1 Ending Book Value', fmtCur(cur, v.cost - y1)], note: `Accelerated write-off at 2× straight-line rate.` };
      },
    },
    {
      id: 'income-tax-flat-bracket-estimator', name: 'Effective vs Marginal Tax Estimator', hiName: 'प्रभावी बनाम सीमांत आयकर अनुमानक', sub: 'Tax & Billing',
      desc: 'Compute taxable income after standard deduction, progressive 3-tier tax estimate, and effective tax rate.', hiDesc: 'मानक कटौती के बाद कर योग्य आय, प्रभावी कर दर और नेट आय निकालें।',
      formula: 'Taxable = max(0, Gross − Deduction); Tiered Tax',
      inputs: [{ name: 'gross', label: 'Annual Gross Income', def: 85000, min: 0 }, { name: 'deduction', label: 'Standard / Tax Deductions', def: 14600, min: 0 }, { name: 'baseRate', label: 'Lower Slab Rate (%)', def: 12, min: 0 }, { name: 'topRate', label: 'Upper Slab Rate (%)', def: 22, min: 0 }],
      run: (v, cur) => {
        const taxable = Math.max(0, v.gross - v.deduction);
        const split = 45000;
        const tax = taxable <= split ? taxable * (v.baseRate / 100) : split * (v.baseRate / 100) + (taxable - split) * (v.topRate / 100);
        const eff = v.gross > 0 ? (tax / v.gross) * 100 : 0;
        return { label: 'Estimated Total Income Tax', val: fmtCur(cur, tax), m1: ['Effective Tax Rate', `${eff.toFixed(2)}%`], m2: ['Taxable Income', fmtCur(cur, taxable)], note: 'Illustrative two-bracket progressive comparison.' };
      },
    },
    {
      id: 'cac-payback-calculator', name: 'CAC & Marketing ROAS Calculator', hiName: 'CAC और मार्केटिंग ROAS कैलकुलेटर', sub: 'Business & Marketing',
      desc: 'Calculate Customer Acquisition Cost (CAC), Return on Ad Spend (ROAS), and cost per conversion.', hiDesc: 'विज्ञापन खर्च, नए ग्राहकों और राजस्व से CAC तथा ROAS निकालें।',
      formula: 'CAC = Marketing Spend ÷ New Customers; ROAS = Revenue ÷ Spend',
      inputs: [{ name: 'spend', label: 'Ad / Marketing Spend', def: 10000, gtZero: true }, { name: 'customers', label: 'New Customers Acquired', def: 80, gtZero: true }, { name: 'revenue', label: 'Attributed Revenue', def: 42000, min: 0 }],
      run: (v, cur) => {
        const cac = v.spend / v.customers; const roas = v.revenue / v.spend;
        return { label: 'Customer Acquisition Cost (CAC)', val: fmtCur(cur, cac), m1: ['ROAS Multiple', `${roas.toFixed(2)}× (${(roas * 100).toFixed(0)}%)`], m2: ['Avg Revenue/Customer', fmtCur(cur, v.revenue / v.customers)], note: 'Compare CAC against Customer LTV.' };
      },
    },
    {
      id: 'stock-average-price-calculator', name: 'Stock Average Cost Basis Calculator', hiName: 'शेयर औसत खरीद मूल्य कैलकुलेटर', sub: 'Investment & Trading',
      desc: 'Compute new weighted average share buy price after averaging down or adding a second tranche.', hiDesc: 'दो शेयर लॉट खरीदने के बाद नया भारित औसत खरीद मूल्य ज्ञात करें।',
      formula: 'Avg Price = (Qty₁×P₁ + Qty₂×P₂) ÷ (Qty₁ + Qty₂)',
      inputs: [{ name: 'q1', label: 'Existing Shares', def: 100, gtZero: true }, { name: 'p1', label: 'Existing Avg Price', def: 120, gtZero: true }, { name: 'q2', label: 'New Shares Bought', def: 50, gtZero: true }, { name: 'p2', label: 'New Purchase Price', def: 90, gtZero: true }],
      run: (v, cur) => {
        const totQ = v.q1 + v.q2; const totCost = v.q1 * v.p1 + v.q2 * v.p2; const avg = totCost / totQ;
        return { label: 'New Weighted Avg Price', val: fmtCur(cur, avg), m1: ['Total Shares', totQ.toLocaleString('en-US')], m2: ['Total Cost Basis', fmtCur(cur, totCost)], note: `Average shifted by ${fmtCur(cur, avg - v.p1)} per share.` };
      },
    },
  ];

  for (const q of EXTRA_FIN) {
    const defInputs: Record<string, number | string> = { currency: '$' };
    const altInputs: Record<string, number | string> = { currency: '$' };
    q.inputs.forEach((inp) => {
      defInputs[inp.name] = inp.def;
      altInputs[inp.name] = inp.def * 1.5;
    });
    add(
      buildTool({
        id: q.id,
        name: q.name,
        category: 'finance',
        subcategory: q.sub,
        resultLayout: 'financial',
        shortDescription: q.desc,
        fullDescription: `${q.name}: ${q.desc}`,
        purpose: q.desc,
        whatIsItUsedFor: `${q.sub} decision-making and audit verification.`,
        whyIsItUseful: 'Computes transparent intermediate metrics alongside the headline ratio.',
        whoShouldUseIt: 'Founders, investors, accountants, and students.',
        howItWorks: `Evaluates ${q.formula}.`,
        howToUseIt: 'Select currency, enter input values, and click Calculate.',
        formula: q.formula,
        calculationExplanation: q.formula,
        resultInterpretation: 'Evaluate results with realistic fees and local tax rules.',
        inputs: [
          { name: 'currency', label: 'Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }, { label: 'INR (₹)', value: '₹' }, { label: 'EUR (€)', value: '€' }, { label: 'GBP (£)', value: '£' }] },
          ...q.inputs.map((x) => ({ name: x.name, label: x.label, type: 'number' as const, defaultValue: x.def, min: x.min, step: 'any', required: true })),
        ],
        outputDefinitions: [{ name: q.name, description: q.desc }],
        validate: (inp) => validateNumbers(inp, q.inputs.map((x) => ({ name: x.name, label: x.label, min: x.min, gtZero: x.gtZero }))),
        calculate: (inp) => {
          const cur = String(inp.currency || '$');
          const nums: Record<string, number> = {};
          for (const x of q.inputs) nums[x.name] = Number(inp[x.name]);
          const out = q.run(nums, cur);
          return {
            layoutCategory: 'financial',
            primary: { label: out.label, value: out.val, subtitle: out.note },
            secondaryMetrics: [{ label: out.m1[0], value: out.m1[1], highlight: true }, { label: out.m2[0], value: out.m2[1] }],
            formula: q.formula,
            substitutedFormula: q.inputs.map((x) => `${x.name}=${nums[x.name]}`).join(', '),
            steps: [{ step: 1, title: q.name, expression: q.formula, result: out.val }],
            intermediateValues: [{ label: out.m1[0], value: out.m1[1] }, { label: out.m2[0], value: out.m2[1] }],
            interpretation: out.note,
            roundingNote: 'Rounded to 2 decimal places.',
            assumptions: ['Assumes clean input basis without unentered deductions.'],
            limitations: ['Informational estimate only.'],
          };
        },
        exampleInputs: [
          { title: 'Standard Example', inputs: defInputs, explanation: 'Standard calculation.' },
          { title: 'Scaled Example', inputs: altInputs, explanation: 'Scaled 1.5× input example.' },
        ],
        benefits: ['Instant clear ratios', 'No server upload'],
        applications: [q.sub, 'Financial planning'],
        limitations: ['Informational estimate only.'],
        accuracyNotes: ['Standard IEEE-754 arithmetic.'],
        commonMistakes: ['Mixing monthly and annual values.'],
        faqs: [{ question: `What formula powers ${q.name}?`, answer: q.formula }],
        relatedTools: ['emi-calculator', 'roi-calculator', 'profit-loss-calculator'].filter((r) => r !== q.id).slice(0, 3),
        keywords: [q.id.replace(/-/g, ' '), q.sub.toLowerCase()],
      }),
      { name: q.hiName, shortDescription: q.hiDesc, whatIsThisTool: q.hiDesc, howToUseIt: 'मान दर्ज करें और "गणना करें" पर क्लिक करें।' }
    );
  }

  return { tools, hiEntries };
}
