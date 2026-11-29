import { fmtNum, fmtRaw } from './toolFactory';
import { compileCompactDomain } from './domainConstructionEng';

export function buildExtraCalculators() {
  return compileCompactDomain(
    [
      {
        id: 'gratuity-india-calculator', name: 'Employee Gratuity Calculator (15/26 Formula)', hiName: 'ग्रेच्युटी (Gratuity) कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'Salary & Payroll',
        desc: 'Calculate statutory retirement/resignation gratuity using Last Drawn Salary (Basic + DA), completed years, and the 15/26 month rule.',
        hiDesc: 'अंतिम वेतन (Basic + DA) और सेवा वर्षों से अपनी ग्रेच्युटी राशि की गणना करें।',
        formula: 'Gratuity = (BasicPlusDA × Years × 15) / 26',
        inputs: [{ name: 'salary', label: 'Last Basic + DA Monthly', def: 60000, gtZero: true }, { name: 'years', label: 'Completed Years of Service', def: 7, min: 5, int: true }],
        run: (v) => {
          const g = (v.salary * v.years * 15) / 26;
          return {
            label: 'Estimated Gratuity Amount', val: fmtNum(g, 0), sub: `Based on ${v.years} years @ 15/26 monthly days`,
            metrics: [['Per Year Earned', fmtNum(g / v.years, 0)], ['Years Input', `${v.years} yrs`]],
            steps: [['15/26 Statutory Formula', `(${v.salary} × ${v.years} × 15) / 26`, fmtNum(g, 0)]],
            note: 'Service >= 5 years is generally required for gratuity eligibility; >6 months in the last year rounds up.',
          };
        },
        ex1: { salary: 60000, years: 7 }, ex2: { salary: 90000, years: 12 },
      },
      {
        id: 'hra-exemption-calculator', name: 'HRA Tax Exemption Estimator', hiName: 'HRA टैक्स छूट (House Rent Allowance) कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'Taxes & Deductions',
        desc: 'Compute tax-exempt House Rent Allowance as the minimum of actual HRA received, rent minus 10% salary, or 40%/50% metro salary cap.',
        hiDesc: 'किराया, मूल वेतन और मेट्रो नियम (50%/40%) के अनुसार कर-मुक्त HRA छूट जानें।',
        formula: 'Exempt = min(Actual HRA, Rent − 0.10·Basic, MetroPct·Basic)',
        inputs: [{ name: 'basicAnnual', label: 'Annual Basic + DA', def: 720000, gtZero: true }, { name: 'hraRec', label: 'Annual HRA Received', def: 288000, min: 0 }, { name: 'rentPaid', label: 'Annual Rent Paid', def: 240000, min: 0 }, { name: 'isMetro', label: 'Metro City? (1=50%, 0=40%)', def: 1, min: 0, max: 1, int: true }],
        run: (v) => {
          const c1 = v.hraRec;
          const c2 = Math.max(0, v.rentPaid - 0.1 * v.basicAnnual);
          const c3 = (v.isMetro === 1 ? 0.5 : 0.4) * v.basicAnnual;
          const exempt = Math.min(c1, c2, c3);
          const taxable = Math.max(0, v.hraRec - exempt);
          return {
            label: 'Annual HRA Tax Exemption', val: fmtNum(exempt, 0), sub: `Taxable HRA remainder: ${fmtNum(taxable, 0)}/yr`,
            metrics: [['Rent − 10% Basic', fmtNum(c2, 0)], [`${v.isMetro === 1 ? '50%' : '40%'} Basic Cap`, fmtNum(c3, 0)], ['Taxable HRA', fmtNum(taxable, 0)]],
            steps: [['Minimum of 3 Statutory Rules', `min(${c1}, ${c2}, ${c3})`, fmtNum(exempt, 0)]],
            note: 'HRA exemption applies under the Old Tax Regime when paying genuine rent.',
          };
        },
        ex1: { basicAnnual: 720000, hraRec: 288000, rentPaid: 240000, isMetro: 1 }, ex2: { basicAnnual: 600000, hraRec: 240000, rentPaid: 180000, isMetro: 0 },
      },
      {
        id: 'credit-utilization-calculator', name: 'Credit Card Utilization Ratio Calculator', hiName: 'क्रेडिट कार्ड उपयोग अनुपात (Utilization) कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'Credit & Debt',
        desc: 'Calculate revolving credit utilization percentage and how much balance to pay down to reach a healthy <30% or <10% score zone.',
        hiDesc: 'क्रेडिट स्कोर सुधारने के लिए क्रेडिट कार्ड उपयोग प्रतिशत और आवश्यक भुगतान जानें।',
        formula: 'Utilization % = (Total Balances / Total Limits) × 100',
        inputs: [{ name: 'bal', label: 'Current Statement Balance', def: 4500, min: 0 }, { name: 'limit', label: 'Total Credit Limit', def: 10000, gtZero: true }],
        run: (v) => {
          const pct = (v.bal / v.limit) * 100;
          const payTo30 = Math.max(0, v.bal - v.limit * 0.3);
          const payTo10 = Math.max(0, v.bal - v.limit * 0.1);
          const zone = pct <= 10 ? 'Optimal (<10%)' : pct <= 30 ? 'Healthy (<30%)' : 'High Utilization (>30%)';
          return {
            label: 'Credit Utilization Ratio', val: `${pct.toFixed(1)}%`, sub: `${zone} · Pay ${fmtNum(payTo30, 0)} to hit 30%`,
            metrics: [['Target 30% Limit', fmtNum(v.limit * 0.3, 0)], ['Pay Down to 30%', fmtNum(payTo30, 0)], ['Pay Down to 10%', fmtNum(payTo10, 0)]],
            steps: [['Divide Balance by Limit', `(${v.bal} / ${v.limit}) × 100`, `${pct.toFixed(1)}%`]],
            note: 'Utilization accounts for ~30% of common credit scoring models; under 10% is ideal.',
          };
        },
        ex1: { bal: 4500, limit: 10000 }, ex2: { bal: 800, limit: 10000 },
      },
      {
        id: 'rule-of-40-calculator', name: 'SaaS Rule of 40 Benchmark Calculator', hiName: 'SaaS रूल ऑफ 40 स्कोर कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'SaaS & Business Metrics',
        desc: 'Evaluate software business health by summing Annual Revenue Growth Rate (%) and Profit/FCF Margin (%).',
        hiDesc: 'वार्षिक राजस्व वृद्धि और लाभ मार्जिन जोड़कर SaaS कंपनी का Rule of 40 स्कोर जांचें।',
        formula: 'Rule of 40 Score = YoY Revenue Growth % + FCF Margin %',
        inputs: [{ name: 'growth', label: 'YoY Revenue Growth (%)', def: 32 }, { name: 'margin', label: 'Profit / FCF Margin (%)', def: 14 }],
        run: (v) => {
          const score = v.growth + v.margin;
          const verdict = score >= 40 ? 'Outperforming (>=40%)' : score >= 25 ? 'Moderate Efficiency' : 'Below Benchmark (<25%)';
          return {
            label: 'Rule of 40 Score', val: `${score.toFixed(1)}%`, sub: verdict,
            metrics: [['Growth Contribution', `${v.growth.toFixed(1)}%`], ['Margin Contribution', `${v.margin.toFixed(1)}%`]],
            steps: [['Sum Growth + Margin', `${v.growth}% + ${v.margin}%`, `${score.toFixed(1)}%`]],
            note: 'Investors reward balanced growth + profitability above 40%.',
          };
        },
        ex1: { growth: 32, margin: 14 }, ex2: { growth: 20, margin: 10 },
      },
      {
        id: 'compound-daily-interest-calculator', name: 'Daily Compound Interest Calculator (365-Day)', hiName: 'दैनिक चक्रवृद्धि ब्याज (Daily Compound) कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'Investments & Savings',
        desc: 'Compute exact final balance and interest earned when interest compounds every calendar day (n = 365).',
        hiDesc: 'प्रतिदिन (365 बार/वर्ष) जुड़ने वाले चक्रवृद्धि ब्याज से कुल परिपक्वता राशि जानें।',
        formula: 'A = P × (1 + r / 365)^(365 × t)',
        inputs: [{ name: 'p', label: 'Principal Deposit', def: 25000, gtZero: true }, { name: 'r', label: 'Annual Rate (%)', def: 5.5, min: 0 }, { name: 't', label: 'Years', def: 4, gtZero: true }],
        run: (v) => {
          const amt = v.p * Math.pow(1 + v.r / 100 / 365, 365 * v.t);
          const interest = amt - v.p;
          const apy = (Math.pow(1 + v.r / 100 / 365, 365) - 1) * 100;
          return {
            label: 'Maturity Value (Daily Compounding)', val: fmtNum(amt, 2), sub: `Total Interest: ${fmtNum(interest, 2)} · Effective APY: ${apy.toFixed(3)}%`,
            metrics: [['Principal', fmtNum(v.p, 2)], ['Daily-Compounded Interest', fmtNum(interest, 2)], ['Effective APY', `${apy.toFixed(3)}%`]],
            steps: [['365-Day Compounding', `${v.p}×(1+${v.r / 100}/365)^${365 * v.t}`, fmtNum(amt, 2)]],
            note: 'Daily compounding yields slightly more than monthly or annual compounding at the same APR.',
          };
        },
        ex1: { p: 25000, r: 5.5, t: 4 }, ex2: { p: 100000, r: 7.2, t: 10 },
      },
      {
        id: 'discount-tax-cascade-calculator', name: 'Discount First, Then Sales Tax / GST Final Bill', hiName: 'छूट के बाद टैक्स (Discount + GST) अंतिम बिल कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'Retail & Shopping',
        desc: 'Compute discounted subtotal, sales tax/GST applied on the net price, and total savings vs original MRP.',
        hiDesc: 'MRP पर छूट घटाकर बची राशि पर GST/टैक्स जोड़कर सटीक अंतिम बिल निकालें।',
        formula: 'Final = Price × (1 − Disc/100) × (1 + Tax/100)',
        inputs: [{ name: 'price', label: 'Original List Price', def: 2000, gtZero: true }, { name: 'disc', label: 'Discount (%)', def: 20, min: 0, max: 100 }, { name: 'tax', label: 'Tax / GST (%)', def: 18, min: 0 }],
        run: (v) => {
          const afterDisc = v.price * (1 - v.disc / 100);
          const taxAmt = afterDisc * (v.tax / 100);
          const final = afterDisc + taxAmt;
          return {
            label: 'Net Payable Final Bill', val: fmtNum(final, 2), sub: `Discounted Price: ${fmtNum(afterDisc, 2)} + Tax: ${fmtNum(taxAmt, 2)}`,
            metrics: [['Discount Saved', fmtNum(v.price - afterDisc, 2)], ['Tax Charged', fmtNum(taxAmt, 2)]],
            steps: [['Apply Discount', `${v.price} × (1−${v.disc}%)`, fmtNum(afterDisc, 2)], ['Add Tax on Net', `${afterDisc.toFixed(2)} × (1+${v.tax}%)`, fmtNum(final, 2)]],
            note: 'Retail discounts reduce the taxable base before GST/sales tax is applied.',
          };
        },
        ex1: { price: 2000, disc: 20, tax: 18 }, ex2: { price: 500, disc: 15, tax: 8.5 },
      },
      {
        id: 'polynomial-cubic-evaluator', name: 'Cubic Polynomial (ax³+bx²+cx+d) Evaluator', hiName: 'त्रिघात बहुपद (Cubic Polynomial) मान और अवकलज कैलकुलेटर', cat: 'mathematics', layout: 'mathematics', sub: 'Algebra',
        desc: 'Evaluate f(x) = ax³ + bx² + cx + d along with its first derivative slope f′(x) and second derivative inflection f″(x).',
        hiDesc: 'किसी x के लिए ax³+bx²+cx+d का मान, ढाल f′(x) और द्वितीय अवकलज f″(x) निकालें।',
        formula: 'f(x)=ax³+bx²+cx+d; f′(x)=3ax²+2bx+c',
        inputs: [{ name: 'a', label: 'a (x³ coeff)', def: 2 }, { name: 'b', label: 'b (x² coeff)', def: -3 }, { name: 'c', label: 'c (x coeff)', def: 4 }, { name: 'd', label: 'd (constant)', def: -5 }, { name: 'x', label: 'Evaluate at x', def: 2 }],
        run: (v) => {
          const fx = v.a * v.x ** 3 + v.b * v.x ** 2 + v.c * v.x + v.d;
          const dfx = 3 * v.a * v.x ** 2 + 2 * v.b * v.x + v.c;
          const d2fx = 6 * v.a * v.x + 2 * v.b;
          return {
            label: `f(${v.x}) Value`, val: fmtRaw(fx, 4), sub: `Slope f′(${v.x}) = ${fmtRaw(dfx, 4)} · Concavity f″(${v.x}) = ${fmtRaw(d2fx, 4)}`,
            metrics: [['Derivative f′(x)', fmtRaw(dfx, 4)], ['Second Deriv f″(x)', fmtRaw(d2fx, 4)]],
            steps: [['Evaluate Cubic', `${v.a}(${v.x})³+${v.b}(${v.x})²+${v.c}(${v.x})+${v.d}`, fmtRaw(fx, 4)]],
            note: 'f″(x) > 0 indicates upward concavity; f″(x) = 0 marks the inflection point.',
          };
        },
        ex1: { a: 2, b: -3, c: 4, d: -5, x: 2 }, ex2: { a: 1, b: 0, c: -1, d: 0, x: 3 },
      },
      {
        id: 'complex-number-arithmetic', name: 'Complex Number Arithmetic (a+bi & c+di)', hiName: 'सम्मिश्र संख्या (Complex Number) कैलकुलेटर', cat: 'mathematics', layout: 'mathematics', sub: 'Algebra',
        desc: 'Compute sum, product, quotient, and polar modulus/phase for two complex numbers z₁ = a+bi and z₂ = c+di.',
        hiDesc: 'दो सम्मिश्र संख्याओं का योग, गुणनफल, भागफल और मापांक (Modulus) निकालें।',
        formula: '(a+bi)(c+di) = (ac−bd) + (ad+bc)i',
        inputs: [{ name: 'a', label: 'z₁ Real (a)', def: 3 }, { name: 'b', label: 'z₁ Imag (b)', def: 4 }, { name: 'c', label: 'z₂ Real (c)', def: 1 }, { name: 'd', label: 'z₂ Imag (d)', def: -2 }],
        run: (v) => {
          const sumR = v.a + v.c; const sumI = v.b + v.d;
          const mulR = v.a * v.c - v.b * v.d; const mulI = v.a * v.d + v.b * v.c;
          const mag1 = Math.hypot(v.a, v.b);
          const denom = v.c * v.c + v.d * v.d || 1;
          const divR = (v.a * v.c + v.b * v.d) / denom;
          const divI = (v.b * v.c - v.a * v.d) / denom;
          const fmtC = (r: number, i: number) => `${fmtRaw(r, 3)} ${i >= 0 ? '+' : '−'} ${fmtRaw(Math.abs(i), 3)}i`;
          return {
            label: 'Product z₁ × z₂', val: fmtC(mulR, mulI), sub: `Sum: ${fmtC(sumR, sumI)} · |z₁| = ${mag1.toFixed(3)}`,
            metrics: [['Sum z₁ + z₂', fmtC(sumR, sumI)], ['Quotient z₁ / z₂', denom ? fmtC(divR, divI) : 'Div by 0'], ['|z₁| Magnitude', mag1.toFixed(4)]],
            steps: [['Complex Multiply', `(${v.a}+${v.b}i)(${v.c}+${v.d}i)`, fmtC(mulR, mulI)]],
            note: 'Widely used in AC impedance, signal processing, and quantum mechanics.',
          };
        },
        ex1: { a: 3, b: 4, c: 1, d: -2 }, ex2: { a: 2, b: 1, c: 2, d: -1 },
      },
      {
        id: 'polar-cartesian-converter', name: 'Cartesian (x, y) → Polar (r, θ) Coordinates', hiName: 'कार्टेशियन (x, y) से पोलर (r, θ) निर्देशांक कन्वर्टर', cat: 'mathematics', layout: 'mathematics', sub: 'Trigonometry',
        desc: 'Convert 2D rectangular coordinates (x, y) into radial distance r, angle θ (degrees & radians), and quadrant.',
        hiDesc: '2D निर्देशांक (x, y) को ध्रुवीय त्रिज्या r और कोण θ (डिग्री/रेडियन) में बदलें।',
        formula: 'r = √(x² + y²); θ = atan2(y, x)',
        inputs: [{ name: 'x', label: 'X Coordinate', def: 3 }, { name: 'y', label: 'Y Coordinate', def: 4 }],
        run: (v) => {
          const r = Math.hypot(v.x, v.y);
          const rad = Math.atan2(v.y, v.x);
          const deg = (rad * 180) / Math.PI;
          return {
            label: 'Polar Coordinates (r, θ)', val: `(r=${r.toFixed(4)}, θ=${deg.toFixed(2)}°)`, sub: `Radians: ${rad.toFixed(4)} rad`,
            metrics: [['Radius r', r.toFixed(4)], ['Angle (deg)', `${deg.toFixed(2)}°`], ['Angle (rad)', rad.toFixed(4)]],
            steps: [['Radius & atan2', `√(${v.x}²+${v.y}²), atan2(${v.y},${v.x})`, `r=${r.toFixed(3)}, θ=${deg.toFixed(2)}°`]],
            note: 'atan2 correctly resolves all 4 quadrants including negative x values.',
          };
        },
        ex1: { x: 3, y: 4 }, ex2: { x: -1, y: 1 },
      },
      {
        id: 'exponential-growth-decay-calculator', name: 'Exponential Growth & Decay (y₀e^kt)', hiName: 'घातीय वृद्धि और क्षय (y₀e^kt) कैलकुलेटर', cat: 'mathematics', layout: 'mathematics', sub: 'Calculus & Modeling',
        desc: 'Model continuous compounding, bacterial growth, or cooling decay over time t.',
        hiDesc: 'निरंतर वृद्धि या क्षय के लिए y(t) = y₀ × e^(k·t) की सटीक गणना करें।',
        formula: 'y(t) = y₀ × e^(k × t)',
        inputs: [{ name: 'y0', label: 'Initial Quantity y₀', def: 1000, gtZero: true }, { name: 'k', label: 'Continuous Rate k (e.g. 0.08 or -0.05)', def: 0.08 }, { name: 't', label: 'Time t', def: 10, min: 0 }],
        run: (v) => {
          const yt = v.y0 * Math.exp(v.k * v.t);
          const doubling = v.k > 0 ? Math.LN2 / v.k : -Math.LN2 / (v.k || -1);
          return {
            label: 'Quantity at Time t', val: fmtNum(yt, 2), sub: `${v.k >= 0 ? 'Doubling' : 'Half-life'} time: ${doubling.toFixed(2)} time units`,
            metrics: [['Net Factor e^kt', Math.exp(v.k * v.t).toFixed(4)], ['Change', `${(((yt - v.y0) / v.y0) * 100).toFixed(1)}%`]],
            steps: [['Exponentiate', `${v.y0} × e^(${v.k}×${v.t})`, fmtNum(yt, 2)]],
            note: 'Positive k produces exponential growth; negative k produces decay.',
          };
        },
        ex1: { y0: 1000, k: 0.08, t: 10 }, ex2: { y0: 500, k: -0.1, t: 5 },
      },
      {
        id: 'standard-error-of-mean', name: 'Standard Error & 95% Confidence Interval', hiName: 'स्टैंडर्ड एरर (SEM) और 95% कॉन्फिडेंस इंटरवल', cat: 'statistics', layout: 'statistics', sub: 'Inferential Statistics',
        desc: 'Calculate Standard Error of the Mean (SEM = σ/√n) and 95% confidence interval bounds around a sample mean.',
        hiDesc: 'नमूना माध्य, मानक विचलन और आकार n से SEM तथा 95% विश्वास अंतराल निकालें।',
        formula: 'SEM = s / √n; 95% CI ≈ Mean ± 1.96 × SEM',
        inputs: [{ name: 'mean', label: 'Sample Mean', def: 74.5 }, { name: 'sd', label: 'Standard Deviation (s)', def: 12, gtZero: true }, { name: 'n', label: 'Sample Size (n)', def: 64, min: 2, int: true }],
        run: (v) => {
          const sem = v.sd / Math.sqrt(v.n);
          const moe = 1.96 * sem;
          return {
            label: '95% Confidence Interval', val: `[${(v.mean - moe).toFixed(2)}, ${(v.mean + moe).toFixed(2)}]`, sub: `SEM = ${sem.toFixed(4)} · Margin of Error = ±${moe.toFixed(2)}`,
            metrics: [['Standard Error (SEM)', sem.toFixed(4)], ['Margin of Error (95%)', `±${moe.toFixed(3)}`]],
            steps: [['Standard Error', `${v.sd} / √${v.n}`, sem.toFixed(4)], ['95% Bounds', `${v.mean} ± 1.96×${sem.toFixed(3)}`, `${(v.mean - moe).toFixed(2)} to ${(v.mean + moe).toFixed(2)}`]],
            note: 'Uses normal z=1.96 approximation suitable for n >= 30.',
          };
        },
        ex1: { mean: 74.5, sd: 12, n: 64 }, ex2: { mean: 50, sd: 10, n: 100 },
      },
      {
        id: 'chi-square-2x2-test', name: '2×2 Chi-Square (χ²) Independence Test', hiName: '2×2 काई-स्क्वायर (Chi-Square) परीक्षण कैलकुलेटर', cat: 'statistics', layout: 'statistics', sub: 'Hypothesis Testing',
        desc: 'Compute Pearson χ² statistic (df=1) and odds ratio for a 2×2 A/B test or contingency table [[a,b],[c,d]].',
        hiDesc: '2×2 A/B टेस्ट टेबल के लिए काई-स्क्वायर (χ²) मान और ऑड्स रेशियो की गणना करें।',
        formula: 'χ² = N(ad − bc)² / [(a+b)(c+d)(a+c)(b+d)]',
        inputs: [{ name: 'a', label: 'Group 1 Success (a)', def: 45, min: 1 }, { name: 'b', label: 'Group 1 Fail (b)', def: 55, min: 1 }, { name: 'c', label: 'Group 2 Success (c)', def: 30, min: 1 }, { name: 'd', label: 'Group 2 Fail (d)', def: 70, min: 1 }],
        run: (v) => {
          const n = v.a + v.b + v.c + v.d;
          const denom = (v.a + v.b) * (v.c + v.d) * (v.a + v.c) * (v.b + v.d);
          const chi2 = (n * Math.pow(v.a * v.d - v.b * v.c, 2)) / denom;
          const or = (v.a * v.d) / (v.b * v.c);
          return {
            label: 'Chi-Square Statistic (χ², df=1)', val: chi2.toFixed(4), sub: `${chi2 >= 3.841 ? 'Statistically Significant (p < 0.05)' : 'Not significant at p=0.05'} · Odds Ratio: ${or.toFixed(3)}`,
            metrics: [['Critical Value (α=0.05)', '3.841'], ['Odds Ratio', or.toFixed(3)], ['Total Samples (N)', String(n)]],
            steps: [['Pearson 2×2 Formula', `${n}×(${v.a * v.d}−${v.b * v.c})² / ${denom}`, chi2.toFixed(4)]],
            note: 'For df=1, χ² > 3.841 corresponds to p < 0.05; χ² > 6.635 to p < 0.01.',
          };
        },
        ex1: { a: 45, b: 55, c: 30, d: 70 }, ex2: { a: 60, b: 40, c: 35, d: 65 },
      },
      {
        id: 'normal-cdf-z-probability', name: 'Normal Distribution Cumulative Probability Φ(z)', hiName: 'सामान्य बंटन प्रायिकता Φ(z) कैलकुलेटर', cat: 'statistics', layout: 'statistics', sub: 'Probability Distributions',
        desc: 'Compute cumulative standard normal probability P(Z <= z) and two-tailed p-value using Abramowitz-Stegun high-precision approximation.',
        hiDesc: 'किसी भी Z-स्कोर के लिए संचयी सामान्य प्रायिकता P(Z <= z) और p-मान निकालें।',
        formula: 'Φ(z) = (1 + erf(z / √2)) / 2',
        inputs: [{ name: 'z', label: 'Z-Score', def: 1.96 }],
        run: (v) => {
          const z = v.z;
          const t = 1 / (1 + 0.2316419 * Math.abs(z));
          const poly = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
          const pdf = Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
          const cdf = z >= 0 ? 1 - pdf * poly : pdf * poly;
          const twoTail = 2 * (1 - (z >= 0 ? cdf : 1 - cdf));
          return {
            label: 'Cumulative P(Z <= z)', val: `${(cdf * 100).toFixed(3)}%`, sub: `Right tail P(Z > z): ${((1 - cdf) * 100).toFixed(3)}% · 2-tailed p: ${twoTail.toFixed(4)}`,
            metrics: [['CDF Φ(z)', cdf.toFixed(5)], ['Two-Tailed p-value', twoTail.toFixed(5)], ['Density φ(z)', pdf.toFixed(5)]],
            steps: [['Gaussian CDF', `Φ(${z})`, cdf.toFixed(5)]],
            note: 'Accurate to within ~7.5×10⁻⁸ across the real line.',
          };
        },
        ex1: { z: 1.96 }, ex2: { z: 0 },
      },
      {
        id: 'capacitor-energy-charge-calculator', name: 'Capacitor Charge & Stored Energy (½CV²)', hiName: 'संधारित्र (Capacitor) ऊर्जा और आवेश कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Electronics & Circuits',
        desc: 'Compute charge in millicoulombs and electrostatic energy in joules stored in a capacitor at voltage V.',
        hiDesc: 'धारिता (μF) और वोल्टेज से संधारित्र में संचित आवेश और जूल ऊर्जा निकालें।',
        formula: 'E = ½ C V²; Q = C V',
        inputs: [{ name: 'cUf', label: 'Capacitance (μF)', def: 470, gtZero: true }, { name: 'v', label: 'Voltage (V)', def: 24, gtZero: true }],
        run: (v) => {
          const cF = v.cUf * 1e-6;
          const e = 0.5 * cF * v.v * v.v;
          const qMc = cF * v.v * 1000;
          return {
            label: 'Stored Energy', val: `${e.toFixed(4)} J (${(e * 1000).toFixed(2)} mJ)`, sub: `Electric Charge Q = ${qMc.toFixed(3)} mC`,
            metrics: [['Charge (mC)', `${qMc.toFixed(3)} mC`], ['Energy (mJ)', `${(e * 1000).toFixed(2)} mJ`]],
            steps: [['Energy Equation', `0.5 × ${cF.toExponential(2)} × ${v.v}²`, `${e.toFixed(4)} J`]],
            note: 'Always discharge high-voltage electrolytic capacitors safely through a bleed resistor.',
          };
        },
        ex1: { cUf: 470, v: 24 }, ex2: { cUf: 1000, v: 50 },
      },
      {
        id: 'capacitor-reactance-xc-calculator', name: 'Capacitive Reactance (Xc) Calculator', hiName: 'कैपेसिटिव रिएक्टेंस (Xc) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Electronics & Circuits',
        desc: 'Calculate AC capacitive reactance Xc = 1 / (2πfC) in ohms for AC filters and RC crossover networks.',
        hiDesc: 'AC आवृत्ति और संधारित्र धारिता से कैपेसिटिव रिएक्टेंस (ओम) की गणना करें।',
        formula: 'Xc = 1 / (2 π f C)',
        inputs: [{ name: 'freqHz', label: 'Frequency (Hz)', def: 1000, gtZero: true }, { name: 'cUf', label: 'Capacitance (μF)', def: 10, gtZero: true }],
        run: (v) => {
          const xc = 1 / (2 * Math.PI * v.freqHz * v.cUf * 1e-6);
          return {
            label: 'Capacitive Reactance (Xc)', val: `${xc.toFixed(2)} Ω`, sub: `Lower impedance at higher frequencies`,
            metrics: [['Frequency', `${v.freqHz} Hz`], ['Admittance Bc', `${(1 / xc).toExponential(3)} S`]],
            steps: [['Reactance Formula', `1 / (2π × ${v.freqHz} × ${v.cUf}μF)`, `${xc.toFixed(2)} Ω`]],
            note: 'Capacitors block DC (0 Hz) and pass high-frequency AC signals.',
          };
        },
        ex1: { freqHz: 1000, cUf: 10 }, ex2: { freqHz: 50, cUf: 100 },
      },
      {
        id: 'inductor-reactance-xl-calculator', name: 'Inductive Reactance (XL) Calculator', hiName: 'इंडक्टिव रिएक्टेंस (XL) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Electronics & Circuits',
        desc: 'Calculate AC inductive reactance XL = 2πfL in ohms for inductors, chokes, and LC filters.',
        hiDesc: 'इंडक्टर मान (mH) और आवृत्ति से इंडक्टिव रिएक्टेंस XL (ओम) निकालें।',
        formula: 'XL = 2 π f L',
        inputs: [{ name: 'freqHz', label: 'Frequency (Hz)', def: 1000, gtZero: true }, { name: 'lMh', label: 'Inductance (mH)', def: 15, gtZero: true }],
        run: (v) => {
          const xl = 2 * Math.PI * v.freqHz * (v.lMh / 1000);
          return {
            label: 'Inductive Reactance (XL)', val: `${xl.toFixed(2)} Ω`, sub: `Higher frequency increases choke impedance`,
            metrics: [['Angular Freq ω', `${(2 * Math.PI * v.freqHz).toFixed(1)} rad/s`]],
            steps: [['Multiply 2πfL', `2π × ${v.freqHz} × ${v.lMh} mH`, `${xl.toFixed(2)} Ω`]],
            note: 'Inductors pass DC easily while resisting rapid AC current swings.',
          };
        },
        ex1: { freqHz: 1000, lMh: 15 }, ex2: { freqHz: 5000, lMh: 10 },
      },
      {
        id: 'decibel-power-gain-calculator', name: 'Decibel (dB) Power & Voltage Ratio Calculator', hiName: 'डेसिबल (dB) पावर और वोल्टेज अनुपात कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Acoustics & RF',
        desc: 'Convert power ratios (P₂/P₁) into decibels (dB) alongside equivalent voltage ratio and signal-level gain.',
        hiDesc: 'पावर अनुपात (P₂/P₁) को डेसिबल (dB) और वोल्टेज गेन में बदलें।',
        formula: 'dB = 10 × log₁₀(P₂ / P₁)',
        inputs: [{ name: 'p1', label: 'Reference Power P₁ (W or mW)', def: 1, gtZero: true }, { name: 'p2', label: 'Output Power P₂ (W or mW)', def: 100, gtZero: true }],
        run: (v) => {
          const ratio = v.p2 / v.p1;
          const db = 10 * Math.log10(ratio);
          return {
            label: 'Decibel Power Gain', val: `${db.toFixed(2)} dB`, sub: `Power ratio: ${ratio.toFixed(2)}× · Voltage ratio: ${Math.sqrt(ratio).toFixed(2)}×`,
            metrics: [['Power Multiplier', `${ratio.toFixed(3)}×`], ['Voltage Multiplier', `${Math.sqrt(ratio).toFixed(3)}×`]],
            steps: [['Log Power Ratio', `10 × log₁₀(${v.p2}/${v.p1})`, `${db.toFixed(2)} dB`]],
            note: '+3 dB roughly doubles power; +10 dB equals 10× power.',
          };
        },
        ex1: { p1: 1, p2: 100 }, ex2: { p1: 10, p2: 20 },
      },
      {
        id: 'wavelength-frequency-calculator', name: 'Wave Speed, Frequency & Wavelength (λ = v/f)', hiName: 'तरंगदैर्ध्य (Wavelength) और आवृत्ति कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Waves & Optics',
        desc: 'Calculate wavelength λ for electromagnetic radio/light waves (c = 299,792,458 m/s) or sound waves (343 m/s).',
        hiDesc: 'प्रकाश/रेडियो या ध्वनि तरंग की आवृत्ति से उसकी तरंगदैर्ध्य (λ) की गणना करें।',
        formula: 'λ = v / f',
        inputs: [{ name: 'speed', label: 'Wave Speed (m/s, light=299792458)', def: 299792458, gtZero: true }, { name: 'freqHz', label: 'Frequency (Hz)', def: 2400000000, gtZero: true }],
        run: (v) => {
          const lam = v.speed / v.freqHz;
          return {
            label: 'Wavelength (λ)', val: lam < 0.01 ? `${(lam * 1000).toFixed(4)} mm` : `${lam.toFixed(4)} m`, sub: `Half-wave dipole antenna ≈ ${(lam / 2).toFixed(4)} m`,
            metrics: [['Period T (sec)', (1 / v.freqHz).toExponential(3)], ['Half-Wave (λ/2)', `${(lam / 2).toFixed(4)} m`]],
            steps: [['Divide Speed by Freq', `${v.speed} / ${v.freqHz}`, `${lam.toFixed(5)} m`]],
            note: 'For 2.4 GHz Wi-Fi in air, full wavelength λ ≈ 12.5 cm.',
          };
        },
        ex1: { speed: 299792458, freqHz: 2400000000 }, ex2: { speed: 343, freqHz: 440 },
      },
      {
        id: 'kinetic-friction-force-calculator', name: 'Inclined Plane & Friction Force (μ·N)', hiName: 'घर्षण बल और झुकी हुई सतह कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Classical Mechanics',
        desc: 'Calculate normal force, kinetic friction force, and net sliding acceleration on a flat or tilted ramp.',
        hiDesc: 'ढलान कोण और घर्षण गुणांक से अभिलंब बल, घर्षण बल और त्वरण निकालें।',
        formula: 'N = mg·cosθ; F_f = μ·N; F_net = mg·sinθ − F_f',
        inputs: [{ name: 'massKg', label: 'Mass (kg)', def: 20, gtZero: true }, { name: 'mu', label: 'Friction Coefficient (μ)', def: 0.25, min: 0 }, { name: 'deg', label: 'Ramp Angle (deg)', def: 25, min: 0, max: 89 }],
        run: (v) => {
          const g = 9.80665;
          const rad = (v.deg * Math.PI) / 180;
          const normal = v.massKg * g * Math.cos(rad);
          const friction = v.mu * normal;
          const parallel = v.massKg * g * Math.sin(rad);
          const netF = Math.max(0, parallel - friction);
          return {
            label: 'Kinetic Friction Force', val: `${friction.toFixed(2)} N`, sub: `Normal force: ${normal.toFixed(2)} N · Net downhill force: ${netF.toFixed(2)} N`,
            metrics: [['Normal Force (N)', `${normal.toFixed(2)} N`], ['Downhill Gravity', `${parallel.toFixed(2)} N`], ['Accel Down Ramp', `${(netF / v.massKg).toFixed(3)} m/s²`]],
            steps: [['Normal & Friction', `μ·mg·cos(${v.deg}°)`, `${friction.toFixed(2)} N`]],
            note: 'Object begins sliding unassisted when tan(θ) > μ_static.',
          };
        },
        ex1: { massKg: 20, mu: 0.25, deg: 25 }, ex2: { massKg: 50, mu: 0.4, deg: 0 },
      },
      {
        id: 'boyles-law-pressure-calculator', name: 'Boyle’s Law Isothermal Gas (P₁V₁ = P₂V₂)', hiName: 'बॉयल का नियम गैस दाब-आयतन कैलकुलेटर', cat: 'chemistry', layout: 'mathematics', sub: 'Gas Laws',
        desc: 'Solve for final gas pressure P₂ after compressing or expanding an ideal gas at constant temperature.',
        hiDesc: 'स्थिर तापमान पर गैस का आयतन बदलने पर नया दाब P₂ निकालें।',
        formula: 'P₂ = (P₁ × V₁) / V₂',
        inputs: [{ name: 'p1', label: 'Initial Pressure P₁ (kPa/atm)', def: 101.3, gtZero: true }, { name: 'v1', label: 'Initial Volume V₁ (L)', def: 10, gtZero: true }, { name: 'v2', label: 'Final Volume V₂ (L)', def: 4, gtZero: true }],
        run: (v) => {
          const p2 = (v.p1 * v.v1) / v.v2;
          return {
            label: 'Final Gas Pressure (P₂)', val: fmtRaw(p2, 4), sub: `Compression ratio: ${(v.v1 / v.v2).toFixed(2)}×`,
            metrics: [['PV Constant', fmtRaw(v.p1 * v.v1, 3)], ['Pressure Change', `${(((p2 - v.p1) / v.p1) * 100).toFixed(1)}%`]],
            steps: [['Solve P₂', `(${v.p1} × ${v.v1}) / ${v.v2}`, fmtRaw(p2, 4)]],
            note: 'Assumes ideal gas behavior at constant temperature.',
          };
        },
        ex1: { p1: 101.3, v1: 10, v2: 4 }, ex2: { p1: 1, v1: 20, v2: 5 },
      },
      {
        id: 'stoichiometry-mole-mass', name: 'Grams ↔ Moles & Avogadro Particle Counter', hiName: 'मोल (Mole), ग्राम और कण संख्या कैलकुलेटर', cat: 'chemistry', layout: 'mathematics', sub: 'Stoichiometry',
        desc: 'Convert sample mass in grams and molar mass (g/mol) into moles and exact number of molecules via Avogadro’s number.',
        hiDesc: 'ग्राम द्रव्यमान और मोलर द्रव्यमान से मोल तथा अणुओं की संख्या की गणना करें।',
        formula: 'n = Mass(g) / MolarMass(g/mol); N = n × 6.02214×10²³',
        inputs: [{ name: 'grams', label: 'Sample Mass (g)', def: 36.03, gtZero: true }, { name: 'molar', label: 'Molar Mass (g/mol, H₂O=18.015)', def: 18.015, gtZero: true }],
        run: (v) => {
          const moles = v.grams / v.molar;
          const particles = moles * 6.02214076e23;
          return {
            label: 'Amount of Substance (Moles)', val: `${moles.toFixed(4)} mol`, sub: `Molecules/Atoms: ${particles.toExponential(4)}`,
            metrics: [['Millimoles (mmol)', `${(moles * 1000).toFixed(2)} mmol`], ['Particles (N)', particles.toExponential(4)]],
            steps: [['Divide Mass by Molar Mass', `${v.grams} / ${v.molar}`, `${moles.toFixed(4)} mol`]],
            note: 'Uses SI exact Avogadro constant N_A = 6.02214076×10²³ mol⁻¹.',
          };
        },
        ex1: { grams: 36.03, molar: 18.015 }, ex2: { grams: 58.44, molar: 58.44 },
      },
      {
        id: 'density-mass-volume-calculator', name: 'Density, Mass & Volume (ρ = m / V)', hiName: 'घनत्व, द्रव्यमान और आयतन (ρ = m/V) कैलकुलेटर', cat: 'chemistry', layout: 'mathematics', sub: 'Physical Chemistry',
        desc: 'Compute density in g/cm³ and kg/m³, and check whether an object floats or sinks in pure water.',
        hiDesc: 'द्रव्यमान और आयतन से पदार्थ का घनत्व (g/cm³ और kg/m³) और तैरने की स्थिति जानें।',
        formula: 'ρ = Mass / Volume',
        inputs: [{ name: 'massG', label: 'Mass (grams)', def: 450, gtZero: true }, { name: 'volCm3', label: 'Volume (cm³ / mL)', def: 500, gtZero: true }],
        run: (v) => {
          const gcm3 = v.massG / v.volCm3;
          const kgm3 = gcm3 * 1000;
          return {
            label: 'Material Density (ρ)', val: `${gcm3.toFixed(4)} g/cm³`, sub: `${kgm3.toFixed(1)} kg/m³ · ${gcm3 < 1 ? 'Floats in water (<1.0)' : 'Sinks in water (>1.0)'}`,
            metrics: [['SI Density', `${kgm3.toFixed(1)} kg/m³`], ['Specific Gravity', gcm3.toFixed(4)]],
            steps: [['Divide Mass by Volume', `${v.massG} g / ${v.volCm3} cm³`, `${gcm3.toFixed(4)} g/cm³`]],
            note: 'Water at 4 °C has density 1.000 g/cm³ (1,000 kg/m³).',
          };
        },
        ex1: { massG: 450, volCm3: 500 }, ex2: { massG: 785, volCm3: 100 },
      },
      {
        id: 'buoyancy-archimedes-force', name: 'Archimedes Buoyant Force Calculator', hiName: 'आर्किमिडीज उत्प्लावन बल (Buoyancy) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Fluid Mechanics',
        desc: 'Calculate upward buoyant force (Newtons) displaced by a submerged volume inside water, seawater, or oil.',
        hiDesc: 'द्रव घनत्व और डूबे आयतन से ऊपर की ओर लगने वाला उत्प्लावन बल (Newtons) निकालें।',
        formula: 'F_b = ρ_fluid × V_submerged × g',
        inputs: [{ name: 'volM3', label: 'Displaced Volume (m³)', def: 0.25, gtZero: true }, { name: 'rho', label: 'Fluid Density (kg/m³, water=1000)', def: 1000, gtZero: true }],
        run: (v) => {
          const g = 9.80665;
          const fb = v.rho * v.volM3 * g;
          return {
            label: 'Upward Buoyant Force', val: `${fb.toFixed(2)} N`, sub: `Can lift ${(fb / g).toFixed(1)} kg of submerged mass`,
            metrics: [['Displaced Mass', `${(v.rho * v.volM3).toFixed(1)} kg`], ['Force in kgf', `${(fb / g).toFixed(1)} kgf`]],
            steps: [['Archimedes Principle', `${v.rho}×${v.volM3}×9.80665`, `${fb.toFixed(2)} N`]],
            note: 'Seawater has average density ~1,025 kg/m³.',
          };
        },
        ex1: { volM3: 0.25, rho: 1000 }, ex2: { volM3: 1.2, rho: 1025 },
      },
      {
        id: 'doppler-frequency-shift-calculator', name: 'Sound Doppler Frequency Shift Calculator', hiName: 'डॉपलर प्रभाव ध्वनि आवृत्ति कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Waves & Optics',
        desc: 'Calculate perceived frequency when a sound source moves toward (+) or away from (−) a stationary listener.',
        hiDesc: 'चलते हुए ध्वनि स्रोत के कारण श्रोता को सुनाई देने वाली बदली हुई आवृत्ति निकालें।',
        formula: 'f′ = f₀ × v_sound / (v_sound − v_source)',
        inputs: [{ name: 'f0', label: 'Emitted Frequency (Hz)', def: 500, gtZero: true }, { name: 'vs', label: 'Source Speed Toward Listener (m/s, negative=away)', def: 30 }, { name: 'c', label: 'Speed of Sound (m/s)', def: 343, gtZero: true }],
        run: (v) => {
          const fObs = (v.f0 * v.c) / Math.max(1, v.c - v.vs);
          return {
            label: 'Observed Frequency (f′)', val: `${fObs.toFixed(2)} Hz`, sub: `Frequency shift: ${(fObs - v.f0 >= 0 ? '+' : '')}${(fObs - v.f0).toFixed(2)} Hz`,
            metrics: [['Pitch Change', `${(((fObs - v.f0) / v.f0) * 100).toFixed(2)}%`], ['Direction', v.vs > 0 ? 'Approaching (+Hz)' : v.vs < 0 ? 'Receding (−Hz)' : 'Stationary']],
            steps: [['Doppler Ratio', `${v.f0} × ${v.c}/(${v.c}−${v.vs})`, `${fObs.toFixed(2)} Hz`]],
            note: 'Positive source speed moves toward listener; negative moves away.',
          };
        },
        ex1: { f0: 500, vs: 30, c: 343 }, ex2: { f0: 500, vs: -30, c: 343 },
      },
      {
        id: 'thin-lens-focal-calculator', name: 'Thin Lens Equation (1/f = 1/do + 1/di)', hiName: 'पतला लेंस समीकरण और आवर्धन कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Waves & Optics',
        desc: 'Solve for image distance di, optical magnification M, and lens power (diopters) given focal length f and object distance.',
        hiDesc: 'लेंस की फोकल लेंथ और वस्तु की दूरी से प्रतिबिंब की दूरी और आवर्धन निकालें।',
        formula: '1/di = 1/f − 1/do; M = −di / do',
        inputs: [{ name: 'fCm', label: 'Focal Length f (cm)', def: 15, gtZero: true }, { name: 'doCm', label: 'Object Distance do (cm)', def: 40, gtZero: true }],
        run: (v) => {
          const di = 1 / (1 / v.fCm - 1 / v.doCm);
          const mag = -di / v.doCm;
          const diopters = 100 / v.fCm;
          return {
            label: 'Image Distance (di)', val: `${di.toFixed(2)} cm`, sub: `Magnification: ${mag.toFixed(3)}× (${di > 0 ? 'Real, Inverted' : 'Virtual, Upright'})`,
            metrics: [['Optical Power', `${diopters.toFixed(2)} D`], ['Magnification M', `${mag.toFixed(3)}×`]],
            steps: [['Invert Thin-Lens Eq', `1/(1/${v.fCm} − 1/${v.doCm})`, `${di.toFixed(2)} cm`]],
            note: 'Valid for thin spherical lenses under the paraxial approximation.',
          };
        },
        ex1: { fCm: 15, doCm: 40 }, ex2: { fCm: 20, doCm: 10 },
      },
      {
        id: 'centripetal-force-acceleration', name: 'Centripetal Force & G-Load Calculator', hiName: 'अभिकेंद्रीय बल (Centripetal Force) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Classical Mechanics',
        desc: 'Calculate inward centripetal force (N), acceleration (m/s²), and G-force experienced in circular turns.',
        hiDesc: 'वृत्ताकार गति में अभिकेंद्रीय बल, त्वरण और G-फोर्स की गणना करें।',
        formula: 'a_c = v² / r; F_c = m v² / r',
        inputs: [{ name: 'massKg', label: 'Mass (kg)', def: 1200, gtZero: true }, { name: 'vMs', label: 'Tangential Speed (m/s)', def: 20, gtZero: true }, { name: 'rM', label: 'Curve Radius (m)', def: 50, gtZero: true }],
        run: (v) => {
          const ac = (v.vMs * v.vMs) / v.rM;
          const fc = v.massKg * ac;
          const gs = ac / 9.80665;
          return {
            label: 'Centripetal Force (Fc)', val: `${fc.toFixed(1)} N`, sub: `Lateral Acceleration: ${ac.toFixed(2)} m/s² (${gs.toFixed(2)} g)`,
            metrics: [['Centripetal Accel', `${ac.toFixed(2)} m/s²`], ['Lateral G-Load', `${gs.toFixed(2)} g`]],
            steps: [['Solve mv²/r', `(${v.massKg}×${v.vMs}²)/${v.rM}`, `${fc.toFixed(1)} N`]],
            note: 'Doubling speed quadruples required cornering grip force.',
          };
        },
        ex1: { massKg: 1200, vMs: 20, rM: 50 }, ex2: { massKg: 80, vMs: 12, rM: 10 },
      },
      {
        id: 'solar-inverter-sizing-calculator', name: 'Home Solar Inverter & Battery Backup Sizing', hiName: 'सोलर इन्वर्टर और बैटरी बैकअप साइजिंग कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Electrical & Solar',
        desc: 'Calculate minimum inverter VA/kW rating and battery bank Ah needed to run home appliances through outages.',
        hiDesc: 'घर के लोड और बैकअप घंटों के अनुसार सही इन्वर्टर VA और बैटरी Ah क्षमता जानें।',
        formula: 'Battery Ah = (LoadW × Hours) / (SystemV × DoD × InverterEff)',
        inputs: [{ name: 'loadW', label: 'Connected Load (Watts)', def: 800, gtZero: true }, { name: 'hours', label: 'Backup Hours', def: 4, gtZero: true }, { name: 'sysV', label: 'Battery Bank Voltage (12/24/48V)', def: 24, gtZero: true }],
        run: (v) => {
          const invVa = Math.ceil((v.loadW * 1.25) / 0.8);
          const ah = (v.loadW * v.hours) / (v.sysV * 0.8 * 0.85);
          return {
            label: 'Recommended Battery Bank', val: `${Math.ceil(ah)} Ah @ ${v.sysV}V`, sub: `Minimum Inverter Size: ${invVa} VA (${(v.loadW * 1.25).toFixed(0)} W surge)`,
            metrics: [['Inverter VA Rating', `${invVa} VA`], ['Total Energy Wh', `${v.loadW * v.hours} Wh`]],
            steps: [['Battery Ah (80% DoD, 85% eff)', `(${v.loadW}×${v.hours})/(${v.sysV}×0.68)`, `${Math.ceil(ah)} Ah`]],
            note: 'Assumes 80% Depth of Discharge and 85% inverter efficiency.',
          };
        },
        ex1: { loadW: 800, hours: 4, sysV: 24 }, ex2: { loadW: 450, hours: 3, sysV: 12 },
      },
      {
        id: 'ac-tonnage-room-calculator', name: 'Room Air Conditioner (AC Tonnage / BTU) Calculator', hiName: 'कमरे के लिए AC टन (Tonnage) कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'HVAC & MEP',
        desc: 'Estimate optimal split/window AC tonnage based on room floor area, sun exposure, and occupant count.',
        hiDesc: 'कमरे के क्षेत्रफल, धूप और लोगों की संख्या के आधार पर सही AC टन (1 / 1.5 / 2 Ton) चुनें।',
        formula: 'Tons ≈ (AreaSqFt / 130) + SunAdjustment + Occupants',
        inputs: [{ name: 'sqft', label: 'Room Area (sq ft)', def: 180, gtZero: true }, { name: 'people', label: 'Typical Occupants', def: 3, min: 1, int: true }, { name: 'topFloor', label: 'Direct Sun / Top Floor? (1=Yes, 0=No)', def: 0, min: 0, max: 1, int: true }],
        run: (v) => {
          const btu = v.sqft * 25 + Math.max(0, v.people - 2) * 600 + (v.topFloor ? v.sqft * 5 : 0);
          const tons = btu / 12000;
          const rec = tons <= 1.05 ? '1.0 Ton' : tons <= 1.55 ? '1.5 Ton' : tons <= 2.1 ? '2.0 Ton' : `${Math.ceil(tons * 2) / 2} Ton`;
          return {
            label: 'Recommended AC Capacity', val: rec, sub: `Calculated load: ${tons.toFixed(2)} Tons (${Math.round(btu).toLocaleString('en-US')} BTU/hr)`,
            metrics: [['Cooling Load', `${Math.round(btu).toLocaleString('en-US')} BTU/hr`], ['Exact Tonnage', `${tons.toFixed(2)} T`]],
            steps: [['Thermal Load Sum', `${v.sqft}×25 + extras`, `${Math.round(btu)} BTU/hr`]],
            note: '1 Ton of refrigeration = 12,000 BTU/hr (≈ 3.517 kW cooling).',
          };
        },
        ex1: { sqft: 180, people: 3, topFloor: 0 }, ex2: { sqft: 260, people: 4, topFloor: 1 },
      },
      {
        id: 'carpet-area-super-builtup-calculator', name: 'Carpet Area ↔ Super Built-Up Loading Factor', hiName: 'कारपेट एरिया और सुपर बिल्ट-अप लोडिंग कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Real Estate & Site',
        desc: 'Compute actual usable RERA carpet area from developer super built-up area and loading factor percentage.',
        hiDesc: 'सुपर बिल्ट-अप एरिया और लोडिंग प्रतिशत से असली उपयोगी कारपेट एरिया निकालें।',
        formula: 'Carpet Area = SuperBuiltUp / (1 + LoadingPct / 100)',
        inputs: [{ name: 'superSqft', label: 'Super Built-Up Area (sq ft)', def: 1350, gtZero: true }, { name: 'loadPct', label: 'Builder Loading Factor (%)', def: 30, min: 0, max: 100 }],
        run: (v) => {
          const carpet = v.superSqft / (1 + v.loadPct / 100);
          const common = v.superSqft - carpet;
          return {
            label: 'Actual Usable Carpet Area', val: `${carpet.toFixed(1)} sq ft`, sub: `Efficiency: ${((carpet / v.superSqft) * 100).toFixed(1)}% (${common.toFixed(1)} sq ft walls & common area)`,
            metrics: [['Common & Walls Share', `${common.toFixed(1)} sq ft`], ['Usable Ratio', `${((carpet / v.superSqft) * 100).toFixed(1)}%`]],
            steps: [['Remove Loading Multiplier', `${v.superSqft} / (1 + ${v.loadPct / 100})`, `${carpet.toFixed(1)} sq ft`]],
            note: 'Loading factors commonly range 25%–38% in multi-story apartments.',
          };
        },
        ex1: { superSqft: 1350, loadPct: 30 }, ex2: { superSqft: 1800, loadPct: 35 },
      },
      {
        id: 'car-fuel-mileage-calculator', name: 'Vehicle Fuel Mileage (km/L & L/100km) Calculator', hiName: 'वाहन माइलेज (km/L और L/100km) कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'mathematics', sub: 'Automotive & Travel',
        desc: 'Compute tank-to-tank fuel economy in km/L, MPG (US), and L/100km along with running fuel cost per kilometer.',
        hiDesc: 'दूरी, ईंधन मात्रा और कीमत से असली माइलेज (km/L) और प्रति किमी खर्च जानें।',
        formula: 'km/L = DistanceKm / LitersUsed',
        inputs: [{ name: 'km', label: 'Distance Driven (km)', def: 480, gtZero: true }, { name: 'liters', label: 'Fuel Filled (Liters)', def: 30, gtZero: true }, { name: 'priceL', label: 'Fuel Price / Liter', def: 100, min: 0 }],
        run: (v) => {
          const kml = v.km / v.liters;
          const l100 = (v.liters / v.km) * 100;
          const mpg = kml * 2.352145;
          const costKm = (v.liters * v.priceL) / v.km;
          return {
            label: 'Fuel Economy (km/L)', val: `${kml.toFixed(2)} km/L`, sub: `${mpg.toFixed(1)} MPG (US) · ${l100.toFixed(2)} L/100km · Cost: ${fmtNum(costKm, 2)}/km`,
            metrics: [['L/100 km', `${l100.toFixed(2)}`], ['US MPG', `${mpg.toFixed(1)}`], ['Cost per km', fmtNum(costKm, 2)]],
            steps: [['Tank-to-Tank Division', `${v.km} km / ${v.liters} L`, `${kml.toFixed(2)} km/L`]],
            note: 'Measure from full tank to auto-cutoff click on flat ground for best accuracy.',
          };
        },
        ex1: { km: 480, liters: 30, priceL: 100 }, ex2: { km: 620, liters: 38, priceL: 96 },
      },
      {
        id: 'coffee-brew-ratio-calculator', name: 'Specialty Coffee Brew Ratio (1:16) Calculator', hiName: 'कॉफ़ी ब्रू अनुपात (Coffee Ratio) कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'mathematics', sub: 'Cooking & Kitchen',
        desc: 'Calculate exact coffee grounds (grams) and pour-over water weight (mL) for French Press, AeroPress, or V60 ratios.',
        hiDesc: 'सटीक स्वाद के लिए पानी और कॉफ़ी पाउडर (ग्राम) का आदर्श ब्रू अनुपात निकालें।',
        formula: 'Coffee (g) = Water (mL) / Ratio; Absorbed Water ≈ Coffee × 2',
        inputs: [{ name: 'waterMl', label: 'Target Water Weight (g/mL)', def: 500, gtZero: true }, { name: 'ratio', label: 'Water-to-Coffee Ratio (1 : X)', def: 16, gtZero: true }],
        run: (v) => {
          const grams = v.waterMl / v.ratio;
          const yieldMl = Math.max(0, v.waterMl - grams * 2);
          return {
            label: 'Required Coffee Grounds', val: `${grams.toFixed(1)} g`, sub: `1:${v.ratio} ratio · Est. final cup yield: ${yieldMl.toFixed(0)} mL`,
            metrics: [['Bloom Water (2×)', `${(grams * 2).toFixed(0)} mL`], ['Cup Yield', `${yieldMl.toFixed(0)} mL`]],
            steps: [['Divide Water by Ratio', `${v.waterMl} / ${v.ratio}`, `${grams.toFixed(1)} g`]],
            note: 'Standard Golden Cup ratio is 1:15 to 1:17; 1:12 works nicely for French Press.',
          };
        },
        ex1: { waterMl: 500, ratio: 16 }, ex2: { waterMl: 250, ratio: 15 },
      },
      {
        id: 'plant-spacing-grid-calculator', name: 'Garden Bed Plant Spacing & Seed Count', hiName: 'बगीचा पौध रोपण (Plant Spacing) कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'mathematics', sub: 'Gardening & Outdoors',
        desc: 'Calculate how many vegetable plants or seedlings fit cleanly in a rectangular raised bed using square or triangular spacing.',
        hiDesc: 'बगीचे की क्यारी की लंबाई-चौड़ाई से कुल पौधों और बीजों की संख्या निकालें।',
        formula: 'SquareGrid = floor(L / S) × floor(W / S)',
        inputs: [{ name: 'lenCm', label: 'Bed Length (cm)', def: 240, gtZero: true }, { name: 'widCm', label: 'Bed Width (cm)', def: 120, gtZero: true }, { name: 'spaceCm', label: 'Plant Spacing (cm)', def: 30, gtZero: true }],
        run: (v) => {
          const cols = Math.max(1, Math.floor(v.lenCm / v.spaceCm));
          const rows = Math.max(1, Math.floor(v.widCm / v.spaceCm));
          const sq = cols * rows;
          const tri = Math.floor(sq * 1.15);
          return {
            label: 'Total Plants (Square Grid)', val: `${sq} plants`, sub: `${cols} × ${rows} rows · Staggered hex grid fits ~${tri} plants`,
            metrics: [['Grid Layout', `${cols} × ${rows}`], ['Staggered Triangular', `~${tri} plants`]],
            steps: [['Rows × Columns', `${cols} × ${rows}`, `${sq} plants`]],
            note: 'Staggered offset rows utilize space ~15% more efficiently.',
          };
        },
        ex1: { lenCm: 240, widCm: 120, spaceCm: 30 }, ex2: { lenCm: 300, widCm: 90, spaceCm: 45 },
      },
      {
        id: 'wedding-budget-allocator', name: 'Event & Wedding Budget Category Allocator', hiName: 'कार्यक्रम और शादी बजट विभाजक कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'financial', sub: 'Personal Planning',
        desc: 'Split total event budget across Venue/Catering (50%), Decor/Photo (25%), Attire/Music (15%), and Contingency Buffer (10%).',
        hiDesc: 'समारोह के कुल बजट को कैटरिंग, सजावट, फ़ोटोग्राफ़ी और आपातकालीन रिज़र्व में बाँटें।',
        formula: 'Allocate 50% Venue/Food · 25% Photo/Decor · 15% Attire · 10% Buffer',
        inputs: [{ name: 'budget', label: 'Total Event Budget', def: 500000, gtZero: true }, { name: 'guests', label: 'Estimated Guest Count', def: 200, min: 1, int: true }],
        run: (v) => {
          const venue = v.budget * 0.5;
          const decor = v.budget * 0.25;
          const attire = v.budget * 0.15;
          const buffer = v.budget * 0.1;
          return {
            label: 'Venue & Catering Allocation (50%)', val: fmtNum(venue, 0), sub: `Cost per guest: ${fmtNum(v.budget / v.guests, 0)} · Buffer reserve: ${fmtNum(buffer, 0)}`,
            metrics: [['Decor & Photo (25%)', fmtNum(decor, 0)], ['Attire & Entertainment (15%)', fmtNum(attire, 0)], ['10% Contingency', fmtNum(buffer, 0)]],
            steps: [['Allocate Ratios', `${v.budget} × (50%/25%/15%/10%)`, `${fmtNum(venue, 0)} catering`]],
            note: 'Always lock a 10% contingency fund before signing non-refundable contracts.',
          };
        },
        ex1: { budget: 500000, guests: 200 }, ex2: { budget: 25000, guests: 100 },
      },
      {
        id: 'password-entropy-strength-calculator', name: 'Password Entropy Bits & Crack-Time Estimator', hiName: 'पासवर्ड एन्ट्रॉपी और सुरक्षा जांच कैलकुलेटर', cat: 'developer-utilities', layout: 'mathematics', sub: 'Security & Privacy',
        desc: 'Calculate exact character-set Shannon pool entropy bits L × log₂(R) and brute-force resistance at 10¹⁰ guesses/sec.',
        hiDesc: 'पासवर्ड की लंबाई और अक्षर विविधता से एन्ट्रॉपी बिट्स और सुरक्षा स्तर जानें।',
        formula: 'Entropy = Length × log₂(PoolSize)',
        inputs: [{ name: 'len', label: 'Password Length', def: 14, min: 1, max: 128, int: true }, { name: 'pool', label: 'Charset Pool (lower=26, mix+num=62, +sym=94)', def: 94, min: 2, max: 256, int: true }],
        run: (v) => {
          const bits = v.len * Math.log2(v.pool);
          const yrs = (Math.pow(2, bits) / 2) / (1e10 * 31557600);
          const rating = bits >= 80 ? 'Very Strong' : bits >= 60 ? 'Strong' : bits >= 40 ? 'Moderate' : 'Weak';
          return {
            label: 'Password Entropy', val: `${bits.toFixed(1)} bits (${rating})`, sub: `Avg offline 10B/s crack time: ${yrs > 1e6 ? `${yrs.toExponential(2)} yrs` : `${yrs.toFixed(2)} yrs`}`,
            metrics: [['Charset Pool', `${v.pool} chars`], ['Strength Rating', rating]],
            steps: [['Compute L × log₂(R)', `${v.len} × log₂(${v.pool})`, `${bits.toFixed(1)} bits`]],
            note: 'Aim for >= 75 bits of entropy on critical accounts and never reuse passwords.',
          };
        },
        ex1: { len: 14, pool: 94 }, ex2: { len: 8, pool: 62 },
      },
    ],
    ['gratuity-india-calculator', 'hra-exemption-calculator', 'rule-of-40-calculator']
  );
}
