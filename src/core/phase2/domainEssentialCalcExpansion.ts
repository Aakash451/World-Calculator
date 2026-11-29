import { LocalizedToolEntry, ToolDefinition } from '../types';
import { formatMoneyIntl } from '../localization/currencies';
import { buildTool, fmtNum, fmtRaw, validateNumbers } from './toolFactory';
import {
  computeArrheniusRateRatio,
  computeBloodPressureMap,
  computeChemicalPercentYield,
  computeCohensD,
  computeConfidenceIntervalMean,
  computeFisherRealInterestRate,
  computeHendersonHasselbalch,
  computeLeaseVsBuy,
  computeSweatRateHydration,
  computeThreePhasePower,
  computeTransformerTurnsRatio,
  computeWaccCostOfCapital,
  computeWorldMeetingOverlap,
  countAndRoundSigFigs,
  gregorianToJulianDay,
  parseCashflowList,
  solveIrrCashflows,
  solveLinearInterpolation,
  solveMatrix3x3,
} from './expandedUtilityHelpers';

export function buildEssentialCalcExpansionTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, LocalizedToolEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, LocalizedToolEntry> = {};

  const reg = (hiName: string, hiShort: string, def: Parameters<typeof buildTool>[0]) => {
    hiEntries[def.id] = { name: hiName, shortDescription: hiShort };
    const built = buildTool(def);
    built.toolKind = 'calculator';
    tools.push(built);
  };

  // 1. Linear Interpolation Calculator
  reg(
    'रैखिक अंतर्वेशन (Linear Interpolation) कैलकुलेटर',
    'दो ज्ञात बिंदुओं (x₁, y₁) और (x₂, y₂) के बीच किसी भी लक्ष्य x पर सटीक y मान और ढलान ज्ञात करें।',
    {
      id: 'linear-interpolation-calculator',
      name: 'Linear Interpolation Calculator',
      category: 'mathematics',
      subcategory: 'Algebra & Geometry',
      resultLayout: 'mathematics',
      shortDescription: 'Calculate exact interpolated y-value, slope, y-intercept, and extrapolation check between two points (x₁, y₁) and (x₂, y₂).',
      fullDescription: 'Linear Interpolation Calculator estimates an unknown coordinate y along the straight line segment connecting two reference data points (x₁, y₁) and (x₂, y₂), commonly used in engineering steam tables, statistics, and numerical analysis.',
      purpose: 'Interpolate intermediate numerical values from tabular points accurately.',
      whatIsItUsedFor: 'Thermodynamic property tables, engineering lookups, terrain grading, and experimental interpolation.',
      whyIsItUseful: 'Eliminates manual fraction arithmetic and clearly warns if the target x falls outside [x₁, x₂] as an extrapolation.',
      whoShouldUseIt: 'Engineering students, scientists, statisticians, and financial modelers.',
      howItWorks: 'Applies the point-slope line formula y = y₁ + (x − x₁) × (y₂ − y₁) / (x₂ − x₁).',
      howToUseIt: 'Enter reference coordinates (x₁, y₁), (x₂, y₂) with distinct x₁ ≠ x₂, then enter target x.',
      formula: 'y = y₁ + ((x − x₁) × (y₂ − y₁)) / (x₂ − x₁)',
      calculationExplanation: 'Computes slope m = (y₂ − y₁)/(x₂ − x₁) and projects vertically from y₁ across Δx = x − x₁.',
      resultInterpretation: 'Points strictly between x₁ and x₂ are interpolated; points outside are flagged as linear extrapolations.',
      inputs: [
        { name: 'x1', label: 'Point 1 (x₁)', type: 'number', defaultValue: 10, step: 'any', required: true },
        { name: 'y1', label: 'Point 1 (y₁)', type: 'number', defaultValue: 25, step: 'any', required: true },
        { name: 'x2', label: 'Point 2 (x₂)', type: 'number', defaultValue: 20, step: 'any', required: true },
        { name: 'y2', label: 'Point 2 (y₂)', type: 'number', defaultValue: 45, step: 'any', required: true },
        { name: 'x', label: 'Target Value (x)', type: 'number', defaultValue: 14, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Interpolated Value (y)', description: 'Computed y value at target x.' }],
      validate: (inp) => {
        const base = validateNumbers(inp, [
          { name: 'x1', label: 'Point 1 (x₁)' },
          { name: 'y1', label: 'Point 1 (y₁)' },
          { name: 'x2', label: 'Point 2 (x₂)' },
          { name: 'y2', label: 'Point 2 (y₂)' },
          { name: 'x', label: 'Target x' },
        ]);
        if (base.valid && Number(inp.x1) === Number(inp.x2)) {
          base.valid = false;
          base.errors.x2 = 'x₂ must differ from x₁ to avoid division by zero.';
        }
        return base;
      },
      calculate: (inp) => {
        const x1 = Number(inp.x1), y1 = Number(inp.y1), x2 = Number(inp.x2), y2 = Number(inp.y2), x = Number(inp.x);
        const res = solveLinearInterpolation(x1, y1, x2, y2, x);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: res.isExtrapolation ? 'Extrapolated Value (y)' : 'Interpolated Value (y)',
            value: fmtRaw(res.y, 6),
            subtitle: `Slope m = ${fmtRaw(res.slope, 6)} · y-intercept b = ${fmtRaw(res.intercept, 6)}`,
          },
          secondaryMetrics: [
            { label: 'Line Slope (m)', value: fmtRaw(res.slope, 6), highlight: true },
            { label: 'y-Intercept (b)', value: fmtRaw(res.intercept, 6) },
            { label: 'Evaluation Type', value: res.isExtrapolation ? 'Extrapolation' : 'Interpolation' },
          ],
          formula: 'y = y₁ + ((x − x₁) × (y₂ − y₁)) / (x₂ − x₁)',
          substitutedFormula: `y = ${y1} + ((${x} − ${x1}) × (${y2} − ${y1})) / (${x2} − ${x1})`,
          steps: [
            { step: 1, title: 'Compute Slope', expression: `(${y2} − ${y1}) / (${x2} − ${x1})`, result: fmtRaw(res.slope, 6) },
            { step: 2, title: 'Multiply by (x − x₁) & Add y₁', expression: `${y1} + (${x - x1}) × ${fmtRaw(res.slope, 4)}`, result: fmtRaw(res.y, 6) },
          ],
          intermediateValues: [{ label: 'Equation', value: `y = ${fmtRaw(res.slope, 4)}x + ${fmtRaw(res.intercept, 4)}` }],
          interpretation: res.isExtrapolation
            ? 'Target x lies outside [x₁, x₂]; treat linear extrapolation with engineering caution.'
            : 'Target x lies within [x₁, x₂], giving an exact linear interpolation estimate.',
          roundingNote: 'Rounded up to 6 significant decimal digits.',
          assumptions: ['Assumes linear trend between (x₁, y₁) and (x₂, y₂).'],
          limitations: ['Nonlinear curves require polynomial or spline interpolation for wide intervals.'],
        };
      },
      exampleInputs: [
        { title: 'Mid-Range Interpolation', inputs: { x1: 10, y1: 25, x2: 20, y2: 45, x: 14 }, explanation: 'Between (10,25) and (20,45) with slope 2, x=14 produces y=33.' },
        { title: 'Cooling Table Lookup', inputs: { x1: 20, y1: 100, x2: 40, y2: 80, x: 25 }, explanation: 'Between 20 and 40 with negative slope -1, x=25 gives 95.' },
      ],
      benefits: ['Zero-division protection', 'Shows full line equation', 'Distinguishes interpolation vs extrapolation'],
      applications: ['Steam & gas property tables', 'Civil engineering grading', 'Financial yield curve interpolation'],
      limitations: ['Does not model curvature between sample points.'],
      accuracyNotes: ['Exact IEEE-754 arithmetic.'],
      commonMistakes: ['Entering identical x₁ and x₂ coordinates.'],
      faqs: [{ question: 'What is the difference between interpolation and extrapolation?', answer: 'Interpolation predicts y between x₁ and x₂, while extrapolation projects beyond the known interval.' }],
      relatedTools: ['slope-distance-midpoint-calculator', 'linear-regression-ols-calculator'],
      keywords: ['linear interpolation', 'lerp calculator', 'table interpolation', 'slope equation'],
    }
  );

  // 2. 3x3 Matrix Determinant, Trace & Inverse Calculator
  reg(
    '3×3 मैट्रिक्स सारणिक व व्युत्क्रम (Matrix 3×3 Inverse)',
    'किसी भी 3×3 मैट्रिक्स का सारणिक (Determinant), ट्रेस (Trace) और व्युत्क्रम मैट्रिक्स (Inverse) निकालें।',
    {
      id: 'matrix-3x3-determinant-inverse',
      name: '3×3 Matrix Determinant, Trace & Inverse Calculator',
      category: 'mathematics',
      subcategory: 'Linear Algebra & Matrices',
      resultLayout: 'mathematics',
      shortDescription: 'Compute determinant |A|, matrix trace, invertibility check, and closed-form adjugate inverse A⁻¹ for any 3×3 matrix.',
      fullDescription: 'Evaluates determinant via cofactor expansion, computes matrix trace (a₁₁ + a₂₂ + a₃₃), and derives the exact 3×3 inverse matrix whenever det(A) ≠ 0.',
      purpose: 'Solve 3×3 linear algebra problems, 3D graphics transforms, and engineering stiffness matrices.',
      whatIsItUsedFor: '3D transforms, Jacobian analysis, robotics kinematics, and university linear algebra.',
      whyIsItUseful: 'Handles singular zero-determinant matrices safely without producing Infinity or NaN.',
      whoShouldUseIt: 'Engineering students, graphics developers, physicists, and mathematicians.',
      howItWorks: 'Computes cofactor expansion det(A) and divides the classical adjugate transpose by det(A).',
      howToUseIt: 'Enter the 9 matrix elements by row (a₁₁..a₃₃) and click Calculate.',
      formula: 'A⁻¹ = (1 / det(A)) × adj(A)',
      calculationExplanation: 'Validates invertible determinant |det(A)| > 10⁻¹² before dividing cofactors.',
      resultInterpretation: 'A determinant of 0 indicates linearly dependent rows/columns (singular matrix).',
      inputs: [
        { name: 'a11', label: 'Row 1 Col 1 (a₁₁)', type: 'number', defaultValue: 2, step: 'any', required: true },
        { name: 'a12', label: 'Row 1 Col 2 (a₁₂)', type: 'number', defaultValue: 1, step: 'any', required: true },
        { name: 'a13', label: 'Row 1 Col 3 (a₁₃)', type: 'number', defaultValue: 0, step: 'any', required: true },
        { name: 'a21', label: 'Row 2 Col 1 (a₂₁)', type: 'number', defaultValue: 1, step: 'any', required: true },
        { name: 'a22', label: 'Row 2 Col 2 (a₂₂)', type: 'number', defaultValue: 3, step: 'any', required: true },
        { name: 'a23', label: 'Row 2 Col 3 (a₂₃)', type: 'number', defaultValue: 1, step: 'any', required: true },
        { name: 'a31', label: 'Row 3 Col 1 (a₃₁)', type: 'number', defaultValue: 0, step: 'any', required: true },
        { name: 'a32', label: 'Row 3 Col 2 (a₃₂)', type: 'number', defaultValue: 1, step: 'any', required: true },
        { name: 'a33', label: 'Row 3 Col 3 (a₃₃)', type: 'number', defaultValue: 2, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Matrix Determinant', description: 'Scalar det(A) and inverse matrix A⁻¹.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'a11', label: 'a₁₁' }, { name: 'a12', label: 'a₁₂' }, { name: 'a13', label: 'a₁₃' },
          { name: 'a21', label: 'a₂₁' }, { name: 'a22', label: 'a₂₂' }, { name: 'a23', label: 'a₂₃' },
          { name: 'a31', label: 'a₃₁' }, { name: 'a32', label: 'a₃₂' }, { name: 'a33', label: 'a₃₃' },
        ]),
      calculate: (inp) => {
        const m = [
          [Number(inp.a11), Number(inp.a12), Number(inp.a13)],
          [Number(inp.a21), Number(inp.a22), Number(inp.a23)],
          [Number(inp.a31), Number(inp.a32), Number(inp.a33)],
        ];
        const res = solveMatrix3x3(m);
        const rowFmt = (r: number[]) => `[ ${r.map((x) => fmtRaw(x, 4)).join(', ')} ]`;
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Determinant det(A)',
            value: fmtRaw(res.determinant, 6),
            subtitle: res.invertible ? `Invertible · Trace = ${fmtRaw(res.trace, 4)}` : `Singular Matrix (No Inverse) · Trace = ${fmtRaw(res.trace, 4)}`,
          },
          secondaryMetrics: [
            { label: 'Matrix Trace', value: fmtRaw(res.trace, 6), highlight: true },
            { label: 'Inverse Row 1', value: res.inverse ? rowFmt(res.inverse[0]) : 'N/A (Singular)' },
            { label: 'Inverse Row 2', value: res.inverse ? rowFmt(res.inverse[1]) : 'N/A (Singular)' },
            { label: 'Inverse Row 3', value: res.inverse ? rowFmt(res.inverse[2]) : 'N/A (Singular)' },
          ],
          formula: 'A⁻¹ = adj(A) / det(A)',
          substitutedFormula: `det(A) = ${fmtRaw(res.determinant, 6)}`,
          steps: [
            { step: 1, title: 'Compute Cofactor Determinant', expression: 'Expand Row 1 cofactors', result: fmtRaw(res.determinant, 6) },
            { step: 2, title: 'Compute Trace & Adjugate Inverse', expression: `tr(A)=${fmtRaw(res.trace, 4)}`, result: res.invertible ? 'Inverse A⁻¹ Computed' : 'Singular (det=0)' },
          ],
          intermediateValues: [{ label: 'Invertibility', value: res.invertible ? 'Non-Singular (Invertible)' : 'Singular (det = 0)' }],
          interpretation: res.invertible ? 'Matrix is full-rank (3) and safely invertible.' : 'Rows are linearly dependent, so A⁻¹ does not exist.',
          roundingNote: 'Inverse entries rounded up to 4 decimals.',
          assumptions: ['Real 3×3 numerical entries.'],
          limitations: ['Matrices with |det(A)| < 10⁻¹² are treated as singular.'],
        };
      },
      exampleInputs: [
        { title: 'Symmetric Tridiagonal Matrix', inputs: { a11: 2, a12: 1, a13: 0, a21: 1, a22: 3, a23: 1, a31: 0, a32: 1, a33: 2 }, explanation: 'det(A) = 8 and trace = 7 with exact rational inverse.' },
        { title: 'Diagonal Scaling Matrix', inputs: { a11: 2, a12: 0, a13: 0, a21: 0, a22: 4, a23: 0, a31: 0, a32: 0, a33: 5 }, explanation: 'Diagonal entries yield det = 40 and inverse diag(0.5, 0.25, 0.2).' },
      ],
      benefits: ['Exact adjugate inverse rows', 'Zero-division guard for singular matrices'],
      applications: ['Linear algebra verification', '3D transformation math'],
      limitations: ['3×3 dimensions fixed (use 2×2 tool for 2D matrices).'],
      accuracyNotes: ['Closed-form cofactor arithmetic.'],
      commonMistakes: ['Forgetting alternating +/- cofactor sign grid or skipping adjugate transpose.'],
      faqs: [{ question: 'What does a zero determinant mean?', answer: 'It means the 3×3 matrix collapses 3D space onto a plane/line and has no unique inverse.' }],
      relatedTools: ['matrix-2x2-determinant-inverse', 'linear-system-2x2-solver'],
      keywords: ['3x3 matrix determinant', '3x3 inverse calculator', 'adjugate matrix'],
    }
  );

  // 3. Significant Figures Counter & Rounder
  reg(
    'सार्थक अंक (Significant Figures) कैलकुलेटर',
    'किसी भी संख्या में सार्थक अंकों (sig figs) की गिनती करें और लक्ष्य अंकों तक गोल (round) करें।',
    {
      id: 'significant-figures-calculator',
      name: 'Significant Figures Counter & Rounder',
      category: 'mathematics',
      subcategory: 'Arithmetic & Precision',
      resultLayout: 'mathematics',
      shortDescription: 'Count significant digits in decimals or scientific notation and round to any target number of significant figures.',
      fullDescription: 'Counts significant figures following IUPAC/chemistry measurement rules (trailing zeros after decimals count; leading zeros do not) and outputs rounded decimal and scientific notation.',
      purpose: 'Enforce laboratory significant-digit precision consistently.',
      whatIsItUsedFor: 'Chemistry lab reports, physics error analysis, engineering tolerance rounding, and scientific notation.',
      whyIsItUseful: 'Avoids leading/trailing zero counting mistakes common in physics and chemistry courses.',
      whoShouldUseIt: 'Chemistry/physics students, lab analysts, and metrology engineers.',
      howItWorks: 'Parses string representation directly to preserve trailing decimal zeros before applying precision rounding.',
      howToUseIt: 'Type any number (e.g., 0.004520 or 1.250e3) and choose desired sig figs (1–12).',
      formula: 'Non-zero digits & captive/trailing decimal zeros = Significant',
      calculationExplanation: 'Counts significant characters in the unrounded string, then rounds using Number.toPrecision(n).',
      resultInterpretation: 'Verify trailing zeros in whole numbers using explicit decimal points or scientific notation.',
      inputs: [
        { name: 'valueStr', label: 'Number or Scientific Value', type: 'text', defaultValue: '0.004520', placeholder: 'e.g. 0.004520', required: true },
        { name: 'targetSigFigs', label: 'Round to Significant Figures', type: 'number', defaultValue: 3, min: 1, max: 12, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Significant Figures Count', description: 'Count of significant digits in the input string.' }],
      validate: (inp) => {
        const errors: Record<string, string> = {};
        const sf = Number(inp.targetSigFigs);
        if (!Number.isInteger(sf) || sf < 1 || sf > 12) errors.targetSigFigs = 'Enter an integer between 1 and 12.';
        const parsed = countAndRoundSigFigs(String(inp.valueStr ?? ''), 3);
        if (!parsed.valid) errors.valueStr = parsed.error || 'Invalid number.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const target = Number(inp.targetSigFigs);
        const res = countAndRoundSigFigs(String(inp.valueStr ?? ''), target);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Significant Figures Detected',
            value: `${res.sigFigCount} sig figs`,
            subtitle: `Rounded (${target} sig figs): ${res.roundedDecimal} · Scientific: ${res.scientific}`,
          },
          secondaryMetrics: [
            { label: `Rounded (${target} SF)`, value: res.roundedDecimal, highlight: true },
            { label: 'Scientific Notation', value: res.scientific },
            { label: 'Decimal Places', value: String(res.decimalPlaces) },
          ],
          formula: 'Leading zeros ignored; decimal trailing zeros preserved',
          substitutedFormula: `input="${String(inp.valueStr).trim()}", targetSF=${target}`,
          steps: [
            { step: 1, title: 'Count Original Sig Figs', expression: `Analyze "${String(inp.valueStr).trim()}"`, result: `${res.sigFigCount}` },
            { step: 2, title: `Round to ${target} Sig Figs`, expression: 'Apply precision rounding', result: res.roundedDecimal },
          ],
          intermediateValues: [{ label: 'E-Notation', value: res.scientific }],
          interpretation: 'Leading placeholder zeros after "0." are excluded; trailing zeros right of the decimal point are counted.',
          roundingNote: 'Standard half-away/IEEE precision rounding.',
          assumptions: ['Trailing zeros on integers without a decimal point are treated as non-significant unless written in E-notation.'],
          limitations: ['Supports 1 to 12 target significant digits.'],
        };
      },
      exampleInputs: [
        { title: 'Small Measurement', inputs: { valueStr: '0.004520', targetSigFigs: 3 }, explanation: '4, 5, 2, and trailing 0 make 4 sig figs; rounded to 3 gives 0.00452.' },
        { title: 'Scientific Value', inputs: { valueStr: '1.205e4', targetSigFigs: 2 }, explanation: '1.205×10⁴ has 4 sig figs; 2 sig figs rounds to 12000 / 1.2e+4.' },
      ],
      benefits: ['Preserves string trailing zeros', 'Instant scientific notation output'],
      applications: ['Stoichiometry & titration labs', 'Metrology & calibration'],
      limitations: ['Does not parse bar/overdot notation on ambiguous whole zeros.'],
      accuracyNotes: ['String-level digit parsing prevents JS float truncation loss.'],
      commonMistakes: ['Forgetting that leading 0.00 digits are not significant.'],
      faqs: [{ question: 'Are trailing zeros in 0.004520 significant?', answer: 'Yes. Because a decimal point is present, the final zero indicates precision and counts.' }],
      relatedTools: ['scientific-notation-converter', 'percentage-change-calculator'],
      keywords: ['significant figures', 'sig fig counter', 'scientific rounding'],
    }
  );

  // 4. Confidence Interval for Mean
  reg(
    'माध्य के लिए विश्वास अंतराल (Confidence Interval)',
    'नमूना माध्य, मानक विचलन और आकार से 90%, 95% या 99% कॉन्फिडेंस इंटरवल की गणना करें।',
    {
      id: 'confidence-interval-mean-calculator',
      name: 'Confidence Interval Calculator (Mean)',
      category: 'statistics',
      subcategory: 'Inference & Hypothesis',
      resultLayout: 'statistics',
      shortDescription: 'Compute 90%, 95%, or 99% confidence interval bounds, standard error, and margin of error from sample mean, SD, and size n.',
      fullDescription: 'Calculates two-sided confidence interval bounds around a sample mean x̄ using the standard normal critical value z*, Standard Error (s/√n), and Margin of Error.',
      purpose: 'Quantify sampling uncertainty around a measured average.',
      whatIsItUsedFor: 'Survey margins, clinical trial reporting, A/B testing metrics, and manufacturing QA.',
      whyIsItUseful: 'Instantly displays both lower/upper limits and ± margin of error cleanly.',
      whoShouldUseIt: 'Data analysts, researchers, psychologists, and university students.',
      howItWorks: 'Computes CI = x̄ ± z* × (s / √n).',
      howToUseIt: 'Enter sample mean, standard deviation (≥ 0), sample size n (≥ 1), and confidence level.',
      formula: 'CI = x̄ ± z* × (s / √n)',
      calculationExplanation: 'Uses critical z* = 1.645 (90%), 1.960 (95%), or 2.576 (99%).',
      resultInterpretation: 'With repeated sampling, the chosen percentage of such intervals will bracket the true population mean.',
      inputs: [
        { name: 'mean', label: 'Sample Mean (x̄)', type: 'number', defaultValue: 74.5, step: 'any', required: true },
        { name: 'sd', label: 'Standard Deviation (s)', type: 'number', defaultValue: 12, min: 0, step: 'any', required: true },
        { name: 'n', label: 'Sample Size (n)', type: 'number', defaultValue: 64, min: 1, step: 1, required: true },
        {
          name: 'confidence',
          label: 'Confidence Level',
          type: 'select',
          defaultValue: '95',
          options: [
            { label: '90% (z = 1.645)', value: '90' },
            { label: '95% (z = 1.960)', value: '95' },
            { label: '99% (z = 2.576)', value: '99' },
          ],
          required: true,
        },
      ],
      outputDefinitions: [{ name: 'Confidence Interval', description: 'Lower to Upper interval bounds.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'mean', label: 'Sample Mean' },
          { name: 'sd', label: 'Standard Deviation', min: 0 },
          { name: 'n', label: 'Sample Size', min: 1, integer: true },
        ]),
      calculate: (inp) => {
        const mean = Number(inp.mean), sd = Number(inp.sd), n = Number(inp.n);
        const level = (String(inp.confidence || '95') as '90' | '95' | '99');
        const res = computeConfidenceIntervalMean(mean, sd, n, level);
        return {
          layoutCategory: 'statistics',
          primary: {
            label: `${level}% Confidence Interval`,
            value: `[${fmtNum(res.lower, 4)}, ${fmtNum(res.upper, 4)}]`,
            subtitle: `Margin of Error: ±${fmtNum(res.marginOfError, 4)} · SE = ${fmtNum(res.standardError, 4)}`,
          },
          secondaryMetrics: [
            { label: 'Lower Bound', value: fmtNum(res.lower, 4), highlight: true },
            { label: 'Upper Bound', value: fmtNum(res.upper, 4), highlight: true },
            { label: 'Margin of Error', value: `±${fmtNum(res.marginOfError, 4)}` },
            { label: 'Standard Error (SE)', value: fmtNum(res.standardError, 4) },
          ],
          formula: 'CI = x̄ ± z* × (s / √n)',
          substitutedFormula: `${mean} ± ${res.zCritical.toFixed(4)} × (${sd} / √${n})`,
          steps: [
            { step: 1, title: 'Compute Standard Error', expression: `${sd} / √${n}`, result: fmtNum(res.standardError, 4) },
            { step: 2, title: 'Multiply by z*', expression: `${res.zCritical.toFixed(4)} × ${fmtNum(res.standardError, 4)}`, result: `±${fmtNum(res.marginOfError, 4)}` },
          ],
          intermediateValues: [{ label: 'Critical z*', value: res.zCritical.toFixed(4) }],
          interpretation: `At ${level}% confidence, true mean is estimated between ${fmtNum(res.lower, 3)} and ${fmtNum(res.upper, 3)}.`,
          roundingNote: 'Displays 4 decimal places.',
          assumptions: ['Random independent sampling; large-n normal approximation (for n < 30 with unknown σ, t-distribution widens interval slightly).'],
          limitations: ['Non-normal small samples should apply Student’s t critical values.'],
        };
      },
      exampleInputs: [
        { title: 'Exam Survey (n=64)', inputs: { mean: 74.5, sd: 12, n: 64, confidence: '95' }, explanation: 'SE = 12/8 = 1.5; 95% CI ≈ [71.56, 77.44].' },
        { title: 'High Confidence Quality Check', inputs: { mean: 500, sd: 10, n: 100, confidence: '99' }, explanation: 'SE = 1; 99% CI is [497.424, 502.576].' },
      ],
      benefits: ['Instant ± Margin of Error', 'Shows Standard Error breakdown'],
      applications: ['Survey analysis', 'Experimental research'],
      limitations: ['Uses z-distribution critical values.'],
      accuracyNotes: ['High-precision normal quantiles.'],
      commonMistakes: ['Confusing standard deviation s with standard error s/√n.'],
      faqs: [{ question: 'How does increasing n affect the interval?', answer: 'Quadrupling n cuts the Margin of Error in half because SE scales with 1/√n.' }],
      relatedTools: ['z-score-percentile-calculator', 'standard-deviation-variance-calculator'],
      keywords: ['confidence interval', 'margin of error', 'standard error', 'statistics'],
    }
  );

  // 5. Cohen's d Effect Size Calculator
  reg(
    'कोहेन डी (Cohen’s d) प्रभाव आकार कैलकुलेटर',
    'दो समूहों के बीच मानकीकृत प्रभाव आकार (Cohen’s d और Hedges’ g) की गणना करें।',
    {
      id: 'cohens-d-effect-size-calculator',
      name: "Cohen's d Effect Size Calculator",
      category: 'statistics',
      subcategory: 'Inference & Hypothesis',
      resultLayout: 'statistics',
      shortDescription: "Compute Cohen's d, pooled standard deviation, and Hedges' g bias-corrected effect size across two independent groups.",
      fullDescription: "Measures the practical magnitude of difference between two group means relative to their pooled standard deviation using Cohen's d and small-sample-corrected Hedges' g.",
      purpose: 'Quantify practical significance beyond p-values.',
      whatIsItUsedFor: 'Psychology experiments, clinical trials, meta-analyses, and education research.',
      whyIsItUseful: 'Clearly separates statistical sample-size artifacts from real standardized effect size.',
      whoShouldUseIt: 'Academic researchers, biostatisticians, and A/B test evaluators.',
      howItWorks: 'Computes pooled SD = √[((n₁−1)s₁² + (n₂−1)s₂²) / (n₁ + n₂ − 2)] and d = (M₁ − M₂) / SD_pooled.',
      howToUseIt: 'Enter Mean, SD, and Sample Size (n ≥ 2) for both Group 1 and Group 2.',
      formula: "d = (M₁ − M₂) / SD_pooled",
      calculationExplanation: "Applies sample-weighted pooled variance and Hedges' small-sample J-correction.",
      resultInterpretation: 'Benchmarks: |d| ≈ 0.2 small, 0.5 medium, ≥ 0.8 large effect.',
      inputs: [
        { name: 'm1', label: 'Group 1 Mean (M₁)', type: 'number', defaultValue: 82, step: 'any', required: true },
        { name: 's1', label: 'Group 1 SD (s₁)', type: 'number', defaultValue: 10, min: 0.0001, step: 'any', required: true },
        { name: 'n1', label: 'Group 1 Size (n₁)', type: 'number', defaultValue: 30, min: 2, step: 1, required: true },
        { name: 'm2', label: 'Group 2 Mean (M₂)', type: 'number', defaultValue: 74, step: 'any', required: true },
        { name: 's2', label: 'Group 2 SD (s₂)', type: 'number', defaultValue: 11, min: 0.0001, step: 'any', required: true },
        { name: 'n2', label: 'Group 2 Size (n₂)', type: 'number', defaultValue: 30, min: 2, step: 1, required: true },
      ],
      outputDefinitions: [{ name: "Cohen's d", description: 'Standardized mean difference.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'm1', label: 'Group 1 Mean' },
          { name: 's1', label: 'Group 1 SD', gtZero: true },
          { name: 'n1', label: 'Group 1 Size', min: 2, integer: true },
          { name: 'm2', label: 'Group 2 Mean' },
          { name: 's2', label: 'Group 2 SD', gtZero: true },
          { name: 'n2', label: 'Group 2 Size', min: 2, integer: true },
        ]),
      calculate: (inp) => {
        const m1 = Number(inp.m1), s1 = Number(inp.s1), n1 = Number(inp.n1);
        const m2 = Number(inp.m2), s2 = Number(inp.s2), n2 = Number(inp.n2);
        const res = computeCohensD(m1, s1, n1, m2, s2, n2);
        return {
          layoutCategory: 'statistics',
          primary: {
            label: "Cohen's d Effect Size",
            value: fmtRaw(res.cohensD, 4),
            subtitle: `${res.magnitude} · Hedges' g = ${fmtRaw(res.hedgesG, 4)}`,
          },
          secondaryMetrics: [
            { label: 'Pooled SD', value: fmtRaw(res.pooledSd, 4), highlight: true },
            { label: "Hedges' g", value: fmtRaw(res.hedgesG, 4) },
            { label: 'Effect Magnitude', value: res.magnitude },
          ],
          formula: 'd = (M₁ − M₂) / √[((n₁−1)s₁² + (n₂−1)s₂²)/(n₁+n₂−2)]',
          substitutedFormula: `(${m1} − ${m2}) / ${fmtRaw(res.pooledSd, 4)}`,
          steps: [
            { step: 1, title: 'Pooled SD', expression: `√[(${n1 - 1}×${s1}² + ${n2 - 1}×${s2}²)/${n1 + n2 - 2}]`, result: fmtRaw(res.pooledSd, 4) },
            { step: 2, title: "Compute Cohen's d & Hedges' g", expression: `(${m1 - m2}) / ${fmtRaw(res.pooledSd, 4)}`, result: fmtRaw(res.cohensD, 4) },
          ],
          intermediateValues: [{ label: 'Degrees of Freedom', value: String(n1 + n2 - 2) }],
          interpretation: `Group means differ by ${Math.abs(res.cohensD).toFixed(2)} pooled standard deviations (${res.magnitude}).`,
          roundingNote: 'Rounded to 4 decimal places.',
          assumptions: ['Independent groups with roughly comparable variances.'],
          limitations: ['Extremely skewed outcomes or unequal variances may need Glass’s delta or non-parametric measures.'],
        };
      },
      exampleInputs: [
        { title: 'Instructional Study', inputs: { m1: 82, s1: 10, n1: 30, m2: 74, s2: 11, n2: 30 }, explanation: 'Difference of 8 points over ~10.5 pooled SD yields a medium/large d ≈ 0.76.' },
        { title: 'Small Intervention', inputs: { m1: 52, s1: 8, n1: 50, m2: 50, s2: 8, n2: 50 }, explanation: '2-unit shift over SD 8 produces small effect d = 0.25.' },
      ],
      benefits: ["Includes Hedges' g correction", 'Automatic effect magnitude classification'],
      applications: ['Meta-analysis synthesis', 'Power & sample size planning'],
      limitations: ['Uses pooled variance across both samples.'],
      accuracyNotes: ['Exact textbook formula.'],
      commonMistakes: ['Averaging variances directly when group sizes n₁ and n₂ are unequal.'],
      faqs: [{ question: "When should I report Hedges' g?", answer: "Hedges' g slightly corrects upward bias in Cohen's d when total sample sizes are small (< 50)." }],
      relatedTools: ['confidence-interval-mean-calculator', 'standard-deviation-variance-calculator'],
      keywords: ['cohens d', 'hedges g', 'effect size', 'pooled standard deviation'],
    }
  );

  // 6. IRR Internal Rate of Return Calculator
  reg(
    'IRR आंतरिक प्रतिफल दर (Internal Rate of Return) कैलकुलेटर',
    'प्रारंभिक निवेश और आवधिक नकदी प्रवाह (Cashflows) से सटीक IRR प्रतिशत और शुद्ध लाभ निकालें।',
    {
      id: 'irr-cashflow-calculator',
      name: 'IRR (Internal Rate of Return) Calculator',
      category: 'finance',
      subcategory: 'Investments & Capital Budgeting',
      resultLayout: 'financial',
      shortDescription: 'Solve Internal Rate of Return (IRR %) and verify NPV = 0 across comma-separated periodic investment cash flows.',
      fullDescription: 'Computes the annualized or per-period Internal Rate of Return (IRR) where the Net Present Value (NPV) of sequential cash flows equals zero, complete with NPV verification check.',
      purpose: 'Evaluate investment profitability and project hurdle rate clearance.',
      whatIsItUsedFor: 'Private equity, venture capital, real estate flips, CAPEX decisions, and SaaS payback analysis.',
      whyIsItUseful: 'Handles irregular positive and negative cash flow streams without Excel.',
      whoShouldUseIt: 'Founders, CFOs, financial analysts, and real estate investors.',
      howItWorks: 'Solves Σ [CF_t / (1 + IRR)^t] = 0 numerically via 100-iteration bisection.',
      howToUseIt: 'Enter comma-separated cash flows starting at Period 0 (usually negative outflow, e.g., -10000, 3500, 4200, 5000).',
      formula: 'NPV = Σ CF_t / (1 + IRR)^t = 0',
      calculationExplanation: 'Requires at least one cash outflow (<0) and one inflow (>0) so an internal discount root exists.',
      resultInterpretation: 'Projects whose IRR exceeds your cost of capital (WACC) generate positive economic value.',
      inputs: [
        { name: 'cashflows', label: 'Periodic Cash Flows (Comma-Separated)', type: 'text', defaultValue: '-10000, 3500, 4200, 5000', placeholder: '-10000, 3500, 4200, 5000', required: true },
        { name: 'currency', label: 'Display Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }] },
      ],
      outputDefinitions: [{ name: 'Internal Rate of Return (IRR)', description: 'Per-period discount rate yielding NPV = 0.' }],
      validate: (inp) => {
        const parsed = parseCashflowList(String(inp.cashflows ?? ''));
        return { valid: parsed.valid, errors: parsed.valid ? {} : { cashflows: parsed.error || 'Invalid cash flows.' } };
      },
      calculate: (inp) => {
        const cur = String(inp.currency || '$');
        const parsed = parseCashflowList(String(inp.cashflows ?? ''));
        const res = solveIrrCashflows(parsed.cashflows);
        const scheduleRows = parsed.cashflows.map((cf, idx) => [
          `Period ${idx}`,
          formatMoneyIntl(cf, cur),
          formatMoneyIntl(cf / Math.pow(1 + res.irrPct / 100, idx), cur),
        ]);
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Internal Rate of Return (IRR)',
            value: res.converged ? `${res.irrPct.toFixed(2)}%` : 'No Real Root',
            subtitle: `Net Profit: ${formatMoneyIntl(res.netProfit, cur)} across ${parsed.cashflows.length} periods`,
          },
          secondaryMetrics: [
            { label: 'Total Cash Inflows', value: formatMoneyIntl(res.totalInflow, cur), highlight: true },
            { label: 'Total Cash Outflows', value: formatMoneyIntl(res.totalOutflow, cur) },
            { label: 'Net Undiscounted Profit', value: formatMoneyIntl(res.netProfit, cur) },
          ],
          formula: 'Σ [CF_t / (1 + IRR)^t] = 0',
          substitutedFormula: `Cashflows = [${parsed.cashflows.join(', ')}]`,
          steps: [
            { step: 1, title: 'Bracket Root & Bisect', expression: 'Solve NPV(r) = 0', result: `${res.irrPct.toFixed(4)}%` },
            { step: 2, title: 'Verify NPV at IRR', expression: 'Σ Discounted CFs', result: formatMoneyIntl(res.npvAtIrr, cur) },
          ],
          intermediateValues: [{ label: 'Residual NPV Check', value: res.npvAtIrr.toFixed(6) }],
          interpretation: 'Compare IRR against your benchmark hurdle rate; non-conventional alternating signs can yield multiple theoretical roots.',
          roundingNote: 'IRR displayed to 2 decimal places per period.',
          assumptions: ['Cash flows occur at uniform period boundaries.'],
          limitations: ['Non-standard projects with multiple sign reversals may have more than one mathematical IRR.'],
          scheduleTable: {
            title: 'Discounted Cash Flow Proof Table',
            columns: ['Period', 'Nominal Cash Flow', 'Present Value @ IRR'],
            rows: scheduleRows,
          },
        };
      },
      exampleInputs: [
        { title: '3-Year Project Investment', inputs: { cashflows: '-10000, 3500, 4200, 5000', currency: '$' }, explanation: 'Investing 10,000 returning 12,700 total yields ~12.06% IRR per period.' },
        { title: 'Uniform Annuity Return', inputs: { cashflows: '-50000, 20000, 20000, 20000', currency: '$' }, explanation: 'Three equal 20,000 inflows on 50,000 cost equals ~9.70% IRR.' },
      ],
      benefits: ['Full PV verification table', 'Supports any number of cash flow periods'],
      applications: ['Capital budgeting', 'Private deal screening'],
      limitations: ['Assumes interim cash flows reinvest at IRR.'],
      accuracyNotes: ['100-iteration bisection solves NPV to < 1e-8 precision.'],
      commonMistakes: ['Forgetting the minus sign on initial investment CF₀.'],
      faqs: [{ question: 'Why is a negative CF₀ required?', answer: 'IRR solves the break-even yield between outflows (negative) and inflows (positive).' }],
      relatedTools: ['cagr-calculator', 'roi-calculator'],
      keywords: ['irr calculator', 'internal rate of return', 'npv cashflow', 'capital budgeting'],
    }
  );

  // 7. WACC Weighted Average Cost of Capital Calculator
  reg(
    'WACC पूंजी की भारित औसत लागत (Cost of Capital)',
    'इक्विटी, ऋण और कॉर्पोरेट टैक्स दर से कंपनी की सटीक WACC छूट दर (%) निकालें।',
    {
      id: 'wacc-cost-of-capital-calculator',
      name: 'WACC (Weighted Average Cost of Capital) Calculator',
      category: 'finance',
      subcategory: 'Corporate Finance & Valuation',
      resultLayout: 'financial',
      shortDescription: 'Calculate Weighted Average Cost of Capital (WACC %), capital structure weights, and after-tax cost of debt for DCF and NPV modeling.',
      fullDescription: 'Computes corporate hurdle rate WACC = (E/V)×Re + (D/V)×Rd×(1 − Tc), accounting for debt tax shield across market-value equity and total debt.',
      purpose: 'Establish the minimum discount/hurdle rate for DCF valuation and IRR screening.',
      whatIsItUsedFor: 'Corporate valuation, capital budgeting, M&A modeling, and MBA finance coursework.',
      whyIsItUseful: 'Displays capital weights and after-tax cost of debt alongside final WACC.',
      whoShouldUseIt: 'Financial analysts, CFOs, equity researchers, and finance students.',
      howItWorks: 'WACC = (E/(E+D))×CostOfEquity + (D/(E+D))×CostOfDebt×(1 − TaxRate).',
      howToUseIt: 'Enter market value of Equity, total Debt, Cost of Equity %, pre-tax Cost of Debt %, and corporate Tax Rate %.',
      formula: 'WACC = (E/V)·Re + (D/V)·Rd·(1 − T)',
      calculationExplanation: 'Requires total capital (E + D) > 0.',
      resultInterpretation: 'Projects whose IRR exceeds WACC create net enterprise value.',
      inputs: [
        { name: 'equity', label: 'Market Value of Equity (E)', type: 'number', defaultValue: 600000, min: 0, step: 'any', required: true },
        { name: 'debt', label: 'Market Value of Debt (D)', type: 'number', defaultValue: 400000, min: 0, step: 'any', required: true },
        { name: 're', label: 'Cost of Equity Re (%)', type: 'number', defaultValue: 11, min: 0, max: 100, step: 'any', required: true },
        { name: 'rd', label: 'Pre-Tax Cost of Debt Rd (%)', type: 'number', defaultValue: 6, min: 0, max: 100, step: 'any', required: true },
        { name: 'tax', label: 'Corporate Tax Rate (%)', type: 'number', defaultValue: 25, min: 0, max: 80, step: 'any', required: true },
        { name: 'currency', label: 'Display Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }] },
      ],
      outputDefinitions: [{ name: 'WACC', description: 'Blended after-tax cost of capital (%).' }],
      validate: (inp) => {
        const base = validateNumbers(inp, [
          { name: 'equity', label: 'Equity', min: 0 },
          { name: 'debt', label: 'Debt', min: 0 },
          { name: 're', label: 'Cost of Equity (%)', min: 0, max: 100 },
          { name: 'rd', label: 'Cost of Debt (%)', min: 0, max: 100 },
          { name: 'tax', label: 'Tax Rate (%)', min: 0, max: 80 },
        ]);
        if (base.valid && Number(inp.equity) + Number(inp.debt) <= 0) {
          base.valid = false;
          base.errors.equity = 'Total capital (Equity + Debt) must be greater than 0.';
        }
        return base;
      },
      calculate: (inp) => {
        const cur = String(inp.currency || '$');
        const eq = Number(inp.equity), debt = Number(inp.debt), re = Number(inp.re), rd = Number(inp.rd), tax = Number(inp.tax);
        const res = computeWaccCostOfCapital(eq, debt, re, rd, tax);
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Weighted Average Cost of Capital (WACC)',
            value: `${res.waccPct.toFixed(3)}%`,
            subtitle: `Equity Weight ${res.equityWeightPct.toFixed(1)}% · Debt Weight ${res.debtWeightPct.toFixed(1)}% · After-Tax Rd ${res.afterTaxDebtPct.toFixed(2)}%`,
          },
          secondaryMetrics: [
            { label: 'Total Firm Capital (V)', value: formatMoneyIntl(res.totalCapital, cur), highlight: true },
            { label: 'After-Tax Cost of Debt', value: `${res.afterTaxDebtPct.toFixed(3)}%` },
            { label: 'Equity / Debt Split', value: `${res.equityWeightPct.toFixed(1)}% / ${res.debtWeightPct.toFixed(1)}%` },
          ],
          formula: 'WACC = (E/V)·Re + (D/V)·Rd·(1 − T)',
          substitutedFormula: `(${res.equityWeightPct.toFixed(1)}% × ${re}%) + (${res.debtWeightPct.toFixed(1)}% × ${res.afterTaxDebtPct.toFixed(2)}%)`,
          steps: [
            { step: 1, title: 'Calculate After-Tax Cost of Debt', expression: `${rd}% × (1 − ${tax / 100})`, result: `${res.afterTaxDebtPct.toFixed(3)}%` },
            { step: 2, title: 'Blend Equity & Debt Weights', expression: `${(res.equityWeightPct / 100).toFixed(3)}×${re}% + ${(res.debtWeightPct / 100).toFixed(3)}×${res.afterTaxDebtPct.toFixed(2)}%`, result: `${res.waccPct.toFixed(3)}%` },
          ],
          intermediateValues: [{ label: 'Tax Shield Reduction', value: `${(rd - res.afterTaxDebtPct).toFixed(2)}%` }],
          interpretation: 'Use WACC as your discount rate in the NPV Calculator or benchmark against project IRR.',
          roundingNote: 'Rounded to 3 decimal places.',
          assumptions: ['Stable target capital structure and interest deductibility.'],
          limitations: ['Preferred stock tranches are excluded unless folded into equity weight.'],
        };
      },
      exampleInputs: [
        { title: 'Balanced 60/40 Capital Structure', inputs: { equity: 600000, debt: 400000, re: 11, rd: 6, tax: 25, currency: '$' }, explanation: '60%×11% + 40%×4.5% = 8.400% WACC.' },
        { title: 'Debt-Light Tech Equity', inputs: { equity: 900000, debt: 100000, re: 12, rd: 5, tax: 21, currency: '$' }, explanation: '90% equity weight pulls WACC up near 11.195%.' },
      ],
      benefits: ['Accounts for corporate tax shield', 'Multi-currency ready'],
      applications: ['DCF & NPV discounting', 'Capital structure optimization'],
      limitations: ['Uses single blended cost of debt.'],
      accuracyNotes: ['Standard corporate finance formula.'],
      commonMistakes: ['Using book equity instead of market capitalization E.'],
      faqs: [{ question: 'Why is debt cost multiplied by (1 - tax)?', answer: 'Interest expenses are typically tax-deductible, creating a corporate tax shield.' }],
      relatedTools: ['irr-cashflow-calculator', 'npv-calculator'],
      keywords: ['wacc calculator', 'weighted average cost of capital', 'hurdle rate'],
    }
  );

  // 8. Lease vs Buy Calculator
  reg(
    'लीज बनाम खरीद (Lease vs Buy) तुलना कैलकुलेटर',
    'वाहन या उपकरण को खरीदने बनाम लीज पर लेने की शुद्ध लागत की तुलना करें।',
    {
      id: 'lease-vs-buy-calculator',
      name: 'Lease vs. Buy Cost Comparison Calculator',
      category: 'finance',
      subcategory: 'Loans & Decisions',
      resultLayout: 'financial',
      shortDescription: 'Compare net out-of-pocket cost of financing and owning an asset (after resale value) against leasing over the same term.',
      fullDescription: 'Evaluates total cash spent on down payment + loan EMIs minus expected end-of-term resale equity against lease due-at-signing + total lease payments.',
      purpose: 'Make objective lease-or-buy financial comparisons for vehicles or equipment.',
      whatIsItUsedFor: 'Car shopping, fleet leasing vs ownership, and business equipment acquisition.',
      whyIsItUseful: 'Factors in asset resale equity so purchasing is not unfairly compared on gross cash flow alone.',
      whoShouldUseIt: 'Car buyers, small business owners, and procurement teams.',
      howItWorks: 'Net Buy Cost = Down Payment + (Loan EMI × Months) − Resale Value; Lease Cost = Due at Signing + (Lease Payment × Months).',
      howToUseIt: 'Enter price, down payment, APR, term in months, estimated end value, and competing lease numbers.',
      formula: 'Buy Net Cost = Down + ΣLoan − Residual; Lease Cost = Signing + ΣLease',
      calculationExplanation: 'Computes amortized monthly loan payment and subtracts projected resale value from gross cash outlay.',
      resultInterpretation: 'Lower net cost wins financially, assuming resale value estimate is realistic.',
      inputs: [
        { name: 'price', label: 'Asset Purchase Price', type: 'number', defaultValue: 35000, min: 0.01, step: 'any', required: true },
        { name: 'down', label: 'Buy Down Payment', type: 'number', defaultValue: 5000, min: 0, step: 'any', required: true },
        { name: 'apr', label: 'Loan APR (%)', type: 'number', defaultValue: 6.5, min: 0, max: 50, step: 'any', required: true },
        { name: 'months', label: 'Term (Months)', type: 'number', defaultValue: 36, min: 1, max: 120, step: 1, required: true },
        { name: 'endValue', label: 'Expected Resale Value After Term', type: 'number', defaultValue: 21000, min: 0, step: 'any', required: true },
        { name: 'leaseMonthly', label: 'Monthly Lease Payment', type: 'number', defaultValue: 440, min: 0, step: 'any', required: true },
        { name: 'leaseSigning', label: 'Lease Due at Signing', type: 'number', defaultValue: 3000, min: 0, step: 'any', required: true },
        { name: 'currency', label: 'Display Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }] },
      ],
      outputDefinitions: [{ name: 'Financial Recommendation', description: 'Net savings comparing Buy vs Lease.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'price', label: 'Purchase Price', gtZero: true },
          { name: 'down', label: 'Down Payment', min: 0 },
          { name: 'apr', label: 'Loan APR', min: 0, max: 50 },
          { name: 'months', label: 'Term Months', min: 1, max: 120, integer: true },
          { name: 'endValue', label: 'Expected Resale Value', min: 0 },
          { name: 'leaseMonthly', label: 'Monthly Lease Payment', min: 0 },
          { name: 'leaseSigning', label: 'Lease Due at Signing', min: 0 },
        ]),
      calculate: (inp) => {
        const cur = String(inp.currency || '$');
        const price = Number(inp.price), down = Number(inp.down), apr = Number(inp.apr), months = Number(inp.months);
        const endVal = Number(inp.endValue), leaseMo = Number(inp.leaseMonthly), leaseSign = Number(inp.leaseSigning);
        const res = computeLeaseVsBuy(price, down, apr, months, endVal, leaseMo, leaseSign);
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Better Net Value',
            value: res.recommendation === 'Even' ? 'Nearly Equal' : `${res.recommendation} Saves ${formatMoneyIntl(res.savingsAmount, cur)}`,
            subtitle: `Buy Net Cost: ${formatMoneyIntl(res.buyNetCost, cur)} vs Lease Total: ${formatMoneyIntl(res.leaseTotalCost, cur)}`,
          },
          secondaryMetrics: [
            { label: 'Buy Net Cost (After Resale)', value: formatMoneyIntl(res.buyNetCost, cur), highlight: res.recommendation === 'Buy' },
            { label: 'Lease Total Outflow', value: formatMoneyIntl(res.leaseTotalCost, cur), highlight: res.recommendation === 'Lease' },
            { label: 'Monthly Loan Payment', value: formatMoneyIntl(res.buyMonthlyLoan, cur) },
          ],
          formula: 'BuyNet = Down + (EMI × n) − Resale; LeaseTotal = Signing + (Lease × n)',
          substitutedFormula: `Price=${price}, Down=${down}, APR=${apr}%, ${months}m, EndVal=${endVal}`,
          steps: [
            { step: 1, title: 'Calculate Loan EMI & Net Buy Cost', expression: `EMI=${formatMoneyIntl(res.buyMonthlyLoan, cur)} × ${months} − ${formatMoneyIntl(endVal, cur)}`, result: formatMoneyIntl(res.buyNetCost, cur) },
            { step: 2, title: 'Calculate Lease Cost', expression: `${formatMoneyIntl(leaseSign, cur)} + ${formatMoneyIntl(leaseMo, cur)} × ${months}`, result: formatMoneyIntl(res.leaseTotalCost, cur) },
          ],
          intermediateValues: [{ label: 'Savings Gap', value: formatMoneyIntl(res.savingsAmount, cur) }],
          interpretation: 'Buying generally wins longer-term once the vehicle loan is paid off, while leasing lowers short-term monthly cash commitment.',
          roundingNote: 'Formatted to currency precision.',
          assumptions: ['Excludes variable insurance, sales tax variations, and excess mileage fees.'],
          limitations: ['Actual resale value fluctuates with market depreciation and mileage.'],
        };
      },
      exampleInputs: [
        { title: '36-Month SUV Comparison', inputs: { price: 35000, down: 5000, apr: 6.5, months: 36, endValue: 21000, leaseMonthly: 440, leaseSigning: 3000, currency: '$' }, explanation: 'Strong resale equity ($21,000) makes buying more economical overall.' },
        { title: 'Promotional Low Lease Deal', inputs: { price: 35000, down: 5000, apr: 8, months: 36, endValue: 16000, leaseMonthly: 299, leaseSigning: 2000, currency: '$' }, explanation: 'Subsidized $299 lease beats high depreciation.' },
      ],
      benefits: ['Accounts for vehicle resale equity', 'Multi-currency ready'],
      applications: ['Personal vehicle acquisition', 'Equipment budgeting'],
      limitations: ['Does not include opportunity cost of invested down payment.'],
      accuracyNotes: ['Standard loan amortization math.'],
      commonMistakes: ['Comparing gross monthly payments without subtracting end-of-term ownership equity.'],
      faqs: [{ question: 'Should expected resale value be optimistic?', answer: 'Use conservative 3-year trade-in depreciation benchmarks (~50–60% retained) to avoid overestimating buy savings.' }],
      relatedTools: ['car-loan-calculator', 'emi-calculator'],
      keywords: ['lease vs buy', 'car lease calculator', 'buy or lease'],
    }
  );

  // 9. Fisher Exact Real Interest Rate Calculator
  reg(
    'वास्तविक ब्याज दर (Fisher Real Interest Rate) कैलकुलेटर',
    'मुद्रास्फीति (Inflation) को समायोजित करने के बाद सटीक वास्तविक प्रतिफल दर निकालें।',
    {
      id: 'fisher-real-interest-rate-calculator',
      name: 'Fisher Real Interest Rate Calculator',
      category: 'finance',
      subcategory: 'Investments & Macroeconomics',
      resultLayout: 'financial',
      shortDescription: 'Calculate exact inflation-adjusted real return via the Fisher equation (1 + i)/(1 + π) − 1 and compare to nominal approximation.',
      fullDescription: 'Applies Irving Fisher’s exact formula to reveal true purchasing-power return after accounting for inflation, highlighting the error in simple subtraction (i − π) under higher inflation.',
      purpose: 'Measure genuine purchasing-power growth of savings or bond yields.',
      whatIsItUsedFor: 'Bond analysis, retirement purchasing-power modeling, and macroeconomics.',
      whyIsItUseful: 'Avoids overstating real returns when inflation and interest rates are elevated.',
      whoShouldUseIt: 'Investors, economists, retirees, and finance students.',
      howItWorks: 'r_real = (1 + nominal) / (1 + inflation) − 1.',
      howToUseIt: 'Enter nominal annual interest rate (%) and annual inflation rate (%).',
      formula: 'r = ((1 + i) / (1 + π)) − 1',
      calculationExplanation: 'Divides gross nominal accumulation by gross price inflation factor.',
      resultInterpretation: 'Negative real rate means savings lose purchasing power even though nominal account balance rises.',
      inputs: [
        { name: 'nominal', label: 'Nominal Interest / Return (%)', type: 'number', defaultValue: 8.5, min: -99, max: 500, step: 'any', required: true },
        { name: 'inflation', label: 'Annual Inflation Rate (%)', type: 'number', defaultValue: 5.2, min: -90, max: 500, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Exact Real Interest Rate', description: 'True purchasing-power annual rate (%).' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'nominal', label: 'Nominal Rate (%)', min: -99, max: 500 },
          { name: 'inflation', label: 'Inflation Rate (%)', min: -90, max: 500 },
        ]),
      calculate: (inp) => {
        const nom = Number(inp.nominal), inf = Number(inp.inflation);
        const res = computeFisherRealInterestRate(nom, inf);
        return {
          layoutCategory: 'financial',
          primary: {
            label: 'Exact Real Interest Rate (Fisher)',
            value: `${res.exactRealPct.toFixed(3)}%`,
            subtitle: `Approximate (i − π): ${res.approxRealPct.toFixed(3)}% · Compounding Gap: ${res.purchasingPowerDelta.toFixed(3)}%`,
          },
          secondaryMetrics: [
            { label: 'Approx Real Rate (i − π)', value: `${res.approxRealPct.toFixed(3)}%`, highlight: true },
            { label: 'Approximation Error', value: `${Math.abs(res.purchasingPowerDelta).toFixed(3)}%` },
          ],
          formula: 'r_real = (1 + i)/(1 + π) − 1',
          substitutedFormula: `(1 + ${(nom / 100).toFixed(4)}) / (1 + ${(inf / 100).toFixed(4)}) − 1`,
          steps: [{ step: 1, title: 'Apply Fisher Ratio', expression: `${(1 + nom / 100).toFixed(4)} / ${(1 + inf / 100).toFixed(4)} − 1`, result: `${res.exactRealPct.toFixed(3)}%` }],
          intermediateValues: [{ label: 'Status', value: res.exactRealPct >= 0 ? 'Gaining Purchasing Power' : 'Losing Purchasing Power' }],
          interpretation: res.exactRealPct >= 0 ? 'Investments outpace consumer price inflation.' : 'Inflation exceeds nominal return; real purchasing power shrinks.',
          roundingNote: 'Displayed to 3 decimal places.',
          assumptions: ['Annual pre-tax rates compounded uniformly.'],
          limitations: ['Pre-tax computation; subtract tax drag from nominal rate first for after-tax real return.'],
        };
      },
      exampleInputs: [
        { title: 'Standard Bond Return', inputs: { nominal: 8.5, inflation: 5.2 }, explanation: 'Nominal 8.5% minus 5.2% inflation is ~3.30% approx, 3.137% exact Fisher.' },
        { title: 'Negative Real Yield', inputs: { nominal: 3.0, inflation: 6.0 }, explanation: '3% bank deposit against 6% inflation loses ~2.83% purchasing power yearly.' },
      ],
      benefits: ['Reveals exact compounding drag', 'Supports negative rates / deflation'],
      applications: ['Fixed deposit evaluation', 'Retirement inflation modeling'],
      limitations: ['Uses CPI/inflation estimate as a uniform rate.'],
      accuracyNotes: ['Exact Fisher identity.'],
      commonMistakes: ['Subtracting inflation directly when rates exceed ~5–10%.'],
      faqs: [{ question: 'Why does Fisher formula differ from i - π?', answer: 'Because both principal and earned interest are eroded by inflation simultaneously.' }],
      relatedTools: ['inflation-calculator', 'cagr-calculator'],
      keywords: ['fisher equation', 'real interest rate', 'inflation adjusted return'],
    }
  );

  // 10. World Meeting Time Overlap Planner
  reg(
    'वैश्विक मीटिंग समय क्षेत्र (World Time Overlap) प्लानर',
    'तीन वैश्विक टीम समय क्षेत्रों (UTC ऑफ़सेट) के बीच साझा कार्य घंटों (09:00–18:00) का सटीक समय खोजें।',
    {
      id: 'world-meeting-time-overlap-planner',
      name: 'World Meeting Time Overlap Planner',
      category: 'date-time',
      subcategory: 'Time Zones & Scheduling',
      resultLayout: 'date-time',
      shortDescription: 'Find overlapping 09:00–18:00 business working hours across up to three global UTC time zone offsets.',
      fullDescription: 'Evaluates all 48 half-hour slots across the 24-hour UTC clock to identify exact shared working windows where three international teams are simultaneously within standard 09:00–18:00 business hours.',
      purpose: 'Schedule cross-continental remote meetings fairly without manual clock errors.',
      whatIsItUsedFor: 'Global engineering standups, client calls across US/EU/India/APAC, and webinar timing.',
      whyIsItUseful: 'Handles half-hour UTC zones cleanly (such as UTC+5.5 for India and UTC+9.5 for Adelaide).',
      whoShouldUseIt: 'Remote distributed teams, project managers, and international educators.',
      howItWorks: 'Tests every 30-minute UTC slot u ∈ [0, 24) and checks 9 ≤ ((u + offset) mod 24) < 18 for all three participants.',
      howToUseIt: 'Enter decimal UTC offsets (e.g., -5 for US EST, 0 for London, 5.5 for IST, 9 for Tokyo).',
      formula: 'LocalHour = (UTC + Offset) mod 24 ∈ [9, 18)',
      calculationExplanation: 'Scans 30-minute intervals to accommodate half-hour world time zones accurately.',
      resultInterpretation: 'If overlap equals 0 hours, teams span opposite sides of the globe and require rotating off-hour slots.',
      inputs: [
        { name: 'offsetA', label: 'Team A UTC Offset (Hours)', type: 'number', defaultValue: -5, min: -12, max: 14, step: 0.5, required: true },
        { name: 'offsetB', label: 'Team B UTC Offset (Hours)', type: 'number', defaultValue: 0, min: -12, max: 14, step: 0.5, required: true },
        { name: 'offsetC', label: 'Team C UTC Offset (Hours)', type: 'number', defaultValue: 5.5, min: -12, max: 14, step: 0.5, required: true },
      ],
      outputDefinitions: [{ name: 'Shared Business Window', description: 'Total overlapping hours and UTC slot.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'offsetA', label: 'Team A UTC Offset', min: -12, max: 14 },
          { name: 'offsetB', label: 'Team B UTC Offset', min: -12, max: 14 },
          { name: 'offsetC', label: 'Team C UTC Offset', min: -12, max: 14 },
        ]),
      calculate: (inp) => {
        const a = Number(inp.offsetA), b = Number(inp.offsetB), c = Number(inp.offsetC);
        const res = computeWorldMeetingOverlap(a, b, c);
        return {
          layoutCategory: 'date-time',
          primary: {
            label: 'Shared 09:00–18:00 Overlap',
            value: res.overlapHours > 0 ? `${res.overlapHours} hrs/day` : '0 hrs (No 9–6 Overlap)',
            subtitle: res.utcWindows.length > 0 ? `Recommended Window: ${res.utcWindows.join(', ')}` : 'Spread across >9 hours; consider async or rotating early/late call.',
          },
          secondaryMetrics: [
            { label: 'UTC Window(s)', value: res.utcWindows.join(', ') || 'None', highlight: true },
            { label: 'First Overlap Slot Local Times', value: res.participantSlots },
          ],
          formula: '9 <= ((UTC + offset) mod 24) < 18',
          substitutedFormula: `Offsets = [${a}, ${b}, ${c}]`,
          steps: [{ step: 1, title: 'Scan 48 Half-Hour UTC Slots', expression: 'Check 09:00–18:00 intersection', result: `${res.overlapHours} hrs` }],
          intermediateValues: [{ label: 'Sample Start Times', value: res.participantSlots }],
          interpretation: res.overlapHours > 0 ? 'All three locations fall inside standard office hours during the highlighted UTC range.' : 'Teams have zero simultaneous 9-to-6 overlap.',
          roundingNote: 'Evaluated at 30-minute granularity.',
          assumptions: ['Assumes 09:00–18:00 local workday without DST adjustment unless added to offset.'],
          limitations: ['Verify active Daylight Saving Time rules before sending recurring calendar invites.'],
        };
      },
      exampleInputs: [
        { title: 'NYC + London + India', inputs: { offsetA: -5, offsetB: 0, offsetC: 5.5 }, explanation: 'NYC (07:30? No, 9am NYC = 14:00 UTC = 19:30 IST). Here 0 hours strict 9-6 overlap!' },
        { title: 'London + Berlin + India', inputs: { offsetA: 0, offsetB: 1, offsetC: 5.5 }, explanation: '09:00–12:30 UTC works seamlessly inside business hours for all three.' },
      ],
      benefits: ['Supports UTC+5:30 / half-hour offsets', 'Shows exact local times at overlap start'],
      applications: ['Remote team standups', 'Client scheduling'],
      limitations: ['Static 09:00–18:00 workday assumption.'],
      accuracyNotes: ['Exact modular clock arithmetic.'],
      commonMistakes: ['Forgetting temporary DST shifts (+1h in US/EU summer).'],
      faqs: [{ question: 'How do I enter India Standard Time (IST)?', answer: 'Enter 5.5 for UTC+05:30.' }],
      relatedTools: ['time-duration-calculator', 'date-difference-calculator'],
      keywords: ['meeting time overlap', 'timezone planner', 'utc overlap calculator'],
    }
  );

  // 11. Gregorian to Julian Day (JD & MJD) Converter
  reg(
    'जूलियन दिवस (Julian Day & MJD) कन्वर्टर',
    'किसी भी ग्रेगोरियन तारीख (YYYY-MM-DD) को खगोलीय जूलियन दिवस संख्या (JD), MJD और वर्ष के दिन में बदलें।',
    {
      id: 'julian-day-mjd-converter',
      name: 'Julian Day (JD & MJD) Astronomical Converter',
      category: 'date-time',
      subcategory: 'Calendars & Astronomy',
      resultLayout: 'date-time',
      shortDescription: 'Convert any calendar YYYY-MM-DD date to Astronomical Julian Day Number (JD), Modified Julian Day (MJD), weekday, and Day-of-Year.',
      fullDescription: 'Computes continuous Astronomical Julian Day Numbers (counted from noon Jan 1, 4713 BC proleptic Julian calendar) and Modified Julian Days (JD − 2400000.5) used by NASA, astronomers, and satellite ephemeris tables.',
      purpose: 'Convert human calendar dates into continuous day counts for scientific work.',
      whatIsItUsedFor: 'Astronomy observations, orbital mechanics, geophysical datasets, and historical interval math.',
      whyIsItUseful: 'Eliminates leap-year month irregularities when measuring intervals in days.',
      whoShouldUseIt: 'Astronomers, space researchers, satellite engineers, and physicists.',
      howItWorks: 'Applies Meeus proleptic Gregorian-to-JD algorithm for 00:00 UTC of the input date.',
      howToUseIt: 'Select or type a calendar date in YYYY-MM-DD format.',
      formula: 'MJD = JD − 2400000.5',
      calculationExplanation: 'Computes JD at 0h UTC (which ends in .5 because astronomical JD begins at Greenwich mean noon).',
      resultInterpretation: 'Day-of-Year runs 1–365 (1–366 on leap years).',
      inputs: [{ name: 'date', label: 'Gregorian Date (YYYY-MM-DD)', type: 'date', defaultValue: '2026-11-27', required: true }],
      outputDefinitions: [{ name: 'Julian Day (JD at 0h UTC)', description: 'Continuous astronomical Julian Day number.' }],
      validate: (inp) => {
        const res = gregorianToJulianDay(String(inp.date ?? ''));
        return { valid: res.valid, errors: res.valid ? {} : { date: res.error || 'Invalid date.' } };
      },
      calculate: (inp) => {
        const res = gregorianToJulianDay(String(inp.date ?? ''));
        return {
          layoutCategory: 'date-time',
          primary: {
            label: 'Julian Day Number (0h UTC)',
            value: res.jd.toFixed(1),
            subtitle: `Modified Julian Day (MJD): ${res.mjd.toFixed(1)} · ${res.weekday}`,
          },
          secondaryMetrics: [
            { label: 'Modified Julian Day (MJD)', value: res.mjd.toFixed(1), highlight: true },
            { label: 'Day of Week', value: res.weekday },
            { label: 'Day of Year (DOY)', value: `Day ${res.dayOfYear}` },
          ],
          formula: 'MJD = JD − 2,400,000.5',
          substitutedFormula: `Date = ${String(inp.date)} -> JD = ${res.jd.toFixed(1)}`,
          steps: [
            { step: 1, title: 'Compute JD (0h UTC)', expression: 'Jean Meeus Gregorian Formula', result: res.jd.toFixed(1) },
            { step: 2, title: 'Subtract 2400000.5 for MJD', expression: `${res.jd.toFixed(1)} − 2400000.5`, result: res.mjd.toFixed(1) },
          ],
          intermediateValues: [{ label: 'Epoch Basis', value: '00:00:00 UTC' }],
          interpretation: 'JD ends in .5 at midnight UTC because classical Julian days start at 12:00 noon UTC.',
          roundingNote: 'Exact half-day precision for 00:00 UTC.',
          assumptions: ['Proleptic Gregorian calendar input.'],
          limitations: ['Add UTC fraction (hours/24) to JD for exact sub-day timestamps.'],
        };
      },
      exampleInputs: [
        { title: 'J2000 Epoch Date', inputs: { date: '2000-01-01' }, explanation: 'At 00:00 UTC on Jan 1, 2000, JD = 2451544.5 and MJD = 51544.0.' },
        { title: 'Unix Epoch Date', inputs: { date: '1970-01-01' }, explanation: 'Jan 1, 1970 00:00 UTC equals JD 2440587.5 (MJD 40587.0).' },
      ],
      benefits: ['Outputs JD, MJD, weekday, and Day-of-Year', 'Matches astronomical J2000 ephemeris standard'],
      applications: ['Ephemeris time conversions', 'Remote sensing metadata'],
      limitations: ['Does not apply leap-second TT/TAI delta offsets.'],
      accuracyNotes: ['Exact Meeus algorithm.'],
      commonMistakes: ['Confusing astronomical Julian Day (2.4M+) with ordinal Day-of-Year (1–366).'],
      faqs: [{ question: 'Why does MJD use 2400000.5?', answer: 'Introduced by the Smithsonian Astrophysical Observatory in 1957 to start days at midnight with smaller 5-digit numbers.' }],
      relatedTools: ['date-difference-calculator', 'age-calculator'],
      keywords: ['julian day', 'mjd converter', 'astronomical calendar', 'day of year'],
    }
  );

  // 12. Blood Pressure MAP (Mean Arterial Pressure) Calculator
  reg(
    'रक्तचाप एवं MAP (Mean Arterial Pressure) कैलकुलेटर',
    'सिस्टोलिक और डायस्टोलिक रक्तचाप से Mean Arterial Pressure (MAP), पल्स प्रेशर और श्रेणी जानें।',
    {
      id: 'blood-pressure-map-calculator',
      name: 'Blood Pressure & Mean Arterial Pressure (MAP) Calculator',
      category: 'health-fitness',
      subcategory: 'Cardiovascular & Vitals',
      resultLayout: 'health-fitness',
      shortDescription: 'Calculate Mean Arterial Pressure (MAP), Pulse Pressure, and AHA blood pressure category from systolic and diastolic readings.',
      fullDescription: 'Calculates Mean Arterial Pressure (MAP ≈ DBP + 1/3(SBP − DBP)), which approximates average perfusion pressure during a cardiac cycle, alongside pulse pressure.',
      purpose: 'Estimate arterial perfusion pressure and track routine vitals.',
      whatIsItUsedFor: 'Health tracking, nursing/medical calculations, and cardiovascular physiology review.',
      whyIsItUseful: 'Displays MAP, pulse pressure, and classification side-by-side cleanly.',
      whoShouldUseIt: 'Adults monitoring home BP readings and healthcare students.',
      howItWorks: 'Weights diastolic phase twice because diastole occupies ~2/3 of the resting cardiac cycle: MAP = (SBP + 2×DBP)/3.',
      howToUseIt: 'Enter resting Systolic (mmHg) and Diastolic (mmHg) readings with Systolic > Diastolic.',
      formula: 'MAP = DBP + (SBP − DBP) / 3',
      calculationExplanation: 'Normal MAP typically ranges from 70 to 100 mmHg.',
      resultInterpretation: 'Consult a qualified physician before acting on any single elevated or hypotensive reading.',
      inputs: [
        { name: 'systolic', label: 'Systolic Pressure (SBP, mmHg)', type: 'number', defaultValue: 118, min: 40, max: 300, step: 1, required: true },
        { name: 'diastolic', label: 'Diastolic Pressure (DBP, mmHg)', type: 'number', defaultValue: 76, min: 20, max: 200, step: 1, required: true },
      ],
      outputDefinitions: [{ name: 'Mean Arterial Pressure (MAP)', description: 'Weighted average pressure in mmHg.' }],
      validate: (inp) => {
        const base = validateNumbers(inp, [
          { name: 'systolic', label: 'Systolic (mmHg)', min: 40, max: 300, integer: true },
          { name: 'diastolic', label: 'Diastolic (mmHg)', min: 20, max: 200, integer: true },
        ]);
        if (base.valid && Number(inp.systolic) <= Number(inp.diastolic)) {
          base.valid = false;
          base.errors.systolic = 'Systolic pressure must exceed Diastolic pressure.';
        }
        return base;
      },
      calculate: (inp) => {
        const sbp = Number(inp.systolic), dbp = Number(inp.diastolic);
        const res = computeBloodPressureMap(sbp, dbp);
        return {
          layoutCategory: 'health-fitness',
          primary: {
            label: 'Mean Arterial Pressure (MAP)',
            value: `${res.mapMmHg.toFixed(1)} mmHg`,
            subtitle: `${res.category} · Pulse Pressure = ${res.pulsePressure} mmHg`,
          },
          secondaryMetrics: [
            { label: 'AHA BP Classification', value: res.category, highlight: true },
            { label: 'Pulse Pressure (SBP − DBP)', value: `${res.pulsePressure} mmHg` },
            { label: 'Typical Perfusion Target', value: '70 – 100 mmHg' },
          ],
          formula: 'MAP = (SBP + 2 × DBP) / 3',
          substitutedFormula: `(${sbp} + 2 × ${dbp}) / 3 = ${res.mapMmHg.toFixed(1)} mmHg`,
          steps: [
            { step: 1, title: 'Compute Pulse Pressure', expression: `${sbp} − ${dbp}`, result: `${res.pulsePressure} mmHg` },
            { step: 2, title: 'Add 1/3 Pulse Pressure to DBP', expression: `${dbp} + ${res.pulsePressure}/3`, result: `${res.mapMmHg.toFixed(1)} mmHg` },
          ],
          intermediateValues: [{ label: 'Reading Entered', value: `${sbp}/${dbp} mmHg` }],
          interpretation: 'Normal organ perfusion generally expects MAP >= 65 mmHg (typical resting 70–100 mmHg).',
          roundingNote: 'Rounded to 1 decimal place.',
          assumptions: ['Resting brachial arterial cuff reading.'],
          limitations: ['Standard estimation degrades at very high heart rates where diastole shortens.'],
          disclaimer: 'Educational estimate only — not medical advice. Seek urgent clinical care for hypertensive crisis readings or acute symptoms.',
        };
      },
      exampleInputs: [
        { title: 'Optimal Resting BP', inputs: { systolic: 118, diastolic: 76 }, explanation: '118/76 yields MAP = 90.0 mmHg and Pulse Pressure = 42 mmHg (Normal).' },
        { title: 'Stage 1 Elevated BP', inputs: { systolic: 135, diastolic: 85 }, explanation: '135/85 yields MAP = 101.7 mmHg.' },
      ],
      benefits: ['Instant MAP & pulse pressure', 'Includes clear clinical range reference & disclaimer'],
      applications: ['Home health logs', 'Nursing & physiology study'],
      limitations: ['Does not replace arterial line measurement in ICU care.'],
      accuracyNotes: ['Standard clinical resting cuff approximation.'],
      commonMistakes: ['Swapping systolic and diastolic inputs.'],
      faqs: [{ question: 'What is Pulse Pressure?', answer: 'Systolic minus diastolic pressure (typically 30–50 mmHg at rest).' }],
      relatedTools: ['bmi-calculator', 'heart-rate-zones-karvonen'],
      keywords: ['mean arterial pressure', 'map calculator', 'blood pressure', 'pulse pressure'],
    }
  );

  // 13. Athlete Sweat Rate & Rehydration Replacement Calculator
  reg(
    'पसीना दर व पुनर्जलीकरण (Sweat Rate Hydration) कैलकुलेटर',
    'व्यायाम से पहले और बाद के वजन, पिए गए तरल और समय से प्रति घंटा पसीने की दर और हाइड्रेशन लक्ष्य निकालें।',
    {
      id: 'sweat-rate-hydration-calculator',
      name: 'Athlete Sweat Rate & Hydration Replacement Calculator',
      category: 'health-fitness',
      subcategory: 'Hydration & Endurance',
      resultLayout: 'health-fitness',
      shortDescription: 'Calculate hourly sweat loss rate (L/hr), total fluid loss (mL), % body mass dehydrated, and 150% post-exercise rehydration target.',
      fullDescription: 'Determines exercise-induced fluid losses using pre- and post-workout nude/dry body weights, fluids consumed during session, and duration, following sports medicine guidelines.',
      purpose: 'Personalize electrolyte and fluid replacement plans for heat and endurance training.',
      whatIsItUsedFor: 'Marathon training, cycling heat acclimation, and sports nutrition coaching.',
      whyIsItUseful: 'Avoids both dehydration (>2% body weight loss) and dangerous over-hydration/hyponatremia.',
      whoShouldUseIt: 'Endurance athletes, runners, cyclists, and sports coaches.',
      howItWorks: 'Total Sweat Loss (mL) = (PreWeight − PostWeight)×1000 + FluidDrunk; Rate = Loss / Hours.',
      howToUseIt: 'Enter pre-workout weight (kg), post-workout dry weight (kg), fluid consumed during exercise (mL), and duration (min).',
      formula: 'SweatRate (L/h) = [(PreKg − PostKg) + FluidL] / Hours',
      calculationExplanation: 'Follows ACSM sports hydration rule replacing 1.5× residual body-weight deficit post-session.',
      resultInterpretation: 'Keep body mass loss during exercise below 2% for sustained endurance output.',
      inputs: [
        { name: 'preKg', label: 'Pre-Exercise Weight (kg)', type: 'number', defaultValue: 72.0, min: 20, max: 300, step: 'any', required: true },
        { name: 'postKg', label: 'Post-Exercise Weight (kg)', type: 'number', defaultValue: 71.1, min: 20, max: 300, step: 'any', required: true },
        { name: 'fluidMl', label: 'Fluids Consumed During Session (mL)', type: 'number', defaultValue: 500, min: 0, max: 10000, step: 'any', required: true },
        { name: 'minutes', label: 'Workout Duration (Minutes)', type: 'number', defaultValue: 60, min: 0.1, max: 1440, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Hourly Sweat Rate', description: 'Fluid lost per hour in L/hr.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'preKg', label: 'Pre Weight (kg)', min: 20, max: 300 },
          { name: 'postKg', label: 'Post Weight (kg)', min: 20, max: 300 },
          { name: 'fluidMl', label: 'Fluids Consumed (mL)', min: 0, max: 10000 },
          { name: 'minutes', label: 'Duration (min)', gtZero: true, max: 1440 },
        ]),
      calculate: (inp) => {
        const pre = Number(inp.preKg), post = Number(inp.postKg), fl = Number(inp.fluidMl), mins = Number(inp.minutes);
        const res = computeSweatRateHydration(pre, post, fl, mins);
        return {
          layoutCategory: 'health-fitness',
          primary: {
            label: 'Hourly Sweat Loss Rate',
            value: `${res.sweatRateLPerHr.toFixed(2)} L/hr`,
            subtitle: `Total Sweat: ${Math.round(res.totalSweatLossMl)} mL · 150% Rehydration Target: ${Math.round(res.rehydrationTargetMl)} mL`,
          },
          secondaryMetrics: [
            { label: 'Total Session Sweat Loss', value: `${Math.round(res.totalSweatLossMl)} mL`, highlight: true },
            { label: 'Body Mass Loss %', value: `${res.bodyMassLossPct.toFixed(2)}%` },
            { label: 'Post-Workout 150% Intake', value: `${Math.round(res.rehydrationTargetMl)} mL` },
          ],
          formula: 'SweatRate = [(Pre − Post)×1000 + FluidDrunk] / (Minutes / 60)',
          substitutedFormula: `[(${pre} − ${post})×1000 + ${fl}] / (${mins}/60)`,
          steps: [
            { step: 1, title: 'Compute Total Sweat Volume', expression: `(${(pre - post).toFixed(2)}×1000) + ${fl}`, result: `${Math.round(res.totalSweatLossMl)} mL` },
            { step: 2, title: 'Normalize per Hour', expression: `${(res.totalSweatLossMl / 1000).toFixed(2)} L / ${(mins / 60).toFixed(2)} h`, result: `${res.sweatRateLPerHr.toFixed(2)} L/hr` },
          ],
          intermediateValues: [{ label: 'Hydration Status', value: res.bodyMassLossPct > 2 ? 'Elevated Dehydration (>2%)' : res.bodyMassLossPct < 0 ? 'Gained Weight (Over-hydrated)' : 'Well Managed (<2%)' }],
          interpretation: 'Spread 150% post-exercise fluid replacement gradually with sodium electrolytes over 2–4 hours.',
          roundingNote: 'Sweat rate rounded to 2 decimal places.',
          assumptions: ['Assumes minimal urine output and dry clothing during post weigh-in.'],
          limitations: ['Environmental temperature, humidity, and altitude markedly shift sweat rates.'],
        };
      },
      exampleInputs: [
        { title: '60-Minute Summer Run', inputs: { preKg: 72.0, postKg: 71.1, fluidMl: 500, minutes: 60 }, explanation: '0.9 kg drop + 500 mL consumed equals 1.40 L/hr sweat rate.' },
        { title: '90-Minute Cycling Session', inputs: { preKg: 65.0, postKg: 64.2, fluidMl: 800, minutes: 90 }, explanation: '1600 mL loss over 1.5 hrs gives 1.07 L/hr sweat rate.' },
      ],
      benefits: ['Flags >2% dehydration and over-hydration', 'Computes ACSM 150% recovery target'],
      applications: ['Sports nutrition planning', 'Heat-acclimation hydration'],
      limitations: ['Account for bathroom breaks separately if occurring mid-session.'],
      accuracyNotes: ['Standard sports science mass-balance method.'],
      commonMistakes: ['Weighing in sweat-soaked heavy clothes skews post-exercise mass high.'],
      faqs: [{ question: 'Why replace 150% of fluid deficit after exercise?', answer: 'Some ingested fluid continues to be lost via ongoing urination and sweating during recovery.' }],
      relatedTools: ['daily-water-intake-calculator', 'running-pace-split-calculator'],
      keywords: ['sweat rate calculator', 'athlete hydration', 'fluid replacement'],
    }
  );

  // 14. Henderson-Hasselbalch Buffer pH Calculator
  reg(
    'हेंडरसन-हैसेलबैल्च बफर pH (Buffer pH) कैलकुलेटर',
    'कमजोर अम्ल pKa और संयुग्मी क्षार/अम्ल सांद्रता अनुपात से बफर विलयन का pH और pOH निकालें।',
    {
      id: 'henderson-hasselbalch-buffer-ph',
      name: 'Henderson-Hasselbalch Buffer pH Calculator',
      category: 'chemistry',
      subcategory: 'Acids, Bases & Solutions',
      resultLayout: 'mathematics',
      shortDescription: 'Calculate buffer solution pH, pOH, and conjugate base-to-acid ratio from pKa, weak acid [HA], and conjugate base [A⁻].',
      fullDescription: 'Applies the Henderson-Hasselbalch equation pH = pKa + log₁₀([A⁻]/[HA]) to prepare biological and analytical buffer solutions accurately.',
      purpose: 'Design and verify pH buffer preparations in biochemistry and chemistry.',
      whatIsItUsedFor: 'Phosphate/acetate/Tris buffer recipes, enzyme assays, and titration problems.',
      whyIsItUseful: 'Instantly displays log ratio, pOH, and remaining un-ionized acid percentage.',
      whoShouldUseIt: 'Chemists, molecular biologists, pharmacists, and university students.',
      howItWorks: 'pH = pKₐ + log₁₀([A⁻] / [HA]).',
      howToUseIt: 'Enter acid pKa and positive molar concentrations [HA] and [A⁻].',
      formula: 'pH = pKa + log₁₀([A⁻] / [HA])',
      calculationExplanation: 'Computes base-to-acid molar ratio and base-10 logarithm directly.',
      resultInterpretation: 'Buffer capacity is strongest when pH sits within pKa ± 1.0 (ratio 0.1 to 10).',
      inputs: [
        { name: 'pka', label: 'Acid Dissociation Constant (pKa)', type: 'number', defaultValue: 4.76, min: -10, max: 20, step: 'any', required: true },
        { name: 'acid', label: 'Weak Acid Conc. [HA] (M)', type: 'number', defaultValue: 0.1, min: 0.00001, step: 'any', required: true },
        { name: 'base', label: 'Conjugate Base Conc. [A⁻] (M)', type: 'number', defaultValue: 0.15, min: 0.00001, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Buffer pH', description: 'Resulting solution pH at 25 °C.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'pka', label: 'pKa', min: -10, max: 20 },
          { name: 'acid', label: 'Acid Concentration [HA]', gtZero: true },
          { name: 'base', label: 'Conjugate Base [A⁻]', gtZero: true },
        ]),
      calculate: (inp) => {
        const pka = Number(inp.pka), ha = Number(inp.acid), base = Number(inp.base);
        const res = computeHendersonHasselbalch(pka, ha, base);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Estimated Buffer pH',
            value: res.ph.toFixed(3),
            subtitle: `pOH = ${res.poh.toFixed(3)} · [A⁻]/[HA] = ${res.ratio.toFixed(3)}`,
          },
          secondaryMetrics: [
            { label: 'pOH (14 − pH)', value: res.poh.toFixed(3), highlight: true },
            { label: 'Molar Ratio [A⁻]/[HA]', value: res.ratio.toFixed(4) },
            { label: 'Protonated Acid Fraction', value: `${res.acidFractionPct.toFixed(1)}%` },
          ],
          formula: 'pH = pKa + log₁₀([A⁻] / [HA])',
          substitutedFormula: `${pka} + log₁₀(${base} / ${ha}) = ${res.ph.toFixed(3)}`,
          steps: [
            { step: 1, title: 'Compute Ratio [A⁻]/[HA]', expression: `${base} / ${ha}`, result: res.ratio.toFixed(4) },
            { step: 2, title: 'Add log₁₀(Ratio) to pKa', expression: `${pka} + ${Math.log10(res.ratio).toFixed(4)}`, result: res.ph.toFixed(3) },
          ],
          intermediateValues: [{ label: 'Effective Buffer Zone', value: `${(pka - 1).toFixed(2)} – ${(pka + 1).toFixed(2)}` }],
          interpretation: Math.abs(res.ph - pka) <= 1 ? 'Within optimal ±1 pKa effective buffering range.' : 'Outside ±1 pKa; buffering capacity weakens.',
          roundingNote: 'Rounded to 3 decimal places.',
          assumptions: ['Dilute aqueous solution near 25 °C ignoring activity coefficients.'],
          limitations: ['Breaks down at very low concentrations (< 10⁻⁵ M) where water auto-ionization contributes.'],
        };
      },
      exampleInputs: [
        { title: 'Acetate Buffer', inputs: { pka: 4.76, acid: 0.1, base: 0.15 }, explanation: 'Acetic acid/acetate at 0.15/0.10 yields pH = 4.936.' },
        { title: 'Equimolar Phosphate Buffer', inputs: { pka: 7.21, acid: 0.05, base: 0.05 }, explanation: 'Equal concentrations satisfy pH = pKa = 7.210.' },
      ],
      benefits: ['Instant pOH & buffer zone check', 'Guards against zero concentration'],
      applications: ['Biochemistry buffer recipes', 'Acid-base lab homework'],
      limitations: ['Uses molar concentrations rather than ionic-strength activities.'],
      accuracyNotes: ['Standard analytical chemistry formulation.'],
      commonMistakes: ['Inverting [HA] and [A⁻] inside the log ratio.'],
      faqs: [{ question: 'When does pH equal pKa?', answer: 'Whenever conjugate base [A⁻] and weak acid [HA] have equal concentrations.' }],
      relatedTools: ['ph-poh-calculator', 'molarity-solution-calculator'],
      keywords: ['henderson hasselbalch', 'buffer ph', 'pka calculator', 'chemistry'],
    }
  );

  // 15. Chemical Percent Yield Calculator
  reg(
    'रासायनिक प्रतिशत उपज (Percent Yield) कैलकुलेटर',
    'सैद्धांतिक उपज और वास्तविक प्राप्त उपज (ग्राम) से अभिक्रिया की प्रतिशत दक्षता (%) ज्ञात करें।',
    {
      id: 'chemical-percent-yield-calculator',
      name: 'Chemical Percent Yield Calculator',
      category: 'chemistry',
      subcategory: 'Stoichiometry & Synthesis',
      resultLayout: 'mathematics',
      shortDescription: 'Calculate synthesis reaction Percent Yield (%) and mass loss from theoretical yield and actual recovered product.',
      fullDescription: 'Determines experimental efficiency of a chemical synthesis by comparing actual recovered dry mass against theoretical stoichiometric yield.',
      purpose: 'Evaluate organic/inorganic reaction efficiency and purification losses.',
      whatIsItUsedFor: 'Chemistry lab reports, synthesis optimization, and chemical manufacturing QA.',
      whyIsItUseful: 'Detects suspicious >100% yields indicating incomplete drying or residual solvent.',
      whoShouldUseIt: 'Chemistry students, lab technicians, and chemical engineers.',
      howItWorks: 'Percent Yield = (Actual Yield / Theoretical Yield) × 100%.',
      howToUseIt: 'Enter theoretical yield (>0) and actual product mass recovered (≥0) in the same mass unit.',
      formula: 'Percent Yield = (Actual Yield / Theoretical Yield) × 100%',
      calculationExplanation: 'Computes percentage recovery plus exact unrecovered mass delta.',
      resultInterpretation: 'Yields exceeding 100% usually point to wet product or impurities rather than violating mass conservation.',
      inputs: [
        { name: 'theoretical', label: 'Theoretical Yield (g)', type: 'number', defaultValue: 12.5, min: 0.0001, step: 'any', required: true },
        { name: 'actual', label: 'Actual Recovered Yield (g)', type: 'number', defaultValue: 9.8, min: 0, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Percent Yield', description: 'Experimental synthesis recovery percentage.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'theoretical', label: 'Theoretical Yield (g)', gtZero: true },
          { name: 'actual', label: 'Actual Yield (g)', min: 0 },
        ]),
      calculate: (inp) => {
        const theo = Number(inp.theoretical), act = Number(inp.actual);
        const res = computeChemicalPercentYield(theo, act);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Chemical Percent Yield',
            value: `${res.percentYield.toFixed(2)}%`,
            subtitle: `${res.classification} · Loss: ${fmtRaw(res.lossGrams, 4)} g`,
          },
          secondaryMetrics: [
            { label: 'Yield Classification', value: res.classification, highlight: true },
            { label: 'Mass Delta (Theo − Actual)', value: `${fmtRaw(res.lossGrams, 4)} g` },
          ],
          formula: 'Percent Yield = (Actual / Theoretical) × 100%',
          substitutedFormula: `(${act} / ${theo}) × 100 = ${res.percentYield.toFixed(2)}%`,
          steps: [{ step: 1, title: 'Divide Actual by Theoretical', expression: `(${act} / ${theo}) × 100`, result: `${res.percentYield.toFixed(2)}%` }],
          intermediateValues: [{ label: 'Recovered Ratio', value: (act / theo).toFixed(4) }],
          interpretation: 'High yields reflect selective reactions and low filtration/transfer losses.',
          roundingNote: 'Rounded to 2 decimal places.',
          assumptions: ['Theoretical and actual yields share identical mass units and dry purity basis.'],
          limitations: ['Requires limiting-reagent calculation first to determine theoretical yield.'],
        };
      },
      exampleInputs: [
        { title: 'Organic Synthesis Lab', inputs: { theoretical: 12.5, actual: 9.8 }, explanation: '9.8 g out of 12.5 g yields 78.40% recovery.' },
        { title: 'High Purity Precipitation', inputs: { theoretical: 50, actual: 46.5 }, explanation: '46.5 g / 50 g gives 93.00% yield.' },
      ],
      benefits: ['Flags >100% impure/wet mass readings', 'Zero-division safe'],
      applications: ['Organic chemistry synthesis', 'Batch yield auditing'],
      limitations: ['Assumes actual product is dry and pure.'],
      accuracyNotes: ['Exact ratio percentage.'],
      commonMistakes: ['Using non-limiting reactant mass to compute theoretical yield.'],
      faqs: [{ question: 'Why did my lab calculation exceed 100%?', answer: 'Residual water/solvent, unreacted starting material, or weighing filter paper causes apparent >100% yield.' }],
      relatedTools: ['molarity-solution-calculator', 'ideal-gas-law-calculator'],
      keywords: ['percent yield', 'theoretical yield', 'chemistry stoichiometry'],
    }
  );

  // 16. Arrhenius Reaction Rate Ratio Calculator
  reg(
    'आरहेनियस अभिक्रिया वेग (Arrhenius Rate Ratio) कैलकुलेटर',
    'सक्रियण ऊर्जा Ea और दो तापमानों (T₁, T₂) से रासायनिक अभिक्रिया दर गुणांक (k₂/k₁) की गणना करें।',
    {
      id: 'arrhenius-reaction-rate-calculator',
      name: 'Arrhenius Reaction Rate Ratio Calculator',
      category: 'chemistry',
      subcategory: 'Chemical Kinetics',
      resultLayout: 'mathematics',
      shortDescription: 'Compute reaction rate constant ratio k₂/k₁ from activation energy Ea (kJ/mol) and temperatures T₁ and T₂ in Celsius.',
      fullDescription: 'Applies the two-point Arrhenius kinetics equation ln(k₂/k₁) = (Ea / R)(1/T₁ − 1/T₂) to predict how heating or cooling speeds up or slows down a reaction.',
      purpose: 'Quantify temperature sensitivity of chemical reaction rates and shelf stability.',
      whatIsItUsedFor: 'Chemical kinetics, reactor thermal design, and accelerated shelf-life testing.',
      whyIsItUseful: 'Handles Celsius-to-Kelvin conversions automatically using CODATA R = 8.31446 J/(mol·K).',
      whoShouldUseIt: 'Chemists, chemical engineers, food scientists, and pharma QA teams.',
      howItWorks: 'Converts T₁, T₂ to Kelvin, converts Ea from kJ/mol to J/mol, and exponentiates (Ea/R)(1/T₁ − 1/T₂).',
      howToUseIt: 'Enter Activation Energy Ea (kJ/mol) and temperatures T₁, T₂ above absolute zero (−273.15 °C).',
      formula: 'k₂ / k₁ = exp[(Ea / R) × (1/T₁ − 1/T₂)]',
      calculationExplanation: 'Positive Ea accelerates reactions when T₂ > T₁.',
      resultInterpretation: 'A ratio of 2.0 means the reaction proceeds twice as fast at T₂ than at T₁.',
      inputs: [
        { name: 'ea', label: 'Activation Energy Ea (kJ/mol)', type: 'number', defaultValue: 55, min: 0, max: 1000, step: 'any', required: true },
        { name: 't1', label: 'Initial Temp T₁ (°C)', type: 'number', defaultValue: 25, min: -270, max: 3000, step: 'any', required: true },
        { name: 't2', label: 'Target Temp T₂ (°C)', type: 'number', defaultValue: 35, min: -270, max: 3000, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Rate Ratio (k₂ / k₁)', description: 'Relative reaction speed multiplier.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'ea', label: 'Activation Energy (kJ/mol)', min: 0, max: 1000 },
          { name: 't1', label: 'Temp T₁ (°C)', min: -270, max: 3000 },
          { name: 't2', label: 'Temp T₂ (°C)', min: -270, max: 3000 },
        ]),
      calculate: (inp) => {
        const ea = Number(inp.ea), t1 = Number(inp.t1), t2 = Number(inp.t2);
        const res = computeArrheniusRateRatio(ea, t1, t2);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Reaction Rate Ratio (k₂ / k₁)',
            value: `${res.rateRatioK2OverK1.toFixed(3)}×`,
            subtitle: `T₁ = ${res.t1Kelvin.toFixed(2)} K → T₂ = ${res.t2Kelvin.toFixed(2)} K`,
          },
          secondaryMetrics: [
            { label: 'ln(k₂ / k₁)', value: res.lnRatio.toFixed(4), highlight: true },
            { label: 'T₁ (Kelvin)', value: `${res.t1Kelvin.toFixed(2)} K` },
            { label: 'T₂ (Kelvin)', value: `${res.t2Kelvin.toFixed(2)} K` },
          ],
          formula: 'k₂/k₁ = exp((Ea/R)·(1/T₁ − 1/T₂))',
          substitutedFormula: `exp((${ea * 1000}/8.31446)×(1/${res.t1Kelvin.toFixed(2)} − 1/${res.t2Kelvin.toFixed(2)}))`,
          steps: [
            { step: 1, title: 'Convert °C to Kelvin', expression: `T₁=${t1}+273.15, T₂=${t2}+273.15`, result: `${res.t1Kelvin.toFixed(2)} K, ${res.t2Kelvin.toFixed(2)} K` },
            { step: 2, title: 'Exponentiate Arrhenius Factor', expression: `exp(${res.lnRatio.toFixed(4)})`, result: `${res.rateRatioK2OverK1.toFixed(3)}×` },
          ],
          intermediateValues: [{ label: 'Gas Constant R', value: '8.31446 J/(mol·K)' }],
          interpretation: res.rateRatioK2OverK1 >= 1 ? `Reaction speeds up by ${res.rateRatioK2OverK1.toFixed(2)}× at T₂.` : `Cooling reduces reaction speed to ${(res.rateRatioK2OverK1 * 100).toFixed(1)}% of T₁.`,
          roundingNote: 'Displayed to 3 significant decimals.',
          assumptions: ['Activation energy Ea remains constant across [T₁, T₂].'],
          limitations: ['Enzyme denaturation or catalyst phase changes violate constant-Ea kinetics.'],
        };
      },
      exampleInputs: [
        { title: '10 °C Q₁₀ Rule Check', inputs: { ea: 55, t1: 25, t2: 35 }, explanation: 'At Ea=55 kJ/mol, heating from 25 °C to 35 °C multiplies rate ~2.06×.' },
        { title: 'Cold Storage Slowdown', inputs: { ea: 60, t1: 25, t2: 5 }, explanation: 'Cooling to 5 °C slows degradation down to ~0.175×.' },
      ],
      benefits: ['Automatic Celsius-to-Kelvin handling', 'Uses CODATA molar gas constant'],
      applications: ['Shelf-life kinetics', 'Batch reactor scale-up'],
      limitations: ['Single elementary step approximation.'],
      accuracyNotes: ['CODATA 2018 R = 8.314462618 J/(mol·K).'],
      commonMistakes: ['Plugging Celsius directly instead of Kelvin into 1/T terms.'],
      faqs: [{ question: 'Why is 10 °C heating said to double reaction speed?', answer: 'Around room temperature (298 K), an Ea near 53 kJ/mol yields k₂/k₁ ≈ 2.0 for ΔT = +10 °C.' }],
      relatedTools: ['chemical-percent-yield-calculator', 'ideal-gas-law-calculator'],
      keywords: ['arrhenius equation', 'reaction rate calculator', 'activation energy', 'kinetics'],
    }
  );

  // 17. Transformer Turns Ratio & Power Calculator
  reg(
    'ट्रांसफॉर्मर टर्न्स रेशियो (Transformer Ratio) कैलकुलेटर',
    'प्राथमिक और द्वितीयक वाइंडिंग फेरों से ट्रांसफॉर्मर वोल्टेज, करंट और VA क्षमता निकालें।',
    {
      id: 'transformer-turns-ratio-calculator',
      name: 'Transformer Turns Ratio, Voltage & Current Calculator',
      category: 'engineering-physics',
      subcategory: 'Electrical & Power',
      resultLayout: 'mathematics',
      shortDescription: 'Calculate ideal single-phase transformer turns ratio (N₁/N₂), secondary voltage, primary current, and apparent VA rating.',
      fullDescription: 'Computes ideal transformer transformations V₁/V₂ = N₁/N₂ = I₂/I₁ across primary and secondary coils, distinguishing step-up, step-down, and 1:1 isolation windings.',
      purpose: 'Design and verify AC power and audio isolation transformers.',
      whatIsItUsedFor: 'Electrical circuit design, mains step-down adapters, and impedance matching.',
      whyIsItUseful: 'Instantly verifies current step-up/down relationships so winding wire gauges are sized properly.',
      whoShouldUseIt: 'Electrical engineers, hobbyists, and physics students.',
      howItWorks: 'Applies turns ratio a = N₁/N₂, V₂ = V₁ / a, and I₁ = I₂ / a.',
      howToUseIt: 'Enter primary AC voltage (V), primary turns N₁, secondary turns N₂, and secondary load current (A).',
      formula: 'V₁ / V₂ = N₁ / N₂ = I₂ / I₁',
      calculationExplanation: 'Ideal lossless core assumption (P_in ≈ P_out in VA).',
      resultInterpretation: 'Step-down transformers lower voltage while increasing current capacity proportionally.',
      inputs: [
        { name: 'vPrimary', label: 'Primary Voltage V₁ (Vrms)', type: 'number', defaultValue: 230, min: 0.01, step: 'any', required: true },
        { name: 'nPrimary', label: 'Primary Turns (N₁)', type: 'number', defaultValue: 1000, min: 1, step: 1, required: true },
        { name: 'nSecondary', label: 'Secondary Turns (N₂)', type: 'number', defaultValue: 100, min: 1, step: 1, required: true },
        { name: 'iSecondary', label: 'Secondary Load Current I₂ (A)', type: 'number', defaultValue: 2.5, min: 0, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Secondary Voltage (V₂)', description: 'Ideal open/loaded secondary voltage.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'vPrimary', label: 'Primary Voltage (V)', gtZero: true },
          { name: 'nPrimary', label: 'Primary Turns', gtZero: true, integer: true },
          { name: 'nSecondary', label: 'Secondary Turns', gtZero: true, integer: true },
          { name: 'iSecondary', label: 'Secondary Current (A)', min: 0 },
        ]),
      calculate: (inp) => {
        const vp = Number(inp.vPrimary), np = Number(inp.nPrimary), ns = Number(inp.nSecondary), isec = Number(inp.iSecondary);
        const res = computeTransformerTurnsRatio(vp, np, ns, isec);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Secondary Voltage (V₂)',
            value: `${res.secondaryVoltage.toFixed(2)} Vrms`,
            subtitle: `${res.mode} (${res.turnsRatio.toFixed(2)}:1) · Primary Current I₁ = ${res.primaryCurrent.toFixed(3)} A`,
          },
          secondaryMetrics: [
            { label: 'Turns Ratio (N₁ : N₂)', value: `${res.turnsRatio.toFixed(3)} : 1`, highlight: true },
            { label: 'Primary Current (I₁)', value: `${res.primaryCurrent.toFixed(3)} A` },
            { label: 'Apparent Power (VA)', value: `${res.apparentPowerVA.toFixed(1)} VA` },
          ],
          formula: 'V₂ = V₁ × (N₂ / N₁); I₁ = I₂ × (N₂ / N₁)',
          substitutedFormula: `V₂ = ${vp} × (${ns} / ${np}) = ${res.secondaryVoltage.toFixed(2)} V`,
          steps: [
            { step: 1, title: 'Compute Turns Ratio', expression: `${np} / ${ns}`, result: `${res.turnsRatio.toFixed(3)}:1` },
            { step: 2, title: 'Compute V₂ & I₁', expression: `V₁/${res.turnsRatio.toFixed(2)}, I₂/${res.turnsRatio.toFixed(2)}`, result: `${res.secondaryVoltage.toFixed(2)} V, ${res.primaryCurrent.toFixed(3)} A` },
          ],
          intermediateValues: [{ label: 'Winding Mode', value: res.mode }],
          interpretation: 'Real transformers exhibit ~2–8% copper and core efficiency losses plus leakage reactance voltage drop.',
          roundingNote: 'Rounded to 2–3 decimal places.',
          assumptions: ['Ideal magnetic coupling (k ≈ 1) without core saturation.'],
          limitations: ['Size magnetizing VA and wire ampacity with safety margin above theoretical ideal current.'],
        };
      },
      exampleInputs: [
        { title: '230V Mains 10:1 Step-Down', inputs: { vPrimary: 230, nPrimary: 1000, nSecondary: 100, iSecondary: 2.5 }, explanation: '10:1 step-down outputs 23.0 Vrms and draws 0.25 A primary current (57.5 VA).' },
        { title: '120V Isolation 1:1', inputs: { vPrimary: 120, nPrimary: 500, nSecondary: 500, iSecondary: 3 }, explanation: 'Equal turns preserve 120V / 3A (360 VA).' },
      ],
      benefits: ['Zero-turn safe validation', 'Outputs turns ratio, current & VA rating'],
      applications: ['Power electronics design', 'Electrical lab homework'],
      limitations: ['Does not model winding resistance voltage droop.'],
      accuracyNotes: ['Ideal AC RMS transformer equations.'],
      commonMistakes: ['Inverting current ratio I₁/I₂ with voltage ratio V₁/V₂.'],
      faqs: [{ question: 'Why is primary current smaller in a step-down transformer?', answer: 'Power P = V×I stays nearly constant, so lower secondary voltage corresponds to higher secondary current.' }],
      relatedTools: ['ohms-law-calculator', 'series-parallel-resistor-calculator'],
      keywords: ['transformer ratio', 'turns ratio', 'step down calculator', 'electrical'],
    }
  );

  // 18. Three-Phase AC Power Calculator
  reg(
    'तीन-चरण एसी पावर (3-Phase Power) कैलकुलेटर',
    'तीन-फेज लाइन वोल्टेज, करंट और पावर फैक्टर से वास्तविक (kW), आभासी (kVA) और रिएक्टिव (kVAR) पावर निकालें।',
    {
      id: 'three-phase-power-calculator',
      name: 'Three-Phase AC Power (kW / kVA / kVAR) Calculator',
      category: 'engineering-physics',
      subcategory: 'Electrical & Power',
      resultLayout: 'mathematics',
      shortDescription: 'Calculate balanced 3-phase real power (kW), apparent power (kVA), reactive power (kVAR), and phase angle from line voltage, current, and PF.',
      fullDescription: 'Solves balanced three-phase electrical power equations S = √3 × V_L × I_L, P = S × cos(φ), and Q = S × sin(φ) for industrial motors, generators, and UPS panels.',
      purpose: 'Size 3-phase breakers, generators, motors, and power-factor correction capacitors.',
      whatIsItUsedFor: 'Industrial HVAC, CNC machinery, data center PDUs, and backup diesel generators.',
      whyIsItUseful: 'Displays active, reactive, and apparent power simultaneously to spot low-PF waste.',
      whoShouldUseIt: 'Electrical engineers, facility managers, and HVAC technicians.',
      howItWorks: 'S(kVA) = √3 · V_L · I_L / 1000, P(kW) = S · PF, Q(kVAR) = √(S² − P²).',
      howToUseIt: 'Enter Line-to-Line RMS Voltage (e.g., 400V or 480V), Line Current (A), and Power Factor (0.1 to 1.0).',
      formula: 'P = √3 × V_L × I_L × PF',
      calculationExplanation: 'Uses balanced 3-phase line-to-line factor √3 ≈ 1.73205.',
      resultInterpretation: 'Low power factor (<0.85) increases line current for the same real kW work done.',
      inputs: [
        { name: 'voltage', label: 'Line-to-Line Voltage V_L (V)', type: 'number', defaultValue: 400, min: 0.01, step: 'any', required: true },
        { name: 'current', label: 'Line Current I_L (A)', type: 'number', defaultValue: 25, min: 0, step: 'any', required: true },
        { name: 'pf', label: 'Power Factor (cos φ, 0.01–1)', type: 'number', defaultValue: 0.85, min: 0.01, max: 1, step: 'any', required: true },
      ],
      outputDefinitions: [{ name: 'Real Active Power (kW)', description: 'Active mechanical/thermal power delivered.' }],
      validate: (inp) =>
        validateNumbers(inp, [
          { name: 'voltage', label: 'Line Voltage (V)', gtZero: true },
          { name: 'current', label: 'Line Current (A)', min: 0 },
          { name: 'pf', label: 'Power Factor', min: 0.01, max: 1 },
        ]),
      calculate: (inp) => {
        const v = Number(inp.voltage), i = Number(inp.current), pf = Number(inp.pf);
        const res = computeThreePhasePower(v, i, pf);
        return {
          layoutCategory: 'mathematics',
          primary: {
            label: 'Three-Phase Real Power',
            value: `${res.realPowerKw.toFixed(3)} kW`,
            subtitle: `Apparent S = ${res.apparentPowerKva.toFixed(3)} kVA · Reactive Q = ${res.reactivePowerKvar.toFixed(3)} kVAR`,
          },
          secondaryMetrics: [
            { label: 'Apparent Power (S)', value: `${res.apparentPowerKva.toFixed(3)} kVA`, highlight: true },
            { label: 'Reactive Power (Q)', value: `${res.reactivePowerKvar.toFixed(3)} kVAR` },
            { label: 'Phase Angle (φ)', value: `${res.phaseAngleDeg.toFixed(2)}°` },
          ],
          formula: 'P = √3 × V_L × I_L × cos(φ)',
          substitutedFormula: `√3 × ${v} × ${i} × ${pf} = ${(res.realPowerKw * 1000).toFixed(1)} W`,
          steps: [
            { step: 1, title: 'Apparent Power kVA', expression: `1.73205 × ${v} × ${i} / 1000`, result: `${res.apparentPowerKva.toFixed(3)} kVA` },
            { step: 2, title: 'Multiply by Power Factor', expression: `${res.apparentPowerKva.toFixed(3)} × ${pf}`, result: `${res.realPowerKw.toFixed(3)} kW` },
          ],
          intermediateValues: [{ label: 'Phase Angle φ', value: `${res.phaseAngleDeg.toFixed(2)}°` }],
          interpretation: pf < 0.85 ? 'Adding PFC capacitors can reduce reactive kVAR and line losses.' : 'Healthy industrial power factor.',
          roundingNote: 'Rounded to 3 decimal places.',
          assumptions: ['Balanced sinusoidal 3-phase load across all three conductors.'],
          limitations: ['Unbalanced phases or high harmonic distortion require true phase-by-phase RMS metering.'],
        };
      },
      exampleInputs: [
        { title: '400V European Plant Load', inputs: { voltage: 400, current: 25, pf: 0.85 }, explanation: '400V @ 25A with 0.85 PF draws 17.32 kVA and delivers 14.72 kW real power.' },
        { title: '480V North American Motor', inputs: { voltage: 480, current: 50, pf: 0.9 }, explanation: '480V @ 50A @ 0.90 PF delivers 37.41 kW (41.57 kVA).' },
      ],
      benefits: ['Complete power triangle kW / kVA / kVAR', 'Reports phase angle in degrees'],
      applications: ['Industrial panel sizing', 'Generator capacity checks'],
      limitations: ['Balanced 3-phase loads only.'],
      accuracyNotes: ['Exact √3 sinusoidal AC formulas.'],
      commonMistakes: ['Omitting √3 and using single-phase V×I×PF on line-to-line voltage.'],
      faqs: [{ question: 'Why is √3 included in 3-phase power?', answer: 'Line-to-line voltage exceeds phase-to-neutral voltage by √3 across balanced 120°-shifted phases.' }],
      relatedTools: ['ohms-law-calculator', 'transformer-turns-ratio-calculator'],
      keywords: ['three phase power', '3 phase kw calculator', 'kva to kw', 'power factor'],
    }
  );

  return { tools, hiEntries };
}
