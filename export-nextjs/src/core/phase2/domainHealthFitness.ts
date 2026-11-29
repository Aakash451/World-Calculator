import { compileCompactDomain } from './domainConstructionEng';

export function buildHealthFitnessTools() {
  return compileCompactDomain(
    [
      {
        id: 'bmr-mifflin-st-jeor', name: 'BMR Calculator (Mifflin-St Jeor)', hiName: 'BMR (बेसल मेटाबॉलिक रेट) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Metabolism & Calories',
        desc: 'Calculate Basal Metabolic Rate (BMR)—daily resting calories burned—using the clinically preferred Mifflin-St Jeor equation.',
        hiDesc: 'उम्र, लिंग, ऊंचाई और वजन से अपने शरीर की आराम की अवस्था में खर्च होने वाली दैनिक कैलोरी (BMR) जानें।',
        formula: 'BMR = 10·W(kg) + 6.25·H(cm) − 5·Age + S (+5 male / −161 female)',
        inputs: [
          { name: 'sex', label: 'Biological Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true },
          { name: 'weightKg', label: 'Weight (kg)', def: 70, gtZero: true },
          { name: 'heightCm', label: 'Height (cm)', def: 175, gtZero: true },
          { name: 'age', label: 'Age (years)', def: 30, min: 10, max: 110, int: true },
        ],
        run: (v) => {
          const s = v.sex === 1 ? 5 : -161;
          const bmr = 10 * v.weightKg + 6.25 * v.heightCm - 5 * v.age + s;
          return {
            label: 'Basal Metabolic Rate (BMR)', val: `${Math.round(bmr).toLocaleString('en-US')} kcal/day`, sub: `Sedentary maintenance (~1.2×): ${Math.round(bmr * 1.2)} kcal/day`,
            metrics: [['Hourly Resting Burn', `${(bmr / 24).toFixed(1)} kcal/hr`], ['Lightly Active (1.375×)', `${Math.round(bmr * 1.375)} kcal`], ['Moderately Active (1.55×)', `${Math.round(bmr * 1.55)} kcal`]],
            steps: [['Mifflin-St Jeor', `10(${v.weightKg})+6.25(${v.heightCm})−5(${v.age})+${s}`, `${Math.round(bmr)} kcal`]],
            note: 'BMR excludes digestion and all physical movement; multiply by activity factor for TDEE.',
          };
        },
        ex1: { sex: 1, weightKg: 70, heightCm: 175, age: 30 }, ex2: { sex: 0, weightKg: 60, heightCm: 165, age: 28 },
        related: ['tdee-calorie-calculator', 'bmi-calculator'],
      },
      {
        id: 'tdee-calorie-calculator', name: 'TDEE Total Daily Calorie Calculator', hiName: 'TDEE दैनिक कैलोरी आवश्यकता कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Metabolism & Calories',
        desc: 'Calculate Total Daily Energy Expenditure (TDEE) for maintenance, fat loss (−500 kcal), and lean muscle gain (+300 kcal).',
        hiDesc: 'सक्रियता स्तर के आधार पर वजन बनाए रखने, घटाने या बढ़ाने के लिए कुल दैनिक कैलोरी (TDEE) निकालें।',
        formula: 'TDEE = BMR × Activity Multiplier (1.2 to 1.9)',
        inputs: [
          { name: 'sex', label: 'Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true },
          { name: 'weightKg', label: 'Weight (kg)', def: 75, gtZero: true },
          { name: 'heightCm', label: 'Height (cm)', def: 176, gtZero: true },
          { name: 'age', label: 'Age (years)', def: 28, min: 10, max: 110, int: true },
          { name: 'act', label: 'Activity Multiplier (1.2–1.9)', def: 1.55, min: 1.1, max: 2.2 },
        ],
        run: (v) => {
          const bmr = 10 * v.weightKg + 6.25 * v.heightCm - 5 * v.age + (v.sex === 1 ? 5 : -161);
          const tdee = bmr * v.act;
          return {
            label: 'Daily Maintenance Calories (TDEE)', val: `${Math.round(tdee).toLocaleString('en-US')} kcal/day`, sub: `Fat Loss (−500): ${Math.round(tdee - 500)} kcal · Lean Bulk (+300): ${Math.round(tdee + 300)} kcal`,
            metrics: [['Resting BMR', `${Math.round(bmr)} kcal`], ['Mild Deficit (−250)', `${Math.round(tdee - 250)} kcal`], ['Fat Loss (−500)', `${Math.round(tdee - 500)} kcal`], ['Lean Gain (+300)', `${Math.round(tdee + 300)} kcal`]],
            steps: [['Compute BMR', 'Mifflin-St Jeor', `${Math.round(bmr)} kcal`], ['Multiply Activity Factor', `${Math.round(bmr)} × ${v.act}`, `${Math.round(tdee)} kcal`]],
            note: '1.2=Sedentary, 1.375=Light (1-3d/wk), 1.55=Moderate (3-5d/wk), 1.725=Very Active.',
          };
        },
        ex1: { sex: 1, weightKg: 75, heightCm: 176, age: 28, act: 1.55 }, ex2: { sex: 0, weightKg: 62, heightCm: 164, age: 32, act: 1.375 },
      },
      {
        id: 'weight-loss-calorie-planner', name: 'Weight Loss Calorie & Timeline Planner', hiName: 'वजन घटाने की कैलोरी और समय योजना कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Metabolism & Calories',
        desc: 'Estimate daily calorie budget and exact weeks to reach target body weight using the ~7,700 kcal/kg energy rule.',
        hiDesc: 'लक्षित वजन तक पहुँचने के लिए आवश्यक दैनिक कैलोरी और अनुमानित सप्ताह निकालें।',
        formula: 'Weeks = (WeightChange_kg × 7700) ÷ (DailyDeficit × 7)',
        inputs: [{ name: 'tdee', label: 'Maintenance TDEE (kcal)', def: 2400, gtZero: true }, { name: 'lossKg', label: 'Weight to Lose (kg)', def: 6, gtZero: true }, { name: 'deficit', label: 'Daily Calorie Deficit (kcal)', def: 500, min: 100, max: 1500 }],
        run: (v) => {
          const dailyTarget = Math.max(1200, v.tdee - v.deficit);
          const actualDef = v.tdee - dailyTarget;
          const totalKcal = v.lossKg * 7700;
          const days = totalKcal / Math.max(1, actualDef);
          return {
            label: 'Recommended Daily Intake', val: `${Math.round(dailyTarget)} kcal/day`, sub: `Est. Time to Lose ${v.lossKg} kg: ${(days / 7).toFixed(1)} weeks (${Math.round(days)} days)`,
            metrics: [['Weekly Loss Rate', `${((actualDef * 7) / 7700).toFixed(2)} kg/wk`], ['Total Energy Deficit', `${Math.round(totalKcal).toLocaleString('en-US')} kcal`]],
            steps: [['Target Intake', `${v.tdee} − ${v.deficit}`, `${Math.round(dailyTarget)} kcal`], ['Timeline', `${totalKcal} ÷ ${actualDef}`, `${Math.round(days)} days`]],
            note: 'Safe sustainable weight loss is typically 0.4–0.8 kg per week.',
          };
        },
        ex1: { tdee: 2400, lossKg: 6, deficit: 500 }, ex2: { tdee: 2000, lossKg: 4, deficit: 400 },
      },
      {
        id: 'macro-split-calculator', name: 'Daily Macronutrient (Protein/Carbs/Fat) Planner', hiName: 'दैनिक मैक्रोन्यूट्रिएंट्स (प्रोटीन/कार्ब्स/फैट) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Nutrition',
        desc: 'Convert daily calorie budget and % macro split into exact daily grams of protein (4 kcal/g), carbs (4 kcal/g), and fat (9 kcal/g).',
        hiDesc: 'दैनिक कैलोरी लक्ष्य से प्रोटीन, कार्बोहाइड्रेट और वसा (Fat) की ग्राम मात्रा निकालें।',
        formula: 'Protein_g = (Cal × P%)/4; Carbs_g = (Cal × C%)/4; Fat_g = (Cal × F%)/9',
        inputs: [{ name: 'cal', label: 'Daily Calories (kcal)', def: 2200, gtZero: true }, { name: 'pPct', label: 'Protein (%)', def: 30, min: 5, max: 70 }, { name: 'cPct', label: 'Carbs (%)', def: 40, min: 5, max: 80 }, { name: 'fPct', label: 'Fat (%)', def: 30, min: 5, max: 75 }],
        run: (v) => {
          const sum = v.pPct + v.cPct + v.fPct || 100;
          const pG = (v.cal * (v.pPct / sum)) / 4;
          const cG = (v.cal * (v.cPct / sum)) / 4;
          const fG = (v.cal * (v.fPct / sum)) / 9;
          return {
            label: 'Daily Macro Targets', val: `${Math.round(pG)}g P · ${Math.round(cG)}g C · ${Math.round(fG)}g F`, sub: `Normalized split: ${Math.round((v.pPct / sum) * 100)}% / ${Math.round((v.cPct / sum) * 100)}% / ${Math.round((v.fPct / sum) * 100)}%`,
            metrics: [['Protein (4 kcal/g)', `${Math.round(pG)} g`], ['Carbohydrates (4 kcal/g)', `${Math.round(cG)} g`], ['Fats (9 kcal/g)', `${Math.round(fG)} g`]],
            steps: [['Normalize Macro Shares', `${v.pPct}+${v.cPct}+${v.fPct}=${sum}%`, 'Scaled to 100%'], ['Divide by Atwater Factors', '4 / 4 / 9 kcal/g', `${Math.round(pG)}/${Math.round(cG)}/${Math.round(fG)}g`]],
            note: 'Uses standard Atwater 4-4-9 kcal/g energy equivalents.',
          };
        },
        ex1: { cal: 2200, pPct: 30, cPct: 40, fPct: 30 }, ex2: { cal: 1800, pPct: 35, cPct: 35, fPct: 30 },
      },
      {
        id: 'ideal-body-weight-devine', name: 'Ideal Body Weight (Devine & Robinson)', hiName: 'आदर्श शारीरिक वजन (Ideal Weight) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Body Composition',
        desc: 'Compare clinical Ideal Body Weight estimates across Devine, Robinson, Miller, and Hamwi equations.',
        hiDesc: 'ऊंचाई और लिंग के आधार पर डिवाइन और रॉबिन्सन सूत्र से आदर्श वजन (kg/lbs) निकालें।',
        formula: 'Devine: 50 (M) / 45.5 (F) + 2.3 kg per inch over 5 ft',
        inputs: [{ name: 'sex', label: 'Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true }, { name: 'heightCm', label: 'Height (cm)', def: 175, min: 130, max: 230 }],
        run: (v) => {
          const inchesOver5Ft = (v.heightCm / 2.54) - 60;
          const devine = (v.sex === 1 ? 50 : 45.5) + 2.3 * inchesOver5Ft;
          const robinson = (v.sex === 1 ? 52 : 49) + (v.sex === 1 ? 1.9 : 1.7) * inchesOver5Ft;
          const bmiLow = 18.5 * Math.pow(v.heightCm / 100, 2);
          const bmiHigh = 24.9 * Math.pow(v.heightCm / 100, 2);
          return {
            label: 'Devine Ideal Weight', val: `${devine.toFixed(1)} kg (${(devine * 2.20462).toFixed(1)} lb)`, sub: `Healthy BMI Weight Band: ${bmiLow.toFixed(1)}–${bmiHigh.toFixed(1)} kg`,
            metrics: [['Robinson Formula', `${robinson.toFixed(1)} kg`], ['BMI 18.5–24.9 Range', `${bmiLow.toFixed(1)}–${bmiHigh.toFixed(1)} kg`]],
            steps: [['Inches Over 60"', `${(v.heightCm / 2.54).toFixed(2)} − 60`, `${inchesOver5Ft.toFixed(2)} in`], ['Devine Equation', `Base + 2.3×(${inchesOver5Ft.toFixed(2)})`, `${devine.toFixed(1)} kg`]],
            note: 'Clinical screening formulas ignore frame size and muscle mass.',
          };
        },
        ex1: { sex: 1, heightCm: 175 }, ex2: { sex: 0, heightCm: 162 },
      },
      {
        id: 'body-fat-navy-calculator', name: 'Body Fat Percentage (US Navy Method)', hiName: 'बॉडी फैट प्रतिशत (US Navy) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Body Composition',
        desc: 'Estimate body fat %, fat mass, and lean mass using circumference measurements via the US Navy logarithmic formula.',
        hiDesc: 'कमर, गर्दन, ऊंचाई और वजन की माप से शरीर में वसा प्रतिशत (Body Fat %) निकालें।',
        formula: 'Navy Male: 495 / (1.0324 − 0.19077·log10(waist−neck) + 0.15456·log10(height)) − 450',
        inputs: [
          { name: 'sex', label: 'Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true },
          { name: 'heightCm', label: 'Height (cm)', def: 178, gtZero: true },
          { name: 'neckCm', label: 'Neck (cm)', def: 38, gtZero: true },
          { name: 'waistCm', label: 'Waist (cm)', def: 85, gtZero: true },
          { name: 'hipCm', label: 'Hip (cm, used for female)', def: 96, gtZero: true },
          { name: 'weightKg', label: 'Body Weight (kg)', def: 78, gtZero: true },
        ],
        run: (v) => {
          let bf = 15;
          if (v.sex === 1) {
            const diff = Math.max(5, v.waistCm - v.neckCm);
            bf = 495 / (1.0324 - 0.19077 * Math.log10(diff) + 0.15456 * Math.log10(v.heightCm)) - 450;
          } else {
            const sum = Math.max(10, v.waistCm + v.hipCm - v.neckCm);
            bf = 495 / (1.29579 - 0.35004 * Math.log10(sum) + 0.22100 * Math.log10(v.heightCm)) - 450;
          }
          bf = Math.max(2, Math.min(60, bf));
          const fatKg = (v.weightKg * bf) / 100;
          return {
            label: 'Estimated Body Fat %', val: `${bf.toFixed(1)}%`, sub: `Lean Mass: ${(v.weightKg - fatKg).toFixed(1)} kg · Fat Mass: ${fatKg.toFixed(1)} kg`,
            metrics: [['Fat Mass', `${fatKg.toFixed(1)} kg`], ['Lean Body Mass', `${(v.weightKg - fatKg).toFixed(1)} kg`]],
            steps: [['Compute Density Term', 'US Navy log10 anthropometry', `${bf.toFixed(1)}%`]],
            note: 'Typical accuracy is ±3–4% vs DEXA when tape measurements are consistent.',
          };
        },
        ex1: { sex: 1, heightCm: 178, neckCm: 38, waistCm: 85, hipCm: 96, weightKg: 78 }, ex2: { sex: 0, heightCm: 165, neckCm: 33, waistCm: 72, hipCm: 95, weightKg: 60 },
      },
      {
        id: 'lean-body-mass-boer', name: 'Lean Body Mass (Boer & James) Calculator', hiName: 'लीन बॉडी मास (Lean Body Mass) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Body Composition',
        desc: 'Estimate fat-free Lean Body Mass (muscle, bone, organs, water) using the clinical Boer and James formulas.',
        hiDesc: 'वजन और ऊंचाई से वसा-रहित शरीर भार (Lean Body Mass) की गणना करें।',
        formula: 'Boer Male = 0.407·W + 0.267·H − 19.2',
        inputs: [{ name: 'sex', label: 'Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true }, { name: 'weightKg', label: 'Weight (kg)', def: 75, gtZero: true }, { name: 'heightCm', label: 'Height (cm)', def: 175, gtZero: true }],
        run: (v) => {
          const boer = v.sex === 1 ? 0.407 * v.weightKg + 0.267 * v.heightCm - 19.2 : 0.252 * v.weightKg + 0.473 * v.heightCm - 48.3;
          const lbm = Math.max(10, Math.min(v.weightKg, boer));
          return {
            label: 'Lean Body Mass (Boer)', val: `${lbm.toFixed(1)} kg`, sub: `LBM Ratio: ${((lbm / v.weightKg) * 100).toFixed(1)}% · Est. Fat: ${(100 - (lbm / v.weightKg) * 100).toFixed(1)}%`,
            metrics: [['LBM in Pounds', `${(lbm * 2.20462).toFixed(1)} lb`], ['Implied Fat Mass', `${(v.weightKg - lbm).toFixed(1)} kg`]],
            steps: [['Boer Equation', `Weight=${v.weightKg}kg, Height=${v.heightCm}cm`, `${lbm.toFixed(1)} kg`]],
            note: 'Boer formula is widely used in clinical pharmacology dosing.',
          };
        },
        ex1: { sex: 1, weightKg: 75, heightCm: 175 }, ex2: { sex: 0, weightKg: 60, heightCm: 162 },
      },
      {
        id: 'waist-to-height-ratio', name: 'Waist-to-Height Ratio (WHtR) Calculator', hiName: 'कमर-से-ऊंचाई अनुपात (WHtR) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Health Screening',
        desc: 'Screen central adiposity risk using the simple Waist-to-Height Ratio (< 0.50 healthy rule of thumb).',
        hiDesc: 'कमर और ऊंचाई के अनुपात (WHtR) से केंद्रीय मोटापे और स्वास्थ्य जोखिम की जांच करें।',
        formula: 'WHtR = Waist ÷ Height',
        inputs: [{ name: 'waistCm', label: 'Waist Circumference (cm)', def: 82, gtZero: true }, { name: 'heightCm', label: 'Height (cm)', def: 175, gtZero: true }],
        run: (v) => {
          const r = v.waistCm / v.heightCm;
          const cat = r < 0.43 ? 'Underweight / Slim' : r < 0.5 ? 'Healthy (< 0.50)' : r < 0.6 ? 'Increased Central Risk' : 'High Central Risk';
          return {
            label: 'Waist-to-Height Ratio', val: r.toFixed(3), sub: `Category: ${cat} · Target Max Waist: ${(v.heightCm * 0.5).toFixed(1)} cm`,
            metrics: [['Screening Status', cat], ['Healthy Max Waist (H/2)', `${(v.heightCm / 2).toFixed(1)} cm`]],
            steps: [['Divide Waist by Height', `${v.waistCm} ÷ ${v.heightCm}`, r.toFixed(3)]],
            note: 'NICE guidelines recommend keeping waist circumference under half your height.',
          };
        },
        ex1: { waistCm: 82, heightCm: 175 }, ex2: { waistCm: 98, heightCm: 175 },
      },
      {
        id: 'waist-to-hip-ratio', name: 'Waist-to-Hip Ratio (WHR) Risk Calculator', hiName: 'कमर-से-कूल्हा अनुपात (WHR) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Health Screening',
        desc: 'Compute Waist-to-Hip Ratio and evaluate WHO abdominal risk threshold by biological sex.',
        hiDesc: 'कमर और कूल्हे के अनुपात (WHR) से विश्व स्वास्थ्य संगठन मानकों के अनुसार जोखिम स्तर जानें।',
        formula: 'WHR = Waist ÷ Hip',
        inputs: [{ name: 'sex', label: 'Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true }, { name: 'waistCm', label: 'Waist (cm)', def: 84, gtZero: true }, { name: 'hipCm', label: 'Hip (cm)', def: 98, gtZero: true }],
        run: (v) => {
          const whr = v.waistCm / v.hipCm;
          const high = v.sex === 1 ? whr >= 0.9 : whr >= 0.85;
          return {
            label: 'Waist-to-Hip Ratio', val: whr.toFixed(3), sub: high ? 'WHO High Metabolic Risk Band' : 'WHO Low / Moderate Risk Band',
            metrics: [['WHO Risk Cutoff', v.sex === 1 ? '< 0.90 (Male)' : '< 0.85 (Female)'], ['Classification', high ? 'Elevated' : 'Normal']],
            steps: [['Compute WHR', `${v.waistCm} ÷ ${v.hipCm}`, whr.toFixed(3)]],
            note: 'Measure waist at midpoint between lower rib and iliac crest.',
          };
        },
        ex1: { sex: 1, waistCm: 84, hipCm: 98 }, ex2: { sex: 0, waistCm: 72, hipCm: 96 },
      },
      {
        id: 'daily-water-intake-calculator', name: 'Daily Water Intake & Hydration Calculator', hiName: 'दैनिक पानी की आवश्यकता (Hydration) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Nutrition',
        desc: 'Estimate optimal daily hydration in liters, fluid ounces, and 250 mL glasses based on body weight and exercise duration.',
        hiDesc: 'वजन और व्यायाम समय के आधार पर प्रतिदिन पीने योग्य पानी की मात्रा (लीटर और गिलास) जानें।',
        formula: 'Liters = Weight(kg) × 0.033 + (Exercise_min / 30) × 0.35',
        inputs: [{ name: 'weightKg', label: 'Body Weight (kg)', def: 70, gtZero: true }, { name: 'exMin', label: 'Daily Exercise (minutes)', def: 45, min: 0, max: 480 }],
        run: (v) => {
          const L = v.weightKg * 0.033 + (v.exMin / 30) * 0.35;
          const oz = L * 33.814;
          return {
            label: 'Daily Hydration Target', val: `${L.toFixed(2)} Liters/day`, sub: `${oz.toFixed(0)} fl oz · ~${Math.round(L / 0.25)} glasses (250 mL)`,
            metrics: [['US Fluid Ounces', `${oz.toFixed(0)} oz`], ['250 mL Glasses', String(Math.round(L / 0.25))], ['Exercise Add-On', `${((v.exMin / 30) * 0.35).toFixed(2)} L`]],
            steps: [['Baseline + Sweat Loss', `${v.weightKg}×0.033 + ${v.exMin}/30×0.35`, `${L.toFixed(2)} L`]],
            note: 'Hot climates or high-altitude activity increase fluid losses further.',
          };
        },
        ex1: { weightKg: 70, exMin: 45 }, ex2: { weightKg: 85, exMin: 60 },
      },
      {
        id: 'heart-rate-zones-karvonen', name: 'Karvonen Target Heart Rate Zones', hiName: 'टारगेट हार्ट रेट ज़ोन (Karvonen) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Cardio & Endurance',
        desc: 'Compute personalized Zone 1–5 training heart rate BPM bands using your age and resting heart rate (Heart Rate Reserve).',
        hiDesc: 'उम्र और आराम हृदय गति से कार्डियो प्रशिक्षण के ज़ोन 1 से 5 की BPM सीमा निकालें।',
        formula: 'Target HR = ((HR_max − HR_rest) × %Intensity) + HR_rest',
        inputs: [{ name: 'age', label: 'Age (years)', def: 30, min: 12, max: 100, int: true }, { name: 'restHr', label: 'Resting Heart Rate (BPM)', def: 62, min: 35, max: 120, int: true }],
        run: (v) => {
          const maxHr = Math.round(208 - 0.7 * v.age);
          const hrr = maxHr - v.restHr;
          const z = (p1: number, p2: number) => `${Math.round(hrr * p1 + v.restHr)}–${Math.round(hrr * p2 + v.restHr)} bpm`;
          return {
            label: 'Zone 2 Aerobic Base', val: z(0.6, 0.7), sub: `Max HR (Tanaka): ${maxHr} bpm · HR Reserve: ${hrr} bpm`,
            metrics: [['Zone 1 Recovery (50–60%)', z(0.5, 0.6)], ['Zone 3 Tempo (70–80%)', z(0.7, 0.8)], ['Zone 4 Threshold (80–90%)', z(0.8, 0.9)], ['Zone 5 VO₂Max (90–100%)', z(0.9, 1.0)]],
            steps: [['Tanaka Max HR', `208 − 0.7×${v.age}`, `${maxHr} bpm`], ['Heart Rate Reserve', `${maxHr} − ${v.restHr}`, `${hrr} bpm`]],
            note: 'Karvonen accounts for fitness level via Resting Heart Rate.',
          };
        },
        ex1: { age: 30, restHr: 62 }, ex2: { age: 45, restHr: 70 },
      },
      {
        id: 'max-heart-rate-calculator', name: 'Maximum Heart Rate Estimator', hiName: 'अधिकतम हृदय गति (Max HR) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Cardio & Endurance',
        desc: 'Compare age-predicted Maximum Heart Rate across Tanaka (208 − 0.7×age), Fox (220 − age), and Gulati formulas.',
        hiDesc: 'उम्र के अनुसार तनाका, फॉक्स और गुलाटी सूत्रों से अधिकतम हृदय गति (BPM) निकालें।',
        formula: 'Tanaka = 208 − 0.7×Age; Fox = 220 − Age; Gulati = 206 − 0.88×Age',
        inputs: [{ name: 'age', label: 'Age (years)', def: 32, min: 10, max: 105, int: true }],
        run: (v) => {
          const tanaka = 208 - 0.7 * v.age;
          const fox = 220 - v.age;
          const gulati = 206 - 0.88 * v.age;
          return {
            label: 'Predicted Max HR (Tanaka)', val: `${Math.round(tanaka)} BPM`, sub: `Fox: ${fox} BPM · Gulati (Women): ${Math.round(gulati)} BPM`,
            metrics: [['Tanaka (208 − 0.7A)', `${Math.round(tanaka)} BPM`], ['Fox (220 − A)', `${fox} BPM`], ['Gulati Female (206 − 0.88A)', `${Math.round(gulati)} BPM`]],
            steps: [['Evaluate Tanaka', `208 − 0.7×${v.age}`, `${tanaka.toFixed(1)} BPM`]],
            note: 'Individual max heart rate varies ±10–12 BPM from population averages.',
          };
        },
        ex1: { age: 32 }, ex2: { age: 50 },
      },
      {
        id: 'running-pace-split-calculator', name: 'Running Pace & Race Split Calculator', hiName: 'रनिंग पेस (min/km व min/mi) और रेस समय कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Running & Track',
        desc: 'Compute running pace per km and per mile, speed (km/h & mph), plus projected 5K, 10K, Half, and Marathon finish times.',
        hiDesc: 'दौड़ की दूरी और समय से प्रति किमी गति (Pace), स्पीड और 5K/10K/मैराथन अनुमानित समय निकालें।',
        formula: 'Pace = TotalMinutes ÷ Distance_km',
        inputs: [{ name: 'distKm', label: 'Distance (km)', def: 10, gtZero: true }, { name: 'mins', label: 'Finish Time (minutes)', def: 50, gtZero: true }],
        run: (v) => {
          const pKm = v.mins / v.distKm;
          const pMi = pKm * 1.609344;
          const fmtPace = (p: number) => `${Math.floor(p)}:${String(Math.round((p - Math.floor(p)) * 60)).padStart(2, '0')}`;
          const fmtHm = (m: number) => `${Math.floor(m / 60)}h ${Math.round(m % 60)}m`;
          return {
            label: 'Pace per Kilometer', val: `${fmtPace(pKm)} /km`, sub: `${fmtPace(pMi)} /mi · ${(60 / pKm).toFixed(2)} km/h`,
            metrics: [['Pace per Mile', `${fmtPace(pMi)} /mi`], ['Speed (km/h)', `${(60 / pKm).toFixed(2)} km/h`], ['Projected Half (21.1k)', fmtHm(pKm * 21.0975)], ['Projected Marathon', fmtHm(pKm * 42.195)]],
            steps: [['Divide Minutes by km', `${v.mins} ÷ ${v.distKm}`, `${pKm.toFixed(3)} min/km`]],
            note: 'Even-split pace projection; longer races require endurance adjustments (use Riegel predictor).',
          };
        },
        ex1: { distKm: 10, mins: 50 }, ex2: { distKm: 5, mins: 22.5 },
      },
      {
        id: 'race-time-predictor-riegel', name: 'Riegel Race Finish Time Predictor', hiName: 'रीगल रेस फिनिश समय अनुमानक कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Running & Track',
        desc: 'Predict finish time at a target race distance (e.g., Half or Full Marathon) from a recent race performance using Riegel’s fatigue exponent.',
        hiDesc: 'किसी हालिया दौड़ के समय से नई दूरी (जैसे हाफ या फुल मैराथन) का अनुमानित फिनिश समय निकालें।',
        formula: 'T₂ = T₁ × (D₂ / D₁)^1.06',
        inputs: [{ name: 'd1', label: 'Known Race Distance (km)', def: 10, gtZero: true }, { name: 't1Min', label: 'Known Finish Time (min)', def: 48, gtZero: true }, { name: 'd2', label: 'Target Distance (km)', def: 42.195, gtZero: true }],
        run: (v) => {
          const t2 = v.t1Min * Math.pow(v.d2 / v.d1, 1.06);
          const hrs = Math.floor(t2 / 60);
          const mins = Math.floor(t2 % 60);
          const secs = Math.round((t2 - Math.floor(t2)) * 60);
          const pace = t2 / v.d2;
          return {
            label: 'Predicted Target Finish', val: `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`, sub: `Target Pace: ${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} /km`,
            metrics: [['Total Minutes', `${t2.toFixed(1)} min`], ['Endurance Factor', `${Math.pow(v.d2 / v.d1, 1.06).toFixed(3)}×`]],
            steps: [['Apply 1.06 Exponent', `${v.t1Min} × (${v.d2}/${v.d1})^1.06`, `${t2.toFixed(2)} min`]],
            note: 'Pete Riegel’s 1.06 exponent models natural pace slowdown over longer distances.',
          };
        },
        ex1: { d1: 10, t1Min: 48, d2: 42.195 }, ex2: { d1: 5, t1Min: 21, d2: 21.0975 },
      },
      {
        id: 'cycling-power-watts-per-kg', name: 'Cycling Power-to-Weight (Watts/kg)', hiName: 'साइकिलिंग पावर-टू-वेट (Watts/kg) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Cycling',
        desc: 'Calculate cycling power-to-weight ratio (W/kg), total kilojoules burned per hour, and Coggan FTP rider tier.',
        hiDesc: 'साइकिलिंग पावर (Watts) और वजन से W/kg अनुपात व प्रति घंटे कैलोरी बर्न निकालें।',
        formula: 'W/kg = Power (W) ÷ Weight (kg); kcal/hr ≈ Power (W) × 3.6',
        inputs: [{ name: 'watts', label: 'Functional Threshold Power (W)', def: 240, gtZero: true }, { name: 'weightKg', label: 'Rider Weight (kg)', def: 72, gtZero: true }],
        run: (v) => {
          const wkg = v.watts / v.weightKg;
          const tier = wkg < 2.5 ? 'Recreational' : wkg < 3.5 ? 'Cat 4 / Strong Club' : wkg < 4.5 ? 'Cat 2–3 Competitive' : 'Cat 1 / Pro';
          return {
            label: 'Power-to-Weight Ratio', val: `${wkg.toFixed(2)} W/kg`, sub: `Coggan Tier: ${tier} · ~${Math.round(v.watts * 3.6)} kcal/hr`,
            metrics: [['Energy Burn Rate', `${Math.round(v.watts * 3.6)} kcal/hr`], ['Rider Tier', tier]],
            steps: [['Divide Watts by Weight', `${v.watts} ÷ ${v.weightKg}`, `${wkg.toFixed(2)} W/kg`]],
            note: 'Mechanical work to metabolic calorie burn assumes ~24% gross human cycling efficiency.',
          };
        },
        ex1: { watts: 240, weightKg: 72 }, ex2: { watts: 310, weightKg: 68 },
      },
      {
        id: 'one-rep-max-calculator', name: 'Strength One-Rep Max (1RM) Calculator', hiName: 'स्ट्रेंथ वन-रेप मैक्स (1RM) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Strength Training',
        desc: 'Estimate One-Rep Max (1RM) via Epley and Brzycki equations plus percentage training weights (90%, 85%, 75%, 65%).',
        hiDesc: 'उठाए गए वजन और रेप्स से 1-रेप अधिकतम क्षमता (1RM) और ट्रेनिंग भार (%) निकालें।',
        formula: 'Epley: W × (1 + R / 30); Brzycki: W × 36 / (37 − R)',
        inputs: [{ name: 'weight', label: 'Weight Lifted (kg or lb)', def: 100, gtZero: true }, { name: 'reps', label: 'Reps Completed (1–15)', def: 5, min: 1, max: 20, int: true }],
        run: (v) => {
          const epley = v.reps === 1 ? v.weight : v.weight * (1 + v.reps / 30);
          const brzycki = v.reps === 1 ? v.weight : (v.weight * 36) / Math.max(1, 37 - v.reps);
          const avg = (epley + brzycki) / 2;
          return {
            label: 'Estimated 1-Rep Max (Epley)', val: `${epley.toFixed(1)}`, sub: `Brzycki: ${brzycki.toFixed(1)} · Average: ${avg.toFixed(1)}`,
            metrics: [['90% (3–4 reps)', (avg * 0.9).toFixed(1)], ['85% (5–6 reps)', (avg * 0.85).toFixed(1)], ['75% (8–10 reps)', (avg * 0.75).toFixed(1)], ['65% (12+ reps)', (avg * 0.65).toFixed(1)]],
            steps: [['Epley Formula', `${v.weight} × (1 + ${v.reps}/30)`, epley.toFixed(1)], ['Brzycki Formula', `${v.weight} × 36 ÷ (37−${v.reps})`, brzycki.toFixed(1)]],
            note: '1RM equations are most accurate between 2 and 10 reps.',
          };
        },
        ex1: { weight: 100, reps: 5 }, ex2: { weight: 225, reps: 8 },
      },
      {
        id: 'bac-widmark-calculator', name: 'Educational BAC (Widmark) Estimator', hiName: 'रक्त अल्कोहल (BAC Widmark) अनुमानक', cat: 'health-fitness', layout: 'health-fitness', sub: 'Health Reference',
        desc: 'Estimate theoretical Blood Alcohol Concentration % using Widmark distribution ratio and elapsed hours (strictly educational).',
        hiDesc: 'शारीरिक वजन और समय के आधार पर सैद्धांतिक BAC % का अनुमान लगाएं (केवल शैक्षिक)।',
        formula: 'BAC% = [Alcohol_g / (Weight_g × r)] × 100 − 0.015 × Hours',
        inputs: [{ name: 'sex', label: 'Sex (1=Male, 0=Female)', def: 1, min: 0, max: 1, int: true }, { name: 'weightKg', label: 'Weight (kg)', def: 75, gtZero: true }, { name: 'drinks', label: 'Standard Drinks (14g alc each)', def: 2, min: 0, max: 15 }, { name: 'hours', label: 'Hours Since First Drink', def: 1.5, min: 0, max: 24 }],
        run: (v) => {
          const r = v.sex === 1 ? 0.68 : 0.55;
          const alcG = v.drinks * 14;
          const raw = (alcG / (v.weightKg * 1000 * r)) * 100;
          const bac = Math.max(0, raw - 0.015 * v.hours);
          return {
            label: 'Estimated Peak/Current BAC', val: `${bac.toFixed(3)}%`, sub: `Hours until 0.000%: ~${(bac / 0.015).toFixed(1)} hrs`,
            metrics: [['Pure Alcohol', `${alcG.toFixed(0)} g`], ['Widmark Factor (r)', String(r)], ['Clearance Rate', '0.015%/hr avg']],
            steps: [['Compute Raw BAC', `${alcG} ÷ (${v.weightKg * 1000}×${r}) × 100`, `${raw.toFixed(3)}%`], ['Subtract Elimination', `− 0.015×${v.hours}`, `${bac.toFixed(3)}%`]],
            note: 'DISCLAIMER: Never use any calculator to judge fitness to drive. Impairment occurs below 0.08%.',
          };
        },
        ex1: { sex: 1, weightKg: 75, drinks: 2, hours: 1.5 }, ex2: { sex: 0, weightKg: 60, drinks: 2, hours: 1 },
      },
      {
        id: 'caffeine-half-life-calculator', name: 'Caffeine Half-Life & Bedtime Decay', hiName: 'कैफीन हाफ-लाइफ और नींद प्रभाव कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Health Reference',
        desc: 'Model exponential caffeine clearance in your bloodstream using a 5-hour average biological half-life.',
        hiDesc: 'कॉफी या चाय पीने के बाद घंटों के अनुसार शरीर में शेष कैफीन (mg) की मात्रा निकालें।',
        formula: 'C(t) = C₀ × (0.5)^(t / 5)',
        inputs: [{ name: 'mg', label: 'Initial Caffeine Dose (mg)', def: 160, gtZero: true }, { name: 'hours', label: 'Hours Elapsed', def: 10, min: 0, max: 48 }],
        run: (v) => {
          const rem = v.mg * Math.pow(0.5, v.hours / 5);
          const hrsBelow50 = v.mg > 50 ? 5 * Math.log2(v.mg / 50) : 0;
          return {
            label: `Remaining After ${v.hours}h`, val: `${rem.toFixed(1)} mg`, sub: `${((rem / v.mg) * 100).toFixed(1)}% remaining · Drops below 50mg in ${hrsBelow50.toFixed(1)} hrs`,
            metrics: [['After 5h (1 half-life)', `${(v.mg * 0.5).toFixed(1)} mg`], ['After 10h (2 half-lives)', `${(v.mg * 0.25).toFixed(1)} mg`]],
            steps: [['Exponential Decay', `${v.mg} × 0.5^(${v.hours}/5)`, `${rem.toFixed(1)} mg`]],
            note: 'Typical espresso shot ≈ 65–75 mg; brewed mug ≈ 95–150 mg. Average half-life ~5 hours.',
          };
        },
        ex1: { mg: 160, hours: 10 }, ex2: { mg: 200, hours: 5 },
      },
      {
        id: 'pregnancy-due-date-calculator', name: 'Pregnancy Due Date (Naegele) Estimator', hiName: 'गर्भावस्था प्रसव तिथि (Due Date) कैलकुलेटर', cat: 'health-fitness', layout: 'date-time', sub: 'Maternity & Planning',
        desc: 'Estimate pregnancy due date (+280 days from LMP), conception window, and trimester milestone dates cleanly.',
        hiDesc: 'अंतिम मासिक धर्म (LMP) की तारीख से अनुमानित डिलीवरी तिथि (+280 दिन) और तिमाही जानें।',
        formula: 'EDD = LMP + 280 days (40 weeks)',
        inputs: [{ name: 'year', label: 'LMP Year', def: 2026, min: 1990, max: 2100, int: true }, { name: 'month', label: 'LMP Month (1–12)', def: 3, min: 1, max: 12, int: true }, { name: 'day', label: 'LMP Day (1–31)', def: 1, min: 1, max: 31, int: true }],
        run: (v) => {
          const lmp = new Date(Date.UTC(v.year, v.month - 1, v.day));
          const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000).toISOString().slice(0, 10);
          return {
            label: 'Estimated Due Date (40 Weeks)', val: addDays(lmp, 280), sub: `Est. Conception (~Day 14): ${addDays(lmp, 14)}`,
            metrics: [['End of 1st Trimester (13w)', addDays(lmp, 91)], ['End of 2nd Trimester (27w)', addDays(lmp, 189)], ['Term Start (37w)', addDays(lmp, 259)]],
            steps: [['Add 280 Days to LMP', `${lmp.toISOString().slice(0, 10)} + 280d`, addDays(lmp, 280)]],
            note: 'Assumes a 28-day cycle. Clinical ultrasound dating takes precedence.',
          };
        },
        ex1: { year: 2026, month: 3, day: 1 }, ex2: { year: 2026, month: 6, day: 15 },
      },
      {
        id: 'ovulation-fertile-window', name: 'Ovulation & Fertile Window Estimator', hiName: 'ओव्यूलेशन और फर्टाइल विंडो कैलकुलेटर', cat: 'health-fitness', layout: 'date-time', sub: 'Maternity & Planning',
        desc: 'Estimate ovulation day and 6-day fertile window from LMP start date and average menstrual cycle length.',
        hiDesc: 'मासिक चक्र की अवधि से अनुमानित ओव्यूलेशन दिन और 6-दिवसीय फर्टाइल विंडो जानें।',
        formula: 'Ovulation = CycleStart + (CycleLength − 14) days',
        inputs: [{ name: 'year', label: 'Cycle Start Year', def: 2026, min: 1990, max: 2100, int: true }, { name: 'month', label: 'Month (1–12)', def: 5, min: 1, max: 12, int: true }, { name: 'day', label: 'Day (1–31)', def: 1, min: 1, max: 31, int: true }, { name: 'cycleLen', label: 'Cycle Length (days)', def: 28, min: 21, max: 45, int: true }],
        run: (v) => {
          const start = new Date(Date.UTC(v.year, v.month - 1, v.day));
          const addDays = (n: number) => new Date(start.getTime() + n * 86400000).toISOString().slice(0, 10);
          const ovuOffset = v.cycleLen - 14;
          return {
            label: 'Estimated Ovulation Date', val: addDays(ovuOffset), sub: `Fertile Window: ${addDays(ovuOffset - 5)} to ${addDays(ovuOffset)}`,
            metrics: [['Next Cycle Est.', addDays(v.cycleLen)], ['Luteal Phase Est.', '14 days']],
            steps: [['Cycle Length − 14', `${v.cycleLen} − 14`, `Day ${ovuOffset}`]],
            note: 'Educational calendar estimate; cycles naturally vary month to month.',
          };
        },
        ex1: { year: 2026, month: 5, day: 1, cycleLen: 28 }, ex2: { year: 2026, month: 7, day: 10, cycleLen: 31 },
      },
      {
        id: 'sleep-cycle-calculator', name: '90-Minute Sleep Cycle Bedtime Planner', hiName: '90-मिनट स्लीप साइकिल (नींद समय) कैलकुलेटर', cat: 'health-fitness', layout: 'date-time', sub: 'Wellness & Sleep',
        desc: 'Calculate ideal bedtimes across 4, 5, and 6 complete 90-minute REM/NREM sleep cycles before a target wake-up time.',
        hiDesc: 'जागने के समय के आधार पर 5 से 6 पूर्ण 90-मिनट स्लीप साइकिल के लिए सोने का सही समय निकालें।',
        formula: 'Bedtime = WakeTime − (Cycles × 90 min + 15 min latency)',
        inputs: [{ name: 'wakeHr', label: 'Wake Hour (0–23)', def: 6, min: 0, max: 23, int: true }, { name: 'wakeMin', label: 'Wake Minute (0–59)', def: 30, min: 0, max: 59, int: true }],
        run: (v) => {
          const wakeTotal = v.wakeHr * 60 + v.wakeMin;
          const fmt = (m: number) => {
            const mod = ((m % 1440) + 1440) % 1440;
            return `${String(Math.floor(mod / 60)).padStart(2, '0')}:${String(mod % 60).padStart(2, '0')}`;
          };
          const bed6 = fmt(wakeTotal - (6 * 90 + 15));
          const bed5 = fmt(wakeTotal - (5 * 90 + 15));
          const bed4 = fmt(wakeTotal - (4 * 90 + 15));
          return {
            label: 'Optimal Bedtime (5 Cycles · 7.5h)', val: bed5, sub: `6 Cycles (9.0h): ${bed6} · 4 Cycles (6.0h): ${bed4}`,
            metrics: [['6 Cycles (9h sleep)', bed6], ['5 Cycles (7.5h sleep)', bed5], ['4 Cycles (6h sleep)', bed4]],
            steps: [['Subtract 450m + 15m fall-asleep', `${fmt(wakeTotal)} − 7h45m`, bed5]],
            note: 'Includes 15 minutes average sleep onset latency.',
          };
        },
        ex1: { wakeHr: 6, wakeMin: 30 }, ex2: { wakeHr: 7, wakeMin: 0 },
      },
      {
        id: 'dog-age-human-years', name: 'Dog Age to Human Years (DNA Epigenetic Formula)', hiName: 'कुत्ते की उम्र (मानव वर्षों में) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Pet Care',
        desc: 'Convert dog age into human years using both UCSD’s DNA methylation log formula and classic size-adjusted guidelines.',
        hiDesc: 'आधुनिक DNA लॉग सूत्र और आकार के आधार पर कुत्ते की उम्र मानव वर्षों में जानें।',
        formula: 'UCSD Epigenetic Formula: HumanAge = 16 × ln(DogAge) + 31',
        inputs: [{ name: 'dogYears', label: 'Dog Age (years >= 0.5)', def: 4, min: 0.5, max: 25 }],
        run: (v) => {
          const ucsd = 16 * Math.log(v.dogYears) + 31;
          const avma = v.dogYears <= 1 ? v.dogYears * 15 : v.dogYears <= 2 ? 15 + (v.dogYears - 1) * 9 : 24 + (v.dogYears - 2) * 5;
          return {
            label: 'Human Equivalent (UCSD DNA)', val: `${Math.round(ucsd)} human years`, sub: `AVMA Medium-Breed Guideline: ${avma.toFixed(1)} years`,
            metrics: [['UCSD Formula', `${ucsd.toFixed(1)} yrs`], ['AVMA Size Rule', `${avma.toFixed(1)} yrs`]],
            steps: [['Logarithmic Formula', `16 × ln(${v.dogYears}) + 31`, `${ucsd.toFixed(1)} yrs`]],
            note: 'Dogs mature rapidly in years 1–2 before aging slows.',
          };
        },
        ex1: { dogYears: 4 }, ex2: { dogYears: 10 },
      },
      {
        id: 'cat-age-human-years', name: 'Cat Age to Human Years Calculator', hiName: 'बिल्ली की उम्र (मानव वर्षों में) कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Pet Care',
        desc: 'Convert cat age into human-equivalent years and life stage using veterinary AAHA/AAFP feline milestones.',
        hiDesc: 'बिल्ली की आयु को पशु चिकित्सा मानकों के अनुसार मानव वर्षों और जीवन चरण में बदलें।',
        formula: 'Yr1=15, Yr2=24, Yr3+ = 24 + (Age − 2) × 4',
        inputs: [{ name: 'catYears', label: 'Cat Age (years)', def: 5, min: 0.25, max: 30 }],
        run: (v) => {
          const hum = v.catYears <= 1 ? v.catYears * 15 : v.catYears <= 2 ? 15 + (v.catYears - 1) * 9 : 24 + (v.catYears - 2) * 4;
          const stage = v.catYears < 1 ? 'Kitten' : v.catYears <= 6 ? 'Young Adult' : v.catYears <= 10 ? 'Mature Adult' : 'Senior';
          return {
            label: 'Human Equivalent Age', val: `${Math.round(hum)} human years`, sub: `Life Stage: ${stage}`,
            metrics: [['Life Stage', stage], ['Exact Calculation', `${hum.toFixed(1)} yrs`]],
            steps: [['AAHA Feline Curve', `Age ${v.catYears} → human`, `${hum.toFixed(1)} yrs`]],
            note: 'After age 2, each feline year roughly equals 4 human years.',
          };
        },
        ex1: { catYears: 5 }, ex2: { catYears: 12 },
      },
      {
        id: 'cooper-vo2-max-calculator', name: 'Cooper 12-Minute Run VO₂ Max Calculator', hiName: 'कूपर 12-मिनट रन VO₂ मैक्स कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Cardio & Endurance',
        desc: 'Estimate aerobic fitness VO₂ max (mL/kg/min) from total distance covered in a 12-minute Cooper run test.',
        hiDesc: '12 मिनट की दौड़ में तय की गई दूरी (मीटर) से कार्डियो फिटनेस VO₂ Max निकालें।',
        formula: 'VO₂ max = (Distance_m − 504.9) ÷ 44.73',
        inputs: [{ name: 'distM', label: '12-Min Distance Run (meters)', def: 2600, min: 600, max: 5000 }],
        run: (v) => {
          const vo2 = (v.distM - 504.9) / 44.73;
          const rating = vo2 < 35 ? 'Fair / Below Avg' : vo2 < 45 ? 'Good' : vo2 < 55 ? 'Excellent' : 'Superior Athlete';
          return {
            label: 'Estimated VO₂ Max', val: `${vo2.toFixed(1)} mL/kg/min`, sub: `Cardiorespiratory Rating: ${rating}`,
            metrics: [['12-Min Avg Speed', `${((v.distM / 1000) * 5).toFixed(2)} km/h`], ['Fitness Band', rating]],
            steps: [['Cooper Equation', `(${v.distM} − 504.9) ÷ 44.73`, `${vo2.toFixed(2)} mL/kg/min`]],
            note: 'Run maximally on a flat track for 12 minutes after thorough warm-up.',
          };
        },
        ex1: { distM: 2600 }, ex2: { distM: 3100 },
      },
      {
        id: 'protein-intake-calculator', name: 'Daily Protein Requirement Calculator', hiName: 'दैनिक प्रोटीन आवश्यकता कैलकुलेटर', cat: 'health-fitness', layout: 'health-fitness', sub: 'Nutrition',
        desc: 'Calculate recommended daily protein intake (grams/day and per meal) across sedentary, endurance, and strength training goals.',
        hiDesc: 'शरीर के वजन और फिटनेस लक्ष्य के अनुसार प्रतिदिन आवश्यक प्रोटीन (ग्राम में) निकालें।',
        formula: 'Protein_g = BodyWeight(kg) × GoalFactor (0.8 to 2.2 g/kg)',
        inputs: [{ name: 'weightKg', label: 'Body Weight (kg)', def: 72, gtZero: true }, { name: 'gPerKg', label: 'Target (g/kg: 0.8 RDA, 1.6 Hypertrophy)', def: 1.6, min: 0.6, max: 3.0 }, { name: 'meals', label: 'Meals per Day', def: 4, min: 1, max: 8, int: true }],
        run: (v) => {
          const g = v.weightKg * v.gPerKg;
          return {
            label: 'Daily Protein Target', val: `${Math.round(g)} g/day`, sub: `${Math.round(g / v.meals)} g per meal (${v.meals} meals) · ${Math.round(g * 4)} kcal`,
            metrics: [['Minimum RDA (0.8 g/kg)', `${Math.round(v.weightKg * 0.8)} g`], ['Per Meal Target', `${Math.round(g / v.meals)} g`], ['Protein Calories', `${Math.round(g * 4)} kcal`]],
            steps: [['Multiply Weight × Rate', `${v.weightKg} × ${v.gPerKg}`, `${g.toFixed(1)} g`]],
            note: 'ISSN recommends 1.4–2.0 g/kg/day for most exercising individuals.',
          };
        },
        ex1: { weightKg: 72, gPerKg: 1.6, meals: 4 }, ex2: { weightKg: 60, gPerKg: 1.2, meals: 3 },
      },
    ],
    ['bmi-calculator', 'bmr-mifflin-st-jeor']
  );
}
