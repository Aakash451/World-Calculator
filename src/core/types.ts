export type Locale = 'en' | 'hi';

export type TextDirection = 'ltr' | 'rtl';

export type LanguageStatus = 'fully-translated' | 'partially-translated' | 'not-supported';

export interface SupportedLanguageInfo {
  code: string;
  nativeName: string;
  englishName: string;
  dir: TextDirection;
  status: LanguageStatus;
  enabled: boolean;
}

export type PublicationStatus = 'published' | 'draft' | 'archived';

export type ToolCategoryId =
  | 'mathematics'
  | 'finance'
  | 'date-time'
  | 'health-fitness'
  | 'unit-conversion'
  | 'statistics'
  | 'text-utilities'
  | 'developer-utilities'
  | 'image-utilities'
  | 'file-utilities'
  | 'engineering-physics'
  | 'chemistry'
  | 'construction'
  | 'education'
  | 'color-utilities'
  | 'everyday-lifestyle'
  | 'typing-master'
  | 'youtube-tools'
  | 'pdf-word-tools'
  | 'whatsapp-tools'
  | 'username-tools';

export type ResultLayoutCategory =
  | 'financial'
  | 'mathematics'
  | 'date-time'
  | 'health-fitness'
  | 'unit-conversion'
  | 'statistics'
  | 'text-utilities'
  | 'developer-utilities'
  | 'image-utilities'
  | 'file-utilities';

export type InputFieldType =
  | 'number'
  | 'text'
  | 'date'
  | 'select'
  | 'textarea'
  | 'checkbox'
  | 'expression'
  | 'color';

export interface SelectOption {
  label: string;
  value: string;
}

export interface ToolInputField {
  name: string;
  label: string;
  type: InputFieldType;
  placeholder?: string;
  defaultValue: string | number | boolean;
  unit?: string;
  min?: number;
  max?: number;
  step?: number | string;
  required?: boolean;
  options?: SelectOption[];
  helpText?: string;
}

export type ToolInputs = Record<string, string | number | boolean>;

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string | undefined>;
}

export interface CalculationStep {
  step: number;
  title: string;
  expression: string;
  result: string;
}

export interface OutputMetric {
  label: string;
  value: string;
  unit?: string;
  highlight?: boolean;
  note?: string;
}

export interface BreakdownItem {
  label: string;
  value: number;
  formattedValue: string;
  colorClass: string;
}

export interface ScheduleTableData {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}

export interface DetailedCalculationResult {
  layoutCategory: ResultLayoutCategory;
  primary: {
    label: string;
    value: string;
    unit?: string;
    subtitle?: string;
  };
  secondaryMetrics: OutputMetric[];
  formula: string;
  substitutedFormula: string;
  steps: CalculationStep[];
  intermediateValues: { label: string; value: string }[];
  interpretation: string;
  roundingNote: string;
  assumptions: string[];
  limitations: string[];
  disclaimer?: string;
  breakdownChart?: BreakdownItem[];
  scheduleTable?: ScheduleTableData;
  qrPayload?: {
    text: string;
    errorCorrection: 'L' | 'M' | 'Q' | 'H';
    size: number;
  };
  developerPayload?: {
    formattedOutput: string;
    isValid: boolean;
    syntaxError?: string;
    warnings?: string[];
    stats: { label: string; value: string }[];
  };
  textPayload?: {
    primaryText: string;
    variants?: { label: string; value: string }[];
    frequencies?: { label: string; count: number }[];
  };
  colorPayload?: {
    hex: string;
    rgb: string;
    hsl: string;
    swatches?: { label: string; hex: string }[];
  };
  interactiveWidget?:
    | 'image-processor'
    | 'file-hasher'
    | 'image-studio'
    | 'image-advanced-studio'
    | 'audio-studio'
    | 'video-studio'
    | 'long-video-clipper'
    | 'video-effects-converter'
    | 'video-creation-studio'
    | 'pdf-studio'
    | 'pdf-to-image'
    | 'media-downloader'
    | 'ai-productivity-studio'
    | 'expanded-utility-studio'
    | 'omni-video-downloader'
    | 'omni-audio-studio'
    | 'omni-image-studio'
    | 'typing-master'
    | 'youtube-studio'
    | 'pdf-word-studio'
    | 'whatsapp-studio'
    | 'username-studio';
  interactivePreset?: string;
}

export interface ToolExample {
  title: string;
  inputs: ToolInputs;
  formula: string;
  substitutedValues: string;
  intermediateCalculations: string[];
  finalOutput: string;
  explanation: string;
}

export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface OutputDefinition {
  name: string;
  description: string;
  unit?: string;
}

export interface InputExplanation {
  field: string;
  explanation: string;
}

export interface ToolDefinition {
  id: string;
  name: string;
  slug: string;
  category: ToolCategoryId;
  subcategory: string;
  shortDescription: string;
  fullDescription: string;
  purpose: string;
  whatIsThisTool: string;
  whatIsItUsedFor: string;
  whyIsItUseful: string;
  whoShouldUseIt: string;
  howItWorks: string;
  howToUseIt: string;
  inputExplanations: InputExplanation[];
  inputs: ToolInputField[];
  validate: (inputs: ToolInputs) => ValidationResult;
  calculate: (inputs: ToolInputs) => DetailedCalculationResult;
  outputDefinitions: OutputDefinition[];
  formula: string;
  calculationExplanation: string;
  resultInterpretation: string;
  examples: ToolExample[];
  benefits: string[];
  applications: string[];
  limitations: string[];
  accuracyNotes: string[];
  commonMistakes: string[];
  faqs: ToolFAQ[];
  relatedTools: string[];
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  canonicalUrl: string;
  languages: Locale[];
  status: PublicationStatus;
  resultLayout: ResultLayoutCategory;
  toolKind?: 'calculator' | 'utility';
  functionalSignature?: string;
}

export interface CategoryDefinition {
  id: ToolCategoryId;
  slug: string;
  name: string;
  description: string;
  resultLayout: ResultLayoutCategory;
  iconName: string;
}

export interface LocalizedToolEntry {
  name: string;
  shortDescription: string;
  whatIsThisTool?: string;
  howToUseIt?: string;
  formulaNote?: string;
  faqs?: ToolFAQ[];
}

export interface ProblemReport {
  id: string;
  type: 'problem' | 'contact' | 'suggest';
  category: string;
  description: string;
  toolName: string;
  pageUrl: string;
  name: string;
  email: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: string;
}

export interface AdminToolOverride {
  id: string;
  name?: string;
  shortDescription?: string;
  fullDescription?: string;
  formula?: string;
  seoTitle?: string;
  seoDescription?: string;
  status?: PublicationStatus;
  faqs?: ToolFAQ[];
  hiName?: string;
  hiShortDescription?: string;
  isCustom?: boolean;
  category?: ToolCategoryId;
  subcategory?: string;
  expressionFormula?: string;
  deleted?: boolean;
  updatedAt: string;
}

export interface CustomExpressionToolSpec {
  id: string;
  name: string;
  category: ToolCategoryId;
  subcategory: string;
  shortDescription: string;
  expression: string;
  varALabel?: string;
  varBLabel?: string;
  defaultA?: number;
  defaultB?: number;
  hiName?: string;
  hiShortDescription?: string;
  status?: PublicationStatus;
}

export interface CategoryOverride {
  id: ToolCategoryId;
  name?: string;
  description?: string;
  hidden?: boolean;
  updatedAt: string;
}

export interface OwnerSiteConfig {
  siteName: string;
  defaultTitleSuffix: string;
  defaultSeoDescription: string;
  defaultCurrency: string;
  defaultLanguage: string;
  maintenanceNotice?: string;
  updatedAt: string;
}

export interface TranslationOverrideEntry {
  langCode: string;
  key: string;
  value: string;
  reviewed: boolean;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorRole: 'owner' | 'admin' | 'public';
  ipHash: string;
  detail: string;
  status: 'ok' | 'denied';
  createdAt: string;
}
