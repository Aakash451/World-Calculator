import {
  DetailedCalculationResult,
  ResultLayoutCategory,
  ToolCategoryId,
  ToolDefinition,
  ToolExample,
  ToolFAQ,
  ToolInputField,
  ToolInputs,
  ValidationResult,
} from '../types';

export function clampSeoTitle(raw: string): string {
  const full = `${raw} | World Calculator`;
  if (full.length <= 75) return full;
  const compact = `${raw} - World Calculator`;
  if (compact.length <= 75) return compact;
  if (raw.length <= 75) return raw;
  return `${raw.slice(0, 72).trim()}...`;
}

export function clampSeoDescription(raw: string): string {
  if (raw.length >= 70 && raw.length <= 165) return raw;
  if (raw.length < 70) {
    return `${raw} Includes step-by-step formulas, worked examples, and accurate outputs.`.slice(0, 165);
  }
  return `${raw.slice(0, 161).trim()}...`;
}

export function fmtNum(n: number, maxDecimals = 6): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Number(n.toFixed(maxDecimals));
  return Object.is(rounded, -0) ? '0' : rounded.toLocaleString('en-US', { maximumFractionDigits: maxDecimals });
}

export function fmtRaw(n: number, maxDecimals = 6): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Number(n.toFixed(maxDecimals));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

export interface CompactToolSpec {
  id: string;
  name: string;
  hiName?: string;
  category: ToolCategoryId;
  subcategory: string;
  resultLayout: ResultLayoutCategory;
  shortDescription: string;
  fullDescription: string;
  purpose: string;
  whatIsItUsedFor: string;
  whyIsItUseful: string;
  whoShouldUseIt: string;
  howItWorks: string;
  howToUseIt: string;
  formula: string;
  calculationExplanation: string;
  resultInterpretation: string;
  inputs: ToolInputField[];
  outputDefinitions: { name: string; description: string; unit?: string }[];
  validate: (inputs: ToolInputs) => ValidationResult;
  calculate: (inputs: ToolInputs) => DetailedCalculationResult;
  exampleInputs: [ { title: string; inputs: ToolInputs; explanation: string }, { title: string; inputs: ToolInputs; explanation: string } ];
  benefits: string[];
  applications: string[];
  limitations: string[];
  accuracyNotes: string[];
  commonMistakes: string[];
  faqs: ToolFAQ[];
  relatedTools: string[];
  keywords: string[];
}

export function makeVerifiedExample(
  title: string,
  inputs: ToolInputs,
  calculate: (inp: ToolInputs) => DetailedCalculationResult,
  explanation: string
): ToolExample {
  const res = calculate(inputs);
  return {
    title,
    inputs,
    formula: res.formula,
    substitutedValues: res.substitutedFormula,
    intermediateCalculations: res.steps.slice(0, 3).map((s) => `${s.title}: ${s.result}`),
    finalOutput: res.primary.value,
    explanation,
  };
}

export function buildTool(spec: CompactToolSpec): ToolDefinition {
  const examples: ToolExample[] = spec.exampleInputs.map((ex) =>
    makeVerifiedExample(ex.title, ex.inputs, spec.calculate, ex.explanation)
  );

  return {
    id: spec.id,
    name: spec.name,
    slug: spec.id,
    category: spec.category,
    subcategory: spec.subcategory,
    shortDescription: spec.shortDescription,
    fullDescription: spec.fullDescription,
    purpose: spec.purpose,
    whatIsThisTool: `${spec.name}: ${spec.shortDescription}`,
    whatIsItUsedFor: spec.whatIsItUsedFor,
    whyIsItUseful: spec.whyIsItUseful,
    whoShouldUseIt: spec.whoShouldUseIt,
    howItWorks: spec.howItWorks,
    howToUseIt: spec.howToUseIt,
    inputExplanations: spec.inputs.map((inp) => ({
      field: inp.name,
      explanation: inp.helpText || `${inp.label}${inp.unit ? ` (${inp.unit})` : ''}.`,
    })),
    inputs: spec.inputs,
    validate: spec.validate,
    calculate: spec.calculate,
    outputDefinitions: spec.outputDefinitions,
    formula: spec.formula,
    calculationExplanation: spec.calculationExplanation,
    resultInterpretation: spec.resultInterpretation,
    examples,
    benefits: spec.benefits,
    applications: spec.applications,
    limitations: spec.limitations,
    accuracyNotes: spec.accuracyNotes,
    commonMistakes: spec.commonMistakes,
    faqs: spec.faqs,
    relatedTools: spec.relatedTools.filter((relId) => relId !== spec.id),
    seoTitle: clampSeoTitle(spec.name),
    seoDescription: clampSeoDescription(spec.shortDescription),
    keywords: spec.keywords,
    canonicalUrl: `/tools/${spec.id}`,
    languages: ['en', 'hi'],
    status: 'published',
    resultLayout: spec.resultLayout,
  };
}

export function validateNumbers(
  inputs: ToolInputs,
  rules: { name: string; label: string; min?: number; max?: number; gtZero?: boolean; integer?: boolean }[]
): ValidationResult {
  const errors: Record<string, string> = {};
  for (const r of rules) {
    const raw = inputs[r.name];
    const n = Number(raw);
    if (raw === '' || raw === undefined || raw === null || Number.isNaN(n) || !Number.isFinite(n)) {
      errors[r.name] = `Enter a valid number for ${r.label}.`;
      continue;
    }
    if (r.gtZero && n <= 0) {
      errors[r.name] = `${r.label} must be greater than 0.`;
    } else if (r.min !== undefined && n < r.min) {
      errors[r.name] = `${r.label} must be at least ${r.min}.`;
    }
    if (r.max !== undefined && n > r.max) {
      errors[r.name] = `${r.label} must be at most ${r.max}.`;
    }
    if (r.integer && !Number.isInteger(n)) {
      errors[r.name] = `${r.label} must be a whole integer.`;
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
