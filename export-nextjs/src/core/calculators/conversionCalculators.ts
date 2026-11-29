import { cleanFloat, formatMathNumber } from '../mathParser';
import { DetailedCalculationResult, ToolInputs, ValidationResult } from '../types';

function num(val: string | number | boolean | undefined): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') return Number(val.trim());
  return NaN;
}

export const LENGTH_UNITS: Record<string, { label: string; toMeters: number }> = {
  m: { label: 'Meter (m)', toMeters: 1 },
  km: { label: 'Kilometer (km)', toMeters: 1000 },
  cm: { label: 'Centimeter (cm)', toMeters: 0.01 },
  mm: { label: 'Millimeter (mm)', toMeters: 0.001 },
  um: { label: 'Micrometer (µm)', toMeters: 1e-6 },
  mi: { label: 'Mile (mi)', toMeters: 1609.344 },
  yd: { label: 'Yard (yd)', toMeters: 0.9144 },
  ft: { label: 'Foot (ft)', toMeters: 0.3048 },
  in: { label: 'Inch (in)', toMeters: 0.0254 },
  nmi: { label: 'Nautical Mile (nmi)', toMeters: 1852 },
};

export const WEIGHT_UNITS: Record<string, { label: string; toKg: number }> = {
  kg: { label: 'Kilogram (kg)', toKg: 1 },
  g: { label: 'Gram (g)', toKg: 0.001 },
  mg: { label: 'Milligram (mg)', toKg: 1e-6 },
  t: { label: 'Metric Tonne (t)', toKg: 1000 },
  lb: { label: 'Pound (lb)', toKg: 0.45359237 },
  oz: { label: 'Ounce (oz)', toKg: 0.028349523125 },
  st: { label: 'Stone (st)', toKg: 6.35029318 },
};

export const SPEED_UNITS: Record<string, { label: string; toMps: number }> = {
  mps: { label: 'Meters/second (m/s)', toMps: 1 },
  kmh: { label: 'Kilometers/hour (km/h)', toMps: 1 / 3.6 },
  mph: { label: 'Miles/hour (mph)', toMps: 0.44704 },
  knot: { label: 'Knot (kn)', toMps: 1852 / 3600 },
  fps: { label: 'Feet/second (ft/s)', toMps: 0.3048 },
  mach: { label: 'Mach (ISA sea level)', toMps: 340.29 },
};

export const AREA_UNITS: Record<string, { label: string; toSqm: number }> = {
  sqm: { label: 'Square Meter (m²)', toSqm: 1 },
  sqkm: { label: 'Square Kilometer (km²)', toSqm: 1e6 },
  sqcm: { label: 'Square Centimeter (cm²)', toSqm: 1e-4 },
  sqft: { label: 'Square Foot (ft²)', toSqm: 0.09290304 },
  sqyd: { label: 'Square Yard (yd²)', toSqm: 0.83612736 },
  acre: { label: 'Acre (ac)', toSqm: 4046.8564224 },
  ha: { label: 'Hectare (ha)', toSqm: 10000 },
};

export const VOLUME_UNITS: Record<string, { label: string; toLiters: number }> = {
  l: { label: 'Liter (L)', toLiters: 1 },
  ml: { label: 'Milliliter (mL)', toLiters: 0.001 },
  cum: { label: 'Cubic Meter (m³)', toLiters: 1000 },
  gal_us: { label: 'US Gallon (gal)', toLiters: 3.785411784 },
  gal_uk: { label: 'Imperial Gallon (UK)', toLiters: 4.54609 },
  cuft: { label: 'Cubic Foot (ft³)', toLiters: 28.316846592 },
  cup: { label: 'US Cup', toLiters: 0.2365882365 },
};

function convertTable(
  val: number,
  fromKey: string,
  toKey: string,
  dict: Record<string, { label: string; factor: number }>,
  baseName: string
): DetailedCalculationResult {
  const fromDef = dict[fromKey];
  const toDef = dict[toKey];
  const baseVal = val * fromDef.factor;
  const converted = cleanFloat(baseVal / toDef.factor, 10);
  const directMultiplier = cleanFloat(fromDef.factor / toDef.factor, 10);

  const secondaryMetrics = Object.entries(dict)
    .filter(([k]) => k !== fromKey)
    .slice(0, 8)
    .map(([k, def]) => ({
      label: def.label,
      value: formatMathNumber(cleanFloat(baseVal / def.factor, 10)),
      highlight: k === toKey,
    }));

  return {
    layoutCategory: 'unit-conversion',
    primary: {
      label: `Converted to ${toDef.label}`,
      value: formatMathNumber(converted),
      unit: toKey,
      subtitle: `${formatMathNumber(val)} ${fromDef.label} = ${formatMathNumber(converted)} ${toDef.label}`,
    },
    secondaryMetrics,
    formula: `Target = Input × (${fromKey}→${baseName} factor) ÷ (${toKey}→${baseName} factor)`,
    substitutedFormula: `${val} × ${fromDef.factor} ÷ ${toDef.factor}`,
    steps: [
      { step: 1, title: `Convert ${fromDef.label} to ${baseName}`, expression: `${val} × ${fromDef.factor}`, result: `${formatMathNumber(baseVal)} ${baseName}` },
      { step: 2, title: `Convert ${baseName} to ${toDef.label}`, expression: `${formatMathNumber(baseVal)} ÷ ${toDef.factor}`, result: `${formatMathNumber(converted)} ${toKey}` },
    ],
    intermediateValues: [
      { label: `Direct Multiplier (${fromKey} → ${toKey})`, value: `× ${formatMathNumber(directMultiplier)}` },
      { label: `Inverse Multiplier (${toKey} → ${fromKey})`, value: `× ${formatMathNumber(1 / directMultiplier)}` },
    ],
    interpretation: `1 ${fromDef.label} equals ${formatMathNumber(directMultiplier)} ${toDef.label}. Therefore, ${formatMathNumber(val)} ${fromDef.label} converts to ${formatMathNumber(converted)} ${toDef.label}.`,
    roundingNote: 'Conversion factors follow exact international SI/NIST definitions; values clean to 10 significant figures.',
    assumptions: ['Uses exact international linear conversion constants.'],
    limitations: ['Non-linear scales (like temperature) use dedicated affine conversions.'],
  };
}

// 18. Universal Unit Converter
export function validateUnitConverter(inputs: ToolInputs): ValidationResult {
  const val = num(inputs.value);
  const errors: Record<string, string> = {};
  if (Number.isNaN(val)) errors.value = 'Enter a valid numeric value.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateUnitConverter(inputs: ToolInputs): DetailedCalculationResult {
  const category = String(inputs.dimension ?? 'length');
  const val = num(inputs.value);
  const fromKey = String(inputs.fromUnit ?? '');
  const toKey = String(inputs.toUnit ?? '');

  if (category === 'weight') {
    const dict = Object.fromEntries(Object.entries(WEIGHT_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toKg }]));
    return convertTable(val, dict[fromKey] ? fromKey : 'kg', dict[toKey] ? toKey : 'lb', dict, 'kilograms');
  }
  if (category === 'area') {
    const dict = Object.fromEntries(Object.entries(AREA_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toSqm }]));
    return convertTable(val, dict[fromKey] ? fromKey : 'sqm', dict[toKey] ? toKey : 'sqft', dict, 'square meters');
  }
  if (category === 'volume') {
    const dict = Object.fromEntries(Object.entries(VOLUME_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toLiters }]));
    return convertTable(val, dict[fromKey] ? fromKey : 'l', dict[toKey] ? toKey : 'gal_us', dict, 'liters');
  }
  if (category === 'speed') {
    const dict = Object.fromEntries(Object.entries(SPEED_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toMps }]));
    return convertTable(val, dict[fromKey] ? fromKey : 'kmh', dict[toKey] ? toKey : 'mph', dict, 'm/s');
  }
  const dict = Object.fromEntries(Object.entries(LENGTH_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toMeters }]));
  return convertTable(val, dict[fromKey] ? fromKey : 'm', dict[toKey] ? toKey : 'ft', dict, 'meters');
}

// 19. Length Converter
export function validateLengthConverter(inputs: ToolInputs): ValidationResult {
  const val = num(inputs.value);
  const errors: Record<string, string> = {};
  if (Number.isNaN(val) || val < 0) errors.value = 'Enter a non-negative length.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateLengthConverter(inputs: ToolInputs): DetailedCalculationResult {
  const val = num(inputs.value);
  const from = String(inputs.fromUnit ?? 'm');
  const to = String(inputs.toUnit ?? 'ft');
  const dict = Object.fromEntries(Object.entries(LENGTH_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toMeters }]));
  return convertTable(val, dict[from] ? from : 'm', dict[to] ? to : 'ft', dict, 'meters');
}

// 20. Weight Converter
export function validateWeightConverter(inputs: ToolInputs): ValidationResult {
  const val = num(inputs.value);
  const errors: Record<string, string> = {};
  if (Number.isNaN(val) || val < 0) errors.value = 'Enter a non-negative mass/weight.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateWeightConverter(inputs: ToolInputs): DetailedCalculationResult {
  const val = num(inputs.value);
  const from = String(inputs.fromUnit ?? 'kg');
  const to = String(inputs.toUnit ?? 'lb');
  const dict = Object.fromEntries(Object.entries(WEIGHT_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toKg }]));
  return convertTable(val, dict[from] ? from : 'kg', dict[to] ? to : 'lb', dict, 'kilograms');
}

// 21. Temperature Converter
export function validateTemperatureConverter(inputs: ToolInputs): ValidationResult {
  const val = num(inputs.value);
  const from = String(inputs.fromUnit ?? 'C');
  const errors: Record<string, string> = {};
  if (Number.isNaN(val)) {
    errors.value = 'Enter a valid temperature number.';
  } else {
    const kelvin = from === 'C' ? val + 273.15 : from === 'F' ? ((val - 32) * 5) / 9 + 273.15 : from === 'R' ? (val * 5) / 9 : val;
    if (kelvin < 0) errors.value = 'Temperature cannot be below absolute zero (0 K / −273.15 °C).';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateTemperatureConverter(inputs: ToolInputs): DetailedCalculationResult {
  const val = num(inputs.value);
  const from = String(inputs.fromUnit ?? 'C');
  const to = String(inputs.toUnit ?? 'F');

  const celsius =
    from === 'C' ? val : from === 'F' ? ((val - 32) * 5) / 9 : from === 'K' ? val - 273.15 : ((val - 491.67) * 5) / 9;

  const fahrenheit = cleanFloat((celsius * 9) / 5 + 32, 8);
  const kelvin = cleanFloat(celsius + 273.15, 8);
  const rankine = cleanFloat((celsius + 273.15) * (9 / 5), 8);
  const cClean = cleanFloat(celsius, 8);

  const map: Record<string, { val: number; label: string; symbol: string }> = {
    C: { val: cClean, label: 'Celsius', symbol: '°C' },
    F: { val: fahrenheit, label: 'Fahrenheit', symbol: '°F' },
    K: { val: kelvin, label: 'Kelvin', symbol: 'K' },
    R: { val: rankine, label: 'Rankine', symbol: '°R' },
  };
  const target = map[to] ?? map.F;
  const source = map[from] ?? map.C;

  return {
    layoutCategory: 'unit-conversion',
    primary: {
      label: `Temperature in ${target.label}`,
      value: `${formatMathNumber(target.val)} ${target.symbol}`,
      subtitle: `${formatMathNumber(val)} ${source.symbol} = ${formatMathNumber(target.val)} ${target.symbol}`,
    },
    secondaryMetrics: [
      { label: 'Celsius (°C)', value: `${formatMathNumber(cClean)} °C`, highlight: to === 'C' },
      { label: 'Fahrenheit (°F)', value: `${formatMathNumber(fahrenheit)} °F`, highlight: to === 'F' },
      { label: 'Kelvin (K)', value: `${formatMathNumber(kelvin)} K`, highlight: to === 'K' },
      { label: 'Rankine (°R)', value: `${formatMathNumber(rankine)} °R`, highlight: to === 'R' },
    ],
    formula: '°F = (°C × 9/5) + 32; K = °C + 273.15; °R = K × 9/5',
    substitutedFormula: `Base °C = ${formatMathNumber(cClean)} °C`,
    steps: [
      { step: 1, title: 'Convert source scale to Celsius (°C)', expression: `${val} ${source.symbol} → °C`, result: `${formatMathNumber(cClean)} °C` },
      { step: 2, title: `Convert Celsius to ${target.label}`, expression: to === 'F' ? `(${formatMathNumber(cClean)} × 9/5) + 32` : to === 'K' ? `${formatMathNumber(cClean)} + 273.15` : `(${formatMathNumber(cClean)} + 273.15) × 9/5`, result: `${formatMathNumber(target.val)} ${target.symbol}` },
    ],
    intermediateValues: [
      { label: 'Offset from Water Freezing (0 °C)', value: `${cClean >= 0 ? '+' : ''}${formatMathNumber(cClean)} °C` },
      { label: 'Offset from Absolute Zero (0 K)', value: `${formatMathNumber(kelvin)} K` },
    ],
    interpretation: `${formatMathNumber(val)} ${source.symbol} equals ${formatMathNumber(target.val)} ${target.symbol} (absolute thermodynamic temperature ${formatMathNumber(kelvin)} K).`,
    roundingNote: 'Uses exact ITS-90 / SI Kelvin offset 273.15.',
    assumptions: ['Standard atmospheric pressure context for freezing/boiling reference notes.'],
    limitations: ['Values below 0 K (−273.15 °C) are physically invalid and rejected.'],
  };
}

// 22. Speed Converter
export function validateSpeedConverter(inputs: ToolInputs): ValidationResult {
  const val = num(inputs.value);
  const errors: Record<string, string> = {};
  if (Number.isNaN(val) || val < 0) errors.value = 'Speed must be 0 or greater.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateSpeedConverter(inputs: ToolInputs): DetailedCalculationResult {
  const val = num(inputs.value);
  const from = String(inputs.fromUnit ?? 'kmh');
  const to = String(inputs.toUnit ?? 'mph');
  const dict = Object.fromEntries(Object.entries(SPEED_UNITS).map(([k, v]) => [k, { label: v.label, factor: v.toMps }]));
  return convertTable(val, dict[from] ? from : 'kmh', dict[to] ? to : 'mph', dict, 'm/s');
}

// 23. Area Calculator
export function validateAreaCalc(inputs: ToolInputs): ValidationResult {
  const shape = String(inputs.shape ?? 'rectangle');
  const a = num(inputs.dimA);
  const b = num(inputs.dimB);
  const c = num(inputs.dimC);
  const errors: Record<string, string> = {};
  if (Number.isNaN(a) || a <= 0) errors.dimA = 'Primary dimension must be positive.';
  if ((shape === 'rectangle' || shape === 'triangle' || shape === 'ellipse' || shape === 'trapezoid') && (Number.isNaN(b) || b <= 0)) {
    errors.dimB = 'Second dimension must be positive.';
  }
  if (shape === 'trapezoid' && (Number.isNaN(c) || c <= 0)) {
    errors.dimC = 'Height must be positive for trapezoid.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateAreaCalc(inputs: ToolInputs): DetailedCalculationResult {
  const shape = String(inputs.shape ?? 'rectangle');
  const a = num(inputs.dimA);
  const b = num(inputs.dimB);
  const c = num(inputs.dimC);
  const unit = String(inputs.unit ?? 'm');

  let area = 0;
  let perimeter = 0;
  let formula = '';
  let substituted = '';
  let steps: DetailedCalculationResult['steps'] = [];

  if (shape === 'circle') {
    area = Math.PI * a * a;
    perimeter = 2 * Math.PI * a;
    formula = 'Area = π × r²; Circumference = 2 × π × r';
    substituted = `π × ${a}²`;
    steps = [
      { step: 1, title: 'Square radius', expression: `${a}²`, result: formatMathNumber(a * a) },
      { step: 2, title: 'Multiply by π', expression: `π × ${formatMathNumber(a * a)}`, result: formatMathNumber(area) },
    ];
  } else if (shape === 'square') {
    area = a * a;
    perimeter = 4 * a;
    formula = 'Area = side²; Perimeter = 4 × side';
    substituted = `${a}²`;
    steps = [{ step: 1, title: 'Square side length', expression: `${a} × ${a}`, result: formatMathNumber(area) }];
  } else if (shape === 'triangle') {
    area = 0.5 * a * b;
    perimeter = NaN;
    formula = 'Area = ½ × base × height';
    substituted = `0.5 × ${a} × ${b}`;
    steps = [{ step: 1, title: 'Multiply base by height and halve', expression: `0.5 × ${a} × ${b}`, result: formatMathNumber(area) }];
  } else if (shape === 'trapezoid') {
    area = ((a + b) / 2) * c;
    perimeter = NaN;
    formula = 'Area = ((base₁ + base₂) / 2) × height';
    substituted = `((${a} + ${b}) / 2) × ${c}`;
    steps = [
      { step: 1, title: 'Average parallel bases', expression: `(${a} + ${b}) ÷ 2`, result: formatMathNumber((a + b) / 2) },
      { step: 2, title: 'Multiply by perpendicular height', expression: `${formatMathNumber((a + b) / 2)} × ${c}`, result: formatMathNumber(area) },
    ];
  } else if (shape === 'ellipse') {
    area = Math.PI * a * b;
    perimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); // Ramanujan
    formula = 'Area = π × a × b';
    substituted = `π × ${a} × ${b}`;
    steps = [{ step: 1, title: 'Multiply semi-axes by π', expression: `π × ${a} × ${b}`, result: formatMathNumber(area) }];
  } else {
    area = a * b;
    perimeter = 2 * (a + b);
    formula = 'Area = length × width; Perimeter = 2 × (length + width)';
    substituted = `${a} × ${b}`;
    steps = [{ step: 1, title: 'Multiply length and width', expression: `${a} × ${b}`, result: formatMathNumber(area) }];
  }

  return {
    layoutCategory: 'mathematics',
    primary: {
      label: `${shape.charAt(0).toUpperCase() + shape.slice(1)} Area`,
      value: `${formatMathNumber(cleanFloat(area, 8))} ${unit}²`,
      subtitle: Number.isFinite(perimeter) ? `Perimeter / Circumference: ${formatMathNumber(cleanFloat(perimeter, 8))} ${unit}` : `Exact 2D planar area`,
    },
    secondaryMetrics: [
      { label: 'Area Value', value: `${formatMathNumber(cleanFloat(area, 8))} ${unit}²`, highlight: true },
      { label: 'Perimeter / Boundary', value: Number.isFinite(perimeter) ? `${formatMathNumber(cleanFloat(perimeter, 8))} ${unit}` : 'Requires side lengths' },
      { label: 'Shape Selected', value: shape.charAt(0).toUpperCase() + shape.slice(1) },
    ],
    formula,
    substitutedFormula: substituted,
    steps,
    intermediateValues: [{ label: 'Unit System', value: `${unit} / ${unit}²` }],
    interpretation: `The calculated planar area of the ${shape} is ${formatMathNumber(cleanFloat(area, 8))} square ${unit}.`,
    roundingNote: 'Rounded to 8 significant figures; π uses full IEEE-754 double precision.',
    assumptions: ['Planar Euclidean geometry with consistent length units across all inputs.'],
    limitations: ['Ellipse perimeter uses Ramanujan’s high-accuracy approximation.'],
  };
}

// 24. Volume Calculator
export function validateVolumeCalc(inputs: ToolInputs): ValidationResult {
  const shape = String(inputs.shape ?? 'box');
  const a = num(inputs.dimA);
  const b = num(inputs.dimB);
  const c = num(inputs.dimC);
  const errors: Record<string, string> = {};
  if (Number.isNaN(a) || a <= 0) errors.dimA = 'First dimension must be positive.';
  if ((shape === 'box' || shape === 'cylinder' || shape === 'cone') && (Number.isNaN(b) || b <= 0)) {
    errors.dimB = 'Second dimension must be positive.';
  }
  if (shape === 'box' && (Number.isNaN(c) || c <= 0)) {
    errors.dimC = 'Height must be positive for a rectangular prism.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateVolumeCalc(inputs: ToolInputs): DetailedCalculationResult {
  const shape = String(inputs.shape ?? 'box');
  const a = num(inputs.dimA);
  const b = num(inputs.dimB);
  const c = num(inputs.dimC);
  const unit = String(inputs.unit ?? 'cm');

  let volume = 0;
  let surfaceArea = 0;
  let formula = '';
  let substituted = '';
  let steps: DetailedCalculationResult['steps'] = [];

  if (shape === 'cube') {
    volume = Math.pow(a, 3);
    surfaceArea = 6 * a * a;
    formula = 'V = a³; Surface Area = 6a²';
    substituted = `${a}³`;
    steps = [{ step: 1, title: 'Cube edge length', expression: `${a} × ${a} × ${a}`, result: formatMathNumber(volume) }];
  } else if (shape === 'sphere') {
    volume = (4 / 3) * Math.PI * Math.pow(a, 3);
    surfaceArea = 4 * Math.PI * a * a;
    formula = 'V = (4/3) × π × r³; Surface Area = 4πr²';
    substituted = `(4/3) × π × ${a}³`;
    steps = [
      { step: 1, title: 'Cube radius', expression: `${a}³`, result: formatMathNumber(Math.pow(a, 3)) },
      { step: 2, title: 'Multiply by (4/3)π', expression: `(4/3) × π × ${formatMathNumber(Math.pow(a, 3))}`, result: formatMathNumber(volume) },
    ];
  } else if (shape === 'cylinder') {
    volume = Math.PI * a * a * b;
    surfaceArea = 2 * Math.PI * a * (a + b);
    formula = 'V = π × r² × h; Total Surface Area = 2πr(r + h)';
    substituted = `π × ${a}² × ${b}`;
    steps = [
      { step: 1, title: 'Compute circular base area', expression: `π × ${a}²`, result: formatMathNumber(Math.PI * a * a) },
      { step: 2, title: 'Multiply by height', expression: `${formatMathNumber(Math.PI * a * a)} × ${b}`, result: formatMathNumber(volume) },
    ];
  } else if (shape === 'cone') {
    volume = (1 / 3) * Math.PI * a * a * b;
    const slant = Math.sqrt(a * a + b * b);
    surfaceArea = Math.PI * a * (a + slant);
    formula = 'V = (1/3) × π × r² × h';
    substituted = `(1/3) × π × ${a}² × ${b}`;
    steps = [
      { step: 1, title: 'Compute cylinder equivalent volume', expression: `π × ${a}² × ${b}`, result: formatMathNumber(Math.PI * a * a * b) },
      { step: 2, title: 'Divide by 3 for cone', expression: `${formatMathNumber(Math.PI * a * a * b)} ÷ 3`, result: formatMathNumber(volume) },
    ];
  } else {
    volume = a * b * c;
    surfaceArea = 2 * (a * b + b * c + a * c);
    formula = 'V = length × width × height; Surface Area = 2(lw + wh + lh)';
    substituted = `${a} × ${b} × ${c}`;
    steps = [{ step: 1, title: 'Multiply length, width, and height', expression: `${a} × ${b} × ${c}`, result: formatMathNumber(volume) }];
  }

  // Convert cubic unit to liters for extra utility
  const toLitersFactor = unit === 'm' ? 1000 : unit === 'cm' ? 0.001 : unit === 'ft' ? 28.3168466 : unit === 'in' ? 0.016387064 : 0.000001;
  const liters = cleanFloat(volume * toLitersFactor, 8);

  return {
    layoutCategory: 'mathematics',
    primary: {
      label: `${shape.charAt(0).toUpperCase() + shape.slice(1)} Volume`,
      value: `${formatMathNumber(cleanFloat(volume, 8))} ${unit}³`,
      subtitle: `Surface Area: ${formatMathNumber(cleanFloat(surfaceArea, 8))} ${unit}² · Capacity: ${formatMathNumber(liters)} L`,
    },
    secondaryMetrics: [
      { label: 'Volume', value: `${formatMathNumber(cleanFloat(volume, 8))} ${unit}³`, highlight: true },
      { label: 'Total Surface Area', value: `${formatMathNumber(cleanFloat(surfaceArea, 8))} ${unit}²` },
      { label: 'Liquid Capacity (Liters)', value: `${formatMathNumber(liters)} L` },
      { label: 'Liquid Capacity (US Gallons)', value: `${formatMathNumber(cleanFloat(liters / 3.785411784, 6))} gal` },
    ],
    formula,
    substitutedFormula: substituted,
    steps,
    intermediateValues: [{ label: 'Unit System', value: `${unit}³` }],
    interpretation: `The ${shape} encloses a 3D volume of ${formatMathNumber(cleanFloat(volume, 8))} ${unit}³ (${formatMathNumber(liters)} liters) with a total exterior surface area of ${formatMathNumber(cleanFloat(surfaceArea, 8))} ${unit}².`,
    roundingNote: 'Cleaned to 8 significant figures.',
    assumptions: ['Solid 3D Euclidean geometry with uniform interior capacity.'],
    limitations: ['Wall thickness of hollow containers is not subtracted.'],
  };
}
