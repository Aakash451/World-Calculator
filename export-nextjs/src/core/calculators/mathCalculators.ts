import { evaluateExpression, formatMathNumber, cleanFloat, AngleMode } from '../mathParser';
import { DetailedCalculationResult, ToolInputs, ValidationResult } from '../types';

function num(val: string | number | boolean | undefined): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : NaN;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed === '') return NaN;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a * b)) / gcd(a, b);
}

// 1. Basic Calculator
export function validateBasicCalc(inputs: ToolInputs): ValidationResult {
  const expr = String(inputs.expression ?? '').trim();
  if (!expr) return { valid: false, errors: { expression: 'Enter an arithmetic expression.' } };
  const outcome = evaluateExpression(expr, { angleMode: 'deg' });
  if (!outcome.ok) return { valid: false, errors: { expression: outcome.error } };
  return { valid: true, errors: {} };
}

export function calculateBasicCalc(inputs: ToolInputs): DetailedCalculationResult {
  const expr = String(inputs.expression ?? '0').trim();
  const outcome = evaluateExpression(expr, { angleMode: 'deg' });
  if (!outcome.ok) {
    throw new Error(outcome.error);
  }
  return {
    layoutCategory: 'mathematics',
    primary: {
      label: 'Evaluated Result',
      value: outcome.formatted,
      subtitle: `Expression: ${outcome.normalizedExpression}`,
    },
    secondaryMetrics: [
      { label: 'Raw Numeric Value', value: String(outcome.value) },
      { label: 'Token Count', value: String(outcome.tokens.length) },
      { label: 'Evaluation Steps', value: String(Math.max(1, outcome.steps.length)) },
    ],
    formula: 'Standard BODMAS / PEMDAS operator precedence',
    substitutedFormula: outcome.normalizedExpression,
    steps:
      outcome.steps.length > 0
        ? outcome.steps.map((s, idx) => ({
            step: idx + 1,
            title: `Operation ${idx + 1}`,
            expression: s.description,
            result: s.value,
          }))
        : [{ step: 1, title: 'Direct literal evaluation', expression: outcome.normalizedExpression, result: outcome.formatted }],
    intermediateValues: [
      { label: 'Normalized expression', value: outcome.normalizedExpression },
      { label: 'Tokens', value: outcome.tokens.join(' ') },
    ],
    interpretation: `The arithmetic expression "${expr}" evaluates to ${outcome.formatted} following standard order of operations (parentheses, exponents, multiplication/division left-to-right, addition/subtraction left-to-right).`,
    roundingNote: 'Floating-point artifacts below 1e-12 precision are normalized to clean decimal output.',
    assumptions: ['Parsed safely with a recursive-descent parser without eval().', 'Bare trailing percentages in + / - behave like standard calculators (e.g., 100 + 10% = 110).'],
    limitations: ['Maximum representable IEEE-754 double precision is ~15–17 significant digits.'],
  };
}

// 2. Scientific Calculator
export function validateScientificCalc(inputs: ToolInputs): ValidationResult {
  const expr = String(inputs.expression ?? '').trim();
  const angleMode = (String(inputs.angleMode ?? 'deg') as AngleMode) || 'deg';
  if (!expr) return { valid: false, errors: { expression: 'Enter a scientific expression.' } };
  const outcome = evaluateExpression(expr, { angleMode });
  if (!outcome.ok) return { valid: false, errors: { expression: outcome.error } };
  return { valid: true, errors: {} };
}

export function calculateScientificCalc(inputs: ToolInputs): DetailedCalculationResult {
  const expr = String(inputs.expression ?? '0').trim();
  const angleMode: AngleMode = inputs.angleMode === 'rad' ? 'rad' : 'deg';
  const outcome = evaluateExpression(expr, { angleMode });
  if (!outcome.ok) throw new Error(outcome.error);

  const reciprocal = outcome.value !== 0 ? formatMathNumber(1 / outcome.value) : 'Undefined (0)';
  const squared = formatMathNumber(outcome.value * outcome.value);

  return {
    layoutCategory: 'mathematics',
    primary: {
      label: 'Scientific Result',
      value: outcome.formatted,
      subtitle: `Angle Mode: ${angleMode === 'deg' ? 'Degrees (DEG)' : 'Radians (RAD)'}`,
    },
    secondaryMetrics: [
      { label: 'Angle Mode', value: angleMode.toUpperCase() },
      { label: 'x² (Squared)', value: squared },
      { label: '1/x (Reciprocal)', value: reciprocal },
      { label: 'Scientific Notation', value: outcome.value.toExponential(6) },
    ],
    formula: 'Recursive-descent mathematical grammar (PEMDAS + trig/log/power functions)',
    substitutedFormula: `${outcome.normalizedExpression} [${angleMode.toUpperCase()}]`,
    steps:
      outcome.steps.length > 0
        ? outcome.steps.map((s, idx) => ({
            step: idx + 1,
            title: `Step ${idx + 1}`,
            expression: s.description,
            result: s.value,
          }))
        : [{ step: 1, title: 'Constant / Direct Value', expression: outcome.normalizedExpression, result: outcome.formatted }],
    intermediateValues: [
      { label: 'Normalized expression', value: outcome.normalizedExpression },
      { label: 'Absolute value |x|', value: formatMathNumber(Math.abs(outcome.value)) },
    ],
    interpretation: `Evaluated "${expr}" in ${angleMode === 'deg' ? 'Degree' : 'Radian'} mode, yielding ${outcome.formatted}.`,
    roundingNote: 'Results are cleaned to 12 significant figures to remove binary floating-point drift.',
    assumptions: [
      `Trigonometric inputs/outputs use ${angleMode === 'deg' ? 'degrees (360° circle)' : 'radians (2π circle)'}.`,
      'log(x) computes base-10 logarithm; ln(x) computes natural logarithm (base e).',
    ],
    limitations: ['Complex/imaginary results (such as sqrt(-1)) are rejected as non-real.', 'Factorials support integers up to 170.'],
  };
}

// 3. Percentage Calculator
export function validatePercentageCalc(inputs: ToolInputs): ValidationResult {
  const mode = String(inputs.mode ?? 'percentOf').trim();
  const a = num(inputs.valueA);
  const b = num(inputs.valueB);
  const errors: Record<string, string> = {};
  if (mode !== 'percentOf' && mode !== 'whatPercent' && mode !== 'percentChange') {
    errors.mode = 'Select a valid percentage calculation mode.';
  }
  if (!Number.isFinite(a)) errors.valueA = 'Enter a valid numeric value.';
  if (!Number.isFinite(b)) errors.valueB = 'Enter a valid numeric value.';
  if (mode === 'whatPercent' && Number.isFinite(b) && b === 0) {
    errors.valueB = 'Total / base value cannot be zero.';
  }
  if (mode === 'percentChange' && Number.isFinite(a) && a === 0) {
    errors.valueA = 'Initial value cannot be zero for percentage change.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculatePercentageCalc(inputs: ToolInputs): DetailedCalculationResult {
  const mode = String(inputs.mode ?? 'percentOf');
  const a = num(inputs.valueA);
  const b = num(inputs.valueB);

  let primaryVal = 0;
  let primaryLabel = 'Result';
  let unit = '';
  let formula = '';
  let substituted = '';
  let steps: DetailedCalculationResult['steps'] = [];
  let interpretation = '';

  if (mode === 'percentOf') {
    primaryVal = cleanFloat((a / 100) * b);
    primaryLabel = `${a}% of ${b}`;
    formula = 'Result = (Percentage / 100) × Base Value';
    substituted = `(${a} / 100) × ${b}`;
    steps = [
      { step: 1, title: 'Convert percentage to decimal', expression: `${a} ÷ 100`, result: formatMathNumber(a / 100) },
      { step: 2, title: 'Multiply by base value', expression: `${formatMathNumber(a / 100)} × ${b}`, result: formatMathNumber(primaryVal) },
    ];
    interpretation = `${a}% of ${b} equals ${formatMathNumber(primaryVal)}.`;
  } else if (mode === 'whatPercent') {
    primaryVal = cleanFloat((a / b) * 100);
    primaryLabel = `${a} as % of ${b}`;
    unit = '%';
    formula = 'Percentage = (Part / Whole) × 100';
    substituted = `(${a} / ${b}) × 100`;
    steps = [
      { step: 1, title: 'Compute ratio', expression: `${a} ÷ ${b}`, result: formatMathNumber(a / b) },
      { step: 2, title: 'Convert ratio to percentage', expression: `${formatMathNumber(a / b)} × 100`, result: `${formatMathNumber(primaryVal)}%` },
    ];
    interpretation = `${a} represents ${formatMathNumber(primaryVal)}% of ${b}.`;
  } else {
    // percentChange from A to B
    const diff = b - a;
    primaryVal = cleanFloat((diff / Math.abs(a)) * 100);
    primaryLabel = diff >= 0 ? 'Percentage Increase' : 'Percentage Change';
    unit = '%';
    formula = 'Percentage Change = ((New Value − Old Value) / |Old Value|) × 100';
    substituted = `((${b} − ${a}) / |${a}|) × 100`;
    steps = [
      { step: 1, title: 'Find absolute difference', expression: `${b} − ${a}`, result: formatMathNumber(diff) },
      { step: 2, title: 'Divide by original magnitude', expression: `${formatMathNumber(diff)} ÷ ${Math.abs(a)}`, result: formatMathNumber(diff / Math.abs(a)) },
      { step: 3, title: 'Multiply by 100', expression: `${formatMathNumber(diff / Math.abs(a))} × 100`, result: `${formatMathNumber(primaryVal)}%` },
    ];
    interpretation = `Moving from ${a} to ${b} is a ${primaryVal >= 0 ? 'increase' : 'decrease'} of ${formatMathNumber(Math.abs(primaryVal))}% (${formatMathNumber(diff)} units).`;
  }

  return {
    layoutCategory: 'mathematics',
    primary: {
      label: primaryLabel,
      value: `${formatMathNumber(primaryVal)}${unit}`,
      unit,
    },
    secondaryMetrics: [
      { label: 'Input A', value: formatMathNumber(a) },
      { label: 'Input B', value: formatMathNumber(b) },
      { label: 'Decimal Equivalent', value: formatMathNumber(mode === 'percentOf' ? a / 100 : primaryVal / 100) },
      { label: 'Difference (B − A)', value: formatMathNumber(b - a) },
    ],
    formula,
    substitutedFormula: substituted,
    steps,
    intermediateValues: [
      { label: 'Calculation Mode', value: mode },
      { label: 'Absolute Difference', value: formatMathNumber(Math.abs(b - a)) },
    ],
    interpretation,
    roundingNote: 'Values are computed in full double precision and cleaned to 12 significant digits.',
    assumptions: ['Percentage change uses |Initial Value| in the denominator so direction remains intuitive.'],
    limitations: ['Division by zero is invalid when calculating share or change from a zero base.'],
  };
}

// 16. Ratio Calculator
export function validateRatioCalc(inputs: ToolInputs): ValidationResult {
  const mode = String(inputs.mode ?? 'simplify');
  const a = num(inputs.a);
  const b = num(inputs.b);
  const c = num(inputs.c);
  const errors: Record<string, string> = {};
  if (Number.isNaN(a) || a <= 0) errors.a = 'Enter a positive number for A.';
  if (Number.isNaN(b) || b <= 0) errors.b = 'Enter a positive number for B.';
  if (mode === 'solveX' && (Number.isNaN(c) || c <= 0)) errors.c = 'Enter a positive number for C.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateRatioCalc(inputs: ToolInputs): DetailedCalculationResult {
  const mode = String(inputs.mode ?? 'simplify');
  const a = num(inputs.a);
  const b = num(inputs.b);
  const c = num(inputs.c);

  // Scale decimals to integers for exact GCD simplification
  const scale = (x: number) => {
    const str = String(x);
    const idx = str.indexOf('.');
    return idx === -1 ? 0 : str.length - idx - 1;
  };
  const maxDec = Math.min(6, Math.max(scale(a), scale(b)));
  const factor = Math.pow(10, maxDec);
  const intA = Math.round(a * factor);
  const intB = Math.round(b * factor);
  const divisor = gcd(intA, intB);
  const simpA = intA / divisor;
  const simpB = intB / divisor;

  if (mode === 'solveX') {
    const x = cleanFloat((b * c) / a);
    return {
      layoutCategory: 'mathematics',
      primary: {
        label: 'Solved Proportion (X)',
        value: formatMathNumber(x),
        subtitle: `${a} : ${b} = ${c} : ${formatMathNumber(x)}`,
      },
      secondaryMetrics: [
        { label: 'Simplified Base Ratio', value: `${simpA} : ${simpB}` },
        { label: 'Scale Factor (C / A)', value: formatMathNumber(c / a) },
        { label: 'Unit Ratio (1 : n)', value: `1 : ${formatMathNumber(b / a)}` },
        { label: 'Share of A in (A+B)', value: `${formatMathNumber((a / (a + b)) * 100)}%` },
      ],
      formula: 'A / B = C / X  ⇒  X = (B × C) / A',
      substitutedFormula: `X = (${b} × ${c}) / ${a}`,
      steps: [
        { step: 1, title: 'Cross-multiply B and C', expression: `${b} × ${c}`, result: formatMathNumber(b * c) },
        { step: 2, title: 'Divide by A', expression: `${formatMathNumber(b * c)} ÷ ${a}`, result: formatMathNumber(x) },
      ],
      intermediateValues: [
        { label: 'GCD of scaled A and B', value: String(divisor) },
        { label: 'Proportion ratio A/B', value: formatMathNumber(a / b) },
      ],
      interpretation: `To keep the ratio ${a}:${b} equivalent when the first term scales to ${c}, the second term X must be ${formatMathNumber(x)}.`,
      roundingNote: 'Exact integer ratios are preserved via GCD; decimal proportions clean to 12 significant digits.',
      assumptions: ['Assumes direct proportionality between A:B and C:X.'],
      limitations: ['Inputs must be positive real numbers.'],
    };
  }

  const totalParts = simpA + simpB;
  return {
    layoutCategory: 'mathematics',
    primary: {
      label: 'Simplified Ratio',
      value: `${simpA} : ${simpB}`,
      subtitle: `Original ${a} : ${b} reduced by GCD ${divisor}`,
    },
    secondaryMetrics: [
      { label: 'Unit Ratio (1 : n)', value: `1 : ${formatMathNumber(b / a)}` },
      { label: 'Decimal Quotient (A/B)', value: formatMathNumber(a / b) },
      { label: 'First Part Share', value: `${formatMathNumber((a / (a + b)) * 100)}%` },
      { label: 'Second Part Share', value: `${formatMathNumber((b / (a + b)) * 100)}%` },
    ],
    formula: 'Simplified Ratio = (A ÷ GCD(A, B)) : (B ÷ GCD(A, B))',
    substitutedFormula: `(${intA} ÷ ${divisor}) : (${intB} ÷ ${divisor})`,
    steps: [
      { step: 1, title: 'Normalize to whole integers', expression: `${a} : ${b} × ${factor}`, result: `${intA} : ${intB}` },
      { step: 2, title: 'Compute Greatest Common Divisor', expression: `GCD(${intA}, ${intB})`, result: String(divisor) },
      { step: 3, title: 'Divide both terms by GCD', expression: `${intA}/${divisor} : ${intB}/${divisor}`, result: `${simpA} : ${simpB}` },
    ],
    intermediateValues: [
      { label: 'Total simplified parts', value: String(totalParts) },
      { label: '2× Equivalent', value: `${simpA * 2} : ${simpB * 2}` },
      { label: '5× Equivalent', value: `${simpA * 5} : ${simpB * 5}` },
    ],
    interpretation: `The ratio ${a}:${b} simplifies to ${simpA}:${simpB}. In a total mixture of ${totalParts} parts, the first component makes up ${formatMathNumber((a / (a + b)) * 100)}% and the second makes up ${formatMathNumber((b / (a + b)) * 100)}%.`,
    roundingNote: 'Decimal inputs up to 6 decimal places are scaled to exact integers before GCD reduction.',
    assumptions: ['Both ratio components represent positive quantities in comparable units.'],
    limitations: ['Two-term ratio calculator (A:B).'],
  };
}

// 17. Fraction Calculator
export function validateFractionCalc(inputs: ToolInputs): ValidationResult {
  const n1 = num(inputs.num1);
  const d1 = num(inputs.den1);
  const n2 = num(inputs.num2);
  const d2 = num(inputs.den2);
  const op = String(inputs.operation ?? 'add');
  const errors: Record<string, string> = {};
  if (!Number.isInteger(n1)) errors.num1 = 'Numerator 1 must be an integer.';
  if (!Number.isInteger(d1) || d1 === 0) errors.den1 = 'Denominator 1 must be a non-zero integer.';
  if (!Number.isInteger(n2)) errors.num2 = 'Numerator 2 must be an integer.';
  if (!Number.isInteger(d2) || d2 === 0) errors.den2 = 'Denominator 2 must be a non-zero integer.';
  if (op === 'divide' && n2 === 0) errors.num2 = 'Cannot divide by a fraction with numerator 0.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateFractionCalc(inputs: ToolInputs): DetailedCalculationResult {
  let n1 = num(inputs.num1);
  let d1 = num(inputs.den1);
  let n2 = num(inputs.num2);
  let d2 = num(inputs.den2);
  const op = String(inputs.operation ?? 'add');

  if (d1 < 0) { n1 = -n1; d1 = -d1; }
  if (d2 < 0) { n2 = -n2; d2 = -d2; }

  let rawNum = 0;
  let rawDen = 1;
  let formula = '';
  let substituted = '';
  const steps: DetailedCalculationResult['steps'] = [];

  if (op === 'add' || op === 'subtract') {
    const commonDen = lcm(d1, d2);
    const m1 = commonDen / d1;
    const m2 = commonDen / d2;
    const s1 = n1 * m1;
    const s2 = n2 * m2;
    rawNum = op === 'add' ? s1 + s2 : s1 - s2;
    rawDen = commonDen;
    const sign = op === 'add' ? '+' : '−';
    formula = op === 'add' ? '(a/b) + (c/d) = (a·m + c·n) / LCM(b,d)' : '(a/b) − (c/d) = (a·m − c·n) / LCM(b,d)';
    substituted = `(${n1}/${d1}) ${sign} (${n2}/${d2})`;
    steps.push(
      { step: 1, title: 'Find Least Common Denominator', expression: `LCM(${d1}, ${d2})`, result: String(commonDen) },
      { step: 2, title: 'Convert to equivalent fractions', expression: `${s1}/${commonDen} ${sign} ${s2}/${commonDen}`, result: `${rawNum}/${rawDen}` }
    );
  } else if (op === 'multiply') {
    rawNum = n1 * n2;
    rawDen = d1 * d2;
    formula = '(a/b) × (c/d) = (a × c) / (b × d)';
    substituted = `(${n1} × ${n2}) / (${d1} × ${d2})`;
    steps.push({ step: 1, title: 'Multiply numerators and denominators', expression: substituted, result: `${rawNum}/${rawDen}` });
  } else {
    rawNum = n1 * d2;
    rawDen = d1 * n2;
    if (rawDen < 0) { rawNum = -rawNum; rawDen = -rawDen; }
    formula = '(a/b) ÷ (c/d) = (a × d) / (b × c)';
    substituted = `(${n1}/${d1}) × (${d2}/${n2})`;
    steps.push({ step: 1, title: 'Multiply by reciprocal', expression: `(${n1} × ${d2}) / (${d1} × ${n2})`, result: `${rawNum}/${rawDen}` });
  }

  const divisor = gcd(rawNum, rawDen);
  const simpNum = rawNum === 0 ? 0 : rawNum / divisor;
  const simpDen = rawNum === 0 ? 1 : rawDen / divisor;
  steps.push({ step: steps.length + 1, title: 'Reduce by GCD', expression: `GCD(|${rawNum}|, ${rawDen}) = ${divisor}`, result: `${simpNum}/${simpDen}` });

  const decimal = cleanFloat(simpNum / simpDen, 10);
  const whole = Math.trunc(simpNum / simpDen);
  const rem = Math.abs(simpNum % simpDen);
  const mixed = rem === 0 ? String(whole) : whole !== 0 ? `${whole} ${rem}/${simpDen}` : `${simpNum}/${simpDen}`;

  return {
    layoutCategory: 'mathematics',
    primary: {
      label: 'Simplified Fraction',
      value: simpDen === 1 ? String(simpNum) : `${simpNum}/${simpDen}`,
      subtitle: `Decimal: ${formatMathNumber(decimal)} · Mixed: ${mixed}`,
    },
    secondaryMetrics: [
      { label: 'Mixed Number', value: mixed },
      { label: 'Decimal Value', value: formatMathNumber(decimal) },
      { label: 'Percentage', value: `${formatMathNumber(decimal * 100)}%` },
      { label: 'Unreduced Fraction', value: `${rawNum}/${rawDen}` },
    ],
    formula,
    substitutedFormula: substituted,
    steps,
    intermediateValues: [
      { label: 'Greatest Common Divisor', value: String(divisor) },
      { label: 'Reciprocal of Result', value: simpNum === 0 ? 'Undefined' : `${simpDen}/${simpNum}` },
    ],
    interpretation: `The exact rational result is ${simpDen === 1 ? simpNum : `${simpNum}/${simpDen}`} (mixed form ${mixed}), equal to ${formatMathNumber(decimal)} in decimal.`,
    roundingNote: 'Fraction arithmetic is performed in exact integer arithmetic; only the decimal equivalent uses floating-point representation.',
    assumptions: ['Inputs are integer numerators and non-zero integer denominators.'],
    limitations: ['Very large denominators whose LCM exceeds Number.MAX_SAFE_INTEGER may lose integer precision.'],
  };
}
