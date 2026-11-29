import { ToolDefinition, ToolInputs } from '../types';
import { buildTool, fmtRaw } from './toolFactory';

export interface UnitSpec {
  key: string;
  slug: string;
  name: string;
  hiName: string;
  symbol: string;
  toBase: number; // linear factor into canonical SI/base unit
  sampleVal?: number;
}

export interface DimensionSpec {
  id: string;
  name: string;
  hiName: string;
  subcategory: string;
  baseSymbol: string;
  allowNegative: boolean;
  accuracyNote: string;
  contextHint: string;
  units: UnitSpec[];
}

export const PAIRWISE_DIMENSIONS: DimensionSpec[] = [
  {
    id: 'length',
    name: 'Length & Distance',
    hiName: 'लंबाई और दूरी',
    subcategory: 'Length Conversion',
    baseSymbol: 'm',
    allowNegative: false,
    accuracyNote: 'Based on the 1959 International Yard and Pound Agreement (1 in = 25.4 mm exact).',
    contextHint: 'engineering blueprints, road travel, construction, and athletic distances',
    units: [
      { key: 'm', slug: 'meters', name: 'Meters', hiName: 'मीटर', symbol: 'm', toBase: 1, sampleVal: 100 },
      { key: 'km', slug: 'kilometers', name: 'Kilometers', hiName: 'किलोमीटर', symbol: 'km', toBase: 1000, sampleVal: 10 },
      { key: 'cm', slug: 'centimeters', name: 'Centimeters', hiName: 'सेंटीमीटर', symbol: 'cm', toBase: 0.01, sampleVal: 180 },
      { key: 'mm', slug: 'millimeters', name: 'Millimeters', hiName: 'मिलीमीटर', symbol: 'mm', toBase: 0.001, sampleVal: 250 },
      { key: 'um', slug: 'micrometers', name: 'Micrometers', hiName: 'माइक्रोमीटर', symbol: 'µm', toBase: 1e-6, sampleVal: 500 },
      { key: 'mi', slug: 'miles', name: 'Miles', hiName: 'मील', symbol: 'mi', toBase: 1609.344, sampleVal: 5 },
      { key: 'yd', slug: 'yards', name: 'Yards', hiName: 'गज', symbol: 'yd', toBase: 0.9144, sampleVal: 100 },
      { key: 'ft', slug: 'feet', name: 'Feet', hiName: 'फुट', symbol: 'ft', toBase: 0.3048, sampleVal: 12 },
      { key: 'in', slug: 'inches', name: 'Inches', hiName: 'इंच', symbol: 'in', toBase: 0.0254, sampleVal: 24 },
      { key: 'nmi', slug: 'nautical-miles', name: 'Nautical Miles', hiName: 'नॉटिकल मील', symbol: 'nmi', toBase: 1852, sampleVal: 20 },
    ],
  },
  {
    id: 'weight',
    name: 'Mass & Weight',
    hiName: 'द्रव्यमान और वजन',
    subcategory: 'Weight Conversion',
    baseSymbol: 'kg',
    allowNegative: false,
    accuracyNote: 'Uses exact avoirdupois pound (1 lb = 0.45359237 kg) and metric SI kilogram.',
    contextHint: 'shipping logistics, fitness weight tracking, culinary prep, and lab work',
    units: [
      { key: 'kg', slug: 'kilograms', name: 'Kilograms', hiName: 'किलोग्राम', symbol: 'kg', toBase: 1, sampleVal: 70 },
      { key: 'g', slug: 'grams', name: 'Grams', hiName: 'ग्राम', symbol: 'g', toBase: 0.001, sampleVal: 500 },
      { key: 'mg', slug: 'milligrams', name: 'Milligrams', hiName: 'मिलीग्राम', symbol: 'mg', toBase: 1e-6, sampleVal: 2500 },
      { key: 't', slug: 'metric-tonnes', name: 'Metric Tonnes', hiName: 'मीट्रिक टन', symbol: 't', toBase: 1000, sampleVal: 2.5 },
      { key: 'lb', slug: 'pounds', name: 'Pounds', hiName: 'पाउंड', symbol: 'lb', toBase: 0.45359237, sampleVal: 150 },
      { key: 'oz', slug: 'ounces', name: 'Ounces', hiName: 'औंस', symbol: 'oz', toBase: 0.028349523125, sampleVal: 16 },
      { key: 'st', slug: 'stones', name: 'Stones', hiName: 'स्टोन', symbol: 'st', toBase: 6.35029318, sampleVal: 11 },
      { key: 'ct', slug: 'carats', name: 'Carats', hiName: 'कैरेट', symbol: 'ct', toBase: 0.0002, sampleVal: 5 },
    ],
  },
  {
    id: 'area',
    name: 'Area & Land',
    hiName: 'क्षेत्रफल और भूमि',
    subcategory: 'Area Conversion',
    baseSymbol: 'm²',
    allowNegative: false,
    accuracyNote: 'Computed from exact squared international linear definitions (1 acre = 4,046.8564224 m²).',
    contextHint: 'real estate floor plans, agriculture plots, and construction estimates',
    units: [
      { key: 'sqm', slug: 'square-meters', name: 'Square Meters', hiName: 'वर्ग मीटर', symbol: 'm²', toBase: 1, sampleVal: 120 },
      { key: 'sqkm', slug: 'square-kilometers', name: 'Square Kilometers', hiName: 'वर्ग किलोमीटर', symbol: 'km²', toBase: 1e6, sampleVal: 2 },
      { key: 'sqcm', slug: 'square-centimeters', name: 'Square Centimeters', hiName: 'वर्ग सेंटीमीटर', symbol: 'cm²', toBase: 1e-4, sampleVal: 5000 },
      { key: 'sqft', slug: 'square-feet', name: 'Square Feet', hiName: 'वर्ग फुट', symbol: 'ft²', toBase: 0.09290304, sampleVal: 1200 },
      { key: 'sqyd', slug: 'square-yards', name: 'Square Yards', hiName: 'वर्ग गज', symbol: 'yd²', toBase: 0.83612736, sampleVal: 200 },
      { key: 'sqin', slug: 'square-inches', name: 'Square Inches', hiName: 'वर्ग इंच', symbol: 'in²', toBase: 0.00064516, sampleVal: 144 },
      { key: 'acre', slug: 'acres', name: 'Acres', hiName: 'एकड़', symbol: 'ac', toBase: 4046.8564224, sampleVal: 5 },
      { key: 'ha', slug: 'hectares', name: 'Hectares', hiName: 'हेक्टेयर', symbol: 'ha', toBase: 10000, sampleVal: 2.5 },
    ],
  },
  {
    id: 'volume',
    name: 'Volume & Capacity',
    hiName: 'आयतन और क्षमता',
    subcategory: 'Volume Conversion',
    baseSymbol: 'L',
    allowNegative: false,
    accuracyNote: 'Uses exact US liquid gallon (3.785411784 L) and SI liter (0.001 m³).',
    contextHint: 'cooking recipes, fuel tanks, aquarium sizing, and chemical solutions',
    units: [
      { key: 'l', slug: 'liters', name: 'Liters', hiName: 'लीटर', symbol: 'L', toBase: 1, sampleVal: 25 },
      { key: 'ml', slug: 'milliliters', name: 'Milliliters', hiName: 'मिलीलीटर', symbol: 'mL', toBase: 0.001, sampleVal: 750 },
      { key: 'm3', slug: 'cubic-meters', name: 'Cubic Meters', hiName: 'घन मीटर', symbol: 'm³', toBase: 1000, sampleVal: 2 },
      { key: 'cm3', slug: 'cubic-centimeters', name: 'Cubic Centimeters', hiName: 'घन सेंटीमीटर', symbol: 'cm³', toBase: 0.001, sampleVal: 500 },
      { key: 'ft3', slug: 'cubic-feet', name: 'Cubic Feet', hiName: 'घन फुट', symbol: 'ft³', toBase: 28.316846592, sampleVal: 10 },
      { key: 'gal', slug: 'us-gallons', name: 'US Gallons', hiName: 'यूएस गैलन', symbol: 'gal', toBase: 3.785411784, sampleVal: 12 },
      { key: 'qt', slug: 'us-quarts', name: 'US Quarts', hiName: 'यूएस क्वार्ट', symbol: 'qt', toBase: 0.946352946, sampleVal: 8 },
      { key: 'cup', slug: 'us-cups', name: 'US Cups', hiName: 'यूएस कप', symbol: 'cup', toBase: 0.2365882365, sampleVal: 4 },
      { key: 'floz', slug: 'fluid-ounces', name: 'US Fluid Ounces', hiName: 'फ्लुइड औंस', symbol: 'fl oz', toBase: 0.0295735295625, sampleVal: 16 },
    ],
  },
  {
    id: 'speed',
    name: 'Speed & Velocity',
    hiName: 'गति और वेग',
    subcategory: 'Speed Conversion',
    baseSymbol: 'm/s',
    allowNegative: false,
    accuracyNote: 'Mach uses standard sea-level speed of sound (340.29 m/s, 15°C ISA).',
    contextHint: 'automotive speedometers, marine wind speeds, aviation, and kinematics',
    units: [
      { key: 'kmh', slug: 'kmh', name: 'Kilometers/Hour', hiName: 'किमी/घंटा', symbol: 'km/h', toBase: 1 / 3.6, sampleVal: 100 },
      { key: 'mph', slug: 'mph', name: 'Miles/Hour', hiName: 'मील/घंटा', symbol: 'mph', toBase: 0.44704, sampleVal: 60 },
      { key: 'ms', slug: 'meters-per-second', name: 'Meters/Second', hiName: 'मीटर/सेकंड', symbol: 'm/s', toBase: 1, sampleVal: 25 },
      { key: 'knot', slug: 'knots', name: 'Knots', hiName: 'नॉट्स', symbol: 'kn', toBase: 1852 / 3600, sampleVal: 30 },
      { key: 'fps', slug: 'feet-per-second', name: 'Feet/Second', hiName: 'फुट/सेकंड', symbol: 'ft/s', toBase: 0.3048, sampleVal: 88 },
      { key: 'mach', slug: 'mach', name: 'Mach (ISA)', hiName: 'मैक', symbol: 'Mach', toBase: 340.29, sampleVal: 1.5 },
    ],
  },
  {
    id: 'time',
    name: 'Time Duration',
    hiName: 'समय अवधि',
    subcategory: 'Time Conversion',
    baseSymbol: 's',
    allowNegative: false,
    accuracyNote: 'Months use average Gregorian year/12 (30.436875 days); Years use Julian 365.25 days.',
    contextHint: 'scheduling, physics rates, server SLA uptime, and project estimates',
    units: [
      { key: 's', slug: 'seconds', name: 'Seconds', hiName: 'सेकंड', symbol: 's', toBase: 1, sampleVal: 3600 },
      { key: 'ms', slug: 'milliseconds', name: 'Milliseconds', hiName: 'मिलीसेकंड', symbol: 'ms', toBase: 0.001, sampleVal: 1500 },
      { key: 'min', slug: 'minutes', name: 'Minutes', hiName: 'मिनट', symbol: 'min', toBase: 60, sampleVal: 90 },
      { key: 'hr', slug: 'hours', name: 'Hours', hiName: 'घंटे', symbol: 'hr', toBase: 3600, sampleVal: 24 },
      { key: 'day', slug: 'days', name: 'Days', hiName: 'दिन', symbol: 'd', toBase: 86400, sampleVal: 7 },
      { key: 'wk', slug: 'weeks', name: 'Weeks', hiName: 'सप्ताह', symbol: 'wk', toBase: 604800, sampleVal: 4 },
      { key: 'mo', slug: 'months', name: 'Months (Avg)', hiName: 'महीने', symbol: 'mo', toBase: 2629746, sampleVal: 6 },
      { key: 'yr', slug: 'years', name: 'Years (Julian)', hiName: 'वर्ष', symbol: 'yr', toBase: 31557600, sampleVal: 2 },
    ],
  },
  {
    id: 'digital-storage',
    name: 'Digital Storage',
    hiName: 'डिजिटल स्टोरेज',
    subcategory: 'Data Size Conversion',
    baseSymbol: 'B',
    allowNegative: false,
    accuracyNote: 'Distinguishes SI decimal powers of 1,000 (KB/MB/GB/TB) from IEC binary powers of 1,024 (KiB/MiB/GiB).',
    contextHint: 'SSD capacity planning, cloud quotas, RAM sizing, and file transfers',
    units: [
      { key: 'B', slug: 'bytes', name: 'Bytes', hiName: 'बाइट्स', symbol: 'B', toBase: 1, sampleVal: 1048576 },
      { key: 'KB', slug: 'kilobytes', name: 'Kilobytes (SI)', hiName: 'किलोबाइट', symbol: 'KB', toBase: 1e3, sampleVal: 500 },
      { key: 'MB', slug: 'megabytes', name: 'Megabytes (SI)', hiName: 'मेगाबाइट', symbol: 'MB', toBase: 1e6, sampleVal: 250 },
      { key: 'GB', slug: 'gigabytes', name: 'Gigabytes (SI)', hiName: 'गीगाबाइट', symbol: 'GB', toBase: 1e9, sampleVal: 64 },
      { key: 'TB', slug: 'terabytes', name: 'Terabytes (SI)', hiName: 'टेराबाइट', symbol: 'TB', toBase: 1e12, sampleVal: 2 },
      { key: 'KiB', slug: 'kibibytes', name: 'Kibibytes (Binary)', hiName: 'किबीबाइट', symbol: 'KiB', toBase: 1024, sampleVal: 512 },
      { key: 'MiB', slug: 'mebibytes', name: 'Mebibytes (Binary)', hiName: 'मेबीबाइट', symbol: 'MiB', toBase: 1048576, sampleVal: 128 },
      { key: 'GiB', slug: 'gibibytes', name: 'Gibibytes (Binary)', hiName: 'गिबीबाइट', symbol: 'GiB', toBase: 1073741824, sampleVal: 16 },
    ],
  },
  {
    id: 'data-rate',
    name: 'Data Transfer Rate',
    hiName: 'डेटा ट्रांसफर गति',
    subcategory: 'Bandwidth Conversion',
    baseSymbol: 'bps',
    allowNegative: false,
    accuracyNote: '1 Byte/sec equals 8 bits/sec; networking uses SI powers of 1,000.',
    contextHint: 'broadband internet speeds, video streaming bitrates, and LAN throughput',
    units: [
      { key: 'bps', slug: 'bps', name: 'Bits/Second', hiName: 'बिट्स/सेकंड', symbol: 'bps', toBase: 1, sampleVal: 1000000 },
      { key: 'kbps', slug: 'kbps', name: 'Kilobits/Second', hiName: 'किलोबिट्स/सेकंड', symbol: 'Kbps', toBase: 1e3, sampleVal: 5000 },
      { key: 'mbps', slug: 'mbps', name: 'Megabits/Second', hiName: 'मेगाबिट्स/सेकंड', symbol: 'Mbps', toBase: 1e6, sampleVal: 100 },
      { key: 'gbps', slug: 'gbps', name: 'Gigabits/Second', hiName: 'गीगाबिट्स/सेकंड', symbol: 'Gbps', toBase: 1e9, sampleVal: 1 },
      { key: 'kBps', slug: 'kb-per-sec', name: 'Kilobytes/Second', hiName: 'किलोबाइट्स/सेकंड', symbol: 'KB/s', toBase: 8e3, sampleVal: 500 },
      { key: 'MBps', slug: 'mb-per-sec', name: 'Megabytes/Second', hiName: 'मेगाबाइट्स/सेकंड', symbol: 'MB/s', toBase: 8e6, sampleVal: 25 },
    ],
  },
  {
    id: 'energy',
    name: 'Energy & Work',
    hiName: 'ऊर्जा और कार्य',
    subcategory: 'Energy Conversion',
    baseSymbol: 'J',
    allowNegative: false,
    accuracyNote: 'Thermochemical calorie = 4.184 J; 1 kWh = 3,600,000 J exact.',
    contextHint: 'nutrition calories, electricity billing kWh, and thermodynamics',
    units: [
      { key: 'J', slug: 'joules', name: 'Joules', hiName: 'जूल', symbol: 'J', toBase: 1, sampleVal: 5000 },
      { key: 'kJ', slug: 'kilojoules', name: 'Kilojoules', hiName: 'किलोजूल', symbol: 'kJ', toBase: 1000, sampleVal: 250 },
      { key: 'cal', slug: 'calories', name: 'Calories (cal)', hiName: 'कैलोरी', symbol: 'cal', toBase: 4.184, sampleVal: 1000 },
      { key: 'kcal', slug: 'kilocalories', name: 'Kilocalories (Food Cal)', hiName: 'किलोकैलोरी', symbol: 'kcal', toBase: 4184, sampleVal: 500 },
      { key: 'Wh', slug: 'watt-hours', name: 'Watt-Hours', hiName: 'वाट-घंटा', symbol: 'Wh', toBase: 3600, sampleVal: 100 },
      { key: 'kWh', slug: 'kilowatt-hours', name: 'Kilowatt-Hours', hiName: 'किलोवाट-घंटा', symbol: 'kWh', toBase: 3600000, sampleVal: 10 },
    ],
  },
  {
    id: 'power',
    name: 'Power',
    hiName: 'शक्ति (पावर)',
    subcategory: 'Power Conversion',
    baseSymbol: 'W',
    allowNegative: false,
    accuracyNote: 'Mechanical horsepower = 745.69987158 W; 1 BTU/h = 0.29307107 W.',
    contextHint: 'electric motors, solar arrays, HVAC cooling load, and vehicle engines',
    units: [
      { key: 'W', slug: 'watts', name: 'Watts', hiName: 'वाट', symbol: 'W', toBase: 1, sampleVal: 1500 },
      { key: 'kW', slug: 'kilowatts', name: 'Kilowatts', hiName: 'किलोवाट', symbol: 'kW', toBase: 1000, sampleVal: 5 },
      { key: 'MW', slug: 'megawatts', name: 'Megawatts', hiName: 'मेगावाट', symbol: 'MW', toBase: 1e6, sampleVal: 1.2 },
      { key: 'hp', slug: 'horsepower', name: 'Horsepower (Mech)', hiName: 'हॉर्सपावर', symbol: 'hp', toBase: 745.6998715822702, sampleVal: 150 },
      { key: 'btuh', slug: 'btu-per-hour', name: 'BTU/Hour', hiName: 'बीटीयू/घंटा', symbol: 'BTU/h', toBase: 0.29307107, sampleVal: 12000 },
    ],
  },
  {
    id: 'pressure',
    name: 'Pressure',
    hiName: 'दाब (प्रेशर)',
    subcategory: 'Pressure Conversion',
    baseSymbol: 'Pa',
    allowNegative: false,
    accuracyNote: 'Standard atmosphere = 101,325 Pa; 1 bar = 100,000 Pa.',
    contextHint: 'tire pressure PSI, hydraulics, weather barometers, and scuba diving',
    units: [
      { key: 'Pa', slug: 'pascals', name: 'Pascals', hiName: 'पास्कल', symbol: 'Pa', toBase: 1, sampleVal: 101325 },
      { key: 'kPa', slug: 'kilopascals', name: 'Kilopascals', hiName: 'किलोपास्कल', symbol: 'kPa', toBase: 1000, sampleVal: 220 },
      { key: 'bar', slug: 'bar', name: 'Bar', hiName: 'बार', symbol: 'bar', toBase: 100000, sampleVal: 2.2 },
      { key: 'psi', slug: 'psi', name: 'PSI (lb/in²)', hiName: 'पीएसआई', symbol: 'psi', toBase: 6894.757293168, sampleVal: 32 },
      { key: 'atm', slug: 'atmospheres', name: 'Atmospheres', hiName: 'वायुमंडल (atm)', symbol: 'atm', toBase: 101325, sampleVal: 1 },
      { key: 'torr', slug: 'torr', name: 'Torr / mmHg', hiName: 'टॉर / mmHg', symbol: 'Torr', toBase: 101325 / 760, sampleVal: 760 },
    ],
  },
  {
    id: 'force',
    name: 'Force',
    hiName: 'बल (फोर्स)',
    subcategory: 'Force Conversion',
    baseSymbol: 'N',
    allowNegative: false,
    accuracyNote: 'Uses standard gravity g₀ = 9.80665 m/s² for kilogram-force and pound-force.',
    contextHint: 'structural load specs, tension testing, and mechanics problems',
    units: [
      { key: 'N', slug: 'newtons', name: 'Newtons', hiName: 'न्यूटन', symbol: 'N', toBase: 1, sampleVal: 100 },
      { key: 'kN', slug: 'kilonewtons', name: 'Kilonewtons', hiName: 'किलोन्यूटन', symbol: 'kN', toBase: 1000, sampleVal: 5 },
      { key: 'lbf', slug: 'pound-force', name: 'Pound-Force', hiName: 'पाउंड-फोर्स', symbol: 'lbf', toBase: 4.4482216152605, sampleVal: 50 },
      { key: 'kgf', slug: 'kilogram-force', name: 'Kilogram-Force', hiName: 'किलोग्राम-फोर्स', symbol: 'kgf', toBase: 9.80665, sampleVal: 25 },
    ],
  },
  {
    id: 'angle',
    name: 'Plane Angle',
    hiName: 'कोण (एंगल)',
    subcategory: 'Angle Conversion',
    baseSymbol: 'deg',
    allowNegative: true,
    accuracyNote: 'Exact π-based radian relationships (180° = π rad = 200 gon = 0.5 turn).',
    contextHint: 'trigonometry, CNC machining, surveying, and game graphics rotation',
    units: [
      { key: 'deg', slug: 'degrees', name: 'Degrees', hiName: 'डिग्री', symbol: '°', toBase: 1, sampleVal: 180 },
      { key: 'rad', slug: 'radians', name: 'Radians', hiName: 'रेडियन', symbol: 'rad', toBase: 180 / Math.PI, sampleVal: 3.14159 },
      { key: 'grad', slug: 'gradians', name: 'Gradians', hiName: 'ग्रेडियन', symbol: 'gon', toBase: 0.9, sampleVal: 100 },
      { key: 'turn', slug: 'turns', name: 'Turns (Revolutions)', hiName: 'चक्कर (Turn)', symbol: 'turn', toBase: 360, sampleVal: 0.5 },
    ],
  },
  {
    id: 'frequency',
    name: 'Frequency',
    hiName: 'आवृत्ति (फ़्रीक्वेंसी)',
    subcategory: 'Frequency Conversion',
    baseSymbol: 'Hz',
    allowNegative: false,
    accuracyNote: 'Exact SI metric prefixes in cycles per second (Hz).',
    contextHint: 'CPU clock speeds, audio frequencies, radio bands, and AC mains power',
    units: [
      { key: 'Hz', slug: 'hertz', name: 'Hertz', hiName: 'हर्ट्ज़', symbol: 'Hz', toBase: 1, sampleVal: 60 },
      { key: 'kHz', slug: 'kilohertz', name: 'Kilohertz', hiName: 'किलोहर्ट्ज़', symbol: 'kHz', toBase: 1e3, sampleVal: 44.1 },
      { key: 'MHz', slug: 'megahertz', name: 'Megahertz', hiName: 'मेगाहर्ट्ज़', symbol: 'MHz', toBase: 1e6, sampleVal: 101.5 },
      { key: 'GHz', slug: 'gigahertz', name: 'Gigahertz', hiName: 'गीगाहर्ट्ज़', symbol: 'GHz', toBase: 1e9, sampleVal: 2.4 },
    ],
  },
  {
    id: 'torque',
    name: 'Torque',
    hiName: 'टॉर्क (बल आघूर्ण)',
    subcategory: 'Torque Conversion',
    baseSymbol: 'N·m',
    allowNegative: false,
    accuracyNote: '1 ft·lbf = 1.3558179483 N·m using exact foot and pound-force standards.',
    contextHint: 'automotive lug-nut torque specs, engine output, and wrench calibration',
    units: [
      { key: 'Nm', slug: 'newton-meters', name: 'Newton-Meters', hiName: 'न्यूटन-मीटर', symbol: 'N·m', toBase: 1, sampleVal: 120 },
      { key: 'ftlbf', slug: 'foot-pounds', name: 'Foot-Pounds', hiName: 'फुट-पाउंड', symbol: 'ft·lbf', toBase: 1.3558179483314, sampleVal: 85 },
      { key: 'inlbf', slug: 'inch-pounds', name: 'Inch-Pounds', hiName: 'इंच-पाउंड', symbol: 'in·lbf', toBase: 0.1129848290276, sampleVal: 240 },
      { key: 'kgfm', slug: 'kilogram-meters', name: 'Kilogram-Meters', hiName: 'किलोग्राम-मीटर', symbol: 'kgf·m', toBase: 9.80665, sampleVal: 12 },
    ],
  },
];

// Affine Temperature & Reciprocal Fuel Economy handled explicitly
interface SpecialUnit {
  key: string;
  slug: string;
  name: string;
  hiName: string;
  symbol: string;
  sampleVal: number;
}

const TEMP_UNITS: SpecialUnit[] = [
  { key: 'C', slug: 'celsius', name: 'Celsius', hiName: 'सेल्सियस', symbol: '°C', sampleVal: 100 },
  { key: 'F', slug: 'fahrenheit', name: 'Fahrenheit', hiName: 'फ़ारेनहाइट', symbol: '°F', sampleVal: 98.6 },
  { key: 'K', slug: 'kelvin', name: 'Kelvin', hiName: 'केल्विन', symbol: 'K', sampleVal: 300 },
  { key: 'R', slug: 'rankine', name: 'Rankine', hiName: 'रैंकिन', symbol: '°R', sampleVal: 671.67 },
];

const FUEL_UNITS: SpecialUnit[] = [
  { key: 'kml', slug: 'km-per-liter', name: 'km/Liter', hiName: 'किमी/लीटर', symbol: 'km/L', sampleVal: 15 },
  { key: 'mpg_us', slug: 'mpg-us', name: 'MPG (US)', hiName: 'मील/गैलन (US)', symbol: 'mpg (US)', sampleVal: 30 },
  { key: 'mpg_uk', slug: 'mpg-uk', name: 'MPG (UK)', hiName: 'मील/गैलन (UK)', symbol: 'mpg (UK)', sampleVal: 35 },
  { key: 'l100', slug: 'liters-per-100km', name: 'Liters/100km', hiName: 'लीटर/100 किमी', symbol: 'L/100km', sampleVal: 7.5 },
];

function tempToC(v: number, u: string): number {
  if (u === 'C') return v;
  if (u === 'F') return ((v - 32) * 5) / 9;
  if (u === 'K') return v - 273.15;
  return ((v - 491.67) * 5) / 9;
}

function cToTemp(c: number, u: string): number {
  if (u === 'C') return c;
  if (u === 'F') return (c * 9) / 5 + 32;
  if (u === 'K') return c + 273.15;
  return (c + 273.15) * (9 / 5);
}

function fuelToKml(v: number, u: string): number {
  if (u === 'kml') return v;
  if (u === 'mpg_us') return v * 0.4251437075;
  if (u === 'mpg_uk') return v * 0.3540061899;
  return 100 / v;
}

function kmlToFuel(kml: number, u: string): number {
  if (u === 'kml') return kml;
  if (u === 'mpg_us') return kml / 0.4251437075;
  if (u === 'mpg_uk') return kml / 0.3540061899;
  return 100 / kml;
}

export interface PairwiseHindiEntry {
  name: string;
  shortDescription: string;
  whatIsThisTool: string;
  howToUseIt: string;
}

export function buildPairwiseConverters(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  // 1. Linear dimensions (15 dimensions)
  for (const dim of PAIRWISE_DIMENSIONS) {
    for (const fromU of dim.units) {
      for (const toU of dim.units) {
        if (fromU.key === toU.key) continue;
        const id = `${fromU.slug}-to-${toU.slug}-converter`;
        const factor = fromU.toBase / toU.toBase;
        const inverse = toU.toBase / fromU.toBase;
        const sample1 = fromU.sampleVal ?? 10;
        const sample2 = sample1 === 1 ? 25 : 1;

        const calcFn = (inputs: ToolInputs) => {
          const val = Number(inputs.value);
          const baseVal = val * fromU.toBase;
          const converted = baseVal / toU.toBase;
          return {
            layoutCategory: 'unit-conversion' as const,
            primary: {
              label: `${fromU.name} to ${toU.name}`,
              value: `${fmtRaw(converted, 6)} ${toU.symbol}`,
              subtitle: `${fmtRaw(val, 6)} ${fromU.symbol} = ${fmtRaw(converted, 6)} ${toU.symbol}`,
            },
            secondaryMetrics: dim.units.map((u) => ({
              label: `${u.name} (${u.symbol})`,
              value: `${fmtRaw(baseVal / u.toBase, 6)} ${u.symbol}`,
              highlight: u.key === toU.key,
            })),
            formula: `${toU.symbol} = ${fromU.symbol} × ${fmtRaw(factor, 8)}`,
            substitutedFormula: `${fmtRaw(val, 6)} × ${fmtRaw(factor, 8)}`,
            steps: [
              {
                step: 1,
                title: `Convert ${fromU.name} to base ${dim.baseSymbol}`,
                expression: `${fmtRaw(val, 6)} × ${fmtRaw(fromU.toBase, 8)}`,
                result: `${fmtRaw(baseVal, 6)} ${dim.baseSymbol}`,
              },
              {
                step: 2,
                title: `Divide by ${toU.name} factor (${fmtRaw(toU.toBase, 8)})`,
                expression: `${fmtRaw(baseVal, 6)} ÷ ${fmtRaw(toU.toBase, 8)}`,
                result: `${fmtRaw(converted, 6)} ${toU.symbol}`,
              },
            ],
            intermediateValues: [
              { label: `Direct Factor (1 ${fromU.symbol})`, value: `${fmtRaw(factor, 8)} ${toU.symbol}` },
              { label: `Inverse Factor (1 ${toU.symbol})`, value: `${fmtRaw(inverse, 8)} ${fromU.symbol}` },
            ],
            interpretation: `${fmtRaw(val, 6)} ${fromU.name} equals ${fmtRaw(converted, 6)} ${toU.name} (${dim.name}).`,
            roundingNote: 'Displayed up to 6 decimal places using double-precision floating-point constants.',
            assumptions: [dim.accuracyNote],
            limitations: dim.allowNegative
              ? ['Standard signed scale conversion.']
              : ['Physical magnitude must be 0 or greater for this dimension.'],
          };
        };

        const validateFn = (inputs: ToolInputs) => {
          const val = Number(inputs.value);
          if (inputs.value === '' || Number.isNaN(val) || !Number.isFinite(val)) {
            return { valid: false, errors: { value: `Enter a valid numeric value in ${fromU.name}.` } };
          }
          if (!dim.allowNegative && val < 0) {
            return { valid: false, errors: { value: `${fromU.name} cannot be negative.` } };
          }
          return { valid: true, errors: {} };
        };

        const siblings = dim.units.filter((u) => u.key !== fromU.key && u.key !== toU.key).slice(0, 2);
        const relIds = [
          `${toU.slug}-to-${fromU.slug}-converter`,
          ...siblings.map((s) => `${fromU.slug}-to-${s.slug}-converter`),
          'unit-converter',
        ].filter((r) => r !== id);

        const tool = buildTool({
          id,
          name: `${fromU.name} to ${toU.name} Converter`,
          category: 'unit-conversion',
          subcategory: dim.subcategory,
          resultLayout: 'unit-conversion',
          shortDescription: `Convert ${fromU.name} (${fromU.symbol}) to ${toU.name} (${toU.symbol}) accurately with direct formula, step-by-step factor, and ${dim.name.toLowerCase()} equivalents.`,
          fullDescription: `The ${fromU.name} to ${toU.name} Converter translates ${fromU.name} (${fromU.symbol}) into ${toU.name} (${toU.symbol}) using the exact conversion factor 1 ${fromU.symbol} = ${fmtRaw(factor, 8)} ${toU.symbol}, while also listing simultaneous equivalents across ${dim.name.toLowerCase()} units.`,
          purpose: `Provide fast, repeatable ${fromU.symbol} to ${toU.symbol} conversions for ${dim.contextHint}.`,
          whatIsItUsedFor: `Converting ${fromU.name.toLowerCase()} measurements into ${toU.name.toLowerCase()} across ${dim.contextHint}.`,
          whyIsItUseful: `Shows both the direct multiplier and inverse factor alongside a multi-unit ${dim.name.toLowerCase()} comparison table.`,
          whoShouldUseIt: `Engineers, students, analysts, and professionals working with ${dim.name.toLowerCase()} measurements.`,
          howItWorks: `Multiplies the ${fromU.name} input by ${fmtRaw(fromU.toBase, 8)} to reach ${dim.baseSymbol}, then divides by ${fmtRaw(toU.toBase, 8)} to obtain ${toU.symbol}.`,
          howToUseIt: `Enter any ${dim.allowNegative ? 'numeric' : 'non-negative'} value in ${fromU.name} (${fromU.symbol}) and click Calculate.`,
          formula: `${toU.symbol} = ${fromU.symbol} × ${fmtRaw(factor, 8)}`,
          calculationExplanation: `Every 1 ${fromU.symbol} equals ${fmtRaw(factor, 6)} ${toU.symbol}, and 1 ${toU.symbol} equals ${fmtRaw(inverse, 6)} ${fromU.symbol}.`,
          resultInterpretation: `Use the comparison table below the hero readout when you need adjacent ${dim.name.toLowerCase()} units without switching pages.`,
          inputs: [
            {
              name: 'value',
              label: `${fromU.name} (${fromU.symbol})`,
              type: 'number',
              defaultValue: sample1,
              min: dim.allowNegative ? undefined : 0,
              step: 'any',
              unit: fromU.symbol,
              required: true,
            },
          ],
          outputDefinitions: [
            { name: `Converted ${toU.name}`, description: `Value expressed in ${toU.symbol}.`, unit: toU.symbol },
            { name: `${dim.name} Table`, description: `Equivalent magnitudes across sibling ${dim.name.toLowerCase()} units.` },
          ],
          validate: validateFn,
          calculate: calcFn,
          exampleInputs: [
            {
              title: `${sample1} ${fromU.symbol} to ${toU.symbol}`,
              inputs: { value: sample1 },
              explanation: `Multiplying ${sample1} ${fromU.symbol} by ${fmtRaw(factor, 6)} yields ${fmtRaw(sample1 * factor, 6)} ${toU.symbol}.`,
            },
            {
              title: `${sample2} ${fromU.symbol} to ${toU.symbol}`,
              inputs: { value: sample2 },
              explanation: `Multiplying ${sample2} ${fromU.symbol} by ${fmtRaw(factor, 6)} equals ${fmtRaw(sample2 * factor, 6)} ${toU.symbol}.`,
            },
          ],
          benefits: [`Instant ${fromU.symbol} ↔ ${toU.symbol} conversion factor`, `Includes full ${dim.name.toLowerCase()} reference table`, '100% client-side offline calculation'],
          applications: [`${dim.name} specifications`, `Cross-unit comparisons for ${dim.contextHint}`],
          limitations: dim.allowNegative ? ['Applies to signed plane angles.'] : ['Rejects negative values that are non-physical for this quantity.'],
          accuracyNotes: [dim.accuracyNote],
          commonMistakes: [`Dividing instead of multiplying by ${fmtRaw(factor, 4)} when converting ${fromU.symbol} to ${toU.symbol}.`],
          faqs: [
            {
              question: `How many ${toU.name.toLowerCase()} are in 1 ${fromU.name.toLowerCase()}?`,
              answer: `1 ${fromU.symbol} equals ${fmtRaw(factor, 8)} ${toU.symbol}. Conversely, 1 ${toU.symbol} equals ${fmtRaw(inverse, 8)} ${fromU.symbol}.`,
            },
          ],
          relatedTools: relIds.slice(0, 3),
          keywords: [`${fromU.slug} to ${toU.slug}`, `${fromU.symbol} to ${toU.symbol}`, `${dim.name.toLowerCase()} converter`],
        });

        tools.push(tool);
        hiEntries[id] = {
          name: `${fromU.hiName} से ${toU.hiName} कन्वर्टर`,
          shortDescription: `${fromU.hiName} (${fromU.symbol}) को सटीक सूत्र और चरण-दर-चरण गुणक के साथ ${toU.hiName} (${toU.symbol}) में बदलें।`,
          whatIsThisTool: `यह टूल ${fromU.hiName} (${fromU.symbol}) के मान को ${toU.hiName} (${toU.symbol}) और अन्य ${dim.hiName} इकाइयों में तुरंत परिवर्तित करता है।`,
          howToUseIt: `${fromU.hiName} (${fromU.symbol}) में मान दर्ज करें और "गणना करें" बटन दबाएँ।`,
        };
      }
    }
  }

  // 2. Affine Temperature Pairs (12 pairs)
  for (const fromU of TEMP_UNITS) {
    for (const toU of TEMP_UNITS) {
      if (fromU.key === toU.key) continue;
      const id = `${fromU.slug}-to-${toU.slug}-converter`;

      const calcFn = (inputs: ToolInputs) => {
        const val = Number(inputs.value);
        const cVal = tempToC(val, fromU.key);
        const converted = cToTemp(cVal, toU.key);
        return {
          layoutCategory: 'unit-conversion' as const,
          primary: {
            label: `${fromU.name} to ${toU.name}`,
            value: `${fmtRaw(converted, 4)} ${toU.symbol}`,
            subtitle: `${fmtRaw(val, 4)} ${fromU.symbol} = ${fmtRaw(converted, 4)} ${toU.symbol}`,
          },
          secondaryMetrics: TEMP_UNITS.map((u) => ({
            label: `${u.name} (${u.symbol})`,
            value: `${fmtRaw(cToTemp(cVal, u.key), 4)} ${u.symbol}`,
            highlight: u.key === toU.key,
          })),
          formula: `Convert ${fromU.symbol} → °C → ${toU.symbol} (ITS-90)`,
          substitutedFormula: `${fmtRaw(val, 4)} ${fromU.symbol} → ${fmtRaw(cVal, 4)} °C → ${fmtRaw(converted, 4)} ${toU.symbol}`,
          steps: [
            { step: 1, title: `Normalize ${fromU.name} to Celsius`, expression: `${fmtRaw(val, 4)} ${fromU.symbol}`, result: `${fmtRaw(cVal, 4)} °C` },
            { step: 2, title: `Convert Celsius to ${toU.name}`, expression: `${fmtRaw(cVal, 4)} °C → ${toU.symbol}`, result: `${fmtRaw(converted, 4)} ${toU.symbol}` },
          ],
          intermediateValues: [
            { label: 'Celsius Equivalent', value: `${fmtRaw(cVal, 4)} °C` },
            { label: 'Kelvin Equivalent', value: `${fmtRaw(cVal + 273.15, 4)} K` },
          ],
          interpretation: `${fmtRaw(val, 4)} ${fromU.name} corresponds to ${fmtRaw(converted, 4)} ${toU.name}.`,
          roundingNote: 'Rounded up to 4 decimals using exact ITS-90 offset 273.15.',
          assumptions: ['Absolute zero limit enforced at 0 K (−273.15 °C).'],
          limitations: ['Applies to absolute temperature readings rather than temperature intervals (ΔT).'],
        };
      };

      const validateFn = (inputs: ToolInputs) => {
        const val = Number(inputs.value);
        if (inputs.value === '' || Number.isNaN(val) || !Number.isFinite(val)) {
          return { valid: false, errors: { value: `Enter a valid temperature in ${fromU.symbol}.` } };
        }
        if (tempToC(val, fromU.key) < -273.15 - 1e-6) {
          return { valid: false, errors: { value: 'Temperature cannot fall below absolute zero (0 K / −273.15 °C).' } };
        }
        return { valid: true, errors: {} };
      };

      const tool = buildTool({
        id,
        name: `${fromU.name} to ${toU.name} Converter`,
        category: 'unit-conversion',
        subcategory: 'Temperature Conversion',
        resultLayout: 'unit-conversion',
        shortDescription: `Convert ${fromU.name} (${fromU.symbol}) to ${toU.name} (${toU.symbol}) with absolute-zero validation and all 4 thermal scales.`,
        fullDescription: `The ${fromU.name} to ${toU.name} Converter translates thermodynamic temperatures accurately between ${fromU.name} (${fromU.symbol}) and ${toU.name} (${toU.symbol}), displaying Celsius, Fahrenheit, Kelvin, and Rankine simultaneously.`,
        purpose: `Ensure accurate affine temperature conversions for science, weather, and cooking.`,
        whatIsItUsedFor: `Translating ${fromU.name} readings into ${toU.name} across labs, ovens, and weather forecasts.`,
        whyIsItUseful: `Enforces physical bounds at absolute zero (0 K) and displays all four major scales together.`,
        whoShouldUseIt: `Cooks, travelers, engineers, and chemistry students.`,
        howItWorks: `Maps ${fromU.symbol} onto Celsius using exact linear/affine offsets, then transforms to ${toU.symbol}.`,
        howToUseIt: `Enter temperature in ${fromU.name} (${fromU.symbol}) above absolute zero and click Calculate.`,
        formula: `°C = (T_in → °C); T_out = (°C → ${toU.symbol})`,
        calculationExplanation: `Accounts for shifted scale origins (0 °C = 32 °F = 273.15 K).`,
        resultInterpretation: `Compare °C, °F, K, and °R values side by side in the unit table.`,
        inputs: [{ name: 'value', label: `Temperature (${fromU.symbol})`, type: 'number', defaultValue: fromU.sampleVal, step: 'any', unit: fromU.symbol, required: true }],
        outputDefinitions: [{ name: `${toU.name}`, description: `Temperature in ${toU.symbol}.` }],
        validate: validateFn,
        calculate: calcFn,
        exampleInputs: [
          { title: `Convert ${fromU.sampleVal} ${fromU.symbol} to ${toU.symbol}`, inputs: { value: fromU.sampleVal }, explanation: `Exact ITS-90 scale mapping.` },
          { title: `Freezing Point Reference`, inputs: { value: fromU.key === 'C' ? 0 : fromU.key === 'F' ? 32 : fromU.key === 'K' ? 273.15 : 491.67 }, explanation: `Water freezing point across thermal scales.` },
        ],
        benefits: ['Absolute zero guard', 'All 4 temperature scales shown together'],
        applications: ['Weather & travel checks', 'Oven/baking temperature matching', 'Thermodynamics coursework'],
        limitations: ['Converts absolute readings, not relative temperature differentials.'],
        accuracyNotes: ['Exact 9/5 ratio and 273.15 K offset.'],
        commonMistakes: ['Forgetting the +32 or 273.15 zero-point shift.'],
        faqs: [{ question: `Can ${fromU.symbol} go below absolute zero?`, answer: 'No. Physically, 0 K (−273.15 °C / −459.67 °F) is the lowest possible thermodynamic temperature.' }],
        relatedTools: [`${toU.slug}-to-${fromU.slug}-converter`, 'temperature-converter'],
        keywords: [`${fromU.slug} to ${toU.slug}`, 'temperature converter'],
      });

      tools.push(tool);
      hiEntries[id] = {
        name: `${fromU.hiName} से ${toU.hiName} कन्वर्टर`,
        shortDescription: `${fromU.hiName} (${fromU.symbol}) को ${toU.hiName} (${toU.symbol}) और अन्य सभी तापमान पैमानों में बदलें।`,
        whatIsThisTool: `यह टूल ${fromU.hiName} को ${toU.hiName} में सटीक थर्मोडायनामिक सूत्र से परिवर्तित करता है।`,
        howToUseIt: `${fromU.hiName} तापमान दर्ज करें और "गणना करें" पर क्लिक करें।`,
      };
    }
  }

  // 3. Reciprocal Fuel Economy Pairs (12 pairs)
  for (const fromU of FUEL_UNITS) {
    for (const toU of FUEL_UNITS) {
      if (fromU.key === toU.key) continue;
      const id = `${fromU.slug}-to-${toU.slug}-converter`;

      const calcFn = (inputs: ToolInputs) => {
        const val = Number(inputs.value);
        const kml = fuelToKml(val, fromU.key);
        const converted = kmlToFuel(kml, toU.key);
        return {
          layoutCategory: 'unit-conversion' as const,
          primary: {
            label: `${fromU.name} to ${toU.name}`,
            value: `${fmtRaw(converted, 3)} ${toU.symbol}`,
            subtitle: `${fmtRaw(val, 3)} ${fromU.symbol} = ${fmtRaw(converted, 3)} ${toU.symbol}`,
          },
          secondaryMetrics: FUEL_UNITS.map((u) => ({
            label: u.name,
            value: `${fmtRaw(kmlToFuel(kml, u.key), 3)} ${u.symbol}`,
            highlight: u.key === toU.key,
          })),
          formula: `km/L anchor with L/100km = 100 / (km/L)`,
          substitutedFormula: `${fmtRaw(val, 3)} ${fromU.symbol} → ${fmtRaw(kml, 3)} km/L → ${fmtRaw(converted, 3)} ${toU.symbol}`,
          steps: [
            { step: 1, title: 'Convert to km/L', expression: `${fmtRaw(val, 3)} ${fromU.symbol}`, result: `${fmtRaw(kml, 4)} km/L` },
            { step: 2, title: `Convert km/L to ${toU.name}`, expression: `${fmtRaw(kml, 4)} km/L → ${toU.symbol}`, result: `${fmtRaw(converted, 3)} ${toU.symbol}` },
          ],
          intermediateValues: [{ label: 'km per Liter', value: `${fmtRaw(kml, 4)} km/L` }],
          interpretation: `${fmtRaw(val, 3)} ${fromU.symbol} matches ${fmtRaw(converted, 3)} ${toU.symbol}. Note that lower L/100km means higher efficiency.`,
          roundingNote: 'Rounded to 3 decimal places using exact US (3.78541 L) and Imperial (4.54609 L) gallons.',
          assumptions: ['Steady-state fuel consumption comparison.'],
          limitations: ['Applies to liquid fuel volume per distance; EVs use Wh/km or mi/kWh.'],
        };
      };

      const validateFn = (inputs: ToolInputs) => {
        const val = Number(inputs.value);
        if (inputs.value === '' || Number.isNaN(val) || !Number.isFinite(val) || val <= 0) {
          return { valid: false, errors: { value: `Enter a positive fuel economy value (> 0).` } };
        }
        return { valid: true, errors: {} };
      };

      const tool = buildTool({
        id,
        name: `${fromU.name} to ${toU.name} Converter`,
        category: 'unit-conversion',
        subcategory: 'Fuel Economy Conversion',
        resultLayout: 'unit-conversion',
        shortDescription: `Convert vehicle fuel efficiency between ${fromU.name} (${fromU.symbol}) and ${toU.name} (${toU.symbol}) accurately.`,
        fullDescription: `The ${fromU.name} to ${toU.name} Converter translates vehicle fuel economy ratings between ${fromU.name} and ${toU.name}, handling both US and UK gallons as well as inverse L/100km consumption.`,
        purpose: `Compare international vehicle fuel efficiency specs accurately.`,
        whatIsItUsedFor: `Evaluating imported car efficiency stickers across North America, Europe, UK, and Asia.`,
        whyIsItUseful: `Handles the non-linear inverse relationship between distance-per-volume (mpg, km/L) and volume-per-distance (L/100km).`,
        whoShouldUseIt: `Car shoppers, fleet managers, and road-trip planners.`,
        howItWorks: `Converts ${fromU.symbol} into km/L and transforms into ${toU.symbol}.`,
        howToUseIt: `Enter positive efficiency in ${fromU.symbol} and click Calculate.`,
        formula: `L/100km = 235.214583 / MPG(US) = 100 / (km/L)`,
        calculationExplanation: `Accounts for US gallon (3.785 L) vs UK Imperial gallon (4.546 L).`,
        resultInterpretation: `Higher MPG and km/L indicate better fuel economy, whereas lower L/100km indicates better economy.`,
        inputs: [{ name: 'value', label: `Efficiency (${fromU.symbol})`, type: 'number', defaultValue: fromU.sampleVal, min: 0.01, step: 'any', unit: fromU.symbol, required: true }],
        outputDefinitions: [{ name: `${toU.name}`, description: `Equivalent fuel efficiency.` }],
        validate: validateFn,
        calculate: calcFn,
        exampleInputs: [
          { title: `Convert ${fromU.sampleVal} ${fromU.symbol}`, inputs: { value: fromU.sampleVal }, explanation: `Direct vehicle efficiency translation.` },
          { title: `High Efficiency Benchmark`, inputs: { value: fromU.key === 'l100' ? 4.5 : fromU.sampleVal * 1.5 }, explanation: `Hybrid vehicle fuel economy comparison.` },
        ],
        benefits: ['Distinguishes US vs UK gallons', 'Handles inverse L/100km properly'],
        applications: ['Comparing car mileage globally', 'Trip fuel budgeting'],
        limitations: ['Real-world economy varies with speed, hills, and tire pressure.'],
        accuracyNotes: ['Exact mile and gallon SI definitions.'],
        commonMistakes: ['Treating UK MPG and US MPG as identical (UK gallon is ~20% larger).'],
        faqs: [{ question: 'Why is UK MPG higher than US MPG for the same car?', answer: 'An Imperial UK gallon is 4.546 L compared to 3.785 L for a US gallon, so a car travels ~20% farther per UK gallon.' }],
        relatedTools: [`${toU.slug}-to-${fromU.slug}-converter`, 'unit-converter'],
        keywords: [`${fromU.slug} to ${toU.slug}`, 'fuel economy converter'],
      });

      tools.push(tool);
      hiEntries[id] = {
        name: `${fromU.hiName} से ${toU.hiName} कन्वर्टर`,
        shortDescription: `वाहन ईंधन दक्षता को ${fromU.hiName} (${fromU.symbol}) से ${toU.hiName} (${toU.symbol}) में सटीक रूप से बदलें।`,
        whatIsThisTool: `यह कन्वर्टर ${fromU.hiName} और ${toU.hiName} के बीच सटीक ईंधन खपत तुलना करता है।`,
        howToUseIt: `${fromU.hiName} में मान डालें और "गणना करें" पर क्लिक करें।`,
      };
    }
  }

  return { tools, hiEntries };
}
