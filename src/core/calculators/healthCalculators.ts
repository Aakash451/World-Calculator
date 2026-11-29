import { cleanFloat } from '../mathParser';
import { DetailedCalculationResult, ToolInputs, ValidationResult } from '../types';

function num(val: string | number | boolean | undefined): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') return Number(val.trim());
  return NaN;
}

// 7. BMI Calculator
export function validateBmiCalc(inputs: ToolInputs): ValidationResult {
  const unitSystem = String(inputs.unitSystem ?? 'metric');
  const errors: Record<string, string> = {};

  if (unitSystem === 'imperial') {
    const lbs = num(inputs.weightLbs);
    const ft = num(inputs.heightFeet);
    const inch = num(inputs.heightInches ?? 0);
    if (Number.isNaN(lbs) || lbs < 20 || lbs > 1000) errors.weightLbs = 'Enter weight in lbs between 20 and 1000.';
    if (Number.isNaN(ft) || ft < 1 || ft > 9) errors.heightFeet = 'Enter feet between 1 and 9.';
    if (Number.isNaN(inch) || inch < 0 || inch >= 12) errors.heightInches = 'Enter inches between 0 and 11.9.';
  } else {
    const kg = num(inputs.weightKg);
    const cm = num(inputs.heightCm);
    if (Number.isNaN(kg) || kg < 10 || kg > 500) errors.weightKg = 'Enter weight in kg between 10 and 500.';
    if (Number.isNaN(cm) || cm < 50 || cm > 280) errors.heightCm = 'Enter height in cm between 50 and 280.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateBmiCalc(inputs: ToolInputs): DetailedCalculationResult {
  const unitSystem = String(inputs.unitSystem ?? 'metric');

  let weightKg = 0;
  let heightM = 0;
  let substituted = '';

  if (unitSystem === 'imperial') {
    const lbs = num(inputs.weightLbs);
    const ft = num(inputs.heightFeet);
    const inch = num(inputs.heightInches ?? 0);
    const totalInches = ft * 12 + inch;
    weightKg = lbs * 0.45359237;
    heightM = totalInches * 0.0254;
    substituted = `703 × ${lbs} / (${totalInches})²`;
  } else {
    weightKg = num(inputs.weightKg);
    const cm = num(inputs.heightCm);
    heightM = cm / 100;
    substituted = `${weightKg} / (${heightM.toFixed(2)})²`;
  }

  const bmi = cleanFloat(weightKg / (heightM * heightM), 6);
  const bmiPrime = cleanFloat(bmi / 25, 3);
  const ponderal = cleanFloat(weightKg / Math.pow(heightM, 3), 3);
  const minHealthyKg = cleanFloat(18.5 * heightM * heightM, 4);
  const maxHealthyKg = cleanFloat(24.9 * heightM * heightM, 4);

  let category = 'Normal Weight';
  if (bmi < 16) category = 'Severe Thinness';
  else if (bmi < 17) category = 'Moderate Thinness';
  else if (bmi < 18.5) category = 'Underweight (Mild Thinness)';
  else if (bmi < 25) category = 'Normal Weight';
  else if (bmi < 30) category = 'Overweight (Pre-obese)';
  else if (bmi < 35) category = 'Obesity Class I';
  else if (bmi < 40) category = 'Obesity Class II';
  else category = 'Obesity Class III';

  const deltaToNormal =
    bmi < 18.5
      ? `+${(minHealthyKg - weightKg).toFixed(1)} kg to reach 18.5 BMI`
      : bmi > 24.9
      ? `−${(weightKg - maxHealthyKg).toFixed(1)} kg to reach 24.9 BMI`
      : 'Within WHO normal range';

  return {
    layoutCategory: 'health-fitness',
    primary: {
      label: 'Body Mass Index (BMI)',
      value: bmi.toFixed(1),
      unit: 'kg/m²',
      subtitle: `Category: ${category}`,
    },
    secondaryMetrics: [
      { label: 'WHO Classification', value: category, highlight: true },
      { label: 'Healthy Weight Range', value: `${minHealthyKg.toFixed(1)} – ${maxHealthyKg.toFixed(1)} kg` },
      { label: 'Healthy Range (lbs)', value: `${(minHealthyKg * 2.20462).toFixed(1)} – ${(maxHealthyKg * 2.20462).toFixed(1)} lbs` },
      { label: 'BMI Prime (BMI / 25)', value: bmiPrime.toFixed(2) },
      { label: 'Ponderal Index', value: `${ponderal.toFixed(1)} kg/m³` },
      { label: 'Distance to Normal Range', value: deltaToNormal },
    ],
    formula: unitSystem === 'imperial' ? 'BMI = 703 × weight(lb) / height(in)²' : 'BMI = weight(kg) / height(m)²',
    substitutedFormula: substituted,
    steps: [
      { step: 1, title: 'Normalize mass and height to SI units', expression: `Weight = ${weightKg.toFixed(2)} kg, Height = ${heightM.toFixed(3)} m`, result: `${heightM.toFixed(3)} m` },
      { step: 2, title: 'Square height in meters', expression: `(${heightM.toFixed(3)})²`, result: `${(heightM * heightM).toFixed(4)} m²` },
      { step: 3, title: 'Divide weight by squared height', expression: `${weightKg.toFixed(2)} ÷ ${(heightM * heightM).toFixed(4)}`, result: `${bmi.toFixed(2)} kg/m²` },
      { step: 4, title: 'Derive healthy weight bounds (18.5–24.9)', expression: `[18.5, 24.9] × ${(heightM * heightM).toFixed(4)}`, result: `${minHealthyKg.toFixed(1)}–${maxHealthyKg.toFixed(1)} kg` },
    ],
    intermediateValues: [
      { label: 'Height Squared', value: `${(heightM * heightM).toFixed(4)} m²` },
      { label: 'Metric Mass', value: `${weightKg.toFixed(2)} kg (${(weightKg * 2.20462).toFixed(1)} lbs)` },
    ],
    interpretation: `A BMI of ${bmi.toFixed(1)} kg/m² places an adult in the "${category}" WHO band. For a height of ${(heightM * 100).toFixed(1)} cm, the standard adult healthy BMI band (18.5–24.9) corresponds to ${minHealthyKg.toFixed(1)}–${maxHealthyKg.toFixed(1)} kg.`,
    roundingNote: 'BMI is displayed to 1 decimal place following clinical WHO convention.',
    assumptions: ['WHO standard adult cutoffs apply to adults aged 20+ regardless of sex.'],
    limitations: [
      'BMI does not distinguish muscle mass from body fat—athletes may show elevated BMI despite low body fat.',
      'Does not account for visceral fat distribution, age-related sarcopenia, pregnancy, or ethnic-specific risk thresholds (e.g., Asian populations often use 23.0 kg/m² for overweight screening).',
    ],
    disclaimer: 'Educational health screening indicator only. Not a medical diagnosis; consult a licensed clinician for individualized health assessment.',
  };
}
