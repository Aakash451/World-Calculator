export function solveLinearInterpolation(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x: number
): { y: number; slope: number; intercept: number; isExtrapolation: boolean } {
  const dx = x2 - x1;
  const slope = (y2 - y1) / dx;
  const y = y1 + (x - x1) * slope;
  const intercept = y1 - slope * x1;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  return { y, slope, intercept, isExtrapolation: x < minX || x > maxX };
}

export function solveCramer2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number
): { status: 'unique' | 'parallel' | 'coincident'; det: number; detX: number; detY: number; x?: number; y?: number } {
  const det = a1 * b2 - a2 * b1;
  const detX = c1 * b2 - c2 * b1;
  const detY = a1 * c2 - a2 * c1;
  if (Math.abs(det) < 1e-12) {
    if (Math.abs(detX) < 1e-12 && Math.abs(detY) < 1e-12) {
      return { status: 'coincident', det: 0, detX: 0, detY: 0 };
    }
    return { status: 'parallel', det: 0, detX, detY };
  }
  return { status: 'unique', det, detX, detY, x: detX / det, y: detY / det };
}

export function solveMatrix3x3(m: number[][]): {
  determinant: number;
  trace: number;
  invertible: boolean;
  inverse?: number[][];
} {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const c11 = e * i - f * h;
  const c12 = -(d * i - f * g);
  const c13 = d * h - e * g;
  const determinant = a * c11 + b * c12 + c * c13;
  const trace = a + e + i;
  if (Math.abs(determinant) < 1e-12) {
    return { determinant: 0, trace, invertible: false };
  }
  const c21 = -(b * i - c * h);
  const c22 = a * i - c * g;
  const c23 = -(a * h - b * g);
  const c31 = b * f - c * e;
  const c32 = -(a * f - c * d);
  const c33 = a * e - b * d;
  const inv = [
    [c11 / determinant, c21 / determinant, c31 / determinant],
    [c12 / determinant, c22 / determinant, c32 / determinant],
    [c13 / determinant, c23 / determinant, c33 / determinant],
  ];
  return { determinant, trace, invertible: true, inverse: inv };
}

export function computeWaccCostOfCapital(
  equityVal: number,
  debtVal: number,
  costOfEquityPct: number,
  costOfDebtPct: number,
  taxRatePct: number
): { totalCapital: number; equityWeightPct: number; debtWeightPct: number; afterTaxDebtPct: number; waccPct: number } {
  const totalCapital = equityVal + debtVal;
  const eqW = equityVal / totalCapital;
  const debtW = debtVal / totalCapital;
  const afterTaxDebtPct = costOfDebtPct * (1 - taxRatePct / 100);
  const waccPct = eqW * costOfEquityPct + debtW * afterTaxDebtPct;
  return {
    totalCapital,
    equityWeightPct: eqW * 100,
    debtWeightPct: debtW * 100,
    afterTaxDebtPct,
    waccPct,
  };
}

export function computeSweatRateHydration(
  preWeightKg: number,
  postWeightKg: number,
  fluidDrunkMl: number,
  durationMinutes: number
): { totalSweatLossMl: number; sweatRateLPerHr: number; rehydrationTargetMl: number; bodyMassLossPct: number } {
  const massDeltaGrams = (preWeightKg - postWeightKg) * 1000;
  const totalSweatLossMl = Math.max(0, massDeltaGrams + fluidDrunkMl);
  const sweatRateLPerHr = totalSweatLossMl / 1000 / (durationMinutes / 60);
  const rehydrationTargetMl = Math.max(0, massDeltaGrams) * 1.5;
  const bodyMassLossPct = ((preWeightKg - postWeightKg) / preWeightKg) * 100;
  return { totalSweatLossMl, sweatRateLPerHr, rehydrationTargetMl, bodyMassLossPct };
}

export function countAndRoundSigFigs(
  rawInput: string,
  targetSigFigs: number
): { valid: boolean; sigFigCount: number; roundedDecimal: string; scientific: string; decimalPlaces: number; error?: string } {
  const trimmed = rawInput.trim().replace(/,/g, '');
  if (!trimmed || !/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(trimmed)) {
    return { valid: false, sigFigCount: 0, roundedDecimal: '0', scientific: '0', decimalPlaces: 0, error: 'Enter a valid numeric or scientific value (e.g., 0.004520 or 1.23e4).' };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return { valid: false, sigFigCount: 0, roundedDecimal: '0', scientific: '0', decimalPlaces: 0, error: 'Number is out of finite floating-point range.' };
  }
  const mantissaRaw = trimmed.split(/[eE]/)[0].replace(/^[+-]/, '');
  const hasDecimal = mantissaRaw.includes('.');
  const digitsOnly = mantissaRaw.replace('.', '');
  let sigCount = 0;
  if (/^0+$/.test(digitsOnly)) {
    sigCount = 1;
  } else {
    const firstNonZero = digitsOnly.search(/[1-9]/);
    if (hasDecimal) {
      sigCount = digitsOnly.slice(firstNonZero).length;
    } else {
      sigCount = digitsOnly.slice(firstNonZero).replace(/0+$/, '').length;
    }
  }
  const decParts = mantissaRaw.split('.');
  const decimalPlaces = decParts.length > 1 ? decParts[1].length : 0;
  const clamped = Math.max(1, Math.min(12, Math.floor(targetSigFigs)));
  const roundedDecimal = num === 0 ? '0' : Number(num.toPrecision(clamped)).toString();
  const scientific = num.toExponential(Math.max(0, clamped - 1));
  return { valid: true, sigFigCount: sigCount, roundedDecimal, scientific, decimalPlaces };
}

export function computeConfidenceIntervalMean(
  mean: number,
  sd: number,
  n: number,
  confidenceLevel: '90' | '95' | '99'
): { zCritical: number; standardError: number; marginOfError: number; lower: number; upper: number } {
  const zMap: Record<'90' | '95' | '99', number> = {
    '90': 1.6448536,
    '95': 1.959964,
    '99': 2.5758293,
  };
  const zCritical = zMap[confidenceLevel] ?? 1.959964;
  const standardError = sd / Math.sqrt(n);
  const marginOfError = zCritical * standardError;
  return {
    zCritical,
    standardError,
    marginOfError,
    lower: mean - marginOfError,
    upper: mean + marginOfError,
  };
}

export function computeCohensD(
  mean1: number,
  sd1: number,
  n1: number,
  mean2: number,
  sd2: number,
  n2: number
): { pooledSd: number; cohensD: number; hedgesG: number; magnitude: string } {
  const df = n1 + n2 - 2;
  const pooledSd = Math.sqrt(((n1 - 1) * sd1 * sd1 + (n2 - 1) * sd2 * sd2) / df);
  const cohensD = pooledSd === 0 ? 0 : (mean1 - mean2) / pooledSd;
  const correction = 1 - 3 / (4 * df - 1);
  const hedgesG = cohensD * correction;
  const absD = Math.abs(cohensD);
  const magnitude =
    absD < 0.2 ? 'Negligible (< 0.2)' : absD < 0.5 ? 'Small (0.2 – 0.49)' : absD < 0.8 ? 'Medium (0.5 – 0.79)' : 'Large (>= 0.8)';
  return { pooledSd, cohensD, hedgesG, magnitude };
}

export function parseCashflowList(raw: string): { valid: boolean; cashflows: number[]; error?: string } {
  const parts = String(raw || '')
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length < 2) {
    return { valid: false, cashflows: [], error: 'Enter at least 2 comma-separated cash flows (e.g., -10000, 3500, 4200, 5000).' };
  }
  const nums: number[] = [];
  for (const p of parts) {
    const val = Number(p);
    if (!Number.isFinite(val)) {
      return { valid: false, cashflows: [], error: `Invalid numeric cash flow token "${p}".` };
    }
    nums.push(val);
  }
  const hasPos = nums.some((n) => n > 0);
  const hasNeg = nums.some((n) => n < 0);
  if (!hasPos || !hasNeg) {
    return { valid: false, cashflows: [], error: 'Cash flows must include at least one negative outflow and one positive inflow.' };
  }
  return { valid: true, cashflows: nums };
}

export function solveIrrCashflows(cashflows: number[]): { irrPct: number; npvAtIrr: number; totalInflow: number; totalOutflow: number; netProfit: number; converged: boolean } {
  const npvAt = (r: number) => cashflows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0);
  const totalInflow = cashflows.filter((c) => c > 0).reduce((a, b) => a + b, 0);
  const totalOutflow = cashflows.filter((c) => c < 0).reduce((a, b) => a + Math.abs(b), 0);
  const netProfit = totalInflow - totalOutflow;

  // Scan bracket from -0.95 to 10.0
  let lo = -0.95;
  let hi = 10.0;
  let fLo = npvAt(lo);
  let fHi = npvAt(hi);
  if (fLo * fHi > 0) {
    // Narrow scan across grid
    let prevR = -0.95;
    let prevF = npvAt(prevR);
    let found = false;
    for (let step = -0.9; step <= 10.0; step += 0.05) {
      const f = npvAt(step);
      if (prevF * f <= 0) {
        lo = prevR;
        hi = step;
        fLo = prevF;
        fHi = f;
        found = true;
        break;
      }
      prevR = step;
      prevF = f;
    }
    if (!found) {
      return { irrPct: 0, npvAtIrr: npvAt(0), totalInflow, totalOutflow, netProfit, converged: false };
    }
  }

  let mid = (lo + hi) / 2;
  for (let iter = 0; iter < 100; iter++) {
    mid = (lo + hi) / 2;
    const fMid = npvAt(mid);
    if (Math.abs(fMid) < 1e-8 || Math.abs(hi - lo) < 1e-10) break;
    if (fLo * fMid <= 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  return {
    irrPct: mid * 100,
    npvAtIrr: npvAt(mid),
    totalInflow,
    totalOutflow,
    netProfit,
    converged: Number.isFinite(mid),
  };
}

export function computeDebtPayoffComparison(
  balance: number,
  aprPct: number,
  monthlyPayment: number,
  extraMonthly: number
): {
  valid: boolean;
  baseMonths: number;
  accelMonths: number;
  baseInterest: number;
  accelInterest: number;
  interestSaved: number;
  monthsSaved: number;
  error?: string;
} {
  const r = aprPct / 100 / 12;
  const minRequired = balance * r;
  if (monthlyPayment <= minRequired) {
    return {
      valid: false,
      baseMonths: 0,
      accelMonths: 0,
      baseInterest: 0,
      accelInterest: 0,
      interestSaved: 0,
      monthsSaved: 0,
      error: `Monthly payment must exceed monthly interest (${(minRequired + 0.01).toFixed(2)}) so debt amortizes.`,
    };
  }
  const sim = (pay: number) => {
    let b = balance;
    let months = 0;
    let interest = 0;
    while (b > 0.005 && months < 1200) {
      const mInt = b * r;
      interest += mInt;
      const principal = Math.min(b, pay - mInt);
      b -= principal;
      months++;
    }
    return { months, interest };
  };
  const base = sim(monthlyPayment);
  const accel = sim(monthlyPayment + extraMonthly);
  return {
    valid: true,
    baseMonths: base.months,
    accelMonths: accel.months,
    baseInterest: base.interest,
    accelInterest: accel.interest,
    interestSaved: Math.max(0, base.interest - accel.interest),
    monthsSaved: Math.max(0, base.months - accel.months),
  };
}

export function computeLeaseVsBuy(
  assetPrice: number,
  downPayment: number,
  loanAprPct: number,
  months: number,
  estimatedEndValue: number,
  leaseMonthly: number,
  leaseDueAtSigning: number
): {
  buyMonthlyLoan: number;
  buyNetCost: number;
  leaseTotalCost: number;
  savingsAmount: number;
  recommendation: 'Buy' | 'Lease' | 'Even';
} {
  const loanPrincipal = Math.max(0, assetPrice - downPayment);
  const r = loanAprPct / 100 / 12;
  const buyMonthlyLoan =
    loanPrincipal === 0
      ? 0
      : r === 0
      ? loanPrincipal / months
      : (loanPrincipal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
  const totalBuyPayments = downPayment + buyMonthlyLoan * months;
  const buyNetCost = totalBuyPayments - estimatedEndValue;
  const leaseTotalCost = leaseDueAtSigning + leaseMonthly * months;
  const diff = leaseTotalCost - buyNetCost;
  return {
    buyMonthlyLoan,
    buyNetCost,
    leaseTotalCost,
    savingsAmount: Math.abs(diff),
    recommendation: Math.abs(diff) < 1 ? 'Even' : diff > 0 ? 'Buy' : 'Lease',
  };
}

export function computeFisherRealInterestRate(
  nominalRatePct: number,
  inflationRatePct: number
): { exactRealPct: number; approxRealPct: number; purchasingPowerDelta: number } {
  const i = nominalRatePct / 100;
  const p = inflationRatePct / 100;
  const exactRealPct = ((1 + i) / (1 + p) - 1) * 100;
  const approxRealPct = nominalRatePct - inflationRatePct;
  const purchasingPowerDelta = exactRealPct - approxRealPct;
  return { exactRealPct, approxRealPct, purchasingPowerDelta };
}

export function formatUtcHourLabel(hourFloat: number): string {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.round((wrapped - h) * 60) % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeWorldMeetingOverlap(
  offsetA: number,
  offsetB: number,
  offsetC: number
): { overlapHours: number; utcWindows: string[]; participantSlots: string } {
  const offsets = [offsetA, offsetB, offsetC];
  const validUtcHours: number[] = [];
  for (let u = 0; u < 24; u += 0.5) {
    const allWork = offsets.every((off) => {
      const local = ((u + off) % 24 + 24) % 24;
      return local >= 9 && local < 18;
    });
    if (allWork) validUtcHours.push(u);
  }
  const windows: string[] = [];
  if (validUtcHours.length > 0) {
    let start = validUtcHours[0];
    let prev = validUtcHours[0];
    for (let i = 1; i < validUtcHours.length; i++) {
      if (Math.abs(validUtcHours[i] - prev - 0.5) > 0.01) {
        windows.push(`${formatUtcHourLabel(start)}–${formatUtcHourLabel(prev + 0.5)} UTC`);
        start = validUtcHours[i];
      }
      prev = validUtcHours[i];
    }
    windows.push(`${formatUtcHourLabel(start)}–${formatUtcHourLabel(prev + 0.5)} UTC`);
  }
  const overlapHours = validUtcHours.length * 0.5;
  const sampleUtc = validUtcHours.length > 0 ? validUtcHours[0] : 12;
  const participantSlots = offsets
    .map((off, idx) => `Team ${String.fromCharCode(65 + idx)} (UTC${off >= 0 ? `+${off}` : off}): ${formatUtcHourLabel(sampleUtc + off)}`)
    .join(' | ');
  return { overlapHours, utcWindows: windows, participantSlots };
}

export function gregorianToJulianDay(isoDate: string): { valid: boolean; jd: number; mjd: number; weekday: string; dayOfYear: number; error?: string } {
  const m = String(isoDate || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { valid: false, jd: 0, mjd: 0, weekday: '', dayOfYear: 0, error: 'Use YYYY-MM-DD date format.' };
  let year = Number(m[1]);
  let month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() + 1 !== month || dt.getUTCDate() !== day) {
    return { valid: false, jd: 0, mjd: 0, weekday: '', dayOfYear: 0, error: 'Calendar date does not exist.' };
  }
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const weekday = weekdays[dt.getUTCDay()];
  const startOfYear = Date.UTC(year, 0, 1);
  const dayOfYear = Math.floor((dt.getTime() - startOfYear) / 86400000) + 1;

  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const a = Math.floor(year / 100);
  const b = 2 - a + Math.floor(a / 4);
  const jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + b - 1524.5;
  const mjd = jd - 2400000.5;
  return { valid: true, jd, mjd, weekday, dayOfYear };
}

export function computeBloodPressureMap(
  systolic: number,
  diastolic: number
): { mapMmHg: number; pulsePressure: number; category: string } {
  const mapMmHg = diastolic + (systolic - diastolic) / 3;
  const pulsePressure = systolic - diastolic;
  let category = 'Normal (<120 / <80)';
  if (systolic >= 180 || diastolic >= 120) category = 'Hypertensive Crisis (>=180 or >=120)';
  else if (systolic >= 140 || diastolic >= 90) category = 'Hypertension Stage 2';
  else if (systolic >= 130 || diastolic >= 80) category = 'Hypertension Stage 1';
  else if (systolic >= 120 && diastolic < 80) category = 'Elevated';
  return { mapMmHg, pulsePressure, category };
}

export function formatPaceMinPerUnit(secondsPerUnit: number): string {
  if (!Number.isFinite(secondsPerUnit) || secondsPerUnit <= 0) return '0:00';
  const totalSec = Math.round(secondsPerUnit);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, '0')}`;
}

export function computeMarathonPacePlan(
  distanceKm: number,
  totalMinutes: number
): {
  pacePerKm: string;
  pacePerMile: string;
  speedKmh: number;
  split5kMin: number;
  split10kMin: number;
  halfSplitMin: number;
} {
  const totalSec = totalMinutes * 60;
  const secPerKm = totalSec / distanceKm;
  const secPerMile = secPerKm * 1.609344;
  const speedKmh = distanceKm / (totalMinutes / 60);
  return {
    pacePerKm: formatPaceMinPerUnit(secPerKm),
    pacePerMile: formatPaceMinPerUnit(secPerMile),
    speedKmh,
    split5kMin: (secPerKm * 5) / 60,
    split10kMin: (secPerKm * 10) / 60,
    halfSplitMin: (secPerKm * 21.0975) / 60,
  };
}

export function computeHendersonHasselbalch(
  pka: number,
  acidConcM: number,
  baseConcM: number
): { ph: number; poh: number; ratio: number; acidFractionPct: number } {
  const ratio = baseConcM / acidConcM;
  const ph = pka + Math.log10(ratio);
  const poh = 14 - ph;
  const acidFractionPct = (1 / (1 + ratio)) * 100;
  return { ph, poh, ratio, acidFractionPct };
}

export function computeChemicalPercentYield(
  theoreticalGrams: number,
  actualGrams: number
): { percentYield: number; lossGrams: number; classification: string } {
  const percentYield = (actualGrams / theoreticalGrams) * 100;
  const lossGrams = theoreticalGrams - actualGrams;
  const classification =
    percentYield > 100
      ? 'Above 100% (check wet/impure product)'
      : percentYield >= 90
      ? 'Excellent Yield (>=90%)'
      : percentYield >= 70
      ? 'Good Yield (70%–89%)'
      : 'Low Yield (<70%)';
  return { percentYield, lossGrams, classification };
}

export function computeArrheniusRateRatio(
  eaKjPerMol: number,
  temp1Celsius: number,
  temp2Celsius: number
): { t1Kelvin: number; t2Kelvin: number; rateRatioK2OverK1: number; lnRatio: number } {
  const R = 8.314462618; // J/(mol*K)
  const t1Kelvin = temp1Celsius + 273.15;
  const t2Kelvin = temp2Celsius + 273.15;
  const eaJ = eaKjPerMol * 1000;
  const lnRatio = (eaJ / R) * (1 / t1Kelvin - 1 / t2Kelvin);
  const rateRatioK2OverK1 = Math.exp(lnRatio);
  return { t1Kelvin, t2Kelvin, rateRatioK2OverK1, lnRatio };
}

export function computeTransformerTurnsRatio(
  primaryVoltage: number,
  primaryTurns: number,
  secondaryTurns: number,
  secondaryCurrent: number
): { turnsRatio: number; secondaryVoltage: number; primaryCurrent: number; apparentPowerVA: number; mode: string } {
  const turnsRatio = primaryTurns / secondaryTurns;
  const secondaryVoltage = primaryVoltage / turnsRatio;
  const primaryCurrent = secondaryCurrent / turnsRatio;
  const apparentPowerVA = secondaryVoltage * secondaryCurrent;
  const mode = secondaryTurns > primaryTurns ? 'Step-Up' : secondaryTurns < primaryTurns ? 'Step-Down' : 'Isolation (1:1)';
  return { turnsRatio, secondaryVoltage, primaryCurrent, apparentPowerVA, mode };
}

export function computeThreePhasePower(
  lineVoltageV: number,
  lineCurrentA: number,
  powerFactor: number
): { apparentPowerKva: number; realPowerKw: number; reactivePowerKvar: number; phaseAngleDeg: number } {
  const sqrt3 = Math.sqrt(3);
  const apparentVA = sqrt3 * lineVoltageV * lineCurrentA;
  const realW = apparentVA * powerFactor;
  const clampedPf = Math.max(-1, Math.min(1, powerFactor));
  const sinPhi = Math.sqrt(Math.max(0, 1 - clampedPf * clampedPf));
  const reactiveVAR = apparentVA * sinPhi;
  const phaseAngleDeg = (Math.acos(clampedPf) * 180) / Math.PI;
  return {
    apparentPowerKva: apparentVA / 1000,
    realPowerKw: realW / 1000,
    reactivePowerKvar: reactiveVAR / 1000,
    phaseAngleDeg,
  };
}

// ============================================================================
// Pure Browser Utility Engines (Barcodes, ZIP Inspector, TOML/CSV/Markdown)
// ============================================================================

const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

export function computeEan13CheckDigit(twelveDigits: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const d = Number(twelveDigits[i]);
    sum += i % 2 === 0 ? d : d * 3;
  }
  return (10 - (sum % 10)) % 10;
}

export function encodeEan13Svg(
  rawDigits: string,
  height = 90
): { valid: boolean; ean13?: string; checkDigit?: number; bits?: string; svg?: string; error?: string } {
  const digits = String(rawDigits || '').replace(/\s+/g, '');
  if (!/^\d{12,13}$/.test(digits)) {
    return { valid: false, error: 'Enter 12 or 13 digits for EAN-13 (12 digits will auto-compute the check digit).' };
  }
  const body12 = digits.slice(0, 12);
  const checkDigit = computeEan13CheckDigit(body12);
  if (digits.length === 13 && Number(digits[12]) !== checkDigit) {
    return { valid: false, error: `Invalid EAN-13 check digit: expected ${checkDigit}, got ${digits[12]}.` };
  }
  const ean13 = body12 + String(checkDigit);
  const parity = EAN_PARITY[Number(ean13[0])];
  let bits = '101';
  for (let i = 1; i <= 6; i++) {
    const d = Number(ean13[i]);
    bits += parity[i - 1] === 'L' ? EAN_L[d] : EAN_G[d];
  }
  bits += '01010';
  for (let i = 7; i <= 12; i++) {
    bits += EAN_R[Number(ean13[i])];
  }
  bits += '101';

  const moduleW = 2;
  const quiet = 16;
  const totalW = bits.length * moduleW + quiet * 2;
  const totalH = height + 26;
  let rects = '';
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      const isGuard = i < 3 || (i >= 45 && i < 50) || i >= 92;
      const barH = isGuard ? height + 6 : height;
      rects += `<rect x="${quiet + i * moduleW}" y="8" width="${moduleW}" height="${barH}" fill="#0f172a"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}"><rect width="100%" height="100%" fill="#ffffff"/>${rects}<text x="${totalW / 2}" y="${totalH - 6}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#0f172a">${ean13}</text></svg>`;
  return { valid: true, ean13, checkDigit, bits, svg };
}

// Verified Code 128 Set B bit patterns (values 0..106)
const CODE128_PATTERNS: string[] = [
  '11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100','10001100100','11001001000',
  '11001000100','11000100100','10110011100','10011011100','10011001110','10111001100','10011101100','10011100110','11001110010','11001011100',
  '11001001110','11011100100','11001110100','11101101110','11101001100','11100101100','11100100110','11101100100','11100110100','11100110010',
  '11011011000','11011000110','11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000',
  '11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110','11101110110','11010001110',
  '11000101110','11011101000','11011100010','11011101110','11101011000','11101000110','11100010110','11101101000','11101100010','11100011010',
  '11101111010','11001000010','11110001010','10100110000','10100001100','10010110000','10010000110','10000101100','10000100110','10110010000',
  '10110000100','10011010000','10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010',
  '10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100','11110010010','11011011110',
  '11011110110','11110110110','10101111000','10100011110','10001011110','10111101000','10111100010','11110101000','11110100010','10111011110',
  '10111101110','11101011110','11110101110','11010000100','11010010000','11010011100','1100011101011',
];

function escapeXmlText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function encodeCode128BSvg(
  rawText: string,
  height = 88
): { valid: boolean; checksum?: number; bits?: string; svg?: string; error?: string } {
  const text = String(rawText ?? '');
  if (!text) return { valid: false, error: 'Enter text (ASCII 32–126) to encode in Code 128.' };
  const codes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 32 || code > 126) {
      return { valid: false, error: `Unsupported character "${text[i]}" for Code 128 Set B (printable ASCII 32–126 only).` };
    }
    codes.push(code - 32);
  }
  const START_B = 104;
  const STOP = 106;
  let checksum = START_B;
  codes.forEach((val, idx) => {
    checksum += val * (idx + 1);
  });
  checksum = checksum % 103;
  const sequence = [START_B, ...codes, checksum, STOP];
  const bits = sequence.map((idx) => CODE128_PATTERNS[idx]).join('');
  const modW = 2;
  const quiet = 16;
  const totalW = bits.length * modW + quiet * 2;
  const totalH = height + 28;
  let rects = '';
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      rects += `<rect x="${quiet + i * modW}" y="8" width="${modW}" height="${height}" fill="#0f172a"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}"><rect width="100%" height="100%" fill="#ffffff"/>${rects}<text x="${totalW / 2}" y="${totalH - 6}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#0f172a">${escapeXmlText(text)}</text></svg>`;
  return { valid: true, checksum, bits, svg };
}

function escapeWifiField(s: string): string {
  return s.replace(/([\\;,:"])/g, '\\$1');
}

export function buildWifiQrPayload(input: {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}): { valid: boolean; payload: string; error?: string } {
  const ssid = input.ssid.trim();
  if (!ssid) return { valid: false, payload: '', error: 'Wi-Fi SSID cannot be empty.' };
  const enc = input.encryption;
  const passPart = enc === 'nopass' ? '' : `P:${escapeWifiField(input.password)};`;
  return {
    valid: true,
    payload: `WIFI:T:${enc};S:${escapeWifiField(ssid)};${passPart}H:${input.hidden ? 'true' : 'false'};;`,
  };
}

export function buildVCardPayload(input: {
  fullName: string;
  phone: string;
  email: string;
  organization: string;
  title: string;
  url: string;
}): { valid: boolean; payload: string; error?: string } {
  const fn = input.fullName.trim();
  if (!fn) return { valid: false, payload: '', error: 'Contact Full Name is required for a vCard.' };
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${fn}`];
  if (input.organization.trim()) lines.push(`ORG:${input.organization.trim()}`);
  if (input.title.trim()) lines.push(`TITLE:${input.title.trim()}`);
  if (input.phone.trim()) lines.push(`TEL;TYPE=CELL:${input.phone.trim()}`);
  if (input.email.trim()) lines.push(`EMAIL:${input.email.trim()}`);
  if (input.url.trim()) lines.push(`URL:${input.url.trim()}`);
  lines.push('END:VCARD');
  return { valid: true, payload: lines.join('\n') };
}

export function buildIcsEventPayload(input: {
  summary: string;
  startIsoLocal: string;
  durationMinutes: number;
  location: string;
  description: string;
}): { valid: boolean; payload: string; error?: string } {
  const summary = input.summary.trim();
  if (!summary) return { valid: false, payload: '', error: 'Event title / summary is required.' };
  const startDt = new Date(input.startIsoLocal);
  if (Number.isNaN(startDt.getTime())) {
    return { valid: false, payload: '', error: 'Provide a valid ISO date/time (e.g., 2026-12-01T10:00).' };
  }
  const endDt = new Date(startDt.getTime() + Math.max(5, input.durationMinutes) * 60000);
  const fmtIcs = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WORLD CALCULATOR//Event QR//EN',
    'BEGIN:VEVENT',
    `UID:wc-${startDt.getTime()}@worldcalculator.local`,
    `DTSTAMP:${fmtIcs(new Date())}`,
    `DTSTART:${fmtIcs(startDt)}`,
    `DTEND:${fmtIcs(endDt)}`,
    `SUMMARY:${summary}`,
  ];
  if (input.location.trim()) lines.push(`LOCATION:${input.location.trim()}`);
  if (input.description.trim()) lines.push(`DESCRIPTION:${input.description.trim().replace(/\n/g, '\\n')}`);
  lines.push('END:VEVENT', 'END:VCALENDAR');
  return { valid: true, payload: lines.join('\n') };
}

export function parseCsvRows(rawCsv: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const text = rawCsv.replace(/\r\n/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

export function convertCsvToMarkdownAndSql(
  csvText: string,
  tableName = 'records',
  delimiter = ','
): { valid: boolean; markdown: string; sql: string; rowCount: number; colCount: number; error?: string } {
  const rows = parseCsvRows(csvText, delimiter);
  if (rows.length === 0) {
    return { valid: false, markdown: '', sql: '', rowCount: 0, colCount: 0, error: 'Paste non-empty CSV rows with a header row.' };
  }
  const headers = rows[0];
  const colCount = headers.length;
  const safeTable = tableName.replace(/[^a-zA-Z0-9_]/g, '_') || 'records';

  const padRow = (r: string[]) => Array.from({ length: colCount }, (_, i) => (r[i] ?? '').replace(/\|/g, '\\|'));
  const normHeader = padRow(headers);
  const sep = normHeader.map(() => '---');
  const dataRows = rows.slice(1).map(padRow);
  const markdown = [
    `| ${normHeader.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...dataRows.map((r) => `| ${r.join(' | ')} |`),
  ].join('\n');

  const sqlCols = headers.map((h) => `"${(h.replace(/[^a-zA-Z0-9_]/g, '_') || 'col').toLowerCase()}"`).join(', ');
  const sqlValues = rows.slice(1).map((r) => {
    const vals = Array.from({ length: colCount }, (_, i) => {
      const v = r[i] ?? '';
      if (v === '') return 'NULL';
      if (/^-?\d+(\.\d+)?$/.test(v)) return v;
      return `'${v.replace(/'/g, "''")}'`;
    });
    return `  (${vals.join(', ')})`;
  });
  const sql =
    sqlValues.length === 0
      ? `-- Header only detected (${sqlCols})`
      : `INSERT INTO "${safeTable}" (${sqlCols})\nVALUES\n${sqlValues.join(',\n')};`;

  return { valid: true, markdown, sql, rowCount: rows.slice(1).length, colCount };
}

function tomlScalarToJs(val: string): unknown {
  const t = val.trim();
  if (t === 'true') return true;
  if (t === 'false') return false;
  if (/^[+-]?\d+$/.test(t)) return Number(t);
  if (/^[+-]?\d+\.\d+$/.test(t)) return Number(t);
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n');
  }
  if (t.startsWith('[') && t.endsWith(']')) {
    const inner = t.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => tomlScalarToJs(item));
  }
  return t;
}

function jsToTomlScalar(v: unknown): string {
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return `[${v.map(jsToTomlScalar).join(', ')}]`;
  return JSON.stringify(v === null || v === undefined ? '' : String(v));
}

export function convertJsonToml(
  rawInput: string,
  direction: 'json-to-toml' | 'toml-to-json'
): { valid: boolean; output: string; keyCount: number; error?: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) return { valid: false, output: '', keyCount: 0, error: 'Enter valid JSON or TOML content.' };
  if (direction === 'json-to-toml') {
    let obj: unknown;
    try {
      obj = JSON.parse(trimmed);
    } catch (e) {
      return { valid: false, output: '', keyCount: 0, error: `Invalid JSON: ${e instanceof Error ? e.message : 'syntax error'}` };
    }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { valid: false, output: '', keyCount: 0, error: 'Root JSON value must be a key-value object to convert to TOML.' };
    }
    const record = obj as Record<string, unknown>;
    const topLines: string[] = [];
    const sections: string[] = [];
    let keyCount = 0;
    for (const [k, v] of Object.entries(record)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const subLines = [`[${k}]`];
        for (const [sk, sv] of Object.entries(v as Record<string, unknown>)) {
          subLines.push(`${sk} = ${jsToTomlScalar(sv)}`);
          keyCount++;
        }
        sections.push(subLines.join('\n'));
      } else {
        topLines.push(`${k} = ${jsToTomlScalar(v)}`);
        keyCount++;
      }
    }
    const out = [...topLines, ...(topLines.length && sections.length ? [''] : []), ...sections].join('\n');
    return { valid: true, output: out, keyCount };
  }

  // TOML -> JSON
  const root: Record<string, unknown> = {};
  let currentSection: Record<string, unknown> = root;
  let keyCount = 0;
  for (const rawLine of trimmed.split(/\r?\n/)) {
    const clean = rawLine.replace(/#.*$/, '').trim();
    if (!clean) continue;
    const secMatch = clean.match(/^\[([^\]]+)\]$/);
    if (secMatch) {
      const secName = secMatch[1].trim();
      if (!root[secName] || typeof root[secName] !== 'object') root[secName] = {};
      currentSection = root[secName] as Record<string, unknown>;
      continue;
    }
    const eqIdx = clean.indexOf('=');
    if (eqIdx === -1) {
      return { valid: false, output: '', keyCount: 0, error: `Invalid TOML line (expected key = value): "${clean}"` };
    }
    const k = clean.slice(0, eqIdx).trim().replace(/^["']|["']$/g, '');
    const v = clean.slice(eqIdx + 1).trim();
    currentSection[k] = tomlScalarToJs(v);
    keyCount++;
  }
  return { valid: true, output: JSON.stringify(root, null, 2), keyCount };
}

function escapeHtmlChars(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatInlineMdSafe(escaped: string): string {
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
}

export function compileSafeMarkdownToHtml(markdownText: string): { html: string; fullDocumentHtml: string; headingCount: number } {
  const lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
  const blocks: string[] = [];
  let inList = false;
  let inCode = false;
  let codeLines: string[] = [];
  let headingCount = 0;

  const closeList = () => {
    if (inList) {
      blocks.push('</ul>');
      inList = false;
    }
  };

  for (const raw of lines) {
    if (raw.trim().startsWith('```')) {
      closeList();
      if (inCode) {
        blocks.push(`<pre><code>${codeLines.join('\n')}</code></pre>`);
        inCode = false;
        codeLines = [];
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(escapeHtmlChars(raw));
      continue;
    }

    const trimmed = raw.trim();
    if (!trimmed) {
      closeList();
      continue;
    }

    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      closeList();
      headingCount++;
      const lvl = hMatch[1].length;
      blocks.push(`<h${lvl}>${formatInlineMdSafe(escapeHtmlChars(hMatch[2]))}</h${lvl}>`);
      continue;
    }

    const liMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (liMatch) {
      if (!inList) {
        blocks.push('<ul>');
        inList = true;
      }
      blocks.push(`<li>${formatInlineMdSafe(escapeHtmlChars(liMatch[1]))}</li>`);
      continue;
    }

    closeList();
    blocks.push(`<p>${formatInlineMdSafe(escapeHtmlChars(trimmed))}</p>`);
  }
  closeList();
  if (inCode) blocks.push(`<pre><code>${codeLines.join('\n')}</code></pre>`);

  const html = blocks.join('\n');
  const fullDocumentHtml = `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8" />\n  <title>Exported Markdown Document</title>\n  <style>body{font-family:system-ui,sans-serif;max-width:760px;margin:2rem auto;padding:0 1rem;line-height:1.6;color:#0f172a}pre{background:#f1f5f9;padding:1rem;border-radius:8px;overflow:auto}code{font-family:monospace}</style>\n</head>\n<body>\n${html}\n</body>\n</html>`;
  return { html, fullDocumentHtml, headingCount };
}

export interface ParsedZipEntry {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  crc32Hex: string;
  compressionMethod: number;
}

export function parseZipCentralDirectory(bytes: Uint8Array): {
  valid: boolean;
  entries: ParsedZipEntry[];
  totalUncompressedBytes: number;
  error?: string;
} {
  if (bytes.length < 22) {
    return { valid: false, entries: [], totalUncompressedBytes: 0, error: 'File is too small to be a valid PKZIP archive.' };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Find End of Central Directory (0x06054b50) scanning backwards from end (up to 65KB comment)
  const minOffset = Math.max(0, bytes.length - 65558);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    return { valid: false, entries: [], totalUncompressedBytes: 0, error: 'ZIP End-of-Central-Directory signature not found.' };
  }

  const entryCount = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);
  if (cdOffset >= bytes.length) {
    return { valid: false, entries: [], totalUncompressedBytes: 0, error: 'Corrupt ZIP central directory offset.' };
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  const entries: ParsedZipEntry[] = [];
  let cursor = cdOffset;
  let totalUncompressedBytes = 0;

  for (let i = 0; i < entryCount && cursor + 46 <= bytes.length; i++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;
    const compressionMethod = view.getUint16(cursor + 10, true);
    const crc32 = view.getUint32(cursor + 16, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const nameStart = cursor + 46;
    const nameEnd = Math.min(bytes.length, nameStart + nameLen);
    const name = decoder.decode(bytes.subarray(nameStart, nameEnd));
    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      crc32Hex: crc32.toString(16).toUpperCase().padStart(8, '0'),
      compressionMethod,
    });
    totalUncompressedBytes += uncompressedSize;
    cursor = nameEnd + extraLen + commentLen;
  }

  return { valid: true, entries, totalUncompressedBytes };
}
