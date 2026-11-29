import { ToolCategoryId, ToolDefinition, ResultLayoutCategory } from '../types';
import { buildTool, fmtNum, fmtRaw, validateNumbers } from './toolFactory';
import { PairwiseHindiEntry } from './pairwiseConverters';

interface MathSciDef {
  id: string;
  name: string;
  hiName: string;
  cat: ToolCategoryId;
  layout: ResultLayoutCategory;
  sub: string;
  desc: string;
  hiDesc: string;
  formula: string;
  inputs: { name: string; label: string; def: number | string; type?: 'number' | 'text'; min?: number; max?: number; gtZero?: boolean; int?: boolean }[];
  customValidate?: (inp: Record<string, string | number | boolean>) => { valid: boolean; errors: Record<string, string | undefined> };
  run: (v: Record<string, number>, raw: Record<string, string>) => {
    label: string;
    val: string;
    sub: string;
    metrics: [string, string][];
    steps: [string, string, string][];
    note: string;
  };
  ex1: Record<string, number | string>;
  ex2: Record<string, number | string>;
  related?: string[];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function nCr(n: number, r: number): number {
  if (r < 0 || r > n) return 0;
  let res = 1;
  const k = Math.min(r, n - r);
  for (let i = 1; i <= k; i++) res = (res * (n - k + i)) / i;
  return Math.round(res);
}

function normalCdf(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989422804014327 * Math.exp((-z * z) / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}

function parseNumsList(raw: string): number[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));
}

export function buildMathScienceTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  const DEFS: MathSciDef[] = [
    // ALGEBRA & NUMBER THEORY
    {
      id: 'quadratic-equation-solver', name: 'Quadratic Equation Solver', hiName: 'द्विघात समीकरण (Quadratic) हल', sub: 'Algebra', cat: 'mathematics', layout: 'mathematics',
      desc: 'Solve ax² + bx + c = 0 for real or complex roots, discriminant Δ, vertex coordinates, and axis of symmetry.',
      hiDesc: 'द्विघात समीकरण ax² + bx + c = 0 के मूल, विविक्तकर (Δ) और शीर्ष (Vertex) निकालें।',
      formula: 'x = (−b ± √(b² − 4ac)) / (2a)',
      inputs: [{ name: 'a', label: 'Coefficient a (x²)', def: 1 }, { name: 'b', label: 'Coefficient b (x)', def: -5 }, { name: 'c', label: 'Constant c', def: 6 }],
      customValidate: (inp) => Number(inp.a) === 0 ? { valid: false, errors: { a: 'Coefficient a cannot be 0 for a quadratic equation.' } } : { valid: true, errors: {} },
      run: (v) => {
        const { a, b, c } = v; const disc = b * b - 4 * a * c; const vx = -b / (2 * a); const vy = a * vx * vx + b * vx + c;
        let roots = '';
        if (disc >= 0) {
          const r1 = (-b + Math.sqrt(disc)) / (2 * a); const r2 = (-b - Math.sqrt(disc)) / (2 * a);
          roots = disc === 0 ? `x = ${fmtRaw(r1, 5)} (double root)` : `x₁ = ${fmtRaw(r1, 5)}, x₂ = ${fmtRaw(r2, 5)}`;
        } else {
          const re = -b / (2 * a); const im = Math.sqrt(-disc) / (2 * a);
          roots = `${fmtRaw(re, 4)} ± ${fmtRaw(Math.abs(im), 4)}i`;
        }
        return {
          label: 'Equation Roots', val: roots, sub: `Discriminant Δ = ${fmtRaw(disc, 4)}`,
          metrics: [['Discriminant (Δ)', fmtRaw(disc, 4)], ['Vertex (h, k)', `(${fmtRaw(vx, 4)}, ${fmtRaw(vy, 4)})`], ['Y-Intercept', `(0, ${fmtRaw(c, 4)})`]],
          steps: [['Compute Discriminant', `${b}² − 4(${a})(${c})`, fmtRaw(disc, 4)], ['Apply Quadratic Formula', `(−(${b}) ± √${fmtRaw(disc, 4)}) / ${2 * a}`, roots]],
          note: disc > 0 ? 'Two distinct real roots.' : disc === 0 ? 'One repeated real root tangent to x-axis.' : 'Two complex conjugate roots.',
        };
      },
      ex1: { a: 1, b: -5, c: 6 }, ex2: { a: 2, b: 4, c: 10 },
    },
    {
      id: 'linear-system-2x2-solver', name: '2×2 Linear System Solver', hiName: '2×2 रैखिक समीकरण निकाय हल', sub: 'Algebra', cat: 'mathematics', layout: 'mathematics',
      desc: 'Solve two simultaneous linear equations a₁x + b₁y = c₁ and a₂x + b₂y = c₂ using Cramer’s Rule determinant.',
      hiDesc: 'दो चर वाले रैखिक समीकरणों (a₁x + b₁y = c₁, a₂x + b₂y = c₂) का x और y मान निकालें।',
      formula: 'D = a₁b₂ − a₂b₁; x = (c₁b₂ − c₂b₁)/D; y = (a₁c₂ − a₂c₁)/D',
      inputs: [{ name: 'a1', label: 'a₁', def: 2 }, { name: 'b1', label: 'b₁', def: 3 }, { name: 'c1', label: 'c₁', def: 13 }, { name: 'a2', label: 'a₂', def: 4 }, { name: 'b2', label: 'b₂', def: -1 }, { name: 'c2', label: 'c₂', def: 5 }],
      run: (v) => {
        const D = v.a1 * v.b2 - v.a2 * v.b1;
        if (Math.abs(D) < 1e-12) return { label: 'System Solution', val: 'No Unique Solution (D = 0)', sub: 'Parallel or coincident lines', metrics: [['Determinant D', '0'], ['Status', 'Singular']], steps: [['Determinant', `${v.a1}·${v.b2} − ${v.a2}·${v.b1}`, '0']], note: 'Lines do not intersect at a single point.' };
        const x = (v.c1 * v.b2 - v.c2 * v.b1) / D; const y = (v.a1 * v.c2 - v.a2 * v.c1) / D;
        return {
          label: 'Intersection (x, y)', val: `x = ${fmtRaw(x, 5)}, y = ${fmtRaw(y, 5)}`, sub: `Determinant D = ${fmtRaw(D, 4)}`,
          metrics: [['x Value', fmtRaw(x, 6)], ['y Value', fmtRaw(y, 6)], ['Determinant D', fmtRaw(D, 4)]],
          steps: [['Determinant D', `${v.a1}×${v.b2} − ${v.a2}×${v.b1}`, fmtRaw(D, 4)], ['Solve x & y', 'Cramer’s Rule ratios', `(${fmtRaw(x, 4)}, ${fmtRaw(y, 4)})`]],
          note: 'Unique intersection point verified in both linear equations.',
        };
      },
      ex1: { a1: 2, b1: 3, c1: 13, a2: 4, b2: -1, c2: 5 }, ex2: { a1: 1, b1: 1, c1: 10, a2: 1, b2: -1, c2: 2 },
    },
    {
      id: 'slope-distance-midpoint-calculator', name: '2D Slope, Distance & Midpoint Calculator', hiName: '2D ढाल, दूरी और मध्यबिंदु कैलकुलेटर', sub: 'Coordinate Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate Euclidean distance, midpoint coordinates, line slope (m), and equation y = mx + b between two points.',
      hiDesc: 'दो बिंदुओं (x₁,y₁) और (x₂,y₂) के बीच की दूरी, मध्यबिंदु और रेखा का ढाल निकालें।',
      formula: 'd = √((x₂−x₁)² + (y₂−y₁)²); m = (y₂−y₁)/(x₂−x₁)',
      inputs: [{ name: 'x1', label: 'x₁', def: 1 }, { name: 'y1', label: 'y₁', def: 2 }, { name: 'x2', label: 'x₂', def: 7 }, { name: 'y2', label: 'y₂', def: 10 }],
      run: (v) => {
        const dx = v.x2 - v.x1; const dy = v.y2 - v.y1; const dist = Math.hypot(dx, dy);
        const mx = (v.x1 + v.x2) / 2; const my = (v.y1 + v.y2) / 2;
        const slope = Math.abs(dx) < 1e-12 ? 'Vertical (∞)' : fmtRaw(dy / dx, 5);
        const eq = Math.abs(dx) < 1e-12 ? `x = ${v.x1}` : `y = ${fmtRaw(dy / dx, 4)}x + ${fmtRaw(v.y1 - (dy / dx) * v.x1, 4)}`;
        return {
          label: 'Euclidean Distance', val: fmtRaw(dist, 6), sub: `Midpoint (${fmtRaw(mx, 3)}, ${fmtRaw(my, 3)}) · Slope: ${slope}`,
          metrics: [['Slope (m)', slope], ['Midpoint', `(${fmtRaw(mx, 4)}, ${fmtRaw(my, 4)})`], ['Line Equation', eq]],
          steps: [['Deltas', `Δx=${dx}, Δy=${dy}`, `Δx²+Δy²=${dx * dx + dy * dy}`], ['Square Root', `√(${dx * dx + dy * dy})`, fmtRaw(dist, 6)]],
          note: `Angle with x-axis: ${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(2)}°.`,
        };
      },
      ex1: { x1: 1, y1: 2, x2: 7, y2: 10 }, ex2: { x1: 0, y1: 0, x2: 5, y2: 12 },
    },
    {
      id: 'percentage-change-calculator', name: 'Percentage Change & Difference Calculator', hiName: 'प्रतिशत परिवर्तन और अंतर कैलकुलेटर', sub: 'Percentages', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate percentage increase or decrease from an initial value to a final value plus symmetric percentage difference.',
      hiDesc: 'पुराने मान से नए मान में हुई प्रतिशत वृद्धि या कमी और सममित प्रतिशत अंतर निकालें।',
      formula: '% Change = ((New − Old) ÷ |Old|) × 100',
      inputs: [{ name: 'oldVal', label: 'Initial Value', def: 80 }, { name: 'newVal', label: 'Final Value', def: 100 }],
      customValidate: (inp) => Number(inp.oldVal) === 0 ? { valid: false, errors: { oldVal: 'Initial value cannot be 0.' } } : { valid: true, errors: {} },
      run: (v) => {
        const diff = v.newVal - v.oldVal; const pct = (diff / Math.abs(v.oldVal)) * 100;
        const avg = (Math.abs(v.oldVal) + Math.abs(v.newVal)) / 2; const sym = avg > 0 ? (Math.abs(diff) / avg) * 100 : 0;
        return {
          label: pct >= 0 ? 'Percentage Increase' : 'Percentage Decrease', val: `${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`, sub: `Absolute Delta: ${diff >= 0 ? '+' : ''}${fmtRaw(diff, 4)}`,
          metrics: [['Absolute Change', fmtRaw(diff, 4)], ['Symmetric % Diff', `${sym.toFixed(2)}%`], ['Multiplier', `${(v.newVal / v.oldVal).toFixed(4)}×`]],
          steps: [['Subtract Old from New', `${v.newVal} − ${v.oldVal}`, fmtRaw(diff, 4)], ['Divide by |Old| × 100', `(${diff} ÷ ${Math.abs(v.oldVal)}) × 100`, `${pct.toFixed(2)}%`]],
          note: `Symmetric difference uses the midpoint average as denominator.`,
        };
      },
      ex1: { oldVal: 80, newVal: 100 }, ex2: { oldVal: 200, newVal: 150 },
    },
    {
      id: 'gcd-lcm-calculator', name: 'GCD & LCM Calculator', hiName: 'म.स.प. (GCD) और ल.स.प. (LCM) कैलकुलेटर', sub: 'Number Theory', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute Greatest Common Divisor (HCF/GCD) via Euclidean algorithm and Least Common Multiple (LCM) for integers.',
      hiDesc: 'दो पूर्णांकों का महत्तम समापवर्तक (GCD/HCF) और लघुत्तम समापवर्त्य (LCM) निकालें।',
      formula: 'LCM(a, b) = |a × b| ÷ GCD(a, b)',
      inputs: [{ name: 'a', label: 'First Integer', def: 48, gtZero: true, int: true }, { name: 'b', label: 'Second Integer', def: 180, gtZero: true, int: true }],
      run: (v) => {
        const g = gcd(v.a, v.b); const l = (v.a * v.b) / g;
        return {
          label: 'GCD (HCF) & LCM', val: `GCD = ${g} · LCM = ${l}`, sub: `Co-prime: ${g === 1 ? 'Yes' : 'No'}`,
          metrics: [['GCD / HCF', String(g)], ['LCM', l.toLocaleString('en-US')], ['Product a × b', (v.a * v.b).toLocaleString('en-US')]],
          steps: [['Euclidean GCD', `gcd(${v.a}, ${v.b})`, String(g)], ['Compute LCM', `(${v.a} × ${v.b}) ÷ ${g}`, String(l)]],
          note: `Simplified ratio a:b is ${v.a / g}:${v.b / g}.`,
        };
      },
      ex1: { a: 48, b: 180 }, ex2: { a: 17, b: 23 },
    },
    {
      id: 'prime-factorization-calculator', name: 'Prime Checker & Factorization', hiName: 'अभाज्य संख्या जांच और गुणनखंड कैलकुलेटर', sub: 'Number Theory', cat: 'mathematics', layout: 'mathematics',
      desc: 'Test integer primality and decompose any integer up to 10^12 into prime power factors.',
      hiDesc: 'जांचें कि संख्या अभाज्य (Prime) है या नहीं, और इसके अभाज्य गुणनखंड निकालें।',
      formula: 'n = p₁^e₁ × p₂^e₂ × ...',
      inputs: [{ name: 'n', label: 'Integer (>= 2)', def: 360, min: 2, max: 1e12, int: true }],
      run: (v) => {
        let num = Math.trunc(v.n); const factors: Record<number, number> = {}; let d = 2;
        while (d * d <= num) {
          while (num % d === 0) { factors[d] = (factors[d] || 0) + 1; num /= d; }
          d++;
        }
        if (num > 1) factors[num] = (factors[num] || 0) + 1;
        const entries = Object.entries(factors);
        const isPrime = entries.length === 1 && entries[0][1] === 1;
        const repr = entries.map(([p, e]) => (e > 1 ? `${p}^${e}` : p)).join(' × ');
        const divisorCount = entries.reduce((acc, [, e]) => acc * (e + 1), 1);
        return {
          label: isPrime ? 'Prime Number' : 'Prime Factorization', val: isPrime ? `${v.n} is Prime` : repr, sub: `Total positive divisors: ${divisorCount}`,
          metrics: [['Primality', isPrime ? 'Prime' : 'Composite'], ['Distinct Primes', String(entries.length)], ['Total Divisors', String(divisorCount)]],
          steps: [['Trial Division up to √n', `n = ${v.n}`, repr]],
          note: `${v.n} has ${divisorCount} positive divisors.`,
        };
      },
      ex1: { n: 360 }, ex2: { n: 97 },
    },
    {
      id: 'combinations-permutations-calculator', name: 'Combinations (nCr) & Permutations (nPr)', hiName: 'क्रमचय (nPr) और संचय (nCr) कैलकुलेटर', sub: 'Combinatorics', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate exact combinations nCr (order ignored) and permutations nPr (order matters) from n items chosen r at a time.',
      hiDesc: 'n वस्तुओं में से r चुनने के संचय (nCr) और क्रमचय (nPr) की सटीक गणना करें।',
      formula: 'nCr = n! / (r!(n−r)!); nPr = n! / (n−r)!',
      inputs: [{ name: 'n', label: 'Total Items (n)', def: 10, min: 0, max: 170, int: true }, { name: 'r', label: 'Chosen Items (r)', def: 3, min: 0, max: 170, int: true }],
      customValidate: (inp) => Number(inp.r) > Number(inp.n) ? { valid: false, errors: { r: 'r cannot exceed n.' } } : { valid: true, errors: {} },
      run: (v) => {
        const comb = nCr(v.n, v.r); const perm = comb * factorial(v.r);
        return {
          label: 'Combinations (nCr)', val: comb.toLocaleString('en-US'), sub: `Permutations (nPr): ${perm.toLocaleString('en-US')}`,
          metrics: [['nCr (Unordered)', comb.toLocaleString('en-US')], ['nPr (Ordered)', perm.toLocaleString('en-US')], ['r!', factorial(v.r).toLocaleString('en-US')]],
          steps: [['Compute nCr', `C(${v.n}, ${v.r})`, String(comb)], ['Multiply by r! for nPr', `${comb} × ${v.r}!`, String(perm)]],
          note: `There are ${comb.toLocaleString('en-US')} combinations and ${perm.toLocaleString('en-US')} ordered permutations.`,
        };
      },
      ex1: { n: 10, r: 3 }, ex2: { n: 52, r: 5 },
    },
    {
      id: 'number-base-converter', name: 'Binary, Octal, Decimal & Hex Converter', hiName: 'बाइनरी, ऑक्टल, डेसिमल और हेक्स कन्वर्टर', sub: 'Number Systems', cat: 'mathematics', layout: 'mathematics',
      desc: 'Convert non-negative integers seamlessly between Decimal (base 10), Binary (base 2), Octal (base 8), and Hexadecimal (base 16).',
      hiDesc: 'पूर्णांकों को डेसिमल (10), बाइनरी (2), ऑक्टल (8) और हेक्साडेसिमल (16) में बदलें।',
      formula: 'Radix Positional Expansion Σ dᵢ × bⁱ',
      inputs: [{ name: 'dec', label: 'Decimal Integer (>= 0)', def: 255, min: 0, max: 9007199254740991, int: true }],
      run: (v) => {
        const n = Math.trunc(v.dec);
        return {
          label: 'Hexadecimal & Binary', val: `0x${n.toString(16).toUpperCase()} · ${n.toString(2)}₂`, sub: `Decimal ${n} across all standard computer radices`,
          metrics: [['Binary (Base 2)', n.toString(2)], ['Octal (Base 8)', n.toString(8)], ['Hex (Base 16)', n.toString(16).toUpperCase()], ['Bit Length', `${Math.max(1, n.toString(2).length)} bits`]],
          steps: [['Divide Repeatedly by Base', `${n} → Base 2 / 8 / 16`, `0x${n.toString(16).toUpperCase()}`]],
          note: `Fits in ${Math.ceil(Math.max(1, n.toString(2).length) / 8)} byte(s).`,
        };
      },
      ex1: { dec: 255 }, ex2: { dec: 1024 },
    },
    {
      id: 'roman-numeral-converter', name: 'Integer to Roman Numeral Converter', hiName: 'रोमन अंक (Roman Numeral) कन्वर्टर', sub: 'Number Systems', cat: 'mathematics', layout: 'mathematics',
      desc: 'Convert standard integers between 1 and 3,999 into classical subtractive Roman numerals.',
      hiDesc: '1 से 3,999 तक की संख्याओं को सटीक रोमन अंकों (जैसे MMXXVI) में बदलें।',
      formula: 'Greedy Subtractive Roman Numerals (I, V, X, L, C, D, M)',
      inputs: [{ name: 'num', label: 'Integer (1 – 3999)', def: 2026, min: 1, max: 3999, int: true }],
      run: (v) => {
        let n = Math.trunc(v.num);
        const table: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
        let out = '';
        for (const [val, sym] of table) { while (n >= val) { out += sym; n -= val; } }
        return {
          label: 'Roman Numeral', val: out, sub: `Decimal ${v.num}`,
          metrics: [['Decimal Input', String(v.num)], ['Character Count', String(out.length)]],
          steps: [['Decompose Subtractive Tokens', String(v.num), out]],
          note: 'Follows standard modern subtractive Roman notation.',
        };
      },
      ex1: { num: 2026 }, ex2: { num: 1994 },
    },
    {
      id: 'log-base-n-calculator', name: 'Logarithm Base-N Calculator', hiName: 'लघुगणक (Log Base-N) कैलकुलेटर', sub: 'Algebra', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate log_b(x) for any positive base b != 1, alongside natural log ln(x) and common log₁₀(x).',
      hiDesc: 'किसी भी आधार (Base b) के लिए log_b(x), प्राकृतिक लॉग ln(x) और log₁₀(x) निकालें।',
      formula: 'log_b(x) = ln(x) ÷ ln(b)',
      inputs: [{ name: 'x', label: 'Argument (x > 0)', def: 1024, gtZero: true }, { name: 'base', label: 'Base (b > 0, b ≠ 1)', def: 2, gtZero: true }],
      customValidate: (inp) => Number(inp.base) === 1 ? { valid: false, errors: { base: 'Logarithm base cannot equal 1.' } } : { valid: true, errors: {} },
      run: (v) => {
        const res = Math.log(v.x) / Math.log(v.base);
        return {
          label: `log_${v.base}(${v.x})`, val: fmtRaw(res, 6), sub: `Since ${v.base}^${fmtRaw(res, 4)} = ${v.x}`,
          metrics: [['Natural Log ln(x)', fmtRaw(Math.log(v.x), 6)], ['Common Log log₁₀(x)', fmtRaw(Math.log10(v.x), 6)], ['Binary Log log₂(x)', fmtRaw(Math.log2(v.x), 6)]],
          steps: [['Change of Base Formula', `ln(${v.x}) ÷ ln(${v.base})`, fmtRaw(res, 6)]],
          note: 'Uses change-of-base identity via natural logarithms.',
        };
      },
      ex1: { x: 1024, base: 2 }, ex2: { x: 1000, base: 10 },
    },
    {
      id: 'fibonacci-sequence-calculator', name: 'Fibonacci Nth Term & Golden Ratio', hiName: 'फिबोनाची अनुक्रम (Fibonacci) कैलकुलेटर', sub: 'Sequences', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute F(n) in the Fibonacci sequence, cumulative sum up to F(n), and ratio convergence toward φ (1.618034).',
      hiDesc: 'फिबोनाची श्रेणी का Nवां पद, कुल योग और स्वर्णिम अनुपात (φ) निकालें।',
      formula: 'F(n) = F(n−1) + F(n−2), F(0)=0, F(1)=1',
      inputs: [{ name: 'n', label: 'Term Index (0 – 75)', def: 12, min: 0, max: 75, int: true }],
      run: (v) => {
        let a = 0; let b = 1; let sum = v.n >= 1 ? 1 : 0;
        for (let i = 2; i <= v.n; i++) { const c = a + b; a = b; b = c; sum += c; }
        const val = v.n === 0 ? 0 : b; const ratio = v.n >= 2 ? b / a : 0;
        return {
          label: `F(${v.n})`, val: val.toLocaleString('en-US'), sub: `Sum F(0..${v.n}) = ${sum.toLocaleString('en-US')}`,
          metrics: [['Cumulative Sum', sum.toLocaleString('en-US')], ['F(n) / F(n-1) Ratio', ratio ? ratio.toFixed(6) : 'N/A']],
          steps: [['Iterative Recurrence', `0, 1, 1, 2, ... to n=${v.n}`, String(val)]],
          note: 'Exact up to n=75 inside IEEE-754 safe integer precision.',
        };
      },
      ex1: { n: 12 }, ex2: { n: 20 },
    },
    {
      id: 'arithmetic-progression-calculator', name: 'Arithmetic Progression (AP) Calculator', hiName: 'समांतर श्रेणी (AP) कैलकुलेटर', sub: 'Sequences', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate the nth term aₙ and cumulative sum Sₙ of an Arithmetic Progression given first term and common difference.',
      hiDesc: 'समांतर श्रेणी (AP) का Nवां पद (aₙ) और N पदों का योग (Sₙ) निकालें।',
      formula: 'aₙ = a₁ + (n−1)d; Sₙ = n/2 × (a₁ + aₙ)',
      inputs: [{ name: 'a1', label: 'First Term (a₁)', def: 5 }, { name: 'd', label: 'Common Difference (d)', def: 3 }, { name: 'n', label: 'Number of Terms (n)', def: 20, min: 1, max: 100000, int: true }],
      run: (v) => {
        const an = v.a1 + (v.n - 1) * v.d; const sn = (v.n / 2) * (v.a1 + an);
        return {
          label: `Sum S(${v.n})`, val: fmtNum(sn, 4), sub: `Nth Term a(${v.n}) = ${fmtNum(an, 4)}`,
          metrics: [['Nth Term (aₙ)', fmtNum(an, 4)], ['Mean Value', fmtNum(sn / v.n, 4)]],
          steps: [['Find Nth Term', `${v.a1} + (${v.n}−1)×${v.d}`, fmtNum(an, 4)], ['Sum Series', `(${v.n}/2)×(${v.a1}+${an})`, fmtNum(sn, 4)]],
          note: `Constant step d = ${v.d}.`,
        };
      },
      ex1: { a1: 5, d: 3, n: 20 }, ex2: { a1: 1, d: 1, n: 100 },
    },
    {
      id: 'geometric-progression-calculator', name: 'Geometric Progression (GP) Calculator', hiName: 'गुणोत्तर श्रेणी (GP) कैलकुलेटर', sub: 'Sequences', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate the nth term aₙ, finite sum Sₙ, and infinite sum S∞ (when |r|<1) of a Geometric Progression.',
      hiDesc: 'गुणोत्तर श्रेणी (GP) का Nवां पद, N पदों का योग और अनंत योग (|r|<1) निकालें।',
      formula: 'aₙ = a₁ × r^(n−1); Sₙ = a₁(rⁿ − 1)/(r − 1)',
      inputs: [{ name: 'a1', label: 'First Term (a₁)', def: 2 }, { name: 'r', label: 'Common Ratio (r)', def: 2 }, { name: 'n', label: 'Terms (n)', def: 10, min: 1, max: 60, int: true }],
      run: (v) => {
        const an = v.a1 * Math.pow(v.r, v.n - 1);
        const sn = Math.abs(v.r - 1) < 1e-12 ? v.a1 * v.n : v.a1 * ((Math.pow(v.r, v.n) - 1) / (v.r - 1));
        const sinf = Math.abs(v.r) < 1 ? fmtNum(v.a1 / (1 - v.r), 5) : 'Diverges (|r| >= 1)';
        return {
          label: `Sum S(${v.n})`, val: fmtNum(sn, 4), sub: `Nth Term a(${v.n}) = ${fmtNum(an, 4)}`,
          metrics: [['Nth Term (aₙ)', fmtNum(an, 4)], ['Infinite Sum S∞', sinf]],
          steps: [['Nth Term', `${v.a1} × ${v.r}^${v.n - 1}`, fmtNum(an, 4)], ['Finite Sum', `GP sum over ${v.n} terms`, fmtNum(sn, 4)]],
          note: Math.abs(v.r) < 1 ? 'Series converges cleanly.' : 'Series grows geometrically without bound as n → ∞.',
        };
      },
      ex1: { a1: 2, r: 2, n: 10 }, ex2: { a1: 100, r: 0.5, n: 8 },
    },
    {
      id: 'matrix-2x2-determinant-inverse', name: '2×2 Matrix Determinant & Inverse', hiName: '2×2 मैट्रिक्स सारणिक (Determinant) और व्युत्क्रम', sub: 'Linear Algebra', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute determinant det(A), trace, and inverse matrix A⁻¹ for any invertible 2×2 matrix.',
      hiDesc: '2×2 मैट्रिक्स का सारणिक (Determinant), ट्रेस और व्युत्क्रम मैट्रिक्स (A⁻¹) निकालें।',
      formula: 'det(A) = ad − bc; A⁻¹ = (1/det) [d, −b; −c, a]',
      inputs: [{ name: 'a', label: 'Row 1 Col 1 (a)', def: 4 }, { name: 'b', label: 'Row 1 Col 2 (b)', def: 7 }, { name: 'c', label: 'Row 2 Col 1 (c)', def: 2 }, { name: 'd', label: 'Row 2 Col 2 (d)', def: 6 }],
      run: (v) => {
        const det = v.a * v.d - v.b * v.c; const tr = v.a + v.d;
        const inv = Math.abs(det) < 1e-12 ? 'Singular (No Inverse)' : `[${fmtRaw(v.d / det, 4)}, ${fmtRaw(-v.b / det, 4)}; ${fmtRaw(-v.c / det, 4)}, ${fmtRaw(v.a / det, 4)}]`;
        return {
          label: 'Determinant det(A)', val: fmtRaw(det, 5), sub: `Inverse A⁻¹: ${inv}`,
          metrics: [['Trace (a + d)', fmtRaw(tr, 4)], ['Invertible?', Math.abs(det) > 1e-12 ? 'Yes' : 'No (Singular)']],
          steps: [['Compute ad − bc', `${v.a}×${v.d} − ${v.b}×${v.c}`, fmtRaw(det, 4)], ['Scale Adjugate Matrix', inv, inv]],
          note: 'Zero determinant means columns are linearly dependent.',
        };
      },
      ex1: { a: 4, b: 7, c: 2, d: 6 }, ex2: { a: 1, b: 2, c: 2, d: 4 },
    },
    {
      id: 'vector-3d-dot-cross-calculator', name: '3D Vector Dot & Cross Product', hiName: '3D सदिश डॉट और क्रॉस गुणनफल कैलकुलेटर', sub: 'Linear Algebra', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute dot product A·B, cross product A×B, vector magnitudes, and angle between two 3D vectors.',
      hiDesc: 'दो 3D सदिशों का डॉट प्रोडक्ट, क्रॉस प्रोडक्ट, परिमाण और बीच का कोण निकालें।',
      formula: 'A·B = x₁x₂ + y₁y₂ + z₁z₂; cos θ = (A·B)/(|A||B|)',
      inputs: [{ name: 'x1', label: 'Aₓ', def: 1 }, { name: 'y1', label: 'Aᵧ', def: 2 }, { name: 'z1', label: 'A_z', def: 3 }, { name: 'x2', label: 'Bₓ', def: 4 }, { name: 'y2', label: 'Bᵧ', def: 5 }, { name: 'z2', label: 'B_z', def: 6 }],
      run: (v) => {
        const dot = v.x1 * v.x2 + v.y1 * v.y2 + v.z1 * v.z2;
        const cx = v.y1 * v.z2 - v.z1 * v.y2; const cy = v.z1 * v.x2 - v.x1 * v.z2; const cz = v.x1 * v.y2 - v.y1 * v.x2;
        const mA = Math.hypot(v.x1, v.y1, v.z1); const mB = Math.hypot(v.x2, v.y2, v.z2);
        const ang = mA > 0 && mB > 0 ? Math.acos(Math.min(1, Math.max(-1, dot / (mA * mB)))) * (180 / Math.PI) : 0;
        return {
          label: 'Dot Product (A · B)', val: fmtRaw(dot, 4), sub: `Cross (A × B) = (${fmtRaw(cx, 3)}, ${fmtRaw(cy, 3)}, ${fmtRaw(cz, 3)})`,
          metrics: [['|A| Magnitude', fmtRaw(mA, 4)], ['|B| Magnitude', fmtRaw(mB, 4)], ['Angle θ', `${ang.toFixed(2)}°`]],
          steps: [['Dot Product', `${v.x1}·${v.x2} + ${v.y1}·${v.y2} + ${v.z1}·${v.z2}`, fmtRaw(dot, 4)], ['Cross Product', 'i, j, k determinant', `(${cx}, ${cy}, ${cz})`]],
          note: dot === 0 ? 'Vectors are orthogonal (perpendicular).' : `Angle between vectors is ${ang.toFixed(2)}°.`,
        };
      },
      ex1: { x1: 1, y1: 2, z1: 3, x2: 4, y2: 5, z2: 6 }, ex2: { x1: 1, y1: 0, z1: 0, x2: 0, y2: 1, z2: 0 },
    },

    // GEOMETRY & TRIGONOMETRY
    {
      id: 'pythagoras-right-triangle', name: 'Right Triangle (Pythagoras) Calculator', hiName: 'समकोण त्रिभुज (पाइथागोरस) कैलकुलेटर', sub: 'Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute hypotenuse c, acute angles α & β, area, and perimeter from two perpendicular right-triangle legs a and b.',
      hiDesc: 'लंब और आधार भुजाओं से कर्ण (c), दोनों कोण, क्षेत्रफल और परिमाप निकालें।',
      formula: 'c = √(a² + b²); Area = ½ab',
      inputs: [{ name: 'a', label: 'Leg a', def: 3, gtZero: true }, { name: 'b', label: 'Leg b', def: 4, gtZero: true }],
      run: (v) => {
        const c = Math.hypot(v.a, v.b); const area = 0.5 * v.a * v.b;
        const alpha = (Math.atan2(v.a, v.b) * 180) / Math.PI; const beta = 90 - alpha;
        return {
          label: 'Hypotenuse (c)', val: fmtRaw(c, 6), sub: `Area: ${fmtRaw(area, 4)} · Perimeter: ${fmtRaw(v.a + v.b + c, 4)}`,
          metrics: [['Angle α (opp a)', `${alpha.toFixed(2)}°`], ['Angle β (opp b)', `${beta.toFixed(2)}°`], ['Area', fmtRaw(area, 4)]],
          steps: [['Square Legs & Sum', `${v.a}² + ${v.b}²`, fmtRaw(v.a * v.a + v.b * v.b, 4)], ['Square Root', `√(${v.a * v.a + v.b * v.b})`, fmtRaw(c, 6)]],
          note: 'All angles sum to 180°.',
        };
      },
      ex1: { a: 3, b: 4 }, ex2: { a: 5, b: 12 },
    },
    {
      id: 'heron-triangle-calculator', name: 'Triangle Area & Angles (SSS Heron)', hiName: 'त्रिभुज क्षेत्रफल और कोण (हेरोन सूत्र)', sub: 'Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute triangle area via Heron’s formula, perimeter, semi-perimeter, and all three interior angles from side lengths a, b, c.',
      hiDesc: 'तीनों भुजाओं (a, b, c) से हेरोन सूत्र द्वारा त्रिभुज का क्षेत्रफल और कोण निकालें।',
      formula: 's = (a+b+c)/2; Area = √(s(s−a)(s−b)(s−c))',
      inputs: [{ name: 'a', label: 'Side a', def: 5, gtZero: true }, { name: 'b', label: 'Side b', def: 6, gtZero: true }, { name: 'c', label: 'Side c', def: 7, gtZero: true }],
      customValidate: (inp) => {
        const a = Number(inp.a); const b = Number(inp.b); const c = Number(inp.c);
        if (a + b <= c || a + c <= b || b + c <= a) return { valid: false, errors: { c: 'Triangle inequality violated: sum of any two sides must exceed third side.' } };
        return { valid: true, errors: {} };
      },
      run: (v) => {
        const { a, b, c } = v; const s = (a + b + c) / 2; const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
        const A = (Math.acos((b * b + c * c - a * a) / (2 * b * c)) * 180) / Math.PI;
        const B = (Math.acos((a * a + c * c - b * b) / (2 * a * c)) * 180) / Math.PI;
        return {
          label: 'Triangle Area', val: fmtRaw(area, 5), sub: `Perimeter: ${fmtRaw(2 * s, 4)} · s = ${fmtRaw(s, 4)}`,
          metrics: [['Angle A', `${A.toFixed(2)}°`], ['Angle B', `${B.toFixed(2)}°`], ['Angle C', `${(180 - A - B).toFixed(2)}°`]],
          steps: [['Semi-perimeter', `(${a}+${b}+${c})/2`, fmtRaw(s, 4)], ['Heron Formula', `√(${s}×${s - a}×${s - b}×${s - c})`, fmtRaw(area, 5)]],
          note: 'Valid Euclidean triangle.',
        };
      },
      ex1: { a: 5, b: 6, c: 7 }, ex2: { a: 13, b: 14, c: 15 },
    },
    {
      id: 'circle-geometry-calculator', name: 'Circle Area, Circumference & Diameter', hiName: 'वृत्त क्षेत्रफल, परिधि और व्यास कैलकुलेटर', sub: 'Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute circle diameter, circumference, area, and sector area for a quarter-circle from radius r.',
      hiDesc: 'त्रिज्या (r) से वृत्त का व्यास, परिधि और क्षेत्रफल निकालें।',
      formula: 'Area = πr²; Circumference = 2πr; Diameter = 2r',
      inputs: [{ name: 'r', label: 'Radius (r)', def: 10, gtZero: true }],
      run: (v) => {
        const area = Math.PI * v.r * v.r; const circ = 2 * Math.PI * v.r;
        return {
          label: 'Circle Area', val: fmtRaw(area, 5), sub: `Circumference: ${fmtRaw(circ, 5)} · Diameter: ${fmtRaw(2 * v.r, 4)}`,
          metrics: [['Circumference', fmtRaw(circ, 5)], ['Diameter', fmtRaw(2 * v.r, 4)], ['Quarter-Circle Area', fmtRaw(area / 4, 5)]],
          steps: [['Area = πr²', `π × ${v.r}²`, fmtRaw(area, 5)], ['Circumference = 2πr', `2π × ${v.r}`, fmtRaw(circ, 5)]],
          note: 'Uses full double-precision Math.PI.',
        };
      },
      ex1: { r: 10 }, ex2: { r: 7 },
    },
    {
      id: 'sphere-geometry-calculator', name: 'Sphere Volume & Surface Area', hiName: 'गोला (Sphere) आयतन और पृष्ठ क्षेत्रफल', sub: '3D Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate exact 3D volume, surface area, and hemisphere volume of a sphere from radius r.',
      hiDesc: 'त्रिज्या से गोले का आयतन, वक्र पृष्ठ क्षेत्रफल और अर्धगोला आयतन निकालें।',
      formula: 'V = (4/3)πr³; Surface Area = 4πr²',
      inputs: [{ name: 'r', label: 'Radius (r)', def: 5, gtZero: true }],
      run: (v) => {
        const vol = (4 / 3) * Math.PI * Math.pow(v.r, 3); const sa = 4 * Math.PI * v.r * v.r;
        return {
          label: 'Sphere Volume', val: fmtRaw(vol, 5), sub: `Surface Area: ${fmtRaw(sa, 5)}`,
          metrics: [['Surface Area', fmtRaw(sa, 5)], ['Hemisphere Volume', fmtRaw(vol / 2, 5)], ['Great Circle Area', fmtRaw(Math.PI * v.r * v.r, 5)]],
          steps: [['Volume', `(4/3)π(${v.r})³`, fmtRaw(vol, 5)], ['Surface Area', `4π(${v.r})²`, fmtRaw(sa, 5)]],
          note: 'Assumes Euclidean 3D sphere.',
        };
      },
      ex1: { r: 5 }, ex2: { r: 12 },
    },
    {
      id: 'cylinder-geometry-calculator', name: 'Cylinder Volume & Surface Area', hiName: 'बेलन (Cylinder) आयतन और क्षेत्रफल कैलकुलेटर', sub: '3D Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate total volume, lateral area, and total surface area of a right circular cylinder.',
      hiDesc: 'त्रिज्या और ऊंचाई से बेलन का आयतन, वक्र पृष्ठ और कुल क्षेत्रफल निकालें।',
      formula: 'V = πr²h; Lateral = 2πrh; Total SA = 2πr(r + h)',
      inputs: [{ name: 'r', label: 'Radius (r)', def: 4, gtZero: true }, { name: 'h', label: 'Height (h)', def: 10, gtZero: true }],
      run: (v) => {
        const vol = Math.PI * v.r * v.r * v.h; const lat = 2 * Math.PI * v.r * v.h; const tot = lat + 2 * Math.PI * v.r * v.r;
        return {
          label: 'Cylinder Volume', val: fmtRaw(vol, 5), sub: `Total Surface Area: ${fmtRaw(tot, 5)}`,
          metrics: [['Lateral Surface Area', fmtRaw(lat, 5)], ['Total Surface Area', fmtRaw(tot, 5)], ['Base Area', fmtRaw(Math.PI * v.r * v.r, 5)]],
          steps: [['Volume = πr²h', `π(${v.r})²(${v.h})`, fmtRaw(vol, 5)], ['Total Area', `2π(${v.r})(${v.r}+${v.h})`, fmtRaw(tot, 5)]],
          note: 'Right circular cylinder geometry.',
        };
      },
      ex1: { r: 4, h: 10 }, ex2: { r: 7, h: 20 },
    },
    {
      id: 'cone-geometry-calculator', name: 'Cone Volume, Slant Height & Area', hiName: 'शंकु (Cone) आयतन और तिरछी ऊंचाई कैलकुलेटर', sub: '3D Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Compute right circular cone volume, slant height l = √(r²+h²), lateral area, and total surface area.',
      hiDesc: 'शंकु की त्रिज्या और ऊंचाई से आयतन, तिरछी ऊंचाई और कुल क्षेत्रफल निकालें।',
      formula: 'V = (1/3)πr²h; l = √(r²+h²); SA = πr(r + l)',
      inputs: [{ name: 'r', label: 'Base Radius (r)', def: 3, gtZero: true }, { name: 'h', label: 'Vertical Height (h)', def: 4, gtZero: true }],
      run: (v) => {
        const l = Math.hypot(v.r, v.h); const vol = (1 / 3) * Math.PI * v.r * v.r * v.h; const sa = Math.PI * v.r * (v.r + l);
        return {
          label: 'Cone Volume', val: fmtRaw(vol, 5), sub: `Slant Height l = ${fmtRaw(l, 5)} · Total SA = ${fmtRaw(sa, 5)}`,
          metrics: [['Slant Height (l)', fmtRaw(l, 5)], ['Lateral Area (πrl)', fmtRaw(Math.PI * v.r * l, 5)], ['Total Area', fmtRaw(sa, 5)]],
          steps: [['Slant Height', `√(${v.r}²+${v.h}²)`, fmtRaw(l, 5)], ['Volume', `(1/3)πr²h`, fmtRaw(vol, 5)]],
          note: 'Volume equals one-third of a cylinder with identical radius and height.',
        };
      },
      ex1: { r: 3, h: 4 }, ex2: { r: 6, h: 8 },
    },
    {
      id: 'regular-polygon-calculator', name: 'Regular Polygon Area & Angles', hiName: 'समबहुभुज (Regular Polygon) क्षेत्रफल कैलकुलेटर', sub: 'Geometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate area, perimeter, interior angle, exterior angle, and apothem of any n-sided regular polygon.',
      hiDesc: 'n भुजाओं वाले समबहुभुज का क्षेत्रफल, परिमाप और आंतरिक कोण निकालें।',
      formula: 'Area = (n × s²) / (4 tan(π/n)); Interior = (n−2)×180°/n',
      inputs: [{ name: 'n', label: 'Number of Sides (n >= 3)', def: 6, min: 3, max: 1000, int: true }, { name: 's', label: 'Side Length (s)', def: 10, gtZero: true }],
      run: (v) => {
        const area = (v.n * v.s * v.s) / (4 * Math.tan(Math.PI / v.n));
        const interior = ((v.n - 2) * 180) / v.n; const apothem = v.s / (2 * Math.tan(Math.PI / v.n));
        return {
          label: `Regular ${v.n}-gon Area`, val: fmtRaw(area, 5), sub: `Perimeter: ${fmtRaw(v.n * v.s, 4)} · Interior Angle: ${interior.toFixed(2)}°`,
          metrics: [['Interior Angle', `${interior.toFixed(2)}°`], ['Exterior Angle', `${(360 / v.n).toFixed(2)}°`], ['Apothem', fmtRaw(apothem, 5)]],
          steps: [['Compute Apothem', `${v.s}/(2 tan(π/${v.n}))`, fmtRaw(apothem, 5)], ['Area = ½ P × a', `½ × ${v.n * v.s} × ${fmtRaw(apothem, 4)}`, fmtRaw(area, 5)]],
          note: 'All sides and interior angles equal.',
        };
      },
      ex1: { n: 6, s: 10 }, ex2: { n: 8, s: 5 },
    },

    // STATISTICS & PROBABILITY
    {
      id: 'standard-deviation-variance-calculator', name: 'Standard Deviation & Variance Analyzer', hiName: 'मानक विचलन (Standard Deviation) और प्रसरण', sub: 'Descriptive Statistics', cat: 'statistics', layout: 'statistics',
      desc: 'Calculate Sample (s, s²) and Population (σ, σ²) standard deviation, variance, mean, median, range, and IQR.',
      hiDesc: 'डेटा सेट का सैंपल और पॉपुलेशन मानक विचलन, प्रसरण, माध्य और माध्यिका निकालें।',
      formula: 's = √(Σ(xᵢ − x̄)² / (n − 1)); σ = √(Σ(xᵢ − μ)² / n)',
      inputs: [{ name: 'values', label: 'Data Values (comma/space separated)', def: '12, 15, 18, 22, 25, 28, 30', type: 'text' }],
      customValidate: (inp) => {
        const arr = parseNumsList(String(inp.values || ''));
        return arr.length < 2 ? { valid: false, errors: { values: 'Enter at least 2 numeric values.' } } : { valid: true, errors: {} };
      },
      run: (_v, raw) => {
        const arr = parseNumsList(raw.values); const n = arr.length;
        const mean = arr.reduce((a, b) => a + b, 0) / n;
        const ss = arr.reduce((a, b) => a + (b - mean) ** 2, 0);
        const sampVar = ss / (n - 1); const popVar = ss / n;
        const sampSd = Math.sqrt(sampVar); const popSd = Math.sqrt(popVar);
        const sorted = [...arr].sort((a, b) => a - b);
        const med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
        return {
          label: 'Sample Standard Deviation (s)', val: fmtRaw(sampSd, 5), sub: `Mean: ${fmtRaw(mean, 4)} · Count: ${n}`,
          metrics: [['Mean (x̄)', fmtRaw(mean, 4)], ['Median', fmtRaw(med, 4)], ['Sample Variance (s²)', fmtRaw(sampVar, 5)], ['Population SD (σ)', fmtRaw(popSd, 5)], ['Population Var (σ²)', fmtRaw(popVar, 5)], ['Range (Max−Min)', fmtRaw(sorted[n - 1] - sorted[0], 4)]],
          steps: [['Compute Mean', `Sum / ${n}`, fmtRaw(mean, 4)], ['Sum of Squared Deviations', `Σ(x−x̄)²`, fmtRaw(ss, 4)], ['Sample SD = √(SS/(n−1))', `√(${fmtRaw(ss, 2)}/${n - 1})`, fmtRaw(sampSd, 5)]],
          note: `Coefficient of Variation (CV): ${mean !== 0 ? ((sampSd / Math.abs(mean)) * 100).toFixed(2) : '0'}%.`,
        };
      },
      ex1: { values: '12, 15, 18, 22, 25, 28, 30' }, ex2: { values: '100, 102, 98, 105, 95' },
    },
    {
      id: 'z-score-percentile-calculator', name: 'Z-Score & Normal Percentile Calculator', hiName: 'Z-स्कोर और सामान्य प्रतिशतक कैलकुलेटर', sub: 'Probability & Distributions', cat: 'statistics', layout: 'statistics',
      desc: 'Convert a raw observation x into its standard normal Z-score and cumulative left-tail percentile probability.',
      hiDesc: 'माध्य और मानक विचलन से किसी मान का Z-स्कोर और संचयी प्रतिशतक (Percentile) निकालें।',
      formula: 'Z = (x − μ) ÷ σ',
      inputs: [{ name: 'x', label: 'Observed Value (x)', def: 85 }, { name: 'mean', label: 'Mean (μ)', def: 75 }, { name: 'sd', label: 'Standard Deviation (σ > 0)', def: 8, gtZero: true }],
      run: (v) => {
        const z = (v.x - v.mean) / v.sd; const p = normalCdf(z);
        return {
          label: 'Standard Z-Score', val: `${z >= 0 ? '+' : ''}${z.toFixed(4)}`, sub: `Left-Tail Percentile: ${(p * 100).toFixed(2)}%`,
          metrics: [['P(X <= x)', `${(p * 100).toFixed(2)}%`], ['P(X > x)', `${((1 - p) * 100).toFixed(2)}%`], ['Deviation (x − μ)', fmtRaw(v.x - v.mean, 4)]],
          steps: [['Subtract Mean', `${v.x} − ${v.mean}`, fmtRaw(v.x - v.mean, 4)], ['Divide by SD', `${v.x - v.mean} ÷ ${v.sd}`, z.toFixed(4)]],
          note: `${(p * 100).toFixed(1)}% of a normal distribution lies at or below ${v.x}.`,
        };
      },
      ex1: { x: 85, mean: 75, sd: 8 }, ex2: { x: 115, mean: 100, sd: 15 },
    },
    {
      id: 'binomial-probability-calculator', name: 'Binomial Distribution Probability', hiName: 'द्विपद प्रायिकता (Binomial Probability) कैलकुलेटर', sub: 'Probability & Distributions', cat: 'statistics', layout: 'statistics',
      desc: 'Calculate exact P(X = k), P(X <= k), expected mean np, and standard deviation for n independent Bernoulli trials.',
      hiDesc: 'n स्वतंत्र प्रयासों में ठीक k सफलता की द्विपद प्रायिकता P(X=k) और P(X<=k) निकालें।',
      formula: 'P(X = k) = C(n, k) × p^k × (1−p)^(n−k)',
      inputs: [{ name: 'n', label: 'Trials (n)', def: 10, min: 1, max: 150, int: true }, { name: 'k', label: 'Successes (k)', def: 6, min: 0, max: 150, int: true }, { name: 'p', label: 'Success Probability p (0–1)', def: 0.5, min: 0, max: 1 }],
      customValidate: (inp) => Number(inp.k) > Number(inp.n) ? { valid: false, errors: { k: 'k cannot exceed trials n.' } } : { valid: true, errors: {} },
      run: (v) => {
        const pmf = (k: number) => nCr(v.n, k) * Math.pow(v.p, k) * Math.pow(1 - v.p, v.n - k);
        const exact = pmf(v.k);
        let cdf = 0; for (let i = 0; i <= v.k; i++) cdf += pmf(i);
        const mean = v.n * v.p; const sd = Math.sqrt(v.n * v.p * (1 - v.p));
        return {
          label: `P(X = ${v.k})`, val: `${(exact * 100).toFixed(4)}%`, sub: `Probability decimal: ${exact.toFixed(6)}`,
          metrics: [['Cumulative P(X <= k)', `${(cdf * 100).toFixed(4)}%`], ['Mean (np)', fmtRaw(mean, 4)], ['Std Dev √(npq)', fmtRaw(sd, 4)]],
          steps: [['Combinations C(n,k)', `C(${v.n}, ${v.k})`, String(nCr(v.n, v.k))], ['Multiply Probabilities', `C × p^${v.k} × (1−p)^${v.n - v.k}`, exact.toFixed(6)]],
          note: `P(X >= ${v.k}) = ${((1 - cdf + exact) * 100).toFixed(3)}%.`,
        };
      },
      ex1: { n: 10, k: 6, p: 0.5 }, ex2: { n: 20, k: 2, p: 0.1 },
    },
    {
      id: 'sample-size-margin-error', name: 'Survey Sample Size & Margin of Error', hiName: 'सर्वेक्षण सैंपल साइज कैलकुलेटर', sub: 'Survey Statistics', cat: 'statistics', layout: 'statistics',
      desc: 'Compute required survey sample size for a target margin of error at 90%, 95%, or 99% confidence.',
      hiDesc: 'लक्षित त्रुटि सीमा (Margin of Error) और विश्वास स्तर के लिए आवश्यक सैंपल आकार निकालें।',
      formula: 'n = Z² × p(1−p) ÷ E² (with finite population correction)',
      inputs: [{ name: 'moePct', label: 'Margin of Error (%)', def: 5, gtZero: true, max: 49 }, { name: 'confPct', label: 'Confidence (90, 95, or 99)', def: 95, min: 90, max: 99 }, { name: 'pop', label: 'Population Size (0 = Infinite)', def: 0, min: 0, int: true }],
      run: (v) => {
        const z = v.confPct >= 99 ? 2.5758 : v.confPct >= 95 ? 1.96 : 1.6449;
        const E = v.moePct / 100; const n0 = (z * z * 0.25) / (E * E);
        const finalN = v.pop > 0 ? Math.ceil(n0 / (1 + (n0 - 1) / v.pop)) : Math.ceil(n0);
        return {
          label: 'Required Sample Size', val: `${finalN.toLocaleString('en-US')} respondents`, sub: `±${v.moePct}% MOE at ${v.confPct}% confidence`,
          metrics: [['Z-Critical', z.toFixed(3)], ['Unadjusted n₀', String(Math.ceil(n0))], ['Assumed Proportion p', '0.50 (conservative)']],
          steps: [['Infinite Population Sample', `${z}² × 0.25 ÷ ${E}²`, String(Math.ceil(n0))]],
          note: v.pop > 0 ? `Finite population correction applied for N = ${v.pop}.` : 'Uses conservative p = 0.50.',
        };
      },
      ex1: { moePct: 5, confPct: 95, pop: 0 }, ex2: { moePct: 3, confPct: 99, pop: 10000 },
    },
    {
      id: 'weighted-average-calculator', name: 'Weighted Average Calculator', hiName: 'भारित औसत (Weighted Average) कैलकुलेटर', sub: 'Descriptive Statistics', cat: 'statistics', layout: 'statistics',
      desc: 'Calculate weighted arithmetic mean across paired values and weights (ideal for grades, portfolios, or indices).',
      hiDesc: 'मान और उनके भार (Weights) के आधार पर सटीक भारित औसत (Weighted Mean) निकालें।',
      formula: 'x̄_w = Σ(wᵢ × xᵢ) ÷ Σwᵢ',
      inputs: [{ name: 'values', label: 'Values (comma-separated)', def: '88, 92, 78, 95', type: 'text' }, { name: 'weights', label: 'Weights (comma-separated)', def: '20, 30, 20, 30', type: 'text' }],
      customValidate: (inp) => {
        const a = parseNumsList(String(inp.values || '')); const w = parseNumsList(String(inp.weights || ''));
        if (a.length === 0 || a.length !== w.length) return { valid: false, errors: { weights: 'Provide equal counts of values and weights.' } };
        if (w.reduce((s, x) => s + x, 0) <= 0) return { valid: false, errors: { weights: 'Sum of weights must exceed 0.' } };
        return { valid: true, errors: {} };
      },
      run: (_v, raw) => {
        const a = parseNumsList(raw.values); const w = parseNumsList(raw.weights);
        const wSum = w.reduce((s, x) => s + x, 0);
        const prodSum = a.reduce((s, x, i) => s + x * w[i], 0);
        const wMean = prodSum / wSum;
        const simple = a.reduce((s, x) => s + x, 0) / a.length;
        return {
          label: 'Weighted Average', val: fmtRaw(wMean, 4), sub: `Simple Unweighted Mean: ${fmtRaw(simple, 4)}`,
          metrics: [['Sum of Weights', fmtRaw(wSum, 3)], ['Weighted Sum Σ(w·x)', fmtRaw(prodSum, 4)], ['Count', String(a.length)]],
          steps: [['Multiply Value × Weight', `Σ(wᵢxᵢ)`, fmtRaw(prodSum, 4)], ['Divide by Total Weight', `${fmtRaw(prodSum, 2)} ÷ ${fmtRaw(wSum, 2)}`, fmtRaw(wMean, 4)]],
          note: `Weighted mean shifts by ${fmtRaw(wMean - simple, 4)} compared to simple average.`,
        };
      },
      ex1: { values: '88, 92, 78, 95', weights: '20, 30, 20, 30' }, ex2: { values: '4.0, 3.5, 3.0', weights: '4, 3, 3' },
    },

    // PHYSICS & CHEMISTRY
    {
      id: 'ohms-law-calculator', name: 'Ohm’s Law (V, I, R, Power) Calculator', hiName: 'ओम का नियम (V, I, R, शक्ति) कैलकुलेटर', sub: 'Electronics & Circuits', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Calculate electrical Voltage (V), Power (Watts), and conductance from Current (I) and Resistance (R) using Ohm’s Law.',
      hiDesc: 'धारा (I) और प्रतिरोध (R) से वोल्टेज (V), विद्युत शक्ति (Watts) और चालकता निकालें।',
      formula: 'V = I × R; Power P = V × I = I²R',
      inputs: [{ name: 'current', label: 'Current I (Amperes)', def: 2.5, min: 0 }, { name: 'resistance', label: 'Resistance R (Ohms Ω)', def: 48, gtZero: true }],
      run: (v) => {
        const volt = v.current * v.resistance; const watts = volt * v.current;
        return {
          label: 'Voltage (V)', val: `${fmtRaw(volt, 4)} V`, sub: `Dissipated Power: ${fmtRaw(watts, 4)} W`,
          metrics: [['Power (Watts)', `${fmtRaw(watts, 4)} W`], ['Conductance (G)', `${fmtRaw(1 / v.resistance, 6)} S`], ['Current (mA)', `${fmtRaw(v.current * 1000, 2)} mA`]],
          steps: [['Ohm’s Law V = I·R', `${v.current} A × ${v.resistance} Ω`, `${fmtRaw(volt, 4)} V`], ['Power P = V·I', `${fmtRaw(volt, 4)} × ${v.current}`, `${fmtRaw(watts, 4)} W`]],
          note: 'Ensure resistor wattage rating exceeds calculated dissipation.',
        };
      },
      ex1: { current: 2.5, resistance: 48 }, ex2: { current: 0.02, resistance: 220 },
    },
    {
      id: 'series-parallel-resistor-calculator', name: 'Series & Parallel Resistors Calculator', hiName: 'श्रेणी और समानांतर प्रतिरोध कैलकुलेटर', sub: 'Electronics & Circuits', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Compute equivalent Series (R₁+R₂+...) and Parallel (1/R₁+1/R₂+...) resistance for any list of resistor values.',
      hiDesc: 'प्रतिरोधों की किसी भी सूची के लिए कुल श्रेणी (Series) और समानांतर (Parallel) प्रतिरोध निकालें।',
      formula: 'R_series = ΣRᵢ; 1/R_parallel = Σ(1/Rᵢ)',
      inputs: [{ name: 'resistors', label: 'Resistors in Ohms (comma-separated)', def: '100, 220, 470', type: 'text' }],
      customValidate: (inp) => {
        const arr = parseNumsList(String(inp.resistors || ''));
        return arr.length === 0 || arr.some((x) => x <= 0) ? { valid: false, errors: { resistors: 'Enter positive resistor values (> 0 Ω).' } } : { valid: true, errors: {} };
      },
      run: (_v, raw) => {
        const arr = parseNumsList(raw.resistors);
        const rSer = arr.reduce((s, r) => s + r, 0);
        const invSum = arr.reduce((s, r) => s + 1 / r, 0);
        const rPar = 1 / invSum;
        return {
          label: 'Parallel Equivalent (Rₚ)', val: `${fmtRaw(rPar, 4)} Ω`, sub: `Series Equivalent (Rₛ): ${fmtRaw(rSer, 4)} Ω`,
          metrics: [['Series Total', `${fmtRaw(rSer, 4)} Ω`], ['Parallel Total', `${fmtRaw(rPar, 4)} Ω`], ['Count', `${arr.length} resistors`]],
          steps: [['Sum for Series', arr.join(' + '), `${fmtRaw(rSer, 4)} Ω`], ['Reciprocal Sum for Parallel', `1 / Σ(1/Rᵢ)`, `${fmtRaw(rPar, 4)} Ω`]],
          note: 'Parallel resistance is always smaller than the smallest single resistor.',
        };
      },
      ex1: { resistors: '100, 220, 470' }, ex2: { resistors: '1000, 1000' },
    },
    {
      id: 'kinetic-potential-energy-calculator', name: 'Kinetic & Potential Energy Calculator', hiName: 'गतिज और स्थितिज ऊर्जा कैलकुलेटर', sub: 'Classical Mechanics', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Calculate mechanical Kinetic Energy (½mv²), Gravitational Potential Energy (mgh), and total mechanical energy.',
      hiDesc: 'द्रव्यमान, वेग और ऊंचाई से गतिज ऊर्जा (KE) और स्थितिज ऊर्जा (PE) की गणना करें।',
      formula: 'KE = ½mv²; PE = mgh (g = 9.80665 m/s²)',
      inputs: [{ name: 'mass', label: 'Mass (kg)', def: 10, gtZero: true }, { name: 'vel', label: 'Velocity (m/s)', def: 12, min: 0 }, { name: 'height', label: 'Height (m)', def: 5, min: 0 }],
      run: (v) => {
        const ke = 0.5 * v.mass * v.vel * v.vel; const pe = v.mass * 9.80665 * v.height;
        return {
          label: 'Total Mechanical Energy', val: `${fmtRaw(ke + pe, 3)} J`, sub: `KE: ${fmtRaw(ke, 3)} J · PE: ${fmtRaw(pe, 3)} J`,
          metrics: [['Kinetic Energy (KE)', `${fmtRaw(ke, 3)} J`], ['Potential Energy (PE)', `${fmtRaw(pe, 3)} J`], ['Momentum (mv)', `${fmtRaw(v.mass * v.vel, 3)} kg·m/s`]],
          steps: [['Kinetic Energy', `0.5 × ${v.mass} × ${v.vel}²`, `${fmtRaw(ke, 3)} J`], ['Potential Energy', `${v.mass} × 9.80665 × ${v.height}`, `${fmtRaw(pe, 3)} J`]],
          note: 'Uses standard Earth gravity g = 9.80665 m/s².',
        };
      },
      ex1: { mass: 10, vel: 12, height: 5 }, ex2: { mass: 1500, vel: 20, height: 0 },
    },
    {
      id: 'projectile-motion-calculator', name: 'Projectile Range & Max Height Calculator', hiName: 'प्रक्षेप्य गति (परास व अधिकतम ऊंचाई) कैलकुलेटर', sub: 'Classical Mechanics', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Compute horizontal range, peak altitude, and total time of flight for projectile launches neglecting air resistance.',
      hiDesc: 'प्रारंभिक वेग और कोण से प्रक्षेप्य की क्षैतिज दूरी (Range), अधिकतम ऊंचाई और उड्डयन काल निकालें।',
      formula: 'R = (v² sin 2θ)/g; H = (v² sin²θ)/(2g); T = (2v sin θ)/g',
      inputs: [{ name: 'v0', label: 'Launch Speed (m/s)', def: 30, gtZero: true }, { name: 'angleDeg', label: 'Launch Angle (°)', def: 45, min: 1, max: 89 }],
      run: (v) => {
        const g = 9.80665; const rad = (v.angleDeg * Math.PI) / 180;
        const range = (v.v0 * v.v0 * Math.sin(2 * rad)) / g;
        const maxH = (Math.pow(v.v0 * Math.sin(rad), 2)) / (2 * g);
        const tof = (2 * v.v0 * Math.sin(rad)) / g;
        return {
          label: 'Horizontal Range', val: `${fmtRaw(range, 3)} m`, sub: `Max Height: ${fmtRaw(maxH, 3)} m · Flight Time: ${fmtRaw(tof, 3)} s`,
          metrics: [['Max Altitude', `${fmtRaw(maxH, 3)} m`], ['Time of Flight', `${fmtRaw(tof, 3)} s`], ['Vertical Velocity vᵧ', `${fmtRaw(v.v0 * Math.sin(rad), 3)} m/s`]],
          steps: [['Decompose Velocity', `v·sin(${v.angleDeg}°)`, `${fmtRaw(v.v0 * Math.sin(rad), 3)} m/s`], ['Compute Range', `v²sin(2θ)/g`, `${fmtRaw(range, 3)} m`]],
          note: 'Maximum level-ground range occurs at 45°.',
        };
      },
      ex1: { v0: 30, angleDeg: 45 }, ex2: { v0: 50, angleDeg: 30 },
    },
    {
      id: 'ideal-gas-law-calculator', name: 'Ideal Gas Law (PV = nRT) Calculator', hiName: 'आदर्श गैस नियम (PV = nRT) कैलकुलेटर', sub: 'Thermodynamics & Chemistry', cat: 'chemistry', layout: 'mathematics',
      desc: 'Solve for Gas Pressure (kPa / atm) from moles n, temperature (Kelvin), and container volume (Liters) using PV = nRT.',
      hiDesc: 'मोल (n), तापमान (K) और आयतन (L) से आदर्श गैस का दाब (Pressure) निकालें।',
      formula: 'P = (n × R × T) ÷ V  (R = 8.3144626 L·kPa/(mol·K))',
      inputs: [{ name: 'n', label: 'Moles of Gas (n)', def: 2, gtZero: true }, { name: 'tempK', label: 'Temperature (Kelvin)', def: 298.15, gtZero: true }, { name: 'volL', label: 'Volume (Liters)', def: 22.4, gtZero: true }],
      run: (v) => {
        const R = 8.3144626; const pKpa = (v.n * R * v.tempK) / v.volL; const pAtm = pKpa / 101.325;
        return {
          label: 'Gas Pressure', val: `${fmtRaw(pKpa, 3)} kPa`, sub: `${fmtRaw(pAtm, 4)} atm`,
          metrics: [['Pressure (atm)', `${fmtRaw(pAtm, 4)} atm`], ['Pressure (bar)', `${fmtRaw(pKpa / 100, 4)} bar`], ['Temp (°C)', `${fmtRaw(v.tempK - 273.15, 2)} °C`]],
          steps: [['Apply P = nRT/V', `(${v.n} × 8.3145 × ${v.tempK}) ÷ ${v.volL}`, `${fmtRaw(pKpa, 3)} kPa`]],
          note: 'Ideal gas approximation holds best at low pressures and high temperatures.',
        };
      },
      ex1: { n: 2, tempK: 298.15, volL: 22.4 }, ex2: { n: 1, tempK: 273.15, volL: 22.414 },
    },
    {
      id: 'molarity-solution-calculator', name: 'Solution Molarity & Mass Calculator', hiName: 'विलयन मोलरता (Molarity) कैलकुलेटर', sub: 'Solutions & Stoichiometry', cat: 'chemistry', layout: 'mathematics',
      desc: 'Calculate solution Molarity (mol/L) and millimolarity from solute mass (g), molar mass (g/mol), and solution volume (L).',
      hiDesc: 'विलेय द्रव्यमान, अणुभार और आयतन से विलयन की मोलरता (mol/L) निकालें।',
      formula: 'M = (Mass ÷ Molar Mass) ÷ Volume(L)',
      inputs: [{ name: 'massG', label: 'Solute Mass (g)', def: 58.44, min: 0 }, { name: 'molarMass', label: 'Molar Mass (g/mol)', def: 58.44, gtZero: true }, { name: 'volL', label: 'Solution Volume (L)', def: 1, gtZero: true }],
      run: (v) => {
        const moles = v.massG / v.molarMass; const M = moles / v.volL;
        return {
          label: 'Molarity (M)', val: `${fmtRaw(M, 5)} mol/L`, sub: `Moles of Solute: ${fmtRaw(moles, 5)} mol`,
          metrics: [['Moles (n)', `${fmtRaw(moles, 5)} mol`], ['Millimolar (mM)', `${fmtRaw(M * 1000, 3)} mM`], ['Mass Concentration', `${fmtRaw(v.massG / v.volL, 4)} g/L`]],
          steps: [['Compute Moles', `${v.massG} ÷ ${v.molarMass}`, `${fmtRaw(moles, 5)} mol`], ['Divide by Volume', `${fmtRaw(moles, 5)} ÷ ${v.volL} L`, `${fmtRaw(M, 5)} M`]],
          note: 'NaCl example default uses 58.44 g/mol.',
        };
      },
      ex1: { massG: 58.44, molarMass: 58.44, volL: 1 }, ex2: { massG: 180.16, molarMass: 180.16, volL: 0.5 },
    },
    {
      id: 'dilution-c1v1-calculator', name: 'Chemistry Dilution (C₁V₁ = C₂V₂)', hiName: 'रसायन तनुकरण (C₁V₁ = C₂V₂) कैलकुलेटर', sub: 'Solutions & Lab Prep', cat: 'chemistry', layout: 'mathematics',
      desc: 'Find required stock solution volume V₁ and diluent volume needed to prepare a desired concentration C₂ and final volume V₂.',
      hiDesc: 'वांछित सांद्रता (C₂) और आयतन (V₂) तैयार करने के लिए आवश्यक स्टॉक विलयन (V₁) निकालें।',
      formula: 'V₁ = (C₂ × V₂) ÷ C₁',
      inputs: [{ name: 'c1', label: 'Stock Concentration C₁ (M)', def: 10, gtZero: true }, { name: 'c2', label: 'Target Concentration C₂ (M)', def: 2, min: 0 }, { name: 'v2', label: 'Final Volume V₂ (mL)', def: 500, gtZero: true }],
      customValidate: (inp) => Number(inp.c2) > Number(inp.c1) ? { valid: false, errors: { c2: 'Target concentration C₂ cannot exceed stock concentration C₁.' } } : { valid: true, errors: {} },
      run: (v) => {
        const v1 = (v.c2 * v.v2) / v.c1; const diluent = v.v2 - v1;
        return {
          label: 'Required Stock Volume (V₁)', val: `${fmtRaw(v1, 3)} mL`, sub: `Add ${fmtRaw(diluent, 3)} mL solvent/water`,
          metrics: [['Solvent / Water to Add', `${fmtRaw(diluent, 3)} mL`], ['Dilution Factor', `${fmtRaw(v.c1 / Math.max(1e-9, v.c2), 3)}×`]],
          steps: [['Apply C₁V₁ = C₂V₂', `(${v.c2} × ${v.v2}) ÷ ${v.c1}`, `${fmtRaw(v1, 3)} mL`], ['Find Solvent Volume', `${v.v2} − ${fmtRaw(v1, 3)}`, `${fmtRaw(diluent, 3)} mL`]],
          note: 'Always add concentrated acid slowly to water, never water to concentrated acid.',
        };
      },
      ex1: { c1: 10, c2: 2, v2: 500 }, ex2: { c1: 6, c2: 0.5, v2: 1000 },
    },
    {
      id: 'ph-poh-calculator', name: 'pH, pOH & [H⁺] Ion Calculator', hiName: 'pH, pOH और [H⁺] आयन सांद्रता कैलकुलेटर', sub: 'Acids & Bases', cat: 'chemistry', layout: 'mathematics',
      desc: 'Calculate pOH, hydrogen ion concentration [H⁺], and hydroxide concentration [OH⁻] at 25 °C from solution pH.',
      hiDesc: '25 °C पर विलयन के pH मान से pOH, [H⁺] और [OH⁻] आयन सांद्रता निकालें।',
      formula: 'pOH = 14 − pH; [H⁺] = 10^(−pH)',
      inputs: [{ name: 'ph', label: 'Solution pH (0 – 14)', def: 3.5, min: 0, max: 14 }],
      run: (v) => {
        const poh = 14 - v.ph; const h = Math.pow(10, -v.ph); const oh = Math.pow(10, -poh);
        const nature = v.ph < 6.95 ? 'Acidic' : v.ph > 7.05 ? 'Basic / Alkaline' : 'Neutral';
        return {
          label: `pOH (${nature})`, val: fmtRaw(poh, 3), sub: `[H⁺] = ${h.toExponential(3)} M`,
          metrics: [['Nature (25°C)', nature], ['[H⁺] Concentration', `${h.toExponential(3)} M`], ['[OH⁻] Concentration', `${oh.toExponential(3)} M`]],
          steps: [['Compute pOH', `14 − ${v.ph}`, fmtRaw(poh, 3)], ['Compute [H⁺]', `10^(−${v.ph})`, `${h.toExponential(3)} M`]],
          note: 'Assumes standard aqueous Kw = 1.0 × 10⁻¹⁴ at 25 °C.',
        };
      },
      ex1: { ph: 3.5 }, ex2: { ph: 11.2 },
    },
    {
      id: 'radioactive-half-life-calculator', name: 'Half-Life Exponential Decay Calculator', hiName: 'अर्ध-आयु (Half-Life) क्षय कैलकुलेटर', sub: 'Nuclear & Kinetics', cat: 'chemistry', layout: 'mathematics',
      desc: 'Calculate remaining isotope quantity, decay constant λ, and elapsed half-lives after time t.',
      hiDesc: 'अर्ध-आयु और समय t के बाद शेष रेडियोधर्मी पदार्थ की मात्रा और क्षय स्थिरांक निकालें।',
      formula: 'N(t) = N₀ × (0.5)^(t / t_half)',
      inputs: [{ name: 'n0', label: 'Initial Quantity (N₀)', def: 100, gtZero: true }, { name: 'halfLife', label: 'Half-Life (years/days)', def: 5730, gtZero: true }, { name: 'elapsed', label: 'Elapsed Time (same unit)', def: 11460, min: 0 }],
      run: (v) => {
        const halvings = v.elapsed / v.halfLife; const rem = v.n0 * Math.pow(0.5, halvings); const lambda = Math.LN2 / v.halfLife;
        return {
          label: 'Remaining Quantity N(t)', val: fmtRaw(rem, 5), sub: `Elapsed Half-Lives: ${halvings.toFixed(3)} · Decayed: ${((1 - rem / v.n0) * 100).toFixed(2)}%`,
          metrics: [['Decay Constant (λ)', lambda.toExponential(4)], ['Percent Remaining', `${((rem / v.n0) * 100).toFixed(3)}%`], ['Decayed Amount', fmtRaw(v.n0 - rem, 5)]],
          steps: [['Half-Lives Elapsed', `${v.elapsed} ÷ ${v.halfLife}`, halvings.toFixed(3)], ['Apply Decay Law', `${v.n0} × (0.5)^${halvings.toFixed(3)}`, fmtRaw(rem, 5)]],
          note: 'Default 5,730 years matches Carbon-14 dating half-life.',
        };
      },
      ex1: { n0: 100, halfLife: 5730, elapsed: 11460 }, ex2: { n0: 500, halfLife: 8, elapsed: 24 },
    },
  ];

  // Add additional Physics, Algebra, Geometry, Stats tools cleanly
  const MORE_MATH_SCI: MathSciDef[] = [
    {
      id: 'degree-radian-dms-converter', name: 'Degrees ↔ Radians & DMS Converter', hiName: 'डिग्री, रेडियन और DMS (डिग्री-मिनट-सेकंड) कन्वर्टर', sub: 'Trigonometry', cat: 'mathematics', layout: 'mathematics',
      desc: 'Convert decimal degrees into exact π radians, Degrees-Minutes-Seconds (D° M′ S″), and trigonometric sin/cos/tan.', hiDesc: 'दशमलव डिग्री को रेडियन, DMS और sin/cos/tan मानों में बदलें।',
      formula: 'rad = deg × π / 180',
      inputs: [{ name: 'deg', label: 'Angle in Decimal Degrees', def: 45.5 }],
      run: (v) => {
        const rad = (v.deg * Math.PI) / 180;
        const sign = v.deg < 0 ? '-' : ''; const abs = Math.abs(v.deg);
        const d = Math.floor(abs); const mFloat = (abs - d) * 60; const m = Math.floor(mFloat); const s = (mFloat - m) * 60;
        return {
          label: 'Radians & DMS', val: `${rad.toFixed(6)} rad`, sub: `DMS: ${sign}${d}° ${m}′ ${s.toFixed(2)}″`,
          metrics: [['sin(θ)', Math.sin(rad).toFixed(5)], ['cos(θ)', Math.cos(rad).toFixed(5)], ['tan(θ)', Math.abs(Math.cos(rad)) < 1e-12 ? 'Undefined' : Math.tan(rad).toFixed(5)]],
          steps: [['Convert to Radians', `${v.deg}° × π/180`, `${rad.toFixed(6)} rad`]], note: 'DMS used in GPS coordinates and surveying.',
        };
      },
      ex1: { deg: 45.5 }, ex2: { deg: 90 },
    },
    {
      id: 'scientific-notation-converter', name: 'Scientific Notation & E-Notation Converter', hiName: 'वैज्ञानिक संकेतन (Scientific Notation) कन्वर्टर', sub: 'Algebra', cat: 'mathematics', layout: 'mathematics',
      desc: 'Convert any real number into normalized scientific notation (a × 10ⁿ), engineering notation, and order of magnitude.', hiDesc: 'किसी भी संख्या को वैज्ञानिक संकेतन (a × 10ⁿ) और इंजीनियरिंग संकेतन में बदलें।',
      formula: 'x = m × 10^e where 1 <= |m| < 10',
      inputs: [{ name: 'num', label: 'Number', def: 299792458 }],
      run: (v) => {
        if (v.num === 0) return { label: 'Scientific Notation', val: '0 × 10^0', sub: 'Zero', metrics: [['Order of Magnitude', '0']], steps: [['Zero', '0', '0']], note: 'Zero has no unique exponent.' };
        const exp = Math.floor(Math.log10(Math.abs(v.num))); const mant = v.num / Math.pow(10, exp);
        return {
          label: 'Normalized Scientific Notation', val: `${mant.toFixed(6)} × 10^${exp}`, sub: `E-Notation: ${v.num.toExponential(6)}`,
          metrics: [['Mantissa', mant.toFixed(6)], ['Exponent (10^e)', String(exp)]],
          steps: [['Extract Power of 10', `floor(log₁₀|${v.num}|)`, String(exp)]], note: 'Speed of light example = 2.997925 × 10⁸ m/s.',
        };
      },
      ex1: { num: 299792458 }, ex2: { num: 0.0000452 },
    },
    {
      id: 'modulo-remainder-calculator', name: 'Modulo & Euclidean Division Calculator', hiName: 'मॉड्यूलो (शेषफल / Remainder) कैलकुलेटर', sub: 'Number Theory', cat: 'mathematics', layout: 'mathematics',
      desc: 'Calculate integer quotient, remainder, and positive Euclidean modulo a mod n.', hiDesc: 'भाज्य और भाजक से भागफल (Quotient) और शेषफल (a mod n) निकालें।',
      formula: 'a = q × n + r, 0 <= r < |n|',
      inputs: [{ name: 'a', label: 'Dividend (a)', def: 137, int: true }, { name: 'n', label: 'Divisor (n ≠ 0)', def: 12, int: true }],
      customValidate: (inp) => Number(inp.n) === 0 ? { valid: false, errors: { n: 'Divisor cannot be 0.' } } : { valid: true, errors: {} },
      run: (v) => {
        const mod = ((v.a % v.n) + Math.abs(v.n)) % Math.abs(v.n); const q = Math.trunc((v.a - mod) / v.n);
        return {
          label: `${v.a} mod ${v.n}`, val: String(mod), sub: `Quotient: ${q} · Exact Decimal: ${(v.a / v.n).toFixed(4)}`,
          metrics: [['Quotient', String(q)], ['JS % Remainder', String(v.a % v.n)]],
          steps: [['Euclidean Remainder', `${v.a} = ${q}×${v.n} + ${mod}`, String(mod)]], note: 'Euclidean modulo is always non-negative.',
        };
      },
      ex1: { a: 137, n: 12 }, ex2: { a: -5, n: 3 },
    },
    {
      id: 'geometric-harmonic-mean-calculator', name: 'Arithmetic, Geometric & Harmonic Means', hiName: 'समांतर, गुणोत्तर और हरात्मक माध्य कैलकुलेटर', sub: 'Descriptive Statistics', cat: 'statistics', layout: 'statistics',
      desc: 'Compare Arithmetic Mean (AM), Geometric Mean (GM), and Harmonic Mean (HM) confirming the AM >= GM >= HM inequality.', hiDesc: 'धनात्मक संख्याओं का समांतर (AM), गुणोत्तर (GM) और हरात्मक (HM) माध्य निकालें।',
      formula: 'AM = Σx/n; GM = (Πx)^(1/n); HM = n / Σ(1/x)',
      inputs: [{ name: 'values', label: 'Positive Values (comma-separated)', def: '4, 9, 16, 25', type: 'text' }],
      customValidate: (inp) => {
        const arr = parseNumsList(String(inp.values || ''));
        return arr.length === 0 || arr.some((x) => x <= 0) ? { valid: false, errors: { values: 'Enter positive numbers (> 0).' } } : { valid: true, errors: {} };
      },
      run: (_v, raw) => {
        const arr = parseNumsList(raw.values); const n = arr.length;
        const am = arr.reduce((a, b) => a + b, 0) / n;
        const gm = Math.exp(arr.reduce((a, b) => a + Math.log(b), 0) / n);
        const hm = n / arr.reduce((a, b) => a + 1 / b, 0);
        return {
          label: 'Geometric Mean (GM)', val: fmtRaw(gm, 5), sub: `AM = ${fmtRaw(am, 5)} · HM = ${fmtRaw(hm, 5)}`,
          metrics: [['Arithmetic Mean (AM)', fmtRaw(am, 5)], ['Harmonic Mean (HM)', fmtRaw(hm, 5)], ['AM >= GM >= HM', 'Verified']],
          steps: [['Geometric Mean via Logs', `exp(Σln(x)/${n})`, fmtRaw(gm, 5)], ['Harmonic Mean', `${n} ÷ Σ(1/x)`, fmtRaw(hm, 5)]],
          note: 'Use GM for growth rates and HM for averaging speeds over equal distances.',
        };
      },
      ex1: { values: '4, 9, 16, 25' }, ex2: { values: '40, 60' },
    },
    {
      id: 'poisson-probability-calculator', name: 'Poisson Distribution Probability', hiName: 'प्वासों (Poisson) प्रायिकता कैलकुलेटर', sub: 'Probability & Distributions', cat: 'statistics', layout: 'statistics',
      desc: 'Compute exact P(X = k) and cumulative P(X <= k) for rare events occurring at average rate λ.', hiDesc: 'औसत दर λ वाले दुर्लभ घटनाओं की ठीक k बार घटने की प्वासों प्रायिकता निकालें।',
      formula: 'P(X = k) = (λ^k × e^(−λ)) ÷ k!',
      inputs: [{ name: 'lambda', label: 'Average Rate λ (> 0)', def: 3.5, gtZero: true }, { name: 'k', label: 'Target Events k (0–100)', def: 4, min: 0, max: 100, int: true }],
      run: (v) => {
        const pmf = (k: number) => (Math.pow(v.lambda, k) * Math.exp(-v.lambda)) / factorial(k);
        const exact = pmf(v.k); let cdf = 0; for (let i = 0; i <= v.k; i++) cdf += pmf(i);
        return {
          label: `P(X = ${v.k})`, val: `${(exact * 100).toFixed(4)}%`, sub: `Cumulative P(X <= ${v.k}): ${(cdf * 100).toFixed(4)}%`,
          metrics: [['P(X > k)', `${((1 - cdf) * 100).toFixed(4)}%`], ['Mean & Variance', fmtRaw(v.lambda, 3)], ['Std Dev √λ', fmtRaw(Math.sqrt(v.lambda), 4)]],
          steps: [['Compute (λ^k e^-λ)/k!', `(${v.lambda}^${v.k} × e^-${v.lambda})/${v.k}!`, exact.toFixed(6)]],
          note: 'Poisson mean and variance both equal λ.',
        };
      },
      ex1: { lambda: 3.5, k: 4 }, ex2: { lambda: 2, k: 0 },
    },
    {
      id: 'linear-regression-ols-calculator', name: 'Simple Linear Regression (OLS & R²)', hiName: 'सरल रैखिक प्रतिगमन (Linear Regression & R²)', sub: 'Regression & Correlation', cat: 'statistics', layout: 'statistics',
      desc: 'Fit best-fit line y = mx + b, Pearson correlation r, and R² goodness-of-fit across paired (x, y) observations.', hiDesc: '(x, y) डेटा युग्मों के लिए सर्वोत्तम फिट रेखा y = mx + b, सहसंबंध r और R² निकालें।',
      formula: 'm = Σ(x−x̄)(y−ȳ) / Σ(x−x̄)²; R² = r²',
      inputs: [{ name: 'xs', label: 'X Values (comma-separated)', def: '1, 2, 3, 4, 5', type: 'text' }, { name: 'ys', label: 'Y Values (comma-separated)', def: '2.1, 3.9, 6.2, 8.1, 9.8', type: 'text' }],
      customValidate: (inp) => {
        const x = parseNumsList(String(inp.xs || '')); const y = parseNumsList(String(inp.ys || ''));
        return x.length < 2 || x.length !== y.length ? { valid: false, errors: { ys: 'Enter matching lists of >= 2 X and Y values.' } } : { valid: true, errors: {} };
      },
      run: (_v, raw) => {
        const x = parseNumsList(raw.xs); const y = parseNumsList(raw.ys); const n = x.length;
        const mx = x.reduce((a, b) => a + b, 0) / n; const my = y.reduce((a, b) => a + b, 0) / n;
        let sxx = 0; let syy = 0; let sxy = 0;
        for (let i = 0; i < n; i++) { sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; sxy += (x[i] - mx) * (y[i] - my); }
        const m = sxx > 0 ? sxy / sxx : 0; const b = my - m * mx;
        const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
        return {
          label: 'Best-Fit Line', val: `y = ${m.toFixed(4)}x + ${b.toFixed(4)}`, sub: `R² = ${(r * r).toFixed(4)} · Pearson r = ${r.toFixed(4)}`,
          metrics: [['Slope (m)', m.toFixed(5)], ['Intercept (b)', b.toFixed(5)], ['R² Fit', `${(r * r * 100).toFixed(2)}%`]],
          steps: [['Compute Covariance & Variances', `Sxy=${sxy.toFixed(3)}, Sxx=${sxx.toFixed(3)}`, `m = ${m.toFixed(4)}`]],
          note: `Explains ${(r * r * 100).toFixed(1)}% of Y variance.`,
        };
      },
      ex1: { xs: '1, 2, 3, 4, 5', ys: '2.1, 3.9, 6.2, 8.1, 9.8' }, ex2: { xs: '10, 20, 30, 40', ys: '15, 25, 35, 45' },
    },
    {
      id: 'bayes-theorem-calculator', name: 'Bayes’ Theorem Posterior Probability', hiName: 'बेयस प्रमेय (Bayes Theorem) प्रायिकता कैलकुलेटर', sub: 'Probability & Inference', cat: 'statistics', layout: 'statistics',
      desc: 'Compute posterior probability P(A|B) from prior P(A), sensitivity P(B|A), and false-positive rate P(B|¬A).', hiDesc: 'पूर्व प्रायिकता, संवेदनशीलता और गलत-सकारात्मक दर से पश्च प्रायिकता P(A|B) निकालें।',
      formula: 'P(A|B) = [P(B|A)·P(A)] ÷ [P(B|A)·P(A) + P(B|¬A)·P(¬A)]',
      inputs: [{ name: 'prior', label: 'Prior P(A) %', def: 1, min: 0, max: 100 }, { name: 'sens', label: 'True Positive P(B|A) %', def: 95, min: 0, max: 100 }, { name: 'fp', label: 'False Positive P(B|¬A) %', def: 5, min: 0, max: 100 }],
      run: (v) => {
        const pa = v.prior / 100; const pba = v.sens / 100; const pbna = v.fp / 100;
        const denom = pba * pa + pbna * (1 - pa); const post = denom > 0 ? (pba * pa) / denom : 0;
        return {
          label: 'Posterior P(A | B)', val: `${(post * 100).toFixed(2)}%`, sub: `Total Positive Rate P(B): ${(denom * 100).toFixed(2)}%`,
          metrics: [['Prior P(A)', `${v.prior}%`], ['Marginal P(B)', `${(denom * 100).toFixed(2)}%`], ['Likelihood Lift', pa > 0 ? `${(post / pa).toFixed(2)}×` : 'N/A']],
          steps: [['Numerator P(B|A)P(A)', `${pba}×${pa}`, (pba * pa).toFixed(5)], ['Normalize by P(B)', `÷ ${denom.toFixed(5)}`, `${(post * 100).toFixed(2)}%`]],
          note: 'Demonstrates base-rate effect in medical testing and spam filtering.',
        };
      },
      ex1: { prior: 1, sens: 95, fp: 5 }, ex2: { prior: 20, sens: 90, fp: 10 },
    },
    {
      id: 'rc-time-constant-calculator', name: 'RC Circuit Time Constant & Cutoff Freq', hiName: 'RC परिपथ समय स्थिरांक (τ = R·C) कैलकुलेटर', sub: 'Electronics & Circuits', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Calculate RC time constant τ = R×C, 5τ full charge time, and −3 dB low-pass cutoff frequency.', hiDesc: 'प्रतिरोध (Ω) और धारिता (µF) से RC समय स्थिरांक τ और कटऑफ आवृत्ति निकालें।',
      formula: 'τ = R × C; f_c = 1 ÷ (2πRC)',
      inputs: [{ name: 'r', label: 'Resistance R (Ohms Ω)', def: 10000, gtZero: true }, { name: 'cUf', label: 'Capacitance C (µF)', def: 10, gtZero: true }],
      run: (v) => {
        const tau = v.r * (v.cUf * 1e-6); const fc = 1 / (2 * Math.PI * tau);
        return {
          label: 'Time Constant (τ)', val: `${fmtRaw(tau * 1000, 4)} ms`, sub: `−3 dB Cutoff Frequency: ${fmtRaw(fc, 3)} Hz`,
          metrics: [['τ in Seconds', `${fmtRaw(tau, 6)} s`], ['Full Charge (5τ)', `${fmtRaw(5 * tau * 1000, 3)} ms`], ['Cutoff Frequency', `${fmtRaw(fc, 3)} Hz`]],
          steps: [['τ = R × C', `${v.r} × ${v.cUf}e-6`, `${fmtRaw(tau, 6)} s`], ['f_c = 1/(2πτ)', `1 / (2π × ${tau})`, `${fmtRaw(fc, 3)} Hz`]],
          note: 'Capacitor reaches 63.2% voltage after 1τ and 99.3% after 5τ.',
        };
      },
      ex1: { r: 10000, cUf: 10 }, ex2: { r: 1000, cUf: 1 },
    },
    {
      id: 'gravitational-force-calculator', name: 'Newton’s Universal Gravitation Calculator', hiName: 'न्यूटन का गुरुत्वाकर्षण बल कैलकुलेटर', sub: 'Astrophysics & Mechanics', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Compute gravitational attraction F = G·m₁·m₂ / r² between two masses separated by center-to-center distance r.', hiDesc: 'दो द्रव्यमानों m₁, m₂ और दूरी r के बीच सार्वत्रिक गुरुत्वाकर्षण बल की गणना करें।',
      formula: 'F = G × (m₁ × m₂) ÷ r²  (G = 6.67430 × 10⁻¹¹)',
      inputs: [{ name: 'm1', label: 'Mass 1 (kg)', def: 5.972e24, gtZero: true }, { name: 'm2', label: 'Mass 2 (kg)', def: 70, gtZero: true }, { name: 'r', label: 'Distance r (meters)', def: 6371000, gtZero: true }],
      run: (v) => {
        const G = 6.6743e-11; const f = (G * v.m1 * v.m2) / (v.r * v.r);
        return {
          label: 'Gravitational Force (F)', val: `${f.toFixed(3)} N`, sub: `Acceleration on m₂: ${(f / v.m2).toFixed(4)} m/s²`,
          metrics: [['Force (Scientific)', `${f.toExponential(4)} N`], ['Accel on m₂', `${(f / v.m2).toFixed(4)} m/s²`]],
          steps: [['Apply F = Gm₁m₂/r²', `6.6743e-11 × m₁ × m₂ / r²`, `${f.toFixed(3)} N`]],
          note: 'Default inputs model a 70 kg person standing on Earth’s surface (~687 N).',
        };
      },
      ex1: { m1: 5.972e24, m2: 70, r: 6371000 }, ex2: { m1: 1000, m2: 1000, r: 2 },
    },
    {
      id: 'pendulum-period-calculator', name: 'Simple Pendulum Period & Frequency', hiName: 'सरल लोलक (Pendulum) आवर्तकाल कैलकुलेटर', sub: 'Oscillations & Waves', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Calculate oscillation period T, frequency f, and angular frequency ω of a simple gravity pendulum.', hiDesc: 'लोलक की लंबाई L और गुरुत्व g से आवर्तकाल T और आवृत्ति f निकालें।',
      formula: 'T = 2π × √(L / g)',
      inputs: [{ name: 'len', label: 'Pendulum Length (m)', def: 1, gtZero: true }, { name: 'g', label: 'Gravity g (m/s²)', def: 9.80665, gtZero: true }],
      run: (v) => {
        const T = 2 * Math.PI * Math.sqrt(v.len / v.g); const f = 1 / T;
        return {
          label: 'Oscillation Period (T)', val: `${T.toFixed(4)} s`, sub: `Frequency: ${f.toFixed(4)} Hz`,
          metrics: [['Frequency (f)', `${f.toFixed(4)} Hz`], ['Angular Freq (ω)', `${(2 * Math.PI * f).toFixed(4)} rad/s`]],
          steps: [['Compute √(L/g)', `√(${v.len}/${v.g})`, Math.sqrt(v.len / v.g).toFixed(4)], ['Multiply by 2π', `2π × √(L/g)`, `${T.toFixed(4)} s`]],
          note: 'Small-angle approximation (θ < 15°).',
        };
      },
      ex1: { len: 1, g: 9.80665 }, ex2: { len: 0.2485, g: 9.80665 },
    },
    {
      id: 'snells-law-refraction-calculator', name: 'Snell’s Law Refraction & Critical Angle', hiName: 'स्नेल का नियम (अपवर्तन कोण) कैलकुलेटर', sub: 'Optics & Waves', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Calculate refracted angle θ₂ and critical angle for total internal reflection across optical media n₁ → n₂.', hiDesc: 'अपवर्तनांक n₁ और n₂ से अपवर्तित कोण θ₂ और क्रांतिक कोण की गणना करें।',
      formula: 'n₁ sin(θ₁) = n₂ sin(θ₂)',
      inputs: [{ name: 'n1', label: 'Index n₁ (>= 1)', def: 1.0, min: 1 }, { name: 'n2', label: 'Index n₂ (>= 1)', def: 1.5, min: 1 }, { name: 'theta1', label: 'Incident Angle θ₁ (°)', def: 30, min: 0, max: 89.9 }],
      run: (v) => {
        const sin2 = (v.n1 * Math.sin((v.theta1 * Math.PI) / 180)) / v.n2;
        const tir = sin2 > 1;
        const theta2 = tir ? 'Total Internal Reflection' : `${((Math.asin(sin2) * 180) / Math.PI).toFixed(3)}°`;
        const crit = v.n1 > v.n2 ? `${((Math.asin(v.n2 / v.n1) * 180) / Math.PI).toFixed(3)}°` : 'N/A (n₁ <= n₂)';
        return {
          label: 'Refracted Angle (θ₂)', val: theta2, sub: `Critical Angle: ${crit}`,
          metrics: [['sin(θ₂)', sin2.toFixed(5)], ['Critical Angle', crit]],
          steps: [['Apply Snell’s Law', `sin⁻¹((${v.n1}/${v.n2})·sin(${v.theta1}°))`, theta2]],
          note: 'Air (1.0) → Crown Glass (1.5) default.',
        };
      },
      ex1: { n1: 1.0, n2: 1.5, theta1: 30 }, ex2: { n1: 1.5, n2: 1.0, theta1: 45 },
    },
    {
      id: 'heat-transfer-q-mcat', name: 'Sensible Heat Transfer (Q = mcΔT)', hiName: 'ऊष्मा स्थानांतरण (Q = mcΔT) कैलकुलेटर', sub: 'Thermodynamics & Physics', cat: 'engineering-physics', layout: 'mathematics',
      desc: 'Calculate thermal energy Q (Joules, kJ, kcal) required to heat or cool a substance of mass m and specific heat c.', hiDesc: 'द्रव्यमान m, विशिष्ट ऊष्मा c और तापमान अंतर ΔT से आवश्यक ऊष्मा Q निकालें।',
      formula: 'Q = m × c × (T_final − T_initial)',
      inputs: [{ name: 'mass', label: 'Mass (kg)', def: 2, gtZero: true }, { name: 'c', label: 'Specific Heat c (J/(kg·K))', def: 4184, gtZero: true }, { name: 't1', label: 'Initial Temp (°C)', def: 20 }, { name: 't2', label: 'Final Temp (°C)', def: 100 }],
      run: (v) => {
        const dt = v.t2 - v.t1; const q = v.mass * v.c * dt;
        return {
          label: 'Thermal Energy (Q)', val: `${fmtNum(q / 1000, 3)} kJ`, sub: `${fmtNum(q, 1)} J · ${fmtNum(q / 4184, 3)} kcal`,
          metrics: [['ΔT Change', `${dt} °C`], ['Energy (kWh)', (q / 3.6e6).toFixed(5)]],
          steps: [['Compute ΔT', `${v.t2} − ${v.t1}`, `${dt} K`], ['Q = mcΔT', `${v.mass} × ${v.c} × ${dt}`, `${fmtNum(q / 1000, 3)} kJ`]],
          note: 'Default c = 4,184 J/(kg·K) is liquid water.',
        };
      },
      ex1: { mass: 2, c: 4184, t1: 20, t2: 100 }, ex2: { mass: 5, c: 450, t1: 25, t2: 225 },
    },
  ];

  for (const d of [...DEFS, ...MORE_MATH_SCI]) {
    const tool = buildTool({
      id: d.id,
      name: d.name,
      category: d.cat,
      subcategory: d.sub,
      resultLayout: d.layout,
      shortDescription: d.desc,
      fullDescription: `${d.name}: ${d.desc}`,
      purpose: d.desc,
      whatIsItUsedFor: `Solving ${d.sub.toLowerCase()} problems with transparent step-by-step derivations.`,
      whyIsItUseful: 'Computes primary value, secondary analytical properties, and exact formula substitutions.',
      whoShouldUseIt: 'Students, engineers, scientists, educators, and researchers.',
      howItWorks: `Applies ${d.formula}.`,
      howToUseIt: 'Enter parameter values and click Calculate to view step-by-step output.',
      formula: d.formula,
      calculationExplanation: d.formula,
      resultInterpretation: 'Verify input units and boundary constraints documented in the assumptions panel.',
      inputs: d.inputs.map((inp) => ({
        name: inp.name,
        label: inp.label,
        type: inp.type || 'number',
        defaultValue: inp.def,
        min: inp.min,
        max: inp.max,
        step: inp.int ? 1 : 'any',
        required: true,
      })),
      outputDefinitions: [{ name: d.name, description: d.desc }],
      validate: (inp) => {
        const numRules = d.inputs.filter((x) => x.type !== 'text').map((x) => ({
          name: x.name, label: x.label, min: x.min, max: x.max, gtZero: x.gtZero, integer: x.int,
        }));
        const base = validateNumbers(inp, numRules);
        if (!base.valid) return base;
        if (d.customValidate) return d.customValidate(inp);
        return { valid: true, errors: {} };
      },
      calculate: (inp) => {
        const nums: Record<string, number> = {};
        const raws: Record<string, string> = {};
        for (const x of d.inputs) {
          raws[x.name] = String(inp[x.name] ?? '');
          nums[x.name] = Number(inp[x.name]);
        }
        const out = d.run(nums, raws);
        return {
          layoutCategory: d.layout,
          primary: { label: out.label, value: out.val, subtitle: out.sub },
          secondaryMetrics: out.metrics.map(([label, value], i) => ({ label, value, highlight: i === 0 })),
          formula: d.formula,
          substitutedFormula: d.inputs.map((x) => `${x.name}=${raws[x.name]}`).join(', '),
          steps: out.steps.map(([title, expression, result], i) => ({ step: i + 1, title, expression, result })),
          intermediateValues: out.metrics.slice(0, 2).map(([label, value]) => ({ label, value })),
          interpretation: out.note,
          roundingNote: 'Standard IEEE-754 double precision.',
          assumptions: ['Inputs satisfy domain validity constraints.'],
          limitations: ['Idealized analytical model unless empirical corrections are noted.'],
        };
      },
      exampleInputs: [
        { title: 'Worked Example 1', inputs: d.ex1, explanation: 'Standard analytical verification.' },
        { title: 'Worked Example 2', inputs: d.ex2, explanation: 'Alternate boundary verification.' },
      ],
      benefits: ['Step-by-step derivation', 'Edge-case validation', 'Offline browser execution'],
      applications: [d.sub, 'Academic verification and engineering design'],
      limitations: ['Verify physical units match input labels.'],
      accuracyNotes: ['IEEE-754 64-bit precision.'],
      commonMistakes: ['Using degrees vs radians or incorrect units.'],
      faqs: [{ question: `What formula does ${d.name} use?`, answer: d.formula }],
      relatedTools: d.related || ['scientific-calculator', 'basic-calculator'],
      keywords: [d.id.replace(/-/g, ' '), d.sub.toLowerCase()],
    });
    tools.push(tool);
    hiEntries[d.id] = {
      name: d.hiName,
      shortDescription: d.hiDesc,
      whatIsThisTool: d.hiDesc,
      howToUseIt: 'मान दर्ज करें और "गणना करें" पर क्लिक करें।',
    };
  }

  return { tools, hiEntries };
}
