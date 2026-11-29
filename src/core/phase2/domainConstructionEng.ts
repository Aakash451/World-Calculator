import { ToolCategoryId, ToolDefinition, ResultLayoutCategory } from '../types';
import { buildTool, fmtNum, fmtRaw, validateNumbers } from './toolFactory';
import { PairwiseHindiEntry } from './pairwiseConverters';

interface CompactDef {
  id: string;
  name: string;
  hiName: string;
  cat: ToolCategoryId;
  layout: ResultLayoutCategory;
  sub: string;
  desc: string;
  hiDesc: string;
  formula: string;
  inputs: { name: string; label: string; def: number | string; type?: 'number' | 'text' | 'select'; options?: { label: string; value: string }[]; min?: number; max?: number; gtZero?: boolean; int?: boolean }[];
  run: (v: Record<string, number>, raw: Record<string, string>) => {
    label: string;
    val: string;
    sub: string;
    metrics: [string, string][];
    steps: [string, string, string][];
    note: string;
  };
  ex1: Record<string, number | string>;
  ex2: Record<string, number | string>;
  related?: string[];
}

export function compileCompactDomain(
  defs: CompactDef[],
  defaultRelated: string[]
): { tools: ToolDefinition[]; hiEntries: Record<string, PairwiseHindiEntry> } {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  for (const d of defs) {
    const tool = buildTool({
      id: d.id,
      name: d.name,
      category: d.cat,
      subcategory: d.sub,
      resultLayout: d.layout,
      shortDescription: d.desc,
      fullDescription: `${d.name}: ${d.desc}`,
      purpose: d.desc,
      whatIsItUsedFor: `Solving ${d.sub.toLowerCase()} calculations accurately in browser.`,
      whyIsItUseful: 'Computes primary estimate, secondary quantities, waste/safety allowances, and formula substitution.',
      whoShouldUseIt: 'Engineers, contractors, DIY builders, students, and analysts.',
      howItWorks: `Evaluates ${d.formula}.`,
      howToUseIt: 'Fill in measurements or parameters and click Calculate.',
      formula: d.formula,
      calculationExplanation: d.formula,
      resultInterpretation: 'Verify local codes, safety factors, and site conditions before procurement.',
      inputs: d.inputs.map((x) => ({
        name: x.name,
        label: x.label,
        type: x.type || 'number',
        defaultValue: x.def,
        options: x.options,
        min: x.min,
        max: x.max,
        step: x.int ? 1 : 'any',
        required: true,
      })),
      outputDefinitions: [{ name: d.name, description: d.desc }],
      validate: (inp) => {
        const rules = d.inputs
          .filter((x) => (x.type || 'number') === 'number')
          .map((x) => ({ name: x.name, label: x.label, min: x.min, max: x.max, gtZero: x.gtZero, integer: x.int }));
        return validateNumbers(inp, rules);
      },
      calculate: (inp) => {
        const nums: Record<string, number> = {};
        const raws: Record<string, string> = {};
        for (const x of d.inputs) {
          raws[x.name] = String(inp[x.name] ?? '');
          nums[x.name] = Number(inp[x.name]);
        }
        const out = d.run(nums, raws);
        return {
          layoutCategory: d.layout,
          primary: { label: out.label, value: out.val, subtitle: out.sub },
          secondaryMetrics: out.metrics.map(([label, value], i) => ({ label, value, highlight: i === 0 })),
          formula: d.formula,
          substitutedFormula: d.inputs.map((x) => `${x.name}=${raws[x.name]}`).join(', '),
          steps: out.steps.map(([title, expression, result], i) => ({ step: i + 1, title, expression, result })),
          intermediateValues: out.metrics.slice(0, 2).map(([label, value]) => ({ label, value })),
          interpretation: out.note,
          roundingNote: 'Practical material quantities rounded up where whole units are purchased.',
          assumptions: ['Standard engineering and site estimation factors applied.'],
          limitations: ['Local building codes and vendor waste allowances may require higher safety margins.'],
        };
      },
      exampleInputs: [
        { title: 'Standard Example 1', inputs: d.ex1, explanation: 'Typical real-world project dimensions.' },
        { title: 'Scaled Example 2', inputs: d.ex2, explanation: 'Larger project verification.' },
      ],
      benefits: ['Prevents material shortages', 'Transparent formula breakdown', 'Instant mobile-ready estimation'],
      applications: [d.sub, 'Project budgeting and technical verification'],
      limitations: ['Account for uneven subgrades, cuts, and local code requirements.'],
      accuracyNotes: ['Double-precision math; bagged materials rounded to whole bags.'],
      commonMistakes: ['Mixing feet and inches without converting to decimal feet.'],
      faqs: [{ question: `What formula powers the ${d.name}?`, answer: d.formula }],
      relatedTools: d.related || defaultRelated,
      keywords: [d.id.replace(/-/g, ' '), d.sub.toLowerCase()],
    });
    tools.push(tool);
    hiEntries[d.id] = {
      name: d.hiName,
      shortDescription: d.hiDesc,
      whatIsThisTool: d.hiDesc,
      howToUseIt: 'मान भरें और "गणना करें" दबाएँ।',
    };
  }
  return { tools, hiEntries };
}

export function buildConstructionEngTools() {
  const DEFS: CompactDef[] = [
    {
      id: 'concrete-slab-calculator', name: 'Concrete Slab & Bag Calculator', hiName: 'कंक्रीट स्लैब और बैग कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Concrete & Masonry',
      desc: 'Calculate concrete slab cubic yards, cubic meters, weight, and 60 lb / 80 lb / 20 kg premix bags including waste %.',
      hiDesc: 'लंबाई, चौड़ाई और मोटाई से कंक्रीट स्लैब का आयतन (m³/yd³) और सीमेंट बैग की संख्या निकालें।',
      formula: 'Volume = Length × Width × (Thickness / 12) × (1 + Waste%)',
      inputs: [{ name: 'len', label: 'Length (ft)', def: 20, gtZero: true }, { name: 'wid', label: 'Width (ft)', def: 12, gtZero: true }, { name: 'thickIn', label: 'Thickness (inches)', def: 4, gtZero: true }, { name: 'waste', label: 'Waste Allowance (%)', def: 10, min: 0, max: 50 }],
      run: (v) => {
        const ft3 = v.len * v.wid * (v.thickIn / 12) * (1 + v.waste / 100);
        const yd3 = ft3 / 27; const m3 = ft3 * 0.0283168466;
        const bags80 = Math.ceil(ft3 / 0.6); const bags60 = Math.ceil(ft3 / 0.45);
        return {
          label: 'Concrete Volume Needed', val: `${yd3.toFixed(2)} yd³ (${m3.toFixed(2)} m³)`, sub: `${bags80} × 80lb bags or ${bags60} × 60lb bags`,
          metrics: [['Cubic Feet', `${ft3.toFixed(2)} ft³`], ['80 lb Bags (0.6 ft³)', String(bags80)], ['60 lb Bags (0.45 ft³)', String(bags60)], ['Est. Wet Weight', `${fmtNum(ft3 * 145, 0)} lb`]],
          steps: [['Base Slab Volume', `${v.len}×${v.wid}×(${v.thickIn}/12)`, `${(ft3 / (1 + v.waste / 100)).toFixed(2)} ft³`], ['Add Waste & Convert', `+${v.waste}% → ÷27`, `${yd3.toFixed(2)} yd³`]],
          note: `Includes ${v.waste}% waste factor for footing irregularities and spillage.`,
        };
      },
      ex1: { len: 20, wid: 12, thickIn: 4, waste: 10 }, ex2: { len: 30, wid: 20, thickIn: 6, waste: 5 },
      related: ['concrete-column-footing-calculator', 'area-calculator'],
    },
    {
      id: 'concrete-column-footing-calculator', name: 'Concrete Column & Sonotube Calculator', hiName: 'कंक्रीट कॉलम और पाइलिंग कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Concrete & Masonry',
      desc: 'Estimate concrete volume and bag counts for cylindrical concrete piers, fence footings, and round columns.',
      hiDesc: 'गोलाकार कंक्रीट कॉलम और फुटिंग के लिए कंक्रीट आयतन और 80 lb बैग की गिनती करें।',
      formula: 'Volume = N × π × (D / 24)² × Height',
      inputs: [{ name: 'diamIn', label: 'Column Diameter (inches)', def: 12, gtZero: true }, { name: 'heightFt', label: 'Depth / Height (ft)', def: 4, gtZero: true }, { name: 'qty', label: 'Number of Columns', def: 6, min: 1, int: true }],
      run: (v) => {
        const rFt = v.diamIn / 24;
        const ft3 = v.qty * Math.PI * rFt * rFt * v.heightFt;
        const yd3 = ft3 / 27; const bags80 = Math.ceil(ft3 / 0.6);
        return {
          label: 'Total Column Concrete', val: `${ft3.toFixed(2)} ft³ (${yd3.toFixed(2)} yd³)`, sub: `${bags80} × 80lb bags for ${v.qty} column(s)`,
          metrics: [['Cubic Meters', `${(ft3 * 0.0283168).toFixed(3)} m³`], ['Per Column Volume', `${(ft3 / v.qty).toFixed(2)} ft³`], ['80 lb Bags', String(bags80)]],
          steps: [['Cylinder Area', `π × (${v.diamIn}/24)²`, `${(Math.PI * rFt * rFt).toFixed(3)} ft²`], ['Multiply Height & Qty', `Area × ${v.heightFt} × ${v.qty}`, `${ft3.toFixed(2)} ft³`]],
          note: 'Standard 80 lb concrete mix yields ~0.60 cubic feet per bag.',
        };
      },
      ex1: { diamIn: 12, heightFt: 4, qty: 6 }, ex2: { diamIn: 18, heightFt: 6, qty: 4 },
    },
    {
      id: 'brick-mortar-estimator', name: 'Wall Brick & Mortar Bag Estimator', hiName: 'दीवार ईंट और मोर्टार अनुमान कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Concrete & Masonry',
      desc: 'Calculate bricks required for a masonry wall (subtracting openings), wastage allowance, and mortar bags needed.',
      hiDesc: 'दीवार के क्षेत्रफल से आवश्यक ईंटों और मोर्टार बैग की संख्या निकालें।',
      formula: 'Bricks = (Wall Area × Bricks/m²) × (1 + Waste%)',
      inputs: [{ name: 'lenM', label: 'Wall Length (m)', def: 6, gtZero: true }, { name: 'htM', label: 'Wall Height (m)', def: 3, gtZero: true }, { name: 'openM2', label: 'Doors/Windows Area (m²)', def: 2, min: 0 }, { name: 'waste', label: 'Breakage Waste (%)', def: 5, min: 0, max: 30 }],
      run: (v) => {
        const netArea = Math.max(0.1, v.lenM * v.htM - v.openM2);
        const rawBricks = netArea * 50; // ~50 standard modular bricks per m² single-wythe
        const totalBricks = Math.ceil(rawBricks * (1 + v.waste / 100));
        const mortarBags = Math.ceil(totalBricks / 35); // ~35 bricks per 70lb/30kg mortar bag
        return {
          label: 'Total Bricks Required', val: `${totalBricks.toLocaleString('en-US')} bricks`, sub: `Net Wall Area: ${netArea.toFixed(2)} m² · ~${mortarBags} mortar bags`,
          metrics: [['Net Masonry Area', `${netArea.toFixed(2)} m²`], ['Est. Mortar Bags', String(mortarBags)], ['Double-Wythe (2-brick)', String(totalBricks * 2)]],
          steps: [['Net Area', `${v.lenM}×${v.htM} − ${v.openM2}`, `${netArea.toFixed(2)} m²`], ['Bricks + Waste', `${netArea.toFixed(2)} × 50 × (1+${v.waste}%)`, String(totalBricks)]],
          note: 'Assumes ~50 standard modular bricks (215×102.5×65 mm with 10 mm mortar joint) per m² single-wythe.',
        };
      },
      ex1: { lenM: 6, htM: 3, openM2: 2, waste: 5 }, ex2: { lenM: 10, htM: 2.5, openM2: 0, waste: 10 },
    },
    {
      id: 'paint-coverage-calculator', name: 'Wall Paint Gallon & Liter Calculator', hiName: 'दीवार पेंट (गैलन/लीटर) कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Interior Finishing',
      desc: 'Estimate liters and gallons of wall paint required across multiple coats, subtracting doors and windows.',
      hiDesc: 'कमरे की दीवारों पर कोट्स की संख्या के अनुसार आवश्यक पेंट की मात्रा (लीटर/गैलन) निकालें।',
      formula: 'Paint = ((Perimeter × Height − Openings) × Coats) ÷ Coverage',
      inputs: [{ name: 'perimFt', label: 'Total Wall Perimeter (ft)', def: 52, gtZero: true }, { name: 'htFt', label: 'Wall Height (ft)', def: 9, gtZero: true }, { name: 'doorsWin', label: 'Doors & Windows Count', def: 3, min: 0, int: true }, { name: 'coats', label: 'Number of Coats', def: 2, min: 1, max: 5, int: true }],
      run: (v) => {
        const gross = v.perimFt * v.htFt;
        const net = Math.max(20, gross - v.doorsWin * 18);
        const gallons = (net * v.coats) / 350;
        const liters = gallons * 3.78541;
        return {
          label: 'Total Paint Needed', val: `${gallons.toFixed(2)} gal (${liters.toFixed(1)} L)`, sub: `Buy ${Math.ceil(gallons)} gallon can(s) for ${v.coats} coats`,
          metrics: [['Paintable Area', `${net.toFixed(0)} ft²`], ['Total Coverage Needed', `${(net * v.coats).toFixed(0)} ft²`], ['Cans to Buy (1-gal)', String(Math.ceil(gallons))]],
          steps: [['Subtract Openings', `${gross} − (${v.doorsWin}×18)`, `${net} ft²`], ['Divide by 350 ft²/gal', `(${net}×${v.coats}) ÷ 350`, `${gallons.toFixed(2)} gal`]],
          note: 'Assumes 350 ft²/gal (~8.6 m²/L) average latex coverage and 18 ft² per door/window.',
        };
      },
      ex1: { perimFt: 52, htFt: 9, doorsWin: 3, coats: 2 }, ex2: { perimFt: 80, htFt: 10, doorsWin: 4, coats: 2 },
    },
    {
      id: 'flooring-tile-calculator', name: 'Flooring & Tile Box Estimator', hiName: 'फर्श और टाइल बॉक्स अनुमान कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Interior Finishing',
      desc: 'Calculate total tiles, flooring square footage, waste overage, and cartons/boxes required for a rectangular room.',
      hiDesc: 'कमरे की लंबाई, चौड़ाई और टाइल आकार से कुल टाइल और बक्सों की संख्या निकालें।',
      formula: 'Tiles = Ceil((Room Area × (1 + Waste%)) ÷ Tile Area)',
      inputs: [{ name: 'roomLen', label: 'Room Length (ft)', def: 15, gtZero: true }, { name: 'roomWid', label: 'Room Width (ft)', def: 12, gtZero: true }, { name: 'tileIn', label: 'Square Tile Size (inches)', def: 12, gtZero: true }, { name: 'waste', label: 'Cut Waste (%)', def: 10, min: 0, max: 35 }],
      run: (v) => {
        const area = v.roomLen * v.roomWid;
        const totalArea = area * (1 + v.waste / 100);
        const tileFt2 = (v.tileIn / 12) * (v.tileIn / 12);
        const tiles = Math.ceil(totalArea / tileFt2);
        const boxes15 = Math.ceil(totalArea / 15);
        return {
          label: 'Total Tiles Needed', val: `${tiles.toLocaleString('en-US')} tiles`, sub: `${totalArea.toFixed(1)} ft² incl. ${v.waste}% waste (~${boxes15} boxes @15 ft²)`,
          metrics: [['Net Floor Area', `${area.toFixed(1)} ft²`], ['Gross w/ Waste', `${totalArea.toFixed(1)} ft²`], ['Area per Tile', `${tileFt2.toFixed(2)} ft²`]],
          steps: [['Floor Area + Waste', `${v.roomLen}×${v.roomWid}×(1+${v.waste}%)`, `${totalArea.toFixed(2)} ft²`], ['Divide by Tile Area', `${totalArea.toFixed(2)} ÷ ${tileFt2.toFixed(2)}`, `${tiles} tiles`]],
          note: 'Order 10% extra for straight lay or 15% for diagonal tile layouts.',
        };
      },
      ex1: { roomLen: 15, roomWid: 12, tileIn: 12, waste: 10 }, ex2: { roomLen: 20, roomWid: 18, tileIn: 24, waste: 15 },
    },
    {
      id: 'drywall-sheet-calculator', name: 'Drywall Sheet & Screw Estimator', hiName: 'ड्राईवॉल शीट और स्क्रू कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Framing & Drywall',
      desc: 'Estimate standard 4×8 ft drywall panels, joint compound buckets, and coarse drywall screws for walls and ceilings.',
      hiDesc: 'कुल क्षेत्रफल से 4×8 फुट ड्राईवॉल पैनल और स्क्रू की संख्या निकालें।',
      formula: 'Sheets = Ceil((Surface Area × (1 + Waste%)) ÷ 32)',
      inputs: [{ name: 'areaFt2', label: 'Total Wall/Ceiling Area (ft²)', def: 640, gtZero: true }, { name: 'waste', label: 'Waste Factor (%)', def: 10, min: 0, max: 30 }],
      run: (v) => {
        const gross = v.areaFt2 * (1 + v.waste / 100);
        const sheets = Math.ceil(gross / 32);
        const screws = sheets * 32;
        const mudBuckets = Math.ceil(sheets / 10);
        return {
          label: '4×8 Drywall Sheets', val: `${sheets} sheets`, sub: `${screws.toLocaleString('en-US')} screws · ${mudBuckets} joint compound bucket(s)`,
          metrics: [['Gross Area', `${gross.toFixed(1)} ft²`], ['Drywall Screws (~32/sheet)', String(screws)], ['Joint Tape Length', `${sheets * 12} ft`]],
          steps: [['Divide by 32 ft²/sheet', `${gross.toFixed(1)} ÷ 32`, `${sheets} sheets`]],
          note: 'Based on standard 4×8 ft (32 ft²) gypsum boards.',
        };
      },
      ex1: { areaFt2: 640, waste: 10 }, ex2: { areaFt2: 1200, waste: 12 },
    },
    {
      id: 'roof-pitch-area-calculator', name: 'Roof Pitch, Slope Multiplier & Shingles', hiName: 'छत ढलान (Roof Pitch) और एरिया कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Roofing',
      desc: 'Convert X:12 roof pitch to degrees, compute true sloped roof area from footprint, and estimate shingle bundles.',
      hiDesc: 'छत की ऊंचाई/12 अनुपात से ढलान कोण, वास्तविक छत क्षेत्रफल और शिंगल बंडल निकालें।',
      formula: 'Multiplier = √(1 + (Pitch/12)²); Angle = atan(Pitch/12)',
      inputs: [{ name: 'footprintFt2', label: 'Building Footprint (ft²)', def: 1600, gtZero: true }, { name: 'pitch', label: 'Roof Pitch (Rise per 12 in)', def: 6, min: 0, max: 24 }],
      run: (v) => {
        const mult = Math.sqrt(1 + Math.pow(v.pitch / 12, 2));
        const deg = (Math.atan(v.pitch / 12) * 180) / Math.PI;
        const roofArea = v.footprintFt2 * mult;
        const bundles = Math.ceil((roofArea * 1.1) / 33.33);
        return {
          label: 'Sloped Roof Area', val: `${fmtNum(roofArea, 1)} ft²`, sub: `Pitch ${v.pitch}:12 = ${deg.toFixed(2)}° · ${bundles} shingle bundles`,
          metrics: [['Pitch Angle', `${deg.toFixed(2)}°`], ['Slope Multiplier', `${mult.toFixed(4)}×`], ['Roofing Squares (100 ft²)', (roofArea / 100).toFixed(2)], ['Shingle Bundles (+10%)', String(bundles)]],
          steps: [['Slope Multiplier', `√(1 + (${v.pitch}/12)²)`, mult.toFixed(4)], ['True Area', `${v.footprintFt2} × ${mult.toFixed(4)}`, `${fmtNum(roofArea, 1)} ft²`]],
          note: 'Standard 3 bundles cover 1 roofing square (100 ft²).',
        };
      },
      ex1: { footprintFt2: 1600, pitch: 6 }, ex2: { footprintFt2: 2400, pitch: 8 },
    },
    {
      id: 'staircase-rise-run-calculator', name: 'Staircase Rise & Run Stringer Calculator', hiName: 'सीढ़ी (Staircase) राइज़ और रन कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Carpentry & Framing',
      desc: 'Calculate optimal number of risers, exact riser height, tread run, total horizontal run, and stair angle.',
      hiDesc: 'कुल ऊंचाई से सीढ़ियों की संख्या, प्रत्येक राइज़र की ऊंचाई और कुल लंबाई निकालें।',
      formula: 'Risers = Round(TotalRise / 7.25); StepHeight = TotalRise / Risers',
      inputs: [{ name: 'totalRiseIn', label: 'Total Floor-to-Floor Rise (in)', def: 108, gtZero: true }, { name: 'treadRunIn', label: 'Target Tread Run (in)', def: 10, min: 8, max: 14 }],
      run: (v) => {
        const risers = Math.max(1, Math.round(v.totalRiseIn / 7.25));
        const riserH = v.totalRiseIn / risers;
        const treads = Math.max(1, risers - 1);
        const totalRun = treads * v.treadRunIn;
        const stringerLen = Math.hypot(v.totalRiseIn, totalRun);
        const angle = (Math.atan2(riserH, v.treadRunIn) * 180) / Math.PI;
        const ibcOk = riserH <= 7.75 && v.treadRunIn >= 10;
        return {
          label: `${risers} Risers @ ${riserH.toFixed(3)}"`, val: `${treads} Treads · ${totalRun.toFixed(1)}" Total Run`, sub: `Stair Angle: ${angle.toFixed(1)}° · IBC Residential Check: ${ibcOk ? 'Pass' : 'Review'}`,
          metrics: [['Riser Height', `${riserH.toFixed(3)} in`], ['Total Run', `${(totalRun / 12).toFixed(2)} ft`], ['Stringer Hypotenuse', `${(stringerLen / 12).toFixed(2)} ft`], ['2R + T Comfort Rule', `${(2 * riserH + v.treadRunIn).toFixed(2)} in (ideal 24–25)`]],
          steps: [['Estimate Risers (~7.25")', `round(${v.totalRiseIn} / 7.25)`, `${risers}`], ['Exact Riser Height', `${v.totalRiseIn} ÷ ${risers}`, `${riserH.toFixed(3)} in`]],
          note: 'IRC residential code generally limits max riser to 7.75" and min tread depth to 10".',
        };
      },
      ex1: { totalRiseIn: 108, treadRunIn: 10 }, ex2: { totalRiseIn: 120, treadRunIn: 10.5 },
    },
    {
      id: 'gravel-mulch-calculator', name: 'Gravel, Soil & Mulch Cubic Yard Calculator', hiName: 'बजरी, मिट्टी और मल्च आयतन कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Landscaping',
      desc: 'Calculate cubic yards, cubic meters, and approximate tonnage needed for garden mulch, topsoil, or crushed gravel.',
      hiDesc: 'बगीचे या ड्राइववे के लिए बजरी, मिट्टी या मल्च का क्यूबिक यार्ड और वजन निकालें।',
      formula: 'yd³ = (Area ft² × Depth in / 12) ÷ 27',
      inputs: [{ name: 'areaFt2', label: 'Coverage Area (ft²)', def: 400, gtZero: true }, { name: 'depthIn', label: 'Depth (inches)', def: 3, gtZero: true }],
      run: (v) => {
        const ft3 = v.areaFt2 * (v.depthIn / 12);
        const yd3 = ft3 / 27;
        const tonsGravel = yd3 * 1.4;
        const bags2ft3 = Math.ceil(ft3 / 2);
        return {
          label: 'Bulk Volume Required', val: `${yd3.toFixed(2)} yd³`, sub: `${ft3.toFixed(1)} ft³ · ~${tonsGravel.toFixed(2)} tons (if gravel)`,
          metrics: [['Cubic Meters', `${(yd3 * 0.764555).toFixed(2)} m³`], ['2 ft³ Mulch Bags', String(bags2ft3)], ['Est. Gravel Weight', `${tonsGravel.toFixed(2)} US tons`]],
          steps: [['Volume in ft³', `${v.areaFt2} × (${v.depthIn}/12)`, `${ft3.toFixed(1)} ft³`], ['Convert to yd³', `${ft3.toFixed(1)} ÷ 27`, `${yd3.toFixed(2)} yd³`]],
          note: 'Crushed gravel weighs ~1.4 US tons/yd³; dry mulch weighs ~0.4 tons/yd³.',
        };
      },
      ex1: { areaFt2: 400, depthIn: 3 }, ex2: { areaFt2: 1000, depthIn: 4 },
    },
    {
      id: 'fence-post-picket-calculator', name: 'Fence Post, Rail & Picket Estimator', hiName: 'बाड़ (Fence) खंभा और पिकेट कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Outdoor Structures',
      desc: 'Calculate fence posts, post-hole concrete bags, horizontal rails, and vertical pickets from fence length and spacing.',
      hiDesc: 'बाड़ की लंबाई से आवश्यक खंभे, रेल, पिकेट और कंक्रीट बैग की गिनती निकालें।',
      formula: 'Posts = Ceil(Length / Spacing) + 1; Pickets = Ceil((Length×12) / PicketWidth)',
      inputs: [{ name: 'lenFt', label: 'Total Fence Length (ft)', def: 120, gtZero: true }, { name: 'postSpace', label: 'Post Spacing (ft)', def: 8, gtZero: true }, { name: 'picketIn', label: 'Picket Width (in)', def: 5.5, gtZero: true }],
      run: (v) => {
        const sections = Math.ceil(v.lenFt / v.postSpace);
        const posts = sections + 1;
        const rails = sections * 3;
        const pickets = Math.ceil((v.lenFt * 12) / v.picketIn);
        const concreteBags = posts * 2;
        return {
          label: `${posts} Posts · ${pickets} Pickets`, val: `${sections} Fence Sections`, sub: `${rails} rails (3/bay) · ${concreteBags} concrete bags (2/post)`,
          metrics: [['Fence Posts', String(posts)], ['Horizontal Rails', String(rails)], ['Pickets Needed', String(pickets)], ['50–60lb Concrete Bags', String(concreteBags)]],
          steps: [['Post Count', `ceil(${v.lenFt}/${v.postSpace}) + 1`, String(posts)], ['Picket Count', `ceil(${v.lenFt * 12} / ${v.picketIn})`, String(pickets)]],
          note: 'Assumes 3 horizontal rails per bay and zero picket gap.',
        };
      },
      ex1: { lenFt: 120, postSpace: 8, picketIn: 5.5 }, ex2: { lenFt: 200, postSpace: 8, picketIn: 3.5 },
    },
    {
      id: 'lumber-board-feet-calculator', name: 'Lumber Board Feet & Cost Calculator', hiName: 'लकड़ी बोर्ड फीट (Board Feet) और लागत कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Carpentry & Framing',
      desc: 'Calculate total lumber board feet (BF) and project material cost from thickness, width, length, and piece count.',
      hiDesc: 'लकड़ी की मोटाई, चौड़ाई, लंबाई और टुकड़ों की संख्या से बोर्ड फीट और कुल लागत निकालें।',
      formula: 'Board Feet = (Thickness(in) × Width(in) × Length(ft) ÷ 12) × Quantity',
      inputs: [{ name: 'thickIn', label: 'Thickness (inches)', def: 2, gtZero: true }, { name: 'widthIn', label: 'Width (inches)', def: 6, gtZero: true }, { name: 'lenFt', label: 'Length (feet)', def: 8, gtZero: true }, { name: 'qty', label: 'Number of Boards', def: 12, min: 1, int: true }, { name: 'priceBf', label: 'Price per Board Foot ($)', def: 4.5, min: 0 }],
      run: (v) => {
        const bfEach = (v.thickIn * v.widthIn * v.lenFt) / 12;
        const totalBf = bfEach * v.qty;
        const cost = totalBf * v.priceBf;
        return {
          label: 'Total Board Feet', val: `${totalBf.toFixed(2)} BF`, sub: `Est. Cost: $${cost.toFixed(2)} (${bfEach.toFixed(2)} BF per board)`,
          metrics: [['Per Board', `${bfEach.toFixed(2)} BF`], ['Cubic Feet', `${(totalBf / 12).toFixed(3)} ft³`], ['Total Cost', `$${cost.toFixed(2)}`]],
          steps: [['One Board BF', `(${v.thickIn}×${v.widthIn}×${v.lenFt}) ÷ 12`, `${bfEach.toFixed(2)} BF`], ['Multiply by Qty', `${bfEach.toFixed(2)} × ${v.qty}`, `${totalBf.toFixed(2)} BF`]],
          note: '1 Board Foot equals 144 cubic inches (12" × 12" × 1").',
        };
      },
      ex1: { thickIn: 2, widthIn: 6, lenFt: 8, qty: 12, priceBf: 4.5 }, ex2: { thickIn: 1, widthIn: 8, lenFt: 10, qty: 20, priceBf: 6 },
    },
    {
      id: 'wire-gauge-voltage-drop', name: 'Electrical Wire Voltage Drop Calculator', hiName: 'विद्युत तार वोल्टेज ड्रॉप (AWG) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Electrical Engineering',
      desc: 'Estimate single-phase copper cable voltage drop, % voltage loss, and load voltage across AWG wire gauges (14–2 AWG).',
      hiDesc: 'तार की मोटाई (AWG), लंबाई और करंट से सिंगल-फेज वोल्टेज ड्रॉप (%) निकालें।',
      formula: 'V_drop = (2 × L × I × R_per_1000ft) / 1000',
      inputs: [{ name: 'volts', label: 'Source Voltage (V)', def: 120, gtZero: true }, { name: 'amps', label: 'Load Current (A)', def: 15, gtZero: true }, { name: 'distFt', label: 'One-Way Distance (ft)', def: 100, gtZero: true }, { name: 'awg', label: 'Copper AWG (14,12,10,8,6,4,2)', def: 12, min: 2, max: 14, int: true }],
      run: (v) => {
        const resTable: Record<number, number> = { 14: 3.14, 12: 1.98, 10: 1.24, 8: 0.778, 6: 0.491, 4: 0.308, 2: 0.194 };
        const r = resTable[v.awg] ?? (0.126 * Math.pow(1.261, v.awg - 1));
        const vDrop = (2 * v.distFt * v.amps * r) / 1000;
        const pct = (vDrop / v.volts) * 100;
        return {
          label: 'Voltage Drop', val: `${vDrop.toFixed(2)} V (${pct.toFixed(2)}%)`, sub: `Load End Voltage: ${(v.volts - vDrop).toFixed(2)} V · NEC Target <= 3%`,
          metrics: [['Load Voltage', `${(v.volts - vDrop).toFixed(2)} V`], ['Drop %', `${pct.toFixed(2)}%`], ['Power Lost in Wire', `${(vDrop * v.amps).toFixed(1)} W`]],
          steps: [['Copper Resistance/1kft', `AWG ${v.awg}`, `${r.toFixed(3)} Ω/1000ft`], ['Round-Trip Drop', `2 × ${v.distFt} × ${v.amps} × ${r.toFixed(3)} / 1000`, `${vDrop.toFixed(2)} V`]],
          note: pct <= 3 ? 'Within NEC 3% branch-circuit recommendation.' : 'Exceeds 3% drop; consider stepping up to heavier wire gauge.',
        };
      },
      ex1: { volts: 120, amps: 15, distFt: 100, awg: 12 }, ex2: { volts: 240, amps: 30, distFt: 150, awg: 10 },
    },
    {
      id: 'solar-panel-output-calculator', name: 'Solar PV Array Output & Savings Calculator', hiName: 'सोलर पैनल ऊर्जा उत्पादन कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Renewable Energy',
      desc: 'Estimate daily, monthly, and annual solar electricity (kWh) plus utility bill savings from array kW and peak sun hours.',
      hiDesc: 'सोलर सिस्टम क्षमता (kW) और धूप के घंटों से दैनिक, मासिक और वार्षिक बिजली (kWh) उत्पादन निकालें।',
      formula: 'Daily kWh = System_kW × PeakSunHours × PerformanceRatio',
      inputs: [{ name: 'kw', label: 'Array Size (kW DC)', def: 5, gtZero: true }, { name: 'sunHrs', label: 'Peak Sun Hours / Day', def: 5, gtZero: true, max: 12 }, { name: 'eff', label: 'System Efficiency (0.7–0.9)', def: 0.8, min: 0.4, max: 0.98 }, { name: 'rate', label: 'Electricity Rate ($/kWh)', def: 0.16, min: 0 }],
      run: (v) => {
        const daily = v.kw * v.sunHrs * v.eff;
        const monthly = daily * 30.4;
        const annual = daily * 365;
        return {
          label: 'Annual Solar Generation', val: `${fmtNum(annual, 0)} kWh/yr`, sub: `${daily.toFixed(2)} kWh/day · Est. Savings: $${(annual * v.rate).toFixed(0)}/yr`,
          metrics: [['Daily Output', `${daily.toFixed(2)} kWh`], ['Monthly Output', `${fmtNum(monthly, 0)} kWh`], ['Annual Savings', `$${(annual * v.rate).toFixed(2)}`]],
          steps: [['Daily kWh', `${v.kw} × ${v.sunHrs} × ${v.eff}`, `${daily.toFixed(2)} kWh`], ['Annualize × 365', `${daily.toFixed(2)} × 365`, `${fmtNum(annual, 0)} kWh`]],
          note: 'Performance ratio (0.80 default) accounts for inverter, heat, and wiring losses.',
        };
      },
      ex1: { kw: 5, sunHrs: 5, eff: 0.8, rate: 0.16 }, ex2: { kw: 10, sunHrs: 5.5, eff: 0.82, rate: 0.12 },
    },
    {
      id: 'hvac-btu-room-calculator', name: 'HVAC Room Cooling BTU & AC Tonnage', hiName: 'कमरे के एसी (AC Tonnage व BTU) कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'HVAC & Mechanical',
      desc: 'Calculate cooling BTU/hr and air-conditioner tonnage required for a room based on square footage and ceiling height.',
      hiDesc: 'कमरे के क्षेत्रफल और ऊंचाई के अनुसार आवश्यक AC क्षमता (Ton और BTU/hr) निकालें।',
      formula: 'BTU = Area × 25 × (Height / 8) × SunFactor',
      inputs: [{ name: 'areaFt2', label: 'Room Area (ft²)', def: 300, gtZero: true }, { name: 'ceilFt', label: 'Ceiling Height (ft)', def: 9, gtZero: true }, { name: 'occupants', label: 'Typical Occupants', def: 2, min: 1, int: true }],
      run: (v) => {
        const base = v.areaFt2 * 25 * (v.ceilFt / 8);
        const occAdj = Math.max(0, v.occupants - 2) * 600;
        const totalBtu = base + occAdj;
        const tons = totalBtu / 12000;
        const kwCool = totalBtu / 3412.14;
        return {
          label: 'Recommended Cooling Capacity', val: `${fmtNum(totalBtu, 0)} BTU/hr`, sub: `${tons.toFixed(2)} AC Tons (${kwCool.toFixed(2)} kW thermal)`,
          metrics: [['AC Tonnage', `${tons.toFixed(2)} Tons`], ['Suggested AC Size', `${Math.ceil(tons * 2) / 2} Ton unit`], ['Thermal Power', `${kwCool.toFixed(2)} kW`]],
          steps: [['Base Room BTU', `${v.areaFt2} × 25 × (${v.ceilFt}/8)`, `${fmtNum(base, 0)} BTU`], ['Add Occupancy (>2)', `+${occAdj} BTU`, `${fmtNum(totalBtu, 0)} BTU/hr`]],
          note: '1 Ton of refrigeration equals 12,000 BTU/hr.',
        };
      },
      ex1: { areaFt2: 300, ceilFt: 9, occupants: 2 }, ex2: { areaFt2: 600, ceilFt: 10, occupants: 4 },
    },
    {
      id: 'gear-ratio-rpm-calculator', name: 'Gear Ratio, Speed & Torque Calculator', hiName: 'गियर अनुपात (Gear Ratio), RPM और टॉर्क कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Mechanical Engineering',
      desc: 'Compute gear ratio, driven shaft RPM, and output torque from driving and driven gear tooth counts.',
      hiDesc: 'ड्राइविंग और ड्रिवेन गियर के दांतों की संख्या से गियर अनुपात, RPM और आउटपुट टॉर्क निकालें।',
      formula: 'GR = N_driven / N_driver; RPM_out = RPM_in / GR; T_out = T_in × GR',
      inputs: [{ name: 'n1', label: 'Driver Gear Teeth (N₁)', def: 16, min: 4, int: true }, { name: 'n2', label: 'Driven Gear Teeth (N₂)', def: 48, min: 4, int: true }, { name: 'rpmIn', label: 'Input Speed (RPM)', def: 1500, gtZero: true }, { name: 'torqueIn', label: 'Input Torque (N·m)', def: 10, gtZero: true }],
      run: (v) => {
        const gr = v.n2 / v.n1;
        const rpmOut = v.rpmIn / gr;
        const tOut = v.torqueIn * gr;
        return {
          label: 'Gear Ratio', val: `${gr.toFixed(3)} : 1`, sub: `Output: ${rpmOut.toFixed(1)} RPM · ${tOut.toFixed(2)} N·m`,
          metrics: [['Output Speed', `${rpmOut.toFixed(2)} RPM`], ['Output Torque (100% eff)', `${tOut.toFixed(2)} N·m`], ['Drive Type', gr > 1 ? 'Speed Reduction' : gr < 1 ? 'Overdrive' : '1:1 Direct']],
          steps: [['Gear Ratio', `${v.n2} ÷ ${v.n1}`, `${gr.toFixed(3)}:1`], ['Output RPM & Torque', `${v.rpmIn} ÷ ${gr.toFixed(3)}`, `${rpmOut.toFixed(1)} RPM`]],
          note: 'Actual output torque is slightly lower due to meshing friction (~95–98% efficiency per spur stage).',
        };
      },
      ex1: { n1: 16, n2: 48, rpmIn: 1500, torqueIn: 10 }, ex2: { n1: 30, n2: 15, rpmIn: 1000, torqueIn: 25 },
    },
    {
      id: 'torque-horsepower-calculator', name: 'Torque, RPM & Horsepower Calculator', hiName: 'टॉर्क, RPM और हॉर्सपावर (HP/kW) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Mechanical Engineering',
      desc: 'Calculate mechanical shaft Horsepower (HP) and Kilowatts (kW) from torque (lb·ft) and rotational speed (RPM).',
      hiDesc: 'टॉर्क (lb·ft) और RPM से यांत्रिक शक्ति (Horsepower व kW) की गणना करें।',
      formula: 'HP = (Torque lb·ft × RPM) ÷ 5252',
      inputs: [{ name: 'torque', label: 'Torque (lb·ft)', def: 300, gtZero: true }, { name: 'rpm', label: 'Engine / Shaft RPM', def: 5252, gtZero: true }],
      run: (v) => {
        const hp = (v.torque * v.rpm) / 5252;
        const kw = hp * 0.74569987;
        const nm = v.torque * 1.355818;
        return {
          label: 'Shaft Power', val: `${hp.toFixed(2)} HP (${kw.toFixed(2)} kW)`, sub: `At ${v.rpm} RPM with ${v.torque} lb·ft (${nm.toFixed(1)} N·m)`,
          metrics: [['Power (Kilowatts)', `${kw.toFixed(2)} kW`], ['Torque (Metric)', `${nm.toFixed(2)} N·m`], ['Crossover RPM', '5,252 RPM']],
          steps: [['Apply 5252 Constant', `(${v.torque} × ${v.rpm}) ÷ 5252`, `${hp.toFixed(2)} HP`]],
          note: 'Torque (lb·ft) and Horsepower always intersect cleanly at 5,252 RPM.',
        };
      },
      ex1: { torque: 300, rpm: 5252 }, ex2: { torque: 400, rpm: 3500 },
    },
    {
      id: 'pipe-flow-rate-calculator', name: 'Pipe Volumetric Flow Rate (Q = A·v)', hiName: 'पाइप प्रवाह दर (Q = A·v) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Fluid Mechanics',
      desc: 'Calculate pipe cross-sectional area, volumetric flow rate (L/s, m³/h, GPM) from inner diameter and fluid velocity.',
      hiDesc: 'पाइप के आंतरिक व्यास और द्रव वेग से प्रवाह दर (L/s, m³/h, GPM) निकालें।',
      formula: 'Q = π × (D/2)² × v',
      inputs: [{ name: 'diamMm', label: 'Inner Diameter (mm)', def: 50, gtZero: true }, { name: 'velMs', label: 'Fluid Velocity (m/s)', def: 2, gtZero: true }],
      run: (v) => {
        const r = v.diamMm / 2000;
        const area = Math.PI * r * r;
        const m3s = area * v.velMs;
        const lps = m3s * 1000;
        const gpm = lps * 15.8503;
        return {
          label: 'Volumetric Flow Rate', val: `${lps.toFixed(3)} L/s`, sub: `${(m3s * 3600).toFixed(2)} m³/hr · ${gpm.toFixed(2)} US GPM`,
          metrics: [['Cross-Section Area', `${(area * 1e4).toFixed(2)} cm²`], ['Flow (m³/hr)', `${(m3s * 3600).toFixed(2)} m³/hr`], ['Flow (US GPM)', `${gpm.toFixed(2)} GPM`]],
          steps: [['Pipe Area', `π × (${v.diamMm}/2000)²`, `${(area * 1e4).toFixed(3)} cm²`], ['Q = A × v', `${m3s.toFixed(5)} m³/s`, `${lps.toFixed(3)} L/s`]],
          note: 'Typical water pipe design velocities range 1.0–2.5 m/s to limit noise & friction head.',
        };
      },
      ex1: { diamMm: 50, velMs: 2 }, ex2: { diamMm: 100, velMs: 1.5 },
    },
    {
      id: 'reynolds-number-calculator', name: 'Reynolds Number & Flow Regime Calculator', hiName: 'रेनॉल्ड्स संख्या (Reynolds Number) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Fluid Mechanics',
      desc: 'Compute dimensionless pipe Reynolds number (Re) to classify laminar, transitional, or turbulent fluid flow.',
      hiDesc: 'वेग, व्यास और श्यानता से रेनॉल्ड्स संख्या (Re) निकालकर प्रवाह का प्रकार (Laminar/Turbulent) जानें।',
      formula: 'Re = (v × D) ÷ ν (kinematic viscosity)',
      inputs: [{ name: 'velMs', label: 'Flow Velocity (m/s)', def: 1.2, gtZero: true }, { name: 'diamM', label: 'Pipe Diameter (m)', def: 0.05, gtZero: true }, { name: 'nu', label: 'Kinematic Viscosity ν (×10⁻⁶ m²/s)', def: 1.004, gtZero: true }],
      run: (v) => {
        const re = (v.velMs * v.diamM) / (v.nu * 1e-6);
        const regime = re < 2300 ? 'Laminar Flow (Re < 2,300)' : re <= 4000 ? 'Transitional Flow' : 'Turbulent Flow (Re > 4,000)';
        return {
          label: 'Reynolds Number (Re)', val: fmtNum(re, 0), sub: regime,
          metrics: [['Flow Regime', regime], ['Swamee-Jain Smooth f', re > 4000 ? (0.3164 / Math.pow(re, 0.25)).toFixed(4) : (64 / re).toFixed(4)]],
          steps: [['Compute Re', `(${v.velMs} × ${v.diamM}) ÷ (${v.nu}×10⁻⁶)`, fmtNum(re, 0)]],
          note: 'Default ν = 1.004×10⁻⁶ m²/s corresponds to pure water at 20 °C.',
        };
      },
      ex1: { velMs: 1.2, diamM: 0.05, nu: 1.004 }, ex2: { velMs: 0.03, diamM: 0.02, nu: 1.004 },
    },
    {
      id: 'beam-bending-stress-calculator', name: 'Rectangular Beam Bending Stress (σ = My/I)', hiName: 'आयताकार बीम बंकन प्रतिबल (Bending Stress) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Structural Mechanics',
      desc: 'Compute section modulus, moment of inertia I = bh³/12, max moment, and bending stress for a simply supported beam with center point load.',
      hiDesc: 'मध्य बिंदु भार वाले आयताकार बीम के लिए अधिकतम आघूर्ण (Moment) और बंकन प्रतिबल (MPa) निकालें।',
      formula: 'M_max = P·L / 4; I = b·h³ / 12; σ = M·(h/2) / I',
      inputs: [{ name: 'loadN', label: 'Center Point Load P (N)', def: 5000, gtZero: true }, { name: 'spanM', label: 'Beam Span L (m)', def: 4, gtZero: true }, { name: 'bMm', label: 'Width b (mm)', def: 100, gtZero: true }, { name: 'hMm', label: 'Depth / Height h (mm)', def: 200, gtZero: true }],
      run: (v) => {
        const mMax = (v.loadN * v.spanM) / 4;
        const b = v.bMm / 1000; const h = v.hMm / 1000;
        const I = (b * Math.pow(h, 3)) / 12;
        const sigmaPa = (mMax * (h / 2)) / I;
        const sigmaMPa = sigmaPa / 1e6;
        return {
          label: 'Max Bending Stress (σ)', val: `${sigmaMPa.toFixed(3)} MPa`, sub: `Max Bending Moment: ${fmtNum(mMax, 1)} N·m`,
          metrics: [['Max Moment (M)', `${fmtNum(mMax, 1)} N·m`], ['Moment of Inertia (I)', `${(I * 1e8).toFixed(2)} cm⁴`], ['Section Modulus (S)', `${((I / (h / 2)) * 1e6).toFixed(1)} cm³`]],
          steps: [['Max Moment PL/4', `(${v.loadN}×${v.spanM})/4`, `${mMax} N·m`], ['Stress M·c/I', `${mMax}×${h / 2}/${I.toExponential(3)}`, `${sigmaMPa.toFixed(3)} MPa`]],
          note: 'Simply supported Euler-Bernoulli beam excluding self-weight.',
        };
      },
      ex1: { loadN: 5000, spanM: 4, bMm: 100, hMm: 200 }, ex2: { loadN: 12000, spanM: 5, bMm: 150, hMm: 300 },
    },
    {
      id: 'thermal-expansion-calculator', name: 'Linear Thermal Expansion (ΔL = αLΔT)', hiName: 'रेखीय तापीय प्रसार (Thermal Expansion) कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Thermodynamics & Materials',
      desc: 'Calculate expansion or contraction length change ΔL in millimeters for steel, aluminum, copper, glass, or concrete spans.',
      hiDesc: 'तापमान परिवर्तन (ΔT) के कारण धातु या पाइप की लंबाई में होने वाला प्रसार (mm) निकालें।',
      formula: 'ΔL = α × L₀ × ΔT',
      inputs: [{ name: 'lenM', label: 'Original Length L₀ (m)', def: 10, gtZero: true }, { name: 'dt', label: 'Temperature Change ΔT (°C)', def: 40 }, { name: 'alpha', label: 'Expansion Coeff α (×10⁻⁶ /°C, Steel=12)', def: 12, gtZero: true }],
      run: (v) => {
        const dL_m = (v.alpha * 1e-6) * v.lenM * v.dt;
        const dL_mm = dL_m * 1000;
        return {
          label: 'Length Change (ΔL)', val: `${dL_mm >= 0 ? '+' : ''}${dL_mm.toFixed(3)} mm`, sub: `Final Length: ${(v.lenM + dL_m).toFixed(6)} m`,
          metrics: [['Relative Strain (ΔL/L)', `${(v.alpha * v.dt).toFixed(1)} ppm`], ['Change (inches)', `${(dL_mm / 25.4).toFixed(4)} in`]],
          steps: [['Multiply α·L·ΔT', `(${v.alpha}×10⁻⁶) × ${v.lenM} × ${v.dt}`, `${dL_mm.toFixed(3)} mm`]],
          note: 'Typical α (×10⁻⁶ /°C): Steel ≈ 12, Copper ≈ 16.5, Aluminum ≈ 23, Concrete ≈ 10.',
        };
      },
      ex1: { lenM: 10, dt: 40, alpha: 12 }, ex2: { lenM: 25, dt: 60, alpha: 23 },
    },
  ];
  return compileCompactDomain(DEFS, ['area-calculator', 'volume-calculator']);
}
