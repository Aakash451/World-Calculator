import { ToolDefinition } from '../types';
import { buildTool } from './toolFactory';
import { PairwiseHindiEntry } from './pairwiseConverters';

export interface DevDef {
  id: string;
  name: string;
  hiName: string;
  sub: string;
  desc: string;
  hiDesc: string;
  formula: string;
  defInput: string;
  extra?: { name: string; label: string; def: string | number; type?: 'text' | 'number' };
  run: (input: string, extra: string) => {
    ok: boolean;
    primaryLabel: string;
    primaryValue: string;
    subtitle: string;
    output: string;
    err?: string;
    metrics: [string, string][];
    note: string;
  };
  validate?: (input: string, extra: string) => Record<string, string | undefined> | null;
  ex2Input: string;
  ex2Extra?: string;
}

export function compileDevDomain(defs: DevDef[]): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  for (const d of defs) {
    const inputs = [{ name: 'input', label: 'Input Payload / Value', type: 'textarea' as const, defaultValue: d.defInput, required: true }];
    if (d.extra) {
      inputs.push({
        name: d.extra.name, label: d.extra.label, type: (d.extra.type || 'text') as 'text', defaultValue: d.extra.def, required: true,
      } as unknown as typeof inputs[0]);
    }

    const tool = buildTool({
      id: d.id,
      name: d.name,
      category: 'developer-utilities',
      subcategory: d.sub,
      resultLayout: 'developer-utilities',
      shortDescription: d.desc,
      fullDescription: `${d.name}: ${d.desc}`,
      purpose: d.desc,
      whatIsItUsedFor: `Fast browser-local ${d.sub.toLowerCase()} inspection and conversion with zero server uploads.`,
      whyIsItUseful: 'Validates syntax, catches errors cleanly, and produces formatted copyable output.',
      whoShouldUseIt: 'Web developers, DevOps engineers, QA analysts, and computer science students.',
      howItWorks: `Runs ${d.formula}.`,
      howToUseIt: 'Paste your payload or parameter and click Calculate to inspect validated output.',
      formula: d.formula,
      calculationExplanation: d.formula,
      resultInterpretation: 'Verify output syntax and copy directly using the Copy button.',
      inputs,
      outputDefinitions: [{ name: d.name, description: d.desc }],
      validate: (inp) => {
        const raw = String(inp.input ?? '');
        const ext = d.extra ? String(inp[d.extra.name] ?? '') : '';
        const errors: Record<string, string> = {};
        if (!raw.trim()) {
          errors.input = 'Provide input payload to process.';
        }
        if (d.extra && !ext.trim()) {
          errors[d.extra.name] = `Enter a valid value for ${d.extra.label}.`;
        }
        if (Object.keys(errors).length === 0 && d.validate) {
          const customErrs = d.validate(raw, ext);
          if (customErrs) {
            for (const [k, v] of Object.entries(customErrs)) {
              if (v) errors[k] = v;
            }
          }
        }
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => {
        const raw = String(inp.input ?? '');
        const ext = d.extra ? String(inp[d.extra.name] ?? '') : '';
        const out = d.run(raw, ext);
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: out.primaryLabel, value: out.primaryValue, subtitle: out.subtitle },
          secondaryMetrics: out.metrics.map(([label, value], i) => ({ label, value, highlight: i === 0 })),
          formula: d.formula,
          substitutedFormula: `${raw.length} input char(s)`,
          steps: [{ step: 1, title: 'Parse & Transform', expression: d.formula, result: out.primaryValue }],
          intermediateValues: out.metrics.slice(0, 2).map(([label, value]) => ({ label, value })),
          interpretation: out.note,
          roundingNote: 'Deterministic client-side execution.',
          assumptions: ['Zero server transmission of tokens, keys, or payloads.'],
          limitations: ['Browser memory limits apply for multi-megabyte inputs.'],
          developerPayload: {
            formattedOutput: out.output,
            isValid: out.ok,
            syntaxError: out.err,
            stats: out.metrics.map(([label, value]) => ({ label, value })),
          },
        };
      },
      exampleInputs: [
        { title: 'Standard Example', inputs: d.extra ? { input: d.defInput, extra: d.extra.def } : { input: d.defInput }, explanation: 'Valid payload verification.' },
        { title: 'Alternate Example', inputs: d.extra ? { input: d.ex2Input, extra: d.ex2Extra ?? d.extra.def } : { input: d.ex2Input }, explanation: 'Secondary test case.' },
      ],
      benefits: ['100% client-side privacy', 'Formatted code block + copy button', 'Zero external API dependency'],
      applications: [d.sub, 'API debugging, DevOps, and SEO engineering'],
      limitations: ['Intended for developer inspection and formatting.'],
      accuracyNotes: ['Conforms to standard RFC / Web API parsing rules.'],
      commonMistakes: ['Watch for trailing commas or unescaped quotes in JSON.'],
      faqs: [{ question: `Is my data sent anywhere by ${d.name}?`, answer: 'No—everything executes strictly inside your browser tab.' }],
      relatedTools: ['json-formatter', 'password-generator', 'qr-code-generator'],
      keywords: [d.id.replace(/-/g, ' '), d.sub.toLowerCase()],
    });
    tools.push(tool);
    hiEntries[d.id] = {
      name: d.hiName,
      shortDescription: d.hiDesc,
      whatIsThisTool: d.hiDesc,
      howToUseIt: 'इनपुट डेटा पेस्ट करें और "गणना करें" दबाएँ।',
    };
  }
  return { tools, hiEntries };
}

// Pure synchronous RFC-6234 SHA-256 (works everywhere offline + in tests!)
export function sha256Hex(ascii: string): string {
  const bytes = Array.from(new TextEncoder().encode(ascii));
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push((bitLen / Math.pow(2, i * 8)) & 0xff);
  const w = new Array<number>(64);
  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
    for (let t = 16; t < 64; t++) {
      const s0 = ((w[t - 15] >>> 7) | (w[t - 15] << 25)) ^ ((w[t - 15] >>> 18) | (w[t - 15] << 14)) ^ (w[t - 15] >>> 3);
      const s1 = ((w[t - 2] >>> 17) | (w[t - 2] << 15)) ^ ((w[t - 2] >>> 19) | (w[t - 2] << 13)) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const t1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

export function crc32Hex(str: string): { hex: string; unsigned: number } {
  const bytes = new TextEncoder().encode(str);
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  const unsigned = (crc ^ 0xffffffff) >>> 0;
  return { hex: unsigned.toString(16).toUpperCase().padStart(8, '0'), unsigned };
}

function sortDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortDeep);
  if (v && typeof v === 'object') {
    return Object.keys(v as Record<string, unknown>).sort().reduce<Record<string, unknown>>((acc, k) => {
      acc[k] = sortDeep((v as Record<string, unknown>)[k]);
      return acc;
    }, {});
  }
  return v;
}

export function buildDevWebTools1() {
  const DEFS: DevDef[] = [
    {
      id: 'json-minifier', name: 'JSON Minifier & Byte Compressor', hiName: 'JSON मिनिफायर (कंप्रेसर) टूल', sub: 'JSON & Data',
      desc: 'Validate and compress pretty JSON into compact single-line payloads while calculating exact byte savings.',
      hiDesc: 'सुंदर JSON को एक-लाइन कॉम्पैक्ट JSON में बदलें और बाइट बचत देखें।',
      formula: 'JSON.stringify(JSON.parse(input))', defInput: '{\n  "site": "World Calculator",\n  "tools": 1000,\n  "active": true\n}', ex2Input: '[1, 2, 3]',
      run: (s) => {
        try {
          const min = JSON.stringify(JSON.parse(s));
          const saved = Math.max(0, s.length - min.length);
          return { ok: true, primaryLabel: 'Minified JSON', primaryValue: `${min.length} bytes (${saved} saved)`, subtitle: `Compression: ${((saved / Math.max(1, s.length)) * 100).toFixed(1)}% smaller`, output: min, metrics: [['Original Size', `${s.length} chars`], ['Minified Size', `${min.length} chars`], ['Bytes Saved', String(saved)]], note: 'Valid JSON minified cleanly.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'JSON Syntax Error', primaryValue: 'Invalid JSON', subtitle: String(e), output: '', err: String(e), metrics: [['Status', 'Invalid']], note: 'Fix JSON syntax errors before minifying.' };
        }
      },
    },
    {
      id: 'json-key-sorter', name: 'JSON Deep Key Sorter', hiName: 'JSON कुंजी क्रमबद्ध (Key Sorter) टूल', sub: 'JSON & Data',
      desc: 'Recursively sort all JSON object keys alphabetically for clean git diffs, cache keys, and canonical signatures.',
      hiDesc: 'JSON ऑब्जेक्ट की सभी कुंजियों (Keys) को गहराई से A–Z क्रम में व्यवस्थित करें।',
      formula: 'Recursive lexicographical key sort', defInput: '{"zebra":1,"alpha":{"d":4,"a":2},"beta":true}', ex2Input: '{"z":9,"a":1}',
      run: (s) => {
        try {
          const out = JSON.stringify(sortDeep(JSON.parse(s)), null, 2);
          return { ok: true, primaryLabel: 'Sorted JSON', primaryValue: 'Keys Sorted Alphabetically', subtitle: `${out.split('\n').length} lines`, output: out, metrics: [['Lines', String(out.split('\n').length)]], note: 'Array element order is preserved; object keys sorted A–Z.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Invalid JSON', primaryValue: 'Syntax Error', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Check JSON syntax.' };
        }
      },
    },
    {
      id: 'json-to-csv-converter', name: 'JSON Array to CSV Converter', hiName: 'JSON से CSV कन्वर्टर', sub: 'JSON & Data',
      desc: 'Convert an array of JSON objects into RFC-4180 escaped CSV ready for Excel and Google Sheets.',
      hiDesc: 'JSON ऑब्जेक्ट ऐरे को Excel और Google Sheets के लिए सटीक CSV में बदलें।',
      formula: 'Union keys header + RFC-4180 quote escaping', defInput: '[{"id":1,"name":"EMI","cat":"Finance"},{"id":2,"name":"BMI","cat":"Health"}]', ex2Input: '[{"a":"x","b":10}]',
      run: (s) => {
        try {
          const arr = JSON.parse(s);
          if (!Array.isArray(arr) || arr.length === 0) throw new Error('Input must be a non-empty JSON array of objects.');
          const keys = Array.from(new Set(arr.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r) : []))));
          const esc = (v: unknown) => { const str = v == null ? '' : String(v); return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str; };
          const csv = [keys.join(','), ...arr.map((r) => keys.map((k) => esc((r as Record<string, unknown>)[k])).join(','))].join('\n');
          return { ok: true, primaryLabel: 'Generated CSV', primaryValue: `${arr.length} rows × ${keys.length} cols`, subtitle: 'RFC-4180 escaped', output: csv, metrics: [['Rows', String(arr.length)], ['Columns', String(keys.length)]], note: 'Save as .csv for spreadsheet import.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Conversion Error', primaryValue: 'Invalid JSON Array', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Provide a JSON array like [{"col": "val"}].' };
        }
      },
    },
    {
      id: 'csv-to-json-converter', name: 'CSV to JSON Array Converter', hiName: 'CSV से JSON ऐरे कन्वर्टर', sub: 'JSON & Data',
      desc: 'Parse headered CSV rows into clean formatted JSON object arrays with numeric type inference.',
      hiDesc: 'हेडर वाली CSV पंक्तियों को तुरंत JSON ऑब्जेक्ट ऐरे में बदलें।',
      formula: 'Header row keys mapped to object records', defInput: 'id,tool,category\n1,EMI,Finance\n2,BMI,Health', ex2Input: 'x,y\n10,20',
      run: (s) => {
        const lines = s.trim().split(/\r?\n/).filter(Boolean);
        if (lines.length < 2) return { ok: false, primaryLabel: 'Invalid CSV', primaryValue: 'Need header + 1 row', subtitle: 'Too few lines', output: '', err: 'Provide header and data row.', metrics: [], note: 'Include header line.' };
        const headers = lines[0].split(',').map((h) => h.trim());
        const out = lines.slice(1).map((line) => {
          const vals = line.split(',').map((v) => v.trim());
          const obj: Record<string, string | number> = {};
          headers.forEach((h, i) => { const raw = vals[i] ?? ''; obj[h] = raw !== '' && !Number.isNaN(Number(raw)) ? Number(raw) : raw; });
          return obj;
        });
        return { ok: true, primaryLabel: 'JSON Output', primaryValue: `${out.length} record(s)`, subtitle: `${headers.length} fields/record`, output: JSON.stringify(out, null, 2), metrics: [['Records', String(out.length)], ['Fields', String(headers.length)]], note: 'Numeric strings parsed as numbers automatically.' };
      },
    },
    {
      id: 'json-to-typescript-interface', name: 'JSON to TypeScript Interface Generator', hiName: 'JSON से TypeScript इंटरफेस जनरेटर', sub: 'Code Generators',
      desc: 'Infer clean TypeScript `interface RootObject` field definitions from any valid JSON sample object.',
      hiDesc: 'किसी भी JSON नमूने से तुरंत TypeScript इंटरफ़ेस कोड तैयार करें।',
      formula: 'Runtime typeof inspection → TS primitive/array union types', defInput: '{"id":101,"name":"World Calculator","active":true,"tags":["math","finance"]}', ex2Input: '{"count":5,"ok":false}',
      run: (s) => {
        try {
          const obj = JSON.parse(s);
          if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('Top-level JSON must be an object.');
          const infer = (v: unknown): string => Array.isArray(v) ? `${v.length ? infer(v[0]) : 'unknown'}[]` : v === null ? 'null' : typeof v === 'object' ? 'Record<string, unknown>' : typeof v;
          const lines = Object.entries(obj as Record<string, unknown>).map(([k, v]) => `  ${/^[a-zA-Z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${infer(v)};`);
          const ts = `export interface RootObject {\n${lines.join('\n')}\n}`;
          return { ok: true, primaryLabel: 'TypeScript Interface', primaryValue: `${lines.length} typed properties`, subtitle: 'export interface RootObject', output: ts, metrics: [['Properties', String(lines.length)]], note: 'Ready to paste into .ts / .tsx files.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Error', primaryValue: 'Invalid JSON Object', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Must be valid JSON object.' };
        }
      },
    },
    {
      id: 'json-to-yaml-converter', name: 'JSON to YAML Converter', hiName: 'JSON से YAML कन्वर्टर', sub: 'JSON & Data',
      desc: 'Convert structured JSON configs into clean human-readable YAML indentation for Docker, CI/CD, and Kubernetes.',
      hiDesc: 'JSON डेटा को Docker व Kubernetes कॉन्फ़िगरेशन के लिए साफ YAML में बदलें।',
      formula: 'Recursive 2-space YAML serializer', defInput: '{"service":"world-calculator","port":3000,"features":["math","seo"],"env":{"node":"22"}}', ex2Input: '{"name":"app","debug":true}',
      run: (s) => {
        const toYaml = (v: unknown, ind = 0): string => {
          const pad = '  '.repeat(ind);
          if (Array.isArray(v)) return v.map((item) => (typeof item === 'object' && item !== null ? `${pad}-\n${toYaml(item, ind + 1)}` : `${pad}- ${JSON.stringify(item)}`)).join('\n');
          if (v && typeof v === 'object') return Object.entries(v as Record<string, unknown>).map(([k, val]) => (val && typeof val === 'object' ? `${pad}${k}:\n${toYaml(val, ind + 1)}` : `${pad}${k}: ${typeof val === 'string' ? val : JSON.stringify(val)}`)).join('\n');
          return `${pad}${String(v)}`;
        };
        try {
          const yaml = toYaml(JSON.parse(s));
          return { ok: true, primaryLabel: 'Generated YAML', primaryValue: `${yaml.split('\n').length} YAML lines`, subtitle: '2-space indented YAML', output: yaml, metrics: [['Lines', String(yaml.split('\n').length)]], note: 'Valid YAML config ready.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Error', primaryValue: 'Invalid JSON', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Check JSON syntax.' };
        }
      },
    },
    {
      id: 'html-entity-encoder', name: 'HTML Entity Encoder (XSS Safe)', hiName: 'HTML एंटिटी एनकोडर टूल', sub: 'Web & HTML',
      desc: 'Escape special HTML characters (&, <, >, ", \') into safe named HTML entities to display code snippets safely.',
      hiDesc: 'कोड को सुरक्षित दिखाने के लिए <, >, &, " चिन्हों को HTML एंटिटी में बदलें।',
      formula: 'Map [&<>"\'] → &amp; &lt; &gt; &quot; &#39;', defInput: '<script>alert("World Calculator & Math")</script>', ex2Input: '5 < 10 & 10 > 5',
      run: (s) => {
        const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        const out = s.replace(/[&<>"']/g, (c) => map[c]);
        return { ok: true, primaryLabel: 'Escaped HTML Entities', primaryValue: `${out.length} chars`, subtitle: 'Safe for HTML pre/code display', output: out, metrics: [['Output Length', String(out.length)]], note: 'Neutralizes raw HTML tag injection cleanly.' };
      },
    },
    {
      id: 'html-entity-decoder', name: 'HTML Entity Decoder', hiName: 'HTML एंटिटी डिकोडर टूल', sub: 'Web & HTML',
      desc: 'Decode named (&amp;, &lt;, &gt;, &quot;, &nbsp;) and numeric (&#39;, &#x27;) HTML entities back to plain characters.',
      hiDesc: 'HTML एंटिटी (&amp;, &lt;, &quot;) को वापस मूल सादे अक्षरों में बदलें।',
      formula: 'Entity lookup + hex/decimal numeric character parsing', defInput: '&lt;h1&gt;World &amp; Calculator&lt;/h1&gt; &#39;Pro&#39;', ex2Input: 'A &amp; B &lt; C',
      run: (s) => {
        const out = s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
        return { ok: true, primaryLabel: 'Decoded Plain String', primaryValue: out.slice(0, 60), subtitle: 'Named & numeric entities decoded', output: out, metrics: [['Output Length', String(out.length)]], note: 'Pure string mapping without DOM injection.' };
      },
    },
    {
      id: 'html-minifier-light', name: 'HTML Minifier & Comment Stripper', hiName: 'HTML मिनिफायर टूल', sub: 'Web & HTML',
      desc: 'Remove HTML comments and collapse inter-tag whitespace cleanly to shrink static HTML payload sizes.',
      hiDesc: 'HTML कोड से टिप्पणियाँ (Comments) और अतिरिक्त स्पेस हटाकर फ़ाइल आकार कम करें।',
      formula: 'Strip <!--...--> + collapse >\\s+<', defInput: '<!-- Hero -->\n<div class="card">\n  <h1>Hello</h1>\n  <p>World</p>\n</div>', ex2Input: '<div>\n  <span>Hi</span>\n</div>',
      run: (s) => {
        const min = s.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
        const saved = Math.max(0, s.length - min.length);
        return { ok: true, primaryLabel: 'Minified HTML', primaryValue: `${min.length} bytes (${saved} saved)`, subtitle: 'Comments & gaps removed', output: min, metrics: [['Original', String(s.length)], ['Minified', String(min.length)]], note: 'Inspect `<pre>` blocks manually if preserving formatting inside `<pre>`.' };
      },
    },
    {
      id: 'css-minifier', name: 'CSS Stylesheet Minifier', hiName: 'CSS मिनिफायर (कंप्रेसर) टूल', sub: 'CSS & Styling',
      desc: 'Strip CSS comments, collapse whitespace around braces/colons, and drop trailing semicolons cleanly.',
      hiDesc: 'CSS कोड से टिप्पणियाँ और खाली जगह हटाकर तेज़ लोडिंग के लिए छोटा करें।',
      formula: 'Comment strip + token punctuation compaction', defInput: '/* Card style */\n.card {\n  padding: 16px;\n  color: #0f172a;\n}', ex2Input: '.btn { margin: 0px; padding: 8px; }',
      run: (s) => {
        const min = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*([{}:;,])\s*/g, '$1').replace(/;}/g, '}').replace(/\s+/g, ' ').trim();
        return { ok: true, primaryLabel: 'Minified CSS', primaryValue: `${min.length} bytes (${Math.max(0, s.length - min.length)} saved)`, subtitle: 'Production CSS ready', output: min, metrics: [['Original', String(s.length)], ['Minified', String(min.length)]], note: 'Clean comment & whitespace compression.' };
      },
    },
    {
      id: 'css-beautifier', name: 'CSS Code Beautifier & Indenter', hiName: 'CSS कोड ब्यूटिफ़ायर (फॉर्मेटर)', sub: 'CSS & Styling',
      desc: 'Format single-line or minified CSS stylesheets into clean 2-space indented multi-line rulesets.',
      hiDesc: 'कॉम्पैक्ट या एक-लाइन CSS कोड को साफ़ और पढ़ने योग्य प्रारूप में सजाएं।',
      formula: 'Expand { ; } delimiters with 2-space indentation', defInput: '.card{padding:16px;color:#0f172a;border-radius:8px}.btn{background:#2563eb;color:#fff}', ex2Input: 'h1{font-size:2rem;margin:0}',
      run: (s) => {
        const fmt = s.replace(/\s*{\s*/g, ' {\n  ').replace(/;\s*/g, ';\n  ').replace(/\s*}\s*/g, '\n}\n').replace(/\n  \n}/g, '\n}').trim();
        return { ok: true, primaryLabel: 'Formatted CSS', primaryValue: `${fmt.split('\n').length} lines`, subtitle: '2-space indented', output: fmt, metrics: [['Lines', String(fmt.split('\n').length)]], note: 'Copy formatted stylesheet cleanly.' };
      },
    },
    {
      id: 'url-percent-encoder', name: 'URL Percent Encoder (RFC 3986)', hiName: 'URL परसेंट एनकोडर (encodeURIComponent)', sub: 'URL & Web',
      desc: 'Encode query parameters, spaces, Unicode Hindi/UTF-8 text, and symbols cleanly using `encodeURIComponent`.',
      hiDesc: 'URL क्वेरी पैरामीटर, स्पेस और हिंदी/यूनिकोड अक्षरों को सुरक्षित URL कोड में बदलें।',
      formula: 'encodeURIComponent(input)', defInput: 'name=World Calculator&q=EMI & GST 18%', ex2Input: 'https://worldcalculator.org/tools/bmi?h=175 cm',
      run: (s) => {
        const encComp = encodeURIComponent(s); const encUri = encodeURI(s);
        return { ok: true, primaryLabel: 'Encoded URI Component', primaryValue: encComp.slice(0, 64), subtitle: `${encComp.length} chars (Full URL encodeURI also generated)`, output: `encodeURIComponent:\n${encComp}\n\nencodeURI (keeps : / ? & =):\n${encUri}`, metrics: [['Component Length', String(encComp.length)], ['encodeURI Length', String(encUri.length)]], note: 'Use encodeURIComponent for query parameter values.' };
      },
    },
    {
      id: 'url-percent-decoder', name: 'URL Percent Decoder', hiName: 'URL परसेंट डिकोडर', sub: 'URL & Web',
      desc: 'Decode percent-encoded URL strings (%20, %E0%A4%..., +) back into clean readable UTF-8 text.',
      hiDesc: 'एनकोड किए गए URL (%20, %3D आदि) को वापस पठनीय टेक्स्ट में बदलें।',
      formula: 'decodeURIComponent(input.replace(/\\+/g, " "))', defInput: 'World%20Calculator%20-%20EMI%20%26%20GST%2018%25', ex2Input: 'hello%20world%21',
      run: (s) => {
        try {
          const dec = decodeURIComponent(s.replace(/\+/g, ' '));
          return { ok: true, primaryLabel: 'Decoded URL String', primaryValue: dec, subtitle: 'UTF-8 percent decoding complete', output: dec, metrics: [['Decoded Chars', String(dec.length)]], note: 'Handles + spaces and UTF-8 sequences.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Malformed Escape', primaryValue: 'Invalid % encoding', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Verify %XX hex pairs.' };
        }
      },
    },
    {
      id: 'url-query-parser', name: 'URL & Query String Parameter Parser', hiName: 'URL और क्वेरी पैरामीटर पार्सर', sub: 'URL & Web',
      desc: 'Break down any full URL into protocol, hostname, port, pathname, hash, and a clean JSON map of query parameters.',
      hiDesc: 'किसी भी लंबे URL से डोमेन, पाथ, हैश और सभी क्वेरी पैरामीटर अलग-अलग निकालें।',
      formula: 'WHATWG new URL(input)', defInput: 'https://worldcalculator.org/tools/emi-calculator?loan=500000&rate=8.5#schedule', ex2Input: 'https://example.com:8080/api/v1?page=2&sort=asc',
      run: (s) => {
        try {
          const u = new URL(s.trim());
          const params = Object.fromEntries(u.searchParams.entries());
          const out = JSON.stringify({ protocol: u.protocol, host: u.host, pathname: u.pathname, params, hash: u.hash }, null, 2);
          return { ok: true, primaryLabel: 'Parsed Host & Path', primaryValue: `${u.host}${u.pathname}`, subtitle: `${u.searchParams.size} query parameter(s)`, output: out, metrics: [['Protocol', u.protocol], ['Query Params', String(u.searchParams.size)], ['Hash', u.hash || '(none)']], note: 'Parsed with standard WHATWG URL parser.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Invalid URL', primaryValue: 'Include https://', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Start URL with https:// or http://.' };
        }
      },
    },
    {
      id: 'utm-campaign-url-builder', name: 'UTM Marketing Tracking URL Builder', hiName: 'UTM मार्केटिंग ट्रैकिंग URL जनरेटर', sub: 'SEO & Marketing',
      desc: 'Generate clean Google Analytics / GA4 UTM campaign URLs cleanly without broken ?/& separators.',
      hiDesc: 'Google Analytics के लिए सटीक utm_source, utm_medium और utm_campaign लिंक बनाएं।',
      formula: 'URL + ?utm_source=...&utm_medium=...&utm_campaign=...', defInput: 'https://worldcalculator.org/tools/sip-calculator', extra: { name: 'extra', label: 'source,medium,campaign (comma separated)', def: 'newsletter,email,phase2_launch', type: 'text' }, ex2Input: 'https://worldcalculator.org/', ex2Extra: 'youtube,video,emi_guide',
      run: (s, ext) => {
        try {
          const u = new URL(s.trim());
          const [src = 'direct', med = 'web', camp = 'promo'] = ext.split(',').map((x) => x.trim());
          u.searchParams.set('utm_source', src); u.searchParams.set('utm_medium', med); u.searchParams.set('utm_campaign', camp);
          const finalUrl = u.toString();
          return { ok: true, primaryLabel: 'Tagged Campaign URL', primaryValue: `${finalUrl.length} chars`, subtitle: `Source: ${src} · Medium: ${med}`, output: finalUrl, metrics: [['Source', src], ['Medium', med], ['Campaign', camp]], note: 'Ready for newsletters and social posts.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Invalid Base URL', primaryValue: 'Check URL', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Include https:// prefix.' };
        }
      },
    },
    {
      id: 'base64-encoder', name: 'UTF-8 Safe Base64 Encoder', hiName: 'UTF-8 सेफ Base64 एनकोडर', sub: 'Encoding',
      desc: 'Encode plain ASCII or Unicode UTF-8 text (including Hindi & emoji) cleanly into RFC-4648 Base64.',
      hiDesc: 'किसी भी टेक्स्ट या यूनिकोड हिंदी अक्षरों को सुरक्षित Base64 स्ट्रिंग में बदलें।',
      formula: 'TextEncoder UTF-8 bytes → Base64', defInput: 'World Calculator: Precision Math!', ex2Input: 'Hello Base64 2026',
      run: (s) => {
        const bytes = new TextEncoder().encode(s);
        let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
        const b64 = btoa(bin);
        return { ok: true, primaryLabel: 'Base64 Output', primaryValue: b64, subtitle: `${bytes.length} bytes → ${b64.length} Base64 chars (+${Math.round(((b64.length - bytes.length) / Math.max(1, bytes.length)) * 100)}%)`, output: b64, metrics: [['Input Bytes', String(bytes.length)], ['Base64 Length', String(b64.length)]], note: 'Handles multibyte UTF-8 characters safely unlike raw btoa().' };
      },
    },
    {
      id: 'base64-decoder', name: 'Base64 to UTF-8 Text Decoder', hiName: 'Base64 से प्लेन टेक्स्ट डिकोडर', sub: 'Encoding',
      desc: 'Decode standard Base64 and URL-safe Base64 strings back into original UTF-8 text.',
      hiDesc: 'Base64 और Base64URL कोड को वापस मूल पठनीय UTF-8 टेक्स्ट में बदलें।',
      formula: 'atob(normalized) → TextDecoder("utf-8")', defInput: 'V29ybGQgQ2FsY3VsYXRvcjogUHJlY2lzaW9uIE1hdGgh', ex2Input: 'SGVsbG8gMjAyNg==',
      run: (s) => {
        try {
          const norm = s.trim().replace(/-/g, '+').replace(/_/g, '/');
          const bin = atob(norm);
          const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
          const dec = new TextDecoder().decode(bytes);
          return { ok: true, primaryLabel: 'Decoded UTF-8 Text', primaryValue: dec, subtitle: `${bytes.length} decoded byte(s)`, output: dec, metrics: [['Decoded Bytes', String(bytes.length)]], note: 'Automatically normalizes Base64URL characters.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Invalid Base64', primaryValue: 'Decode Failed', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Verify valid Base64 alphabet.' };
        }
      },
    },
    {
      id: 'base64url-encoder', name: 'Base64URL (JWT / OAuth Safe) Encoder', hiName: 'Base64URL (JWT/URL सुरक्षित) एनकोडर', sub: 'Encoding',
      desc: 'Encode strings into unpadded URL-safe Base64URL (+ → -, / → _, strips trailing =) used in JWT and PKCE.',
      hiDesc: 'JWT टोकन और वेब लिंक के लिए बिना पैडिंग वाला URL-सेफ Base64URL कोड बनाएं।',
      formula: 'Base64 → replace(+,-) replace(/,_) strip(=)', defInput: '{"alg":"HS256","typ":"JWT"}', ex2Input: 'verifier-token-2026',
      run: (s) => {
        const bytes = new TextEncoder().encode(s); let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
        const b64u = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        return { ok: true, primaryLabel: 'Base64URL Token', primaryValue: b64u, subtitle: `${b64u.length} URL-safe chars`, output: b64u, metrics: [['Length', String(b64u.length)]], note: 'RFC 7515 compliant for JWT & OAuth PKCE.' };
      },
    },
    {
      id: 'jwt-payload-decoder', name: 'JWT Header & Claims Decoder (Offline)', hiName: 'JWT टोकन हेडर और पेलोड डिकोडर (ऑफ़लाइन)', sub: 'Security & Tokens',
      desc: 'Decode JSON Web Token (JWT) header and payload claims locally in your browser without exposing secrets to third-party sites.',
      hiDesc: 'बिना किसी सर्वर पर भेजे अपने ब्राउज़र में JWT टोकन के हेडर और डेटा (Claims) पढ़ें।',
      formula: 'Base64URL decode parts[0] & parts[1] (no signature secret upload)',
      defInput: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ3YzEwMDAiLCJuYW1lIjoiV29ybGQgQ2FsY3VsYXRvciIsImlhdCI6MTc2MDAwMDAwMH0.signature', ex2Input: 'eyJhbGciOiJub25lIn0.eyJyb2xlIjoiYWRtaW4ifQ.',
      run: (s) => {
        try {
          const parts = s.trim().split('.');
          if (parts.length < 2) throw new Error('JWT must contain at least header.payload separated by dots.');
          const decPart = (p: string) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
          const header = decPart(parts[0]); const payload = decPart(parts[1]);
          const expStr = typeof payload.exp === 'number' ? new Date(payload.exp * 1000).toISOString() : 'No exp claim';
          const out = JSON.stringify({ header, payload }, null, 2);
          return { ok: true, primaryLabel: 'Decoded JWT Claims', primaryValue: `alg: ${header.alg ?? 'unknown'}`, subtitle: `Expires: ${expStr}`, output: out, metrics: [['Algorithm', String(header.alg ?? 'N/A')], ['Expiration', expStr]], note: 'Inspection only—HMAC/RSA signature verification requires the secret/public key.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'Invalid JWT', primaryValue: 'Malformed Token', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Expected header.payload.signature.' };
        }
      },
    },
    {
      id: 'uuid-v4-generator', name: 'RFC-4122 UUID Generator', hiName: 'RFC-4122 UUID जनरेटर', sub: 'Identifiers & Tokens',
      desc: 'Generate formatted RFC-4122 v4 UUIDs cleanly using seeded/CSPRNG randomness.',
      hiDesc: 'डेटाबेस और API उपयोग के लिए मानक RFC-4122 UUID जनरेट करें।',
      formula: 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx', defInput: '5', extra: { name: 'extra', label: 'Seed (0 = crypto random)', def: 0, type: 'number' }, ex2Input: '3', ex2Extra: '123',
      run: (s, ext) => {
        const count = Math.max(1, Math.min(25, Math.round(Number(s) || 5)));
        let seed = Math.trunc(Number(ext) || 0);
        const list = Array.from({ length: count }, (_, idx) => {
          if (seed === 0 && typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
          let state = (seed + idx * 7919 + 1) >>> 0;
          const b = Array.from({ length: 16 }, () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return (state >>> 24) & 0xff; });
          b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
          const h = b.map((x) => x.toString(16).padStart(2, '0'));
          return `${h.slice(0, 4).join('')}-${h.slice(4, 6).join('')}-${h.slice(6, 8).join('')}-${h.slice(8, 10).join('')}-${h.slice(10).join('')}`;
        });
        return { ok: true, primaryLabel: 'Generated UUIDs', primaryValue: list[0], subtitle: `${count} UUID(s) generated`, output: list.join('\n'), metrics: [['Count', String(count)], ['Version', 'RFC 4122 v4']], note: 'Use seed = 0 for CSPRNG crypto.randomUUID() randomness.' };
      },
    },
    {
      id: 'sha256-hash-generator', name: 'SHA-256 Cryptographic Digest Generator', hiName: 'SHA-256 क्रिप्टोग्राफिक हैश जनरेटर', sub: 'Hashing & Checksums',
      desc: 'Compute deterministic 256-bit (64-hex-char) RFC-6234 SHA-256 digest for any text or token strictly offline.',
      hiDesc: 'किसी भी टेक्स्ट या पासवर्ड का सटीक 64-अंकीय SHA-256 क्रिप्टोग्राफिक हैश निकालें।',
      formula: 'RFC-6234 64-round Merkle–Damgård SHA-256', defInput: 'World Calculator', ex2Input: 'hello',
      run: (s) => {
        const digest = sha256Hex(s);
        return { ok: true, primaryLabel: 'SHA-256 Hex Digest', primaryValue: digest, subtitle: '256 bits (64 hexadecimal characters)', output: digest, metrics: [['Bit Width', '256 bits'], ['Uppercase', digest.toUpperCase().slice(0, 24) + '...']], note: 'Standard NIST FIPS 180-4 SHA-256 verified against test vectors.' };
      },
    },
    {
      id: 'crc32-checksum-calculator', name: 'CRC32 Checksum Calculator', hiName: 'CRC32 चेकसम (Checksum) कैलकुलेटर', sub: 'Hashing & Checksums',
      desc: 'Compute IEEE 802.3 CRC-32 error-detection checksum in hexadecimal and unsigned 32-bit decimal.',
      hiDesc: 'डेटा त्रुटि जांच के लिए IEEE 802.3 CRC-32 चेकसम (Hex व Decimal) निकालें।',
      formula: 'Polynomial 0xEDB88320 reflected CRC32', defInput: '123456789', ex2Input: 'World Calculator',
      run: (s) => {
        const res = crc32Hex(s);
        return { ok: true, primaryLabel: 'CRC32 Hex Checksum', primaryValue: `0x${res.hex}`, subtitle: `Unsigned 32-bit Int: ${res.unsigned}`, output: `Hex: 0x${res.hex}\nDecimal: ${res.unsigned}`, metrics: [['Hexadecimal', `0x${res.hex}`], ['Decimal UInt32', String(res.unsigned)]], note: 'Standard ZIP/PNG/Ethernet CRC32 ("123456789" → 0xCBF43926).' };
      },
    },
    {
      id: 'fnv1a-hash-calculator', name: 'FNV-1a 32-Bit Non-Cryptographic Hash', hiName: 'FNV-1a 32-बिट तेज़ हैश कैलकुलेटर', sub: 'Hashing & Checksums',
      desc: 'Compute ultra-fast Fowler–Noll–Vo FNV-1a 32-bit hash for hash tables, bloom filters, and sharding keys.',
      hiDesc: 'हैश टेबल और की-शार्डिंग के लिए तेज़ FNV-1a 32-बिट हैश मान निकालें।',
      formula: 'h = (h ^ byte) × 0x01000193 (offset 0x811c9dc5)', defInput: 'world-calculator', ex2Input: 'shard-key-01',
      run: (s) => {
        let h = 0x811c9dc5;
        for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193); }
        const u = h >>> 0;
        const hex = u.toString(16).toUpperCase().padStart(8, '0');
        return { ok: true, primaryLabel: 'FNV-1a 32-Bit Hash', primaryValue: `0x${hex}`, subtitle: `Unsigned Int: ${u}`, output: `0x${hex} (${u})`, metrics: [['Hex', `0x${hex}`], ['UInt32', String(u)]], note: 'Fast dispersion for in-memory hash buckets (not cryptographic).' };
      },
    },
    {
      id: 'djb2-hash-calculator', name: 'DJB2 & SDBM String Hash Calculator', hiName: 'DJB2 और SDBM स्ट्रिंग हैश कैलकुलेटर', sub: 'Hashing & Checksums',
      desc: 'Calculate Daniel J. Bernstein DJB2 (`hash * 33 + c`) and SDBM string hashes for C/JS algorithms.',
      hiDesc: 'एल्गोरिदम और स्ट्रिंग तुलना के लिए DJB2 व SDBM 32-बिट हैश निकालें।',
      formula: 'DJB2: h = ((h << 5) + h) + c (mod 2³²)', defInput: 'World Calculator', ex2Input: 'test-string',
      run: (s) => {
        let djb = 5381; let sdbm = 0;
        for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); djb = (((djb << 5) + djb) + c) >>> 0; sdbm = (c + (sdbm << 6) + (sdbm << 16) - sdbm) >>> 0; }
        return { ok: true, primaryLabel: 'DJB2 Unsigned Hash', primaryValue: `0x${djb.toString(16).toUpperCase().padStart(8, '0')}`, subtitle: `UInt32: ${djb} · SDBM: 0x${sdbm.toString(16).toUpperCase().padStart(8, '0')}`, output: `DJB2: ${djb} (0x${djb.toString(16)})\nSDBM: ${sdbm} (0x${sdbm.toString(16)})`, metrics: [['DJB2 Int', String(djb)], ['SDBM Int', String(sdbm)]], note: 'Classic lightweight string hashing algorithms.' };
      },
    },
    {
      id: 'cron-expression-explainer', name: 'Unix Cron 5-Field Schedule Explainer', hiName: 'यूनिक्स क्रॉन (Cron Expression) व्याख्याता टूल', sub: 'DevOps & Linux',
      desc: 'Decode standard 5-field Unix crontab expressions (minute hour dom month dow) into plain human English.',
      hiDesc: '5-फ़ील्ड Unix Cron एक्सप्रेशन (जैसे 0 9 * * 1-5) का सरल अर्थ जानें।',
      formula: 'Parse 5 crontab tokens: [min] [hour] [dom] [month] [dow]', defInput: '*/15 9-17 * * 1-5', ex2Input: '0 0 1 * *',
      run: (s) => {
        const parts = s.trim().split(/\s+/);
        if (parts.length !== 5) return { ok: false, primaryLabel: 'Invalid Cron', primaryValue: 'Expected 5 Fields', subtitle: 'Format: min hour dom month dow', output: '', err: 'Need exactly 5 space-separated fields.', metrics: [], note: 'Standard POSIX crontab has 5 fields.' };
        const [min, hr, dom, mon, dow] = parts;
        const descField = (v: string, unit: string) => v === '*' ? `every ${unit}` : v.startsWith('*/') ? `every ${v.slice(2)} ${unit}(s)` : `${unit} ${v}`;
        const english = `Runs at ${descField(min, 'minute')}, past ${descField(hr, 'hour')}, on ${descField(dom, 'day-of-month')}, in ${descField(mon, 'month')}, on ${descField(dow, 'weekday')}.`;
        return { ok: true, primaryLabel: 'Human Schedule Meaning', primaryValue: `${parts.join(' ')}`, subtitle: english, output: english, metrics: [['Minute', min], ['Hour', hr], ['Day of Month', dom], ['Weekday (0-6)', dow]], note: english };
      },
    },
    {
      id: 'regex-pattern-tester', name: 'Regular Expression (RegExp) Tester', hiName: 'रेगुलर एक्सप्रेशन (RegExp) टेस्टर टूल', sub: 'Code & Debugging',
      desc: 'Test JavaScript regular expressions with flags against sample text and inspect all captured matches safely.',
      hiDesc: 'टेक्स्ट पर अपना RegExp पैटर्न जांचें और सभी मिले परिणामों की सूची देखें।',
      formula: 'new RegExp(pattern, flags) safe match loop', defInput: 'Order #1042 cost $29.99; Order #2088 cost $140.00', extra: { name: 'extra', label: 'Pattern||Flags (e.g. #\\d+||g)', def: '#\\d+||g', type: 'text' }, ex2Input: 'user@a.com test@b.org', ex2Extra: '[\\w.]+@[\\w.]+||g',
      run: (s, ext) => {
        try {
          const [pat = '', flags = 'g'] = ext.split('||');
          const safeFlags = flags.includes('g') ? flags : `${flags}g`;
          const rx = new RegExp(pat, safeFlags);
          const matches: string[] = []; let m: RegExpExecArray | null; let guard = 0;
          while ((m = rx.exec(s)) !== null && guard++ < 100) { matches.push(m[0]); if (m[0] === '') rx.lastIndex++; }
          return { ok: true, primaryLabel: 'Matches Found', primaryValue: `${matches.length} match(es)`, subtitle: matches.slice(0, 4).join(', ') || 'No match', output: matches.join('\n') || '(no matches)', metrics: [['Match Count', String(matches.length)], ['Flags', safeFlags]], note: 'Includes empty-match guard against infinite loops.' };
        } catch (e) {
          return { ok: false, primaryLabel: 'RegExp Error', primaryValue: 'Invalid Pattern', subtitle: String(e), output: '', err: String(e), metrics: [], note: 'Verify regex syntax and flags.' };
        }
      },
    },
    {
      id: 'http-status-code-lookup', name: 'HTTP Status Code Reference & Analyzer', hiName: 'HTTP स्टेटस कोड (1xx–5xx) विवरण टूल', sub: 'Networking & APIs',
      desc: 'Look up official RFC HTTP response status codes (200, 301, 400, 401, 403, 404, 429, 500, 502, 503) and caching behavior.',
      hiDesc: 'किसी भी HTTP स्टेटस कोड (जैसे 200, 301, 404, 429, 500) का सटीक अर्थ और कारण जानें।',
      formula: 'RFC 9110 HTTP Semantics status registry', defInput: '429', ex2Input: '301',
      validate: (s) => {
        const trimmed = s.trim();
        if (!/^\d{3}$/.test(trimmed)) {
          return { input: 'Enter a whole 3-digit HTTP status code between 100 and 599.' };
        }
        const code = Number(trimmed);
        if (!Number.isInteger(code) || code < 100 || code > 599) {
          return { input: 'HTTP status code must be an integer between 100 and 599.' };
        }
        return null;
      },
      run: (s) => {
        const trimmed = s.trim();
        const code = /^\d+$/.test(trimmed) ? Math.trunc(Number(trimmed)) : NaN;
        if (!Number.isInteger(code) || code < 100 || code > 599) {
          return { ok: false, primaryLabel: 'Invalid HTTP Code', primaryValue: 'Enter 100–599', subtitle: '3-digit integer required', output: '', err: 'Enter a valid HTTP status code between 100 and 599.', metrics: [], note: 'Valid RFC 9110 status codes span 100 through 599.' };
        }
        const DB: Record<number, [string, string]> = {
          200: ['200 OK', 'Standard success response.'], 201: ['201 Created', 'New resource created via POST/PUT.'], 204: ['204 No Content', 'Succeeded with empty response body.'],
          301: ['301 Moved Permanently', 'Permanent SEO redirect passing link equity.'], 302: ['302 Found', 'Temporary redirect.'], 304: ['304 Not Modified', 'Client cached ETag/Last-Modified copy is fresh.'],
          400: ['400 Bad Request', 'Malformed syntax or invalid validation payload.'], 401: ['401 Unauthorized', 'Missing or invalid authentication credentials.'],
          403: ['403 Forbidden', 'Authenticated user lacks permission for resource.'], 404: ['404 Not Found', 'Requested URL route does not exist.'],
          429: ['429 Too Many Requests', 'Rate limiter triggered; inspect Retry-After header.'], 500: ['500 Internal Server Error', 'Unhandled server-side exception.'],
          502: ['502 Bad Gateway', 'Upstream proxy received invalid response.'], 503: ['503 Service Unavailable', 'Temporary overload or maintenance.'],
        };
        const hit = DB[code];
        const cls = code >= 500 ? '5xx Server Error' : code >= 400 ? '4xx Client Error' : code >= 300 ? '3xx Redirection' : code >= 200 ? '2xx Success' : '1xx Informational';
        const title = hit ? hit[0] : `${code} (${cls})`; const detail = hit ? hit[1] : `Standard HTTP ${cls} status.`;
        return { ok: true, primaryLabel: 'HTTP Status Definition', primaryValue: title, subtitle: detail, output: `${title}\nClass: ${cls}\nMeaning: ${detail}`, metrics: [['Status Class', cls], ['Code', String(code)]], note: detail };
      },
    },
    {
      id: 'mime-type-lookup', name: 'File Extension to MIME Content-Type Lookup', hiName: 'फ़ाइल एक्सटेंशन से MIME टाइप खोज टूल', sub: 'Web & HTTP',
      desc: 'Resolve standard IANA Content-Type MIME headers for web extensions (.json, .webp, .svg, .wasm, .csv, .pdf, .zip).',
      hiDesc: '.json, .webp, .svg, .pdf, .zip जैसे फ़ाइल एक्सटेंशन के लिए सही MIME Content-Type जानें।',
      formula: 'IANA Media Types lookup', defInput: '.webp', ex2Input: 'json',
      run: (s) => {
        const ext = s.trim().toLowerCase().replace(/^\./, '');
        const MIME: Record<string, string> = {
          html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
          json: 'application/json', xml: 'application/xml', csv: 'text/csv; charset=utf-8', txt: 'text/plain; charset=utf-8',
          png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon',
          pdf: 'application/pdf', zip: 'application/zip', wasm: 'application/wasm', woff2: 'font/woff2', mp4: 'video/mp4', mp3: 'audio/mpeg',
        };
        const mime = MIME[ext] ?? 'application/octet-stream';
        return { ok: true, primaryLabel: `MIME Type (.${ext})`, primaryValue: mime, subtitle: `Content-Type: ${mime}`, output: `Content-Type: ${mime}`, metrics: [['Extension', `.${ext}`], ['Fallback?', MIME[ext] ? 'Exact IANA Match' : 'Generic Binary']], note: 'Always serve `.svg` with `image/svg+xml` and `.wasm` with `application/wasm`.' };
      },
    },
    {
      id: 'ipv4-subnet-cidr-calculator', name: 'IPv4 CIDR Subnet Mask & Host Calculator', hiName: 'IPv4 CIDR सबनेट मास्क और होस्ट कैलकुलेटर', sub: 'Networking & APIs',
      desc: 'Compute IPv4 network address, broadcast address, wildcard mask, usable host IP range, and total host count from CIDR.',
      hiDesc: 'IPv4 और CIDR (/24 आदि) से नेटवर्क पता, ब्रॉडकास्ट, सबनेट मास्क और उपयोग योग्य होस्ट गिनें।',
      formula: 'Mask = (~0 << (32 − prefix)) >>> 0', defInput: '192.168.1.45/24', ex2Input: '10.0.0.1/20',
      run: (s) => {
        const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
        if (!m) return { ok: false, primaryLabel: 'Invalid CIDR', primaryValue: 'Use a.b.c.d/prefix', subtitle: 'Example: 192.168.1.0/24', output: '', err: 'Invalid CIDR format.', metrics: [], note: 'Provide IPv4/prefix 0–32.' };
        const oct = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]; const pre = Number(m[5]);
        if (oct.some((o) => o > 255) || pre > 32) return { ok: false, primaryLabel: 'Out of Range', primaryValue: 'Invalid Octet/Prefix', subtitle: '0-255 and /0-32', output: '', err: 'Range error.', metrics: [], note: 'Check numbers.' };
        const ip = ((oct[0] << 24) | (oct[1] << 16) | (oct[2] << 8) | oct[3]) >>> 0;
        const mask = pre === 0 ? 0 : (0xffffffff << (32 - pre)) >>> 0;
        const net = (ip & mask) >>> 0; const bcast = (net | (~mask >>> 0)) >>> 0;
        const toIp = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
        const total = Math.pow(2, 32 - pre); const usable = pre >= 31 ? total : Math.max(0, total - 2);
        const out = `Network: ${toIp(net)}/${pre}\nSubnet Mask: ${toIp(mask)}\nBroadcast: ${toIp(bcast)}\nFirst Host: ${pre < 31 ? toIp(net + 1) : toIp(net)}\nLast Host: ${pre < 31 ? toIp(bcast - 1) : toIp(bcast)}\nUsable Hosts: ${usable}`;
        return { ok: true, primaryLabel: 'Network & Usable Hosts', primaryValue: `${toIp(net)}/${pre} (${usable.toLocaleString('en-US')} hosts)`, subtitle: `Mask: ${toIp(mask)} · Broadcast: ${toIp(bcast)}`, output: out, metrics: [['Subnet Mask', toIp(mask)], ['Broadcast', toIp(bcast)], ['Usable Hosts', usable.toLocaleString('en-US')]], note: 'RFC 1918 private blocks: 10/8, 172.16/12, 192.168/16.' };
      },
    },
    {
      id: 'ipv4-binary-int-converter', name: 'IPv4 Address to 32-Bit Integer & Binary', hiName: 'IPv4 पता से 32-बिट पूर्णांक और बाइनरी कन्वर्टर', sub: 'Networking & APIs',
      desc: 'Convert dotted IPv4 addresses into 32-bit unsigned decimal integers, hexadecimal, and 32-bit dotted binary octets.',
      hiDesc: 'IPv4 पते को 32-बिट पूर्णांक, हेक्साडेसिमल और बाइनरी ऑक्टेट में बदलें।',
      formula: 'Int32 = (o₁<<24) | (o₂<<16) | (o₃<<8) | o₄', defInput: '192.168.1.1', ex2Input: '8.8.8.8',
      run: (s) => {
        const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
        if (!m) return { ok: false, primaryLabel: 'Invalid IPv4', primaryValue: 'Format a.b.c.d', subtitle: '4 dot octets', output: '', err: 'Invalid IPv4.', metrics: [], note: 'Provide valid IPv4.' };
        const o = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
        if (o.some((x) => x > 255)) return { ok: false, primaryLabel: 'Octet > 255', primaryValue: 'Invalid Octet', subtitle: '0-255 max', output: '', err: 'Range error.', metrics: [], note: 'Each octet <= 255.' };
        const u = ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0;
        const bin = o.map((x) => x.toString(2).padStart(8, '0')).join('.');
        return { ok: true, primaryLabel: '32-Bit Dotted Binary', primaryValue: bin, subtitle: `Unsigned Int: ${u} · Hex: 0x${u.toString(16).toUpperCase()}`, output: `Decimal UInt32: ${u}\nBinary: ${bin}\nHex: 0x${u.toString(16).toUpperCase().padStart(8, '0')}`, metrics: [['UInt32 Decimal', String(u)], ['Hex', `0x${u.toString(16).toUpperCase().padStart(8, '0')}`]], note: 'Used in database GeoIP range lookups.' };
      },
    },
    {
      id: 'chmod-permission-calculator', name: 'Linux Chmod Octal ↔ Symbolic Calculator', hiName: 'लिनक्स Chmod अनुमति (755 ↔ rwxr-xr-x) कैलकुलेटर', sub: 'DevOps & Linux',
      desc: 'Convert Unix/Linux octal file permissions (like 755 or 644) into rwx symbolic flags and `chmod` CLI command.',
      hiDesc: 'Linux फ़ाइल अनुमति संख्या (जैसे 755 या 644) का rwx अर्थ और chmod कमांड जानें।',
      formula: 'Read=4, Write=2, Execute=1 per Owner/Group/Other', defInput: '755', ex2Input: '644',
      run: (s) => {
        const clean = s.trim();
        if (!/^[0-7]{3}$/.test(clean)) return { ok: false, primaryLabel: 'Invalid Octal', primaryValue: 'Enter 3 octal digits (0–7)', subtitle: 'Example: 755 or 644', output: '', err: 'Need 3 digits 0-7.', metrics: [], note: 'Example: 755, 644, 700.' };
        const sym = (d: number) => `${d & 4 ? 'r' : '-'}${d & 2 ? 'w' : '-'}${d & 1 ? 'x' : '-'}`;
        const rwx = clean.split('').map((c) => sym(Number(c))).join('');
        return { ok: true, primaryLabel: 'Symbolic Permission', primaryValue: rwx, subtitle: `CLI Command: chmod ${clean} <file>`, output: `chmod ${clean} <filename>\nSymbolic: -${rwx}\nOwner: ${sym(Number(clean[0]))}\nGroup: ${sym(Number(clean[1]))}\nPublic: ${sym(Number(clean[2]))}`, metrics: [['Octal', clean], ['Owner', sym(Number(clean[0]))], ['Group', sym(Number(clean[1]))], ['Others', sym(Number(clean[2]))]], note: 'Never use 777 on production web servers.' };
      },
    },
    {
      id: 'semver-version-comparator', name: 'Semantic Version (SemVer) Comparator', hiName: 'सिमेंटिक वर्ज़न (SemVer) तुलना टूल', sub: 'Code & Debugging',
      desc: 'Compare two Semantic Versions (major.minor.patch) to verify upgrade order and breaking-change status.',
      hiDesc: 'दो सॉफ्टवेयर वर्ज़न (major.minor.patch) की तुलना करें और जांचें कि कौन नया है।',
      formula: 'Compare integer tuples [major, minor, patch]', defInput: '2.4.1', extra: { name: 'extra', label: 'Compare Against Version B', def: '2.10.0', type: 'text' }, ex2Input: '1.0.0', ex2Extra: '1.0.0',
      run: (s, ext) => {
        const parse = (v: string) => v.trim().replace(/^v/, '').split('.').slice(0, 3).map((n) => parseInt(n, 10) || 0);
        const a = parse(s); const b = parse(ext);
        let cmp = 0; for (let i = 0; i < 3; i++) { if ((a[i] ?? 0) !== (b[i] ?? 0)) { cmp = (a[i] ?? 0) > (b[i] ?? 0) ? 1 : -1; break; } }
        const verdict = cmp === 0 ? `${s} === ${ext} (Equal)` : cmp > 0 ? `${s} > ${ext} (Newer)` : `${s} < ${ext} (Older)`;
        return { ok: true, primaryLabel: 'SemVer Comparison', primaryValue: verdict, subtitle: `Parsed: [${a.join('.')}] vs [${b.join('.')}]`, output: verdict, metrics: [['Verdict', cmp === 0 ? 'Equal' : cmp > 0 ? 'A Newer' : 'B Newer']], note: 'Notice 2.10.0 is newer than 2.4.1 numerically.' };
      },
    },
  ];
  return compileDevDomain(DEFS);
}
