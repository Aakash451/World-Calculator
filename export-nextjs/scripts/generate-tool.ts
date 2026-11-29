import fs from 'node:fs';
import path from 'node:path';

/**
 * Phase 2 Tool Scaffolding Generator
 * Usage: npx tsx scripts/generate-tool.ts --id=sip-calculator --name="SIP Calculator" --category=finance
 */
function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const arg of argv) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq !== -1) {
        out[arg.slice(2, eq)] = arg.slice(eq + 1);
      }
    }
  }
  return out;
}

function toCamel(id: string): string {
  return id.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const id = (args.id || '').trim().toLowerCase();
  const name = (args.name || '').trim();
  const category = (args.category || 'mathematics').trim();

  if (!id || !name) {
    console.error('Usage: npx tsx scripts/generate-tool.ts --id=my-tool --name="My Tool" --category=mathematics');
    process.exit(1);
  }

  const camel = toCamel(id);
  const outDir = path.resolve(process.cwd(), 'src/core/generated');
  fs.mkdirSync(outDir, { recursive: true });
  const targetFile = path.join(outDir, `${id}.ts`);

  const content = `import { ToolDefinition, ToolInputs, ValidationResult, DetailedCalculationResult } from '../types';

export function validate${camel.charAt(0).toUpperCase() + camel.slice(1)}(inputs: ToolInputs): ValidationResult {
  const val = Number(inputs.value);
  if (Number.isNaN(val)) {
    return { valid: false, errors: { value: 'Enter a valid numeric value.' } };
  }
  return { valid: true, errors: {} };
}

export function calculate${camel.charAt(0).toUpperCase() + camel.slice(1)}(inputs: ToolInputs): DetailedCalculationResult {
  const val = Number(inputs.value);
  return {
    layoutCategory: 'mathematics',
    primary: { label: '${name} Result', value: String(val) },
    secondaryMetrics: [],
    formula: 'Define formula here',
    substitutedFormula: String(val),
    steps: [{ step: 1, title: 'Compute', expression: String(val), result: String(val) }],
    intermediateValues: [],
    interpretation: 'Provide result interpretation.',
    roundingNote: 'Standard precision.',
    assumptions: [],
    limitations: [],
  };
}

export const ${camel.toUpperCase()}_TOOL: ToolDefinition = {
  id: '${id}',
  name: '${name}',
  slug: '${id}',
  category: '${category}' as ToolDefinition['category'],
  subcategory: 'General',
  shortDescription: 'Concise description of ${name}.',
  fullDescription: 'Detailed explanation of ${name}.',
  purpose: 'State purpose of ${name}.',
  whatIsThisTool: 'Explain what ${name} is.',
  whatIsItUsedFor: 'Explain practical use cases.',
  whyIsItUseful: 'Explain why users rely on ${name}.',
  whoShouldUseIt: 'Target audience for ${name}.',
  howItWorks: 'Mechanism summary.',
  howToUseIt: 'Step-by-step usage guide.',
  inputExplanations: [{ field: 'value', explanation: 'Primary numeric input.' }],
  inputs: [{ name: 'value', label: 'Value', type: 'number', defaultValue: 10, required: true }],
  validate: validate${camel.charAt(0).toUpperCase() + camel.slice(1)},
  calculate: calculate${camel.charAt(0).toUpperCase() + camel.slice(1)},
  outputDefinitions: [{ name: 'Result', description: 'Computed output.' }],
  formula: 'Formula definition',
  calculationExplanation: 'Step explanation.',
  resultInterpretation: 'How to read the output.',
  examples: [
    {
      title: 'Sample Example 1',
      inputs: { value: 10 },
      formula: 'f(x) = x',
      substitutedValues: '10',
      intermediateCalculations: ['10'],
      finalOutput: '10',
      explanation: 'Example verification.',
    },
    {
      title: 'Sample Example 2',
      inputs: { value: 25 },
      formula: 'f(x) = x',
      substitutedValues: '25',
      intermediateCalculations: ['25'],
      finalOutput: '25',
      explanation: 'Second example verification.',
    },
  ],
  benefits: ['Fast client-side execution'],
  applications: ['General estimation'],
  limitations: ['Document assumptions here'],
  accuracyNotes: ['Double precision arithmetic'],
  commonMistakes: ['Verify input units'],
  faqs: [{ question: 'How does ${name} work?', answer: 'It executes deterministically in the browser.' }],
  relatedTools: ['basic-calculator'],
  seoTitle: '${name} — Free Online Calculator | World Calculator',
  seoDescription: 'Use ${name} online with transparent formulas, worked examples, and instant results on World Calculator.',
  keywords: ['${id.replace(/-/g, ' ')}'],
  canonicalUrl: '/tools/${id}',
  languages: ['en'],
  status: 'draft',
  resultLayout: 'mathematics',
};
`;

  fs.writeFileSync(targetFile, content, 'utf8');
  console.log(`Generated Phase 2 tool scaffold at ${targetFile}`);
}

main();
