import {
  AdminToolOverride,
  CategoryDefinition,
  CustomExpressionToolSpec,
  ToolCategoryId,
  ToolDefinition,
} from './types';
import { MATH_AND_STATS_TOOLS } from './content/toolsMathAndStats';
import { FINANCE_TOOLS } from './content/toolsFinance';
import { DATE_HEALTH_CONVERSION_TOOLS } from './content/toolsDateHealthConversion';
import { TEXT_AND_DEV_TOOLS } from './content/toolsTextAndDev';
import { PHASE2_TOOLS } from './phase2/index';
import { evaluateExpression } from './mathParser';

export const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'mathematics',
    slug: 'mathematics',
    name: 'Mathematics & Geometry',
    description: 'Arithmetic, algebra, calculus, scientific trigonometry, matrices, vectors, and 2D/3D geometry calculators.',
    resultLayout: 'mathematics',
    iconName: 'Sigma',
  },
  {
    id: 'finance',
    slug: 'finance',
    name: 'Finance & Tax',
    description: 'Loan EMI, mortgage amortization, SIP/SWP investments, compound interest, taxes, GST, SaaS & business ratios.',
    resultLayout: 'financial',
    iconName: 'Landmark',
  },
  {
    id: 'date-time',
    slug: 'date-time',
    name: 'Date & Time',
    description: 'Exact calendar age, date difference, business days, Unix epoch, timezones, and deadline projections.',
    resultLayout: 'date-time',
    iconName: 'CalendarDays',
  },
  {
    id: 'health-fitness',
    slug: 'health-fitness',
    name: 'Health & Fitness',
    description: 'BMI, BMR/TDEE calories, body fat, macros, heart-rate zones, VO2 max, running pace, and pregnancy calculators.',
    resultLayout: 'health-fitness',
    iconName: 'HeartPulse',
  },
  {
    id: 'unit-conversion',
    slug: 'unit-conversion',
    name: 'Unit Converters',
    description: 'Precision SI, Imperial, scientific, and engineering converters across length, mass, energy, pressure, data & more.',
    resultLayout: 'unit-conversion',
    iconName: 'ArrowLeftRight',
  },
  {
    id: 'statistics',
    slug: 'statistics',
    name: 'Statistics & Probability',
    description: 'Mean, median, variance, standard deviation, Z-scores, chi-square, OLS regression, Bayes, and sample size.',
    resultLayout: 'statistics',
    iconName: 'BarChart3',
  },
  {
    id: 'text-utilities',
    slug: 'text-utilities',
    name: 'Text Utilities',
    description: 'Word/sentence analysis, Flesch readability, ciphers, Morse, case conversion, line sorting, and cleanup utilities.',
    resultLayout: 'text-utilities',
    iconName: 'FileText',
  },
  {
    id: 'developer-utilities',
    slug: 'developer-utilities',
    name: 'Developer & Web SEO',
    description: 'JSON/YAML/SQL/XML formatters, JWT/Base64/SHA-256, passwords, QR codes, robots.txt, JSON-LD, and CSS layout tools.',
    resultLayout: 'developer-utilities',
    iconName: 'Code2',
  },
  {
    id: 'image-utilities',
    slug: 'image-utilities',
    name: 'Image & Media Utilities',
    description: 'Browser-local Canvas image compressor/converter, DPI/PPI, aspect ratios, video bitrate, and photography optics.',
    resultLayout: 'image-utilities',
    iconName: 'Image',
  },
  {
    id: 'file-utilities',
    slug: 'file-utilities',
    name: 'File & Storage Utilities',
    description: 'Client Web Crypto SHA-256/CRC32 file hasher, RAID storage, transfer speeds, SSD TBW, and cloud cost estimators.',
    resultLayout: 'file-utilities',
    iconName: 'FolderCog',
  },
  {
    id: 'engineering-physics',
    slug: 'engineering-physics',
    name: 'Engineering & Physics',
    description: 'Ohm’s law, AC reactance, mechanical torque, beam bending, pipe flow, fluid mechanics, optics, and kinematics.',
    resultLayout: 'mathematics',
    iconName: 'Cpu',
  },
  {
    id: 'chemistry',
    slug: 'chemistry',
    name: 'Chemistry & Thermodynamics',
    description: 'Molarity, C1V1 dilution, pH/pOH, ideal gas laws, stoichiometry, specific heat, and radioactive half-life.',
    resultLayout: 'mathematics',
    iconName: 'FlaskConical',
  },
  {
    id: 'construction',
    slug: 'construction',
    name: 'Construction & DIY',
    description: 'Concrete slabs, bricks, paint, flooring tile, drywall, roofing, staircase geometry, HVAC BTU, and solar sizing.',
    resultLayout: 'mathematics',
    iconName: 'Hammer',
  },
  {
    id: 'education',
    slug: 'education',
    name: 'Education & Academic',
    description: 'GPA, CGPA conversion, final exam score targets, attendance tracking, reading planner, and study timers.',
    resultLayout: 'mathematics',
    iconName: 'GraduationCap',
  },
  {
    id: 'color-utilities',
    slug: 'color-utilities',
    name: 'Color & CSS Design',
    description: 'HEX/RGB/HSL/CMYK converters, WCAG contrast auditing, color harmonies, dark-mode surfaces, and CSS gradient builders.',
    resultLayout: 'image-utilities',
    iconName: 'Palette',
  },
  {
    id: 'everyday-lifestyle',
    slug: 'everyday-lifestyle',
    name: 'Everyday, Cooking & Environment',
    description: 'Fuel trip costs, EV charging, CO₂ footprint, LED energy savings, recipe scaling, hydration, and everyday calculators.',
    resultLayout: 'mathematics',
    iconName: 'Compass',
  },
  {
    id: 'typing-master',
    slug: 'typing-master',
    name: 'Typing Master & Speed Tutor',
    description: 'Interactive QWERTY typing tutor with finger-zone highlights, Beginner/Intermediate/Advanced drills, English & Hindi practice, and timed WPM tests.',
    resultLayout: 'text-utilities',
    iconName: 'Keyboard',
  },
  {
    id: 'youtube-tools',
    slug: 'youtube-tools',
    name: 'YouTube Creator & SEO Tools',
    description: 'YouTube title, description, tags, hashtags, SEO checkers, Shorts copy, scripts, chapters, checklists, and channel planning tools.',
    resultLayout: 'text-utilities',
    iconName: 'Youtube',
  },
  {
    id: 'pdf-word-tools',
    slug: 'pdf-word-tools',
    name: 'Word & PDF Converter Tools',
    description: 'Browser-local Word (.docx) to PDF, PDF to Word (.docx), PDF to text, compression, page counting, inspection, and cross-linked PDF workbench tools.',
    resultLayout: 'file-utilities',
    iconName: 'FileText',
  },
  {
    id: 'whatsapp-tools',
    slug: 'whatsapp-tools',
    name: 'WhatsApp Link & Text Utilities',
    description: 'Official wa.me link builder, click-to-chat, QR codes, E.164 country codes, bold/italic/strikethrough/stylish text, and message templates.',
    resultLayout: 'developer-utilities',
    iconName: 'MessageCircle',
  },
  {
    id: 'username-tools',
    slug: 'username-tools',
    name: 'Username & Social Media Utilities',
    description: 'Gaming, Instagram, YouTube, TikTok, Facebook, X, and brand username generators with format validation, character cleaner, and handle tools.',
    resultLayout: 'text-utilities',
    iconName: 'AtSign',
  },
];

// Combined Phase 1 (30 core tools) + Phase 2 (1,000+ tools) central registry
export const TOOL_REGISTRY: ToolDefinition[] = [
  ...MATH_AND_STATS_TOOLS,
  ...FINANCE_TOOLS,
  ...DATE_HEALTH_CONVERSION_TOOLS,
  ...TEXT_AND_DEV_TOOLS,
  ...PHASE2_TOOLS,
];

const TOOL_BY_ID = new Map<string, ToolDefinition>(TOOL_REGISTRY.map((t) => [t.id, t]));
const TOOL_BY_SLUG = new Map<string, ToolDefinition>(TOOL_REGISTRY.map((t) => [t.slug, t]));
const TOOL_BY_CANONICAL = new Map<string, ToolDefinition>(TOOL_REGISTRY.map((t) => [t.canonicalUrl, t]));
const CATEGORY_BY_ID = new Map<ToolCategoryId, CategoryDefinition>(CATEGORIES.map((c) => [c.id, c]));

export function createCustomExpressionTool(spec: CustomExpressionToolSpec): ToolDefinition {
  const cleanId = spec.id.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
  const vars = [spec.varALabel || 'x', spec.varBLabel || 'y'];
  return {
    id: cleanId,
    name: spec.name,
    slug: cleanId,
    category: spec.category,
    subcategory: spec.subcategory || 'Custom Formula',
    shortDescription: spec.shortDescription,
    fullDescription: `${spec.name}: ${spec.shortDescription}`,
    purpose: spec.shortDescription,
    whatIsThisTool: spec.shortDescription,
    whatIsItUsedFor: 'Evaluating custom mathematical formulas safely without eval().',
    whyIsItUseful: 'Provides instant step-by-step substitution inside WORLD CALCULATOR.',
    whoShouldUseIt: 'Engineers, analysts, educators, and power users.',
    howItWorks: `Evaluates "${spec.expression}" using our recursive-descent math parser.`,
    howToUseIt: `Enter values for ${vars[0]} and ${vars[1]} and press Calculate.`,
    inputExplanations: [
      { field: 'x', explanation: `Value for ${vars[0]}` },
      { field: 'y', explanation: `Value for ${vars[1]}` },
    ],
    inputs: [
      { name: 'x', label: vars[0], type: 'number', defaultValue: spec.defaultA ?? 10, step: 'any', required: true },
      { name: 'y', label: vars[1], type: 'number', defaultValue: spec.defaultB ?? 5, step: 'any', required: true },
    ],
    validate: (inp) => {
      const errors: Record<string, string> = {};
      if (!Number.isFinite(Number(inp.x))) errors.x = `Enter a valid number for ${vars[0]}.`;
      if (!Number.isFinite(Number(inp.y))) errors.y = `Enter a valid number for ${vars[1]}.`;
      return { valid: Object.keys(errors).length === 0, errors };
    },
    calculate: (inp) => {
      const x = Number(inp.x);
      const y = Number(inp.y);
      const substituted = spec.expression
        .replace(/\bx\b/gi, `(${x})`)
        .replace(/\by\b/gi, `(${y})`);
      const parsed = evaluateExpression(substituted, { angleMode: 'deg' });
      const val = parsed.ok ? parsed.value : NaN;
      const errMsg = parsed.ok ? undefined : parsed.error;
      return {
        layoutCategory: 'mathematics',
        primary: { label: 'Formula Result', value: parsed.ok ? parsed.formatted : 'Error', subtitle: errMsg || spec.expression },
        secondaryMetrics: [
          { label: vars[0], value: String(x) },
          { label: vars[1], value: String(y) },
        ],
        formula: spec.expression,
        substitutedFormula: substituted,
        steps: [{ step: 1, title: 'Evaluate Expression', expression: substituted, result: parsed.ok ? parsed.formatted : (errMsg || 'Error') }],
        intermediateValues: [{ label: 'Parser Engine', value: 'Safe Recursive Descent' }],
        interpretation: errMsg ? `Expression error: ${errMsg}` : `Evaluated "${spec.expression}" cleanly at x=${x}, y=${y}.`,
        roundingNote: 'Rounded up to 6 decimal places.',
        assumptions: ['Trigonometric functions run in Degrees mode by default.'],
        limitations: ['Two-variable expression formula (x and y).'],
      };
    },
    outputDefinitions: [{ name: 'Result', description: 'Evaluated formula result.' }],
    formula: spec.expression,
    calculationExplanation: spec.expression,
    resultInterpretation: 'Verify input units match your formula definition.',
    examples: [
      {
        title: 'Default Check',
        inputs: { x: spec.defaultA ?? 10, y: spec.defaultB ?? 5 },
        formula: spec.expression,
        substitutedValues: `x = ${spec.defaultA ?? 10}, y = ${spec.defaultB ?? 5}`,
        intermediateCalculations: [`Evaluate ${spec.expression}`],
        finalOutput: 'Evaluated',
        explanation: 'Uses default parameters.',
      },
      {
        title: 'Alternate Check',
        inputs: { x: (spec.defaultA ?? 10) * 2, y: (spec.defaultB ?? 5) + 1 },
        formula: spec.expression,
        substitutedValues: `x = ${(spec.defaultA ?? 10) * 2}, y = ${(spec.defaultB ?? 5) + 1}`,
        intermediateCalculations: [`Evaluate ${spec.expression}`],
        finalOutput: 'Evaluated',
        explanation: 'Scaled inputs check.',
      },
    ],
    benefits: ['Zero eval() safety', 'Custom formula created in Admin Dashboard'],
    applications: [spec.subcategory || 'Custom Formulas'],
    limitations: ['Supports two variables (x, y).'],
    accuracyNotes: ['IEEE-754 double precision.'],
    commonMistakes: ['Verify parentheses around fractions or negative numbers.'],
    faqs: [{ question: `How is ${spec.name} evaluated?`, answer: 'Via WORLD CALCULATOR’s safe recursive-descent mathematical expression parser.' }],
    relatedTools: ['scientific-calculator', 'basic-calculator'],
    seoTitle: spec.name.slice(0, 62),
    seoDescription: spec.shortDescription.slice(0, 155),
    keywords: [cleanId.replace(/-/g, ' '), 'custom calculator'],
    canonicalUrl: `/tools/${cleanId}`,
    languages: spec.hiName ? ['en', 'hi'] : ['en'],
    status: spec.status || 'published',
    resultLayout: 'mathematics',
  };
}

export function applyAdminOverrides(
  tools: ToolDefinition[],
  overrides: Record<string, AdminToolOverride>,
  customTools: CustomExpressionToolSpec[] = []
): ToolDefinition[] {
  const customBuilt = customTools.map(createCustomExpressionTool);
  const merged = [...tools, ...customBuilt].map((tool) => {
    const ov = overrides[tool.id];
    if (!ov) return tool;
    return {
      ...tool,
      ...(ov.name ? { name: ov.name } : {}),
      ...(ov.shortDescription ? { shortDescription: ov.shortDescription } : {}),
      ...(ov.fullDescription ? { fullDescription: ov.fullDescription } : {}),
      ...(ov.formula ? { formula: ov.formula } : {}),
      ...(ov.seoTitle ? { seoTitle: ov.seoTitle } : {}),
      ...(ov.seoDescription ? { seoDescription: ov.seoDescription } : {}),
      ...(ov.faqs ? { faqs: ov.faqs } : {}),
      ...(ov.deleted ? { status: 'archived' as const } : ov.status ? { status: ov.status } : {}),
    };
  });
  return merged;
}

export function getAllTools(): ToolDefinition[] {
  return TOOL_REGISTRY;
}

export function getPublishedTools(tools: ToolDefinition[] = TOOL_REGISTRY): ToolDefinition[] {
  return tools.filter((t) => t.status === 'published');
}

export function getToolById(id: string, tools?: ToolDefinition[]): ToolDefinition | undefined {
  if (!tools) return TOOL_BY_ID.get(id);
  return tools.find((t) => t.id === id);
}

export function getToolBySlug(slug: string, tools?: ToolDefinition[]): ToolDefinition | undefined {
  if (!tools) return TOOL_BY_SLUG.get(slug);
  return tools.find((t) => t.slug === slug);
}

export function getToolByPath(cleanPath: string, tools?: ToolDefinition[]): ToolDefinition | undefined {
  if (!tools) {
    const exact = TOOL_BY_CANONICAL.get(cleanPath);
    if (exact) return exact;
    if (cleanPath.startsWith('/tools/')) {
      return TOOL_BY_SLUG.get(cleanPath.slice('/tools/'.length));
    }
    return undefined;
  }
  const exact = tools.find((t) => t.canonicalUrl === cleanPath);
  if (exact) return exact;
  if (cleanPath.startsWith('/tools/')) {
    const slug = cleanPath.slice('/tools/'.length);
    return tools.find((t) => t.slug === slug);
  }
  return undefined;
}

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function getCategoryById(id: ToolCategoryId): CategoryDefinition | undefined {
  return CATEGORY_BY_ID.get(id);
}

export function getToolsByCategory(
  categoryId: ToolCategoryId,
  onlyPublished = true,
  tools: ToolDefinition[] = TOOL_REGISTRY
): ToolDefinition[] {
  return tools.filter((t) => t.category === categoryId && (!onlyPublished || t.status === 'published'));
}

export function getRelatedTools(tool: ToolDefinition, tools?: ToolDefinition[]): ToolDefinition[] {
  const lookup = tools ? new Map(tools.map((t) => [t.id, t])) : TOOL_BY_ID;
  return tool.relatedTools
    .map((id) => lookup.get(id))
    .filter((t): t is ToolDefinition => Boolean(t && t.status === 'published'));
}

export function searchTools(query: string, tools: ToolDefinition[] = getPublishedTools()): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  const terms = q.split(/\s+/).filter(Boolean);

  const scored = tools
    .map((tool) => {
      const nameL = tool.name.toLowerCase();
      const slugL = tool.slug.toLowerCase();
      const subL = tool.subcategory.toLowerCase();
      const shortL = tool.shortDescription.toLowerCase();
      const kwL = tool.keywords.join(' ').toLowerCase();
      const catName = (CATEGORY_BY_ID.get(tool.category)?.name ?? '').toLowerCase();

      let score = 0;
      for (const term of terms) {
        if (nameL === term) score += 100;
        else if (nameL.startsWith(term)) score += 60;
        else if (nameL.includes(term)) score += 40;

        if (slugL.includes(term)) score += 25;
        if (kwL.includes(term)) score += 25;
        if (subL.includes(term) || catName.includes(term)) score += 15;
        if (shortL.includes(term)) score += 10;
      }
      return { tool, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name));

  return scored.map((s) => s.tool);
}

export interface RegistryValidationReport {
  valid: boolean;
  totalTools: number;
  publishedTools: number;
  errors: string[];
  warnings: string[];
}

export function validateRegistry(tools: ToolDefinition[] = TOOL_REGISTRY): RegistryValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenNames = new Set<string>();
  const seenSeoTitles = new Set<string>();
  const validCategoryIds = new Set(CATEGORIES.map((c) => c.id));
  const idSet = new Set(tools.map((t) => t.id));

  const requiredStringFields: (keyof ToolDefinition)[] = [
    'id',
    'name',
    'slug',
    'subcategory',
    'shortDescription',
    'fullDescription',
    'purpose',
    'whatIsThisTool',
    'whatIsItUsedFor',
    'whyIsItUseful',
    'whoShouldUseIt',
    'howItWorks',
    'howToUseIt',
    'formula',
    'calculationExplanation',
    'resultInterpretation',
    'seoTitle',
    'seoDescription',
    'canonicalUrl',
  ];

  for (const tool of tools) {
    if (seenIds.has(tool.id)) errors.push(`Duplicate tool ID detected: "${tool.id}"`);
    seenIds.add(tool.id);

    if (seenSlugs.has(tool.slug)) errors.push(`Duplicate tool slug detected: "${tool.slug}"`);
    seenSlugs.add(tool.slug);

    const nameKey = tool.name.trim().toLowerCase();
    if (seenNames.has(nameKey)) errors.push(`Duplicate tool name detected: "${tool.name}" (${tool.id})`);
    seenNames.add(nameKey);

    const seoKey = tool.seoTitle.trim().toLowerCase();
    if (seenSeoTitles.has(seoKey)) errors.push(`Duplicate seoTitle detected: "${tool.seoTitle}" (${tool.id})`);
    seenSeoTitles.add(seoKey);

    if (!validCategoryIds.has(tool.category)) {
      errors.push(`Tool "${tool.id}" references invalid category "${tool.category}".`);
    }

    for (const field of requiredStringFields) {
      const val = tool[field];
      if (typeof val !== 'string' || val.trim().length === 0) {
        errors.push(`Tool "${tool.id}" is missing required field "${String(field)}".`);
      }
    }

    if (!Array.isArray(tool.inputs) || tool.inputs.length === 0) {
      errors.push(`Tool "${tool.id}" must define at least one input field.`);
    }
    if (!Array.isArray(tool.examples) || tool.examples.length < 2) {
      errors.push(`Tool "${tool.id}" must include at least 2 detailed examples.`);
    }
    if (!Array.isArray(tool.faqs) || tool.faqs.length === 0) {
      errors.push(`Tool "${tool.id}" must include at least 1 FAQ.`);
    }
    if (!Array.isArray(tool.keywords) || tool.keywords.length === 0) {
      errors.push(`Tool "${tool.id}" must include SEO keywords.`);
    }

    for (const relId of tool.relatedTools) {
      if (!idSet.has(relId)) {
        errors.push(`Tool "${tool.id}" references non-existent related tool "${relId}".`);
      }
      if (relId === tool.id) {
        errors.push(`Tool "${tool.id}" lists itself in relatedTools.`);
      }
    }

    if (tool.seoTitle.length > 75) {
      warnings.push(`Tool "${tool.id}" seoTitle is ${tool.seoTitle.length} chars (recommended <= 75).`);
    }
    if (tool.seoDescription.length < 70 || tool.seoDescription.length > 170) {
      warnings.push(`Tool "${tool.id}" seoDescription is ${tool.seoDescription.length} chars (recommended 70–170).`);
    }

    const defaults: Record<string, string | number | boolean> = {};
    for (const inp of tool.inputs) {
      defaults[inp.name] = inp.defaultValue;
    }
    const defVal = tool.validate(defaults);
    if (!defVal.valid) {
      errors.push(`Tool "${tool.id}" default inputs failed validation: ${JSON.stringify(defVal.errors)}`);
    } else {
      try {
        const res = tool.calculate(defaults);
        if (!res.primary || !res.primary.value) {
          errors.push(`Tool "${tool.id}" produced empty primary result on default inputs.`);
        }
      } catch (e) {
        errors.push(`Tool "${tool.id}" threw error on default inputs: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    totalTools: tools.length,
    publishedTools: getPublishedTools(tools).length,
    errors,
    warnings,
  };
}
