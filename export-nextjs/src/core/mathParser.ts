export type AngleMode = 'deg' | 'rad';

export interface MathEvalOptions {
  angleMode?: AngleMode;
  precision?: number;
}

export interface MathEvalStep {
  description: string;
  value: string;
}

export interface MathEvalResult {
  ok: true;
  value: number;
  formatted: string;
  normalizedExpression: string;
  tokens: string[];
  steps: MathEvalStep[];
}

export interface MathEvalError {
  ok: false;
  error: string;
  position?: number;
}

export type MathParseOutcome = MathEvalResult | MathEvalError;

type TokenType =
  | 'number'
  | 'ident'
  | 'operator'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'percent'
  | 'factorial';

interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
};

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'abs',
  'ln',
  'log',
  'log2',
  'exp',
  'floor',
  'ceil',
  'round',
  'fact',
]);

export function cleanFloat(num: number, precision = 12): number {
  if (!Number.isFinite(num)) return num;
  if (Math.abs(num) < 1e-14) return 0;
  const fixed = Number(num.toPrecision(precision));
  return Object.is(fixed, -0) ? 0 : fixed;
}

export function formatMathNumber(num: number): string {
  if (Number.isNaN(num)) return 'NaN';
  if (!Number.isFinite(num)) return num > 0 ? 'Infinity' : '-Infinity';
  const cleaned = cleanFloat(num, 12);
  if (Math.abs(cleaned) >= 1e12 || (Math.abs(cleaned) > 0 && Math.abs(cleaned) < 1e-8)) {
    return cleaned.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(cleaned);
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new Error('Factorial is only defined for non-negative integers.');
  }
  if (n > 170) {
    throw new Error('Factorial overflow: input must be <= 170.');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

function preprocessExpression(raw: string): string {
  return raw
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/π/g, 'pi')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')');
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number literal (including scientific notation like 1e-5 or 2.5e3)
    if (/[0-9.]/.test(ch)) {
      const start = i;
      let hasDot = ch === '.';
      i++;
      while (i < input.length && (/[0-9]/.test(input[i]) || (!hasDot && input[i] === '.'))) {
        if (input[i] === '.') hasDot = true;
        i++;
      }
      // Scientific notation e/E followed by optional +/- and digits
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const next = input[i + 1];
        const next2 = input[i + 2];
        if (/[0-9]/.test(next || '') || ((next === '+' || next === '-') && /[0-9]/.test(next2 || ''))) {
          i++;
          if (input[i] === '+' || input[i] === '-') i++;
          while (i < input.length && /[0-9]/.test(input[i])) i++;
        }
      }
      const numStr = input.slice(start, i);
      if (numStr === '.' || Number.isNaN(Number(numStr))) {
        throw new Error(`Invalid number "${numStr}" at position ${start + 1}.`);
      }
      tokens.push({ type: 'number', value: numStr, pos: start });
      continue;
    }

    // Identifier (function or constant or mod)
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      i++;
      while (i < input.length && /[a-zA-Z0-9_]/.test(input[i])) {
        i++;
      }
      const ident = input.slice(start, i).toLowerCase();
      if (ident === 'mod') {
        tokens.push({ type: 'operator', value: 'mod', pos: start });
      } else {
        tokens.push({ type: 'ident', value: ident, pos: start });
      }
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(', pos: i });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')', pos: i });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',', pos: i });
      i++;
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'percent', value: '%', pos: i });
      i++;
      continue;
    }

    if (ch === '!') {
      tokens.push({ type: 'factorial', value: '!', pos: i });
      i++;
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'operator', value: ch, pos: i });
      i++;
      continue;
    }

    throw new Error(`Unexpected character "${ch}" at position ${i + 1}.`);
  }

  return insertImplicitMultiplication(tokens);
}

function insertImplicitMultiplication(rawTokens: Token[]): Token[] {
  const result: Token[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const curr = rawTokens[i];
    const prev = result[result.length - 1];

    if (prev) {
      const prevEndsOperand =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        prev.type === 'percent' ||
        prev.type === 'factorial' ||
        (prev.type === 'ident' && prev.value in CONSTANTS);

      const currStartsOperand =
        curr.type === 'lparen' ||
        curr.type === 'number' ||
        curr.type === 'ident';

      if (prevEndsOperand && currStartsOperand) {
        result.push({ type: 'operator', value: '*', pos: curr.pos });
      }
    }

    result.push(curr);
  }
  return result;
}

class RecursiveParser {
  private tokens: Token[];
  private pos = 0;
  private angleMode: AngleMode;
  public steps: MathEvalStep[] = [];

  constructor(tokens: Token[], angleMode: AngleMode) {
    this.tokens = tokens;
    this.angleMode = angleMode;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    this.pos++;
    return tok;
  }

  public parse(): number {
    if (this.tokens.length === 0) {
      throw new Error('Expression cannot be empty.');
    }
    const val = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      const stray = this.tokens[this.pos];
      throw new Error(`Unexpected token "${stray.value}" at position ${stray.pos + 1}.`);
    }
    return val;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (this.peek()?.type === 'operator' && (this.peek()?.value === '+' || this.peek()?.value === '-')) {
      const op = this.consume().value;
      // Support calculator-style percentage addition/subtraction: e.g. 200 + 10% = 220
      const rightStart = this.pos;
      const right = this.parseMulDiv();
      const wasBarePercent =
        this.tokens[rightStart]?.type === 'number' &&
        this.tokens[rightStart + 1]?.type === 'percent' &&
        this.pos === rightStart + 2;

      const adjustedRight = wasBarePercent ? left * right : right;
      const nextVal = op === '+' ? left + adjustedRight : left - adjustedRight;
      this.steps.push({
        description: wasBarePercent
          ? `${formatMathNumber(left)} ${op} (${formatMathNumber(right * 100)}% of ${formatMathNumber(left)})`
          : `${formatMathNumber(left)} ${op} ${formatMathNumber(adjustedRight)}`,
        value: formatMathNumber(nextVal),
      });
      left = nextVal;
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (
      this.peek()?.type === 'operator' &&
      (this.peek()?.value === '*' || this.peek()?.value === '/' || this.peek()?.value === 'mod')
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      if (op === '/') {
        if (right === 0) {
          throw new Error('Division by zero is undefined.');
        }
        const nextVal = left / right;
        this.steps.push({
          description: `${formatMathNumber(left)} / ${formatMathNumber(right)}`,
          value: formatMathNumber(nextVal),
        });
        left = nextVal;
      } else if (op === 'mod') {
        if (right === 0) {
          throw new Error('Modulo by zero is undefined.');
        }
        const nextVal = left % right;
        this.steps.push({
          description: `${formatMathNumber(left)} mod ${formatMathNumber(right)}`,
          value: formatMathNumber(nextVal),
        });
        left = nextVal;
      } else {
        const nextVal = left * right;
        this.steps.push({
          description: `${formatMathNumber(left)} × ${formatMathNumber(right)}`,
          value: formatMathNumber(nextVal),
        });
        left = nextVal;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const tok = this.peek();
    if (tok?.type === 'operator' && (tok.value === '+' || tok.value === '-')) {
      this.consume();
      const val = this.parseUnary();
      return tok.value === '-' ? -val : val;
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    if (this.peek()?.type === 'operator' && this.peek()?.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      const res = Math.pow(base, exp);
      if (Number.isNaN(res)) {
        throw new Error('Result is not a real number.');
      }
      this.steps.push({
        description: `${formatMathNumber(base)} ^ ${formatMathNumber(exp)}`,
        value: formatMathNumber(res),
      });
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (this.peek()?.type === 'percent' || this.peek()?.type === 'factorial') {
      const tok = this.consume();
      if (tok.type === 'percent') {
        val = val / 100;
      } else {
        const nextVal = factorial(val);
        this.steps.push({
          description: `${formatMathNumber(val)}!`,
          value: formatMathNumber(nextVal),
        });
        val = nextVal;
      }
    }
    return val;
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new Error('Unexpected end of expression.');
    }

    if (tok.type === 'number') {
      this.consume();
      return Number(tok.value);
    }

    if (tok.type === 'lparen') {
      this.consume();
      const val = this.parseAddSub();
      const closing = this.peek();
      if (closing?.type !== 'rparen') {
        throw new Error('Missing closing parenthesis ")".');
      }
      this.consume();
      return val;
    }

    if (tok.type === 'ident') {
      this.consume();
      const name = tok.value;

      if (name in CONSTANTS && this.peek()?.type !== 'lparen') {
        return CONSTANTS[name];
      }

      if (FUNCTIONS.has(name)) {
        const next = this.peek();
        if (next?.type !== 'lparen') {
          throw new Error(`Expected "(" after function "${name}".`);
        }
        this.consume();
        const arg = this.parseAddSub();
        const closing = this.peek();
        if (closing?.type !== 'rparen') {
          throw new Error(`Missing ")" after argument to "${name}".`);
        }
        this.consume();
        const res = this.evalFunction(name, arg);
        this.steps.push({
          description: `${name}(${formatMathNumber(arg)})`,
          value: formatMathNumber(res),
        });
        return res;
      }

      throw new Error(`Unknown identifier "${name}".`);
    }

    throw new Error(`Unexpected token "${tok.value}" at position ${tok.pos + 1}.`);
  }

  private toRadians(x: number): number {
    return this.angleMode === 'deg' ? (x * Math.PI) / 180 : x;
  }

  private fromRadians(rad: number): number {
    return this.angleMode === 'deg' ? (rad * 180) / Math.PI : rad;
  }

  private evalFunction(name: string, x: number): number {
    switch (name) {
      case 'sin':
        return cleanFloat(Math.sin(this.toRadians(x)));
      case 'cos':
        return cleanFloat(Math.cos(this.toRadians(x)));
      case 'tan': {
        const rad = this.toRadians(x);
        if (Math.abs(Math.cos(rad)) < 1e-14) {
          throw new Error('Tangent is undefined at odd multiples of 90 degrees.');
        }
        return cleanFloat(Math.tan(rad));
      }
      case 'asin':
        if (x < -1 || x > 1) throw new Error('asin(x) requires -1 <= x <= 1.');
        return cleanFloat(this.fromRadians(Math.asin(x)));
      case 'acos':
        if (x < -1 || x > 1) throw new Error('acos(x) requires -1 <= x <= 1.');
        return cleanFloat(this.fromRadians(Math.acos(x)));
      case 'atan':
        return cleanFloat(this.fromRadians(Math.atan(x)));
      case 'sinh':
        return cleanFloat(Math.sinh(x));
      case 'cosh':
        return cleanFloat(Math.cosh(x));
      case 'tanh':
        return cleanFloat(Math.tanh(x));
      case 'sqrt':
        if (x < 0) throw new Error('Square root of a negative number is not real.');
        return cleanFloat(Math.sqrt(x));
      case 'cbrt':
        return cleanFloat(Math.cbrt(x));
      case 'abs':
        return Math.abs(x);
      case 'ln':
        if (x <= 0) throw new Error('Natural logarithm requires x > 0.');
        return cleanFloat(Math.log(x));
      case 'log':
        if (x <= 0) throw new Error('Logarithm (base 10) requires x > 0.');
        return cleanFloat(Math.log10(x));
      case 'log2':
        if (x <= 0) throw new Error('Logarithm (base 2) requires x > 0.');
        return cleanFloat(Math.log2(x));
      case 'exp':
        return cleanFloat(Math.exp(x));
      case 'floor':
        return Math.floor(x);
      case 'ceil':
        return Math.ceil(x);
      case 'round':
        return Math.round(x);
      case 'fact':
        return factorial(x);
      default:
        throw new Error(`Unsupported function "${name}".`);
    }
  }
}

export function evaluateExpression(rawExpression: string, options: MathEvalOptions = {}): MathParseOutcome {
  const angleMode: AngleMode = options.angleMode ?? 'deg';
  const precision = options.precision ?? 12;

  if (typeof rawExpression !== 'string' || rawExpression.trim().length === 0) {
    return { ok: false, error: 'Please enter a mathematical expression.' };
  }

  try {
    const normalized = preprocessExpression(rawExpression);
    const tokens = tokenize(normalized);
    const parser = new RecursiveParser(tokens, angleMode);
    const rawValue = parser.parse();

    if (!Number.isFinite(rawValue)) {
      return { ok: false, error: 'Calculation overflowed or produced a non-finite result.' };
    }

    const value = cleanFloat(rawValue, precision);
    return {
      ok: true,
      value,
      formatted: formatMathNumber(value),
      normalizedExpression: normalized,
      tokens: tokens.map((t) => t.value),
      steps: parser.steps,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid mathematical expression.',
    };
  }
}
