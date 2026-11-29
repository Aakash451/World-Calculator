import { LocalizedToolEntry, ResultLayoutCategory, ToolCategoryId, ToolDefinition, ToolInputField } from '../types';
import { buildTool } from './toolFactory';
import {
  compileSafeMarkdownToHtml,
  convertCsvToMarkdownAndSql,
  convertJsonToml,
  encodeCode128BSvg,
  encodeEan13Svg,
} from './expandedUtilityHelpers';

export function buildMissingMediaAndUtilityTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, LocalizedToolEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, LocalizedToolEntry> = {};

  const reg = (hiName: string, hiShort: string, def: Parameters<typeof buildTool>[0]) => {
    hiEntries[def.id] = { name: hiName, shortDescription: hiShort };
    const built = buildTool(def);
    built.toolKind = 'utility';
    tools.push(built);
  };

  const addStudioUtility = (cfg: {
    id: string;
    name: string;
    hiName: string;
    category: ToolCategoryId;
    subcategory: string;
    resultLayout: ResultLayoutCategory;
    shortDescription: string;
    hiShort: string;
    preset: string;
    profileNote: string;
    relatedTools: string[];
    keywords: string[];
  }) => {
    const inputs: ToolInputField[] = [
      {
        name: 'profileNote',
        label: 'Active Workbench Profile',
        type: 'text',
        defaultValue: cfg.profileNote,
        required: true,
        helpText: 'Workflow preset configuration paired with the interactive studio below.',
      },
      {
        name: 'localConfirmed',
        label: 'Authorized Local Media / File Confirmation',
        type: 'checkbox',
        defaultValue: true,
      },
    ];

    reg(cfg.hiName, cfg.hiShort, {
      id: cfg.id,
      name: cfg.name,
      category: cfg.category,
      subcategory: cfg.subcategory,
      resultLayout: cfg.resultLayout,
      shortDescription: cfg.shortDescription,
      fullDescription: `${cfg.name} runs privately inside your local web browser at ₹0 cost with zero uploads or accounts.`,
      purpose: cfg.shortDescription,
      whatIsItUsedFor: `${cfg.subcategory} workflows executed strictly in browser memory.`,
      whyIsItUseful: 'Avoids paid cloud tools, file size watermarks, and privacy exposure.',
      whoShouldUseIt: 'Creators, developers, students, teachers, and office professionals.',
      howItWorks: `Initializes ${cfg.preset} browser pipeline using Web Audio, Canvas 2D, pdf-lib, PKZIP, SVG, or QR engines.`,
      howToUseIt: 'Open the live studio panel below to load files or generate outputs locally.',
      formula: `Client Pipeline: expanded-utility-studio (${cfg.preset})`,
      calculationExplanation: `Browser-native local workflow (${cfg.profileNote}).`,
      resultInterpretation: 'Use the interactive preview and download buttons inside the card directly below.',
      inputs,
      outputDefinitions: [{ name: 'Workbench Status', description: 'Local browser engine state.' }],
      validate: (inp) => {
        const errors: Record<string, string> = {};
        if (!String(inp.profileNote || '').trim()) errors.profileNote = 'Enter a workflow profile name.';
        return { valid: Object.keys(errors).length === 0, errors };
      },
      calculate: (inp) => ({
        layoutCategory: cfg.resultLayout,
        primary: {
          label: 'Interactive Browser Workbench',
          value: Boolean(inp.localConfirmed) ? 'Ready Offline' : 'Confirmation Pending',
          subtitle: `${cfg.name} · ${String(inp.profileNote || cfg.profileNote).trim()}`,
        },
        secondaryMetrics: [
          { label: 'Execution Mode', value: '100% Browser Local', highlight: true },
          { label: 'Preset Key', value: cfg.preset },
          { label: 'Network Upload', value: '0 Bytes' },
        ],
        formula: `Pipeline: ${cfg.preset}`,
        substitutedFormula: `profile="${String(inp.profileNote || cfg.profileNote)}"`,
        steps: [{ step: 1, title: 'Mount Browser Studio', expression: cfg.preset, result: 'Ready' }],
        intermediateValues: [{ label: 'Cost', value: '₹0 Forever' }],
        interpretation: 'Adjust settings inside the interactive panel directly below and export your file.',
        roundingNote: 'Deterministic lossless PNG / PCM WAV / PDF / PKZIP / SVG outputs.',
        assumptions: ['Modern browser with HTML5 Canvas, Web Audio, or Blob downloads enabled.'],
        limitations: ['Large media above 40 MiB should be processed on desktop browsers with higher RAM.'],
        interactiveWidget: 'expanded-utility-studio',
        interactivePreset: cfg.preset,
      }),
      exampleInputs: [
        { title: 'Standard Desktop Session', inputs: { profileNote: cfg.profileNote, localConfirmed: true }, explanation: 'Initializes interactive controls.' },
        { title: 'Mobile Quick Export', inputs: { profileNote: `${cfg.profileNote} (Mobile)`, localConfirmed: true }, explanation: 'Touch-friendly studio layout.' },
      ],
      benefits: ['Zero server upload', 'Instant browser preview & export', '₹0 cost'],
      applications: [cfg.subcategory, 'Everyday creative & developer workflows'],
      limitations: ['Files processed strictly inside client tab memory.'],
      accuracyNotes: ['Deterministic binary & vector serializers.'],
      commonMistakes: ['Uploading DRM-encrypted or corrupt files.'],
      faqs: [{ question: `Are files uploaded to run ${cfg.name}?`, answer: 'No. Everything processes privately in your browser memory.' }],
      relatedTools: cfg.relatedTools,
      keywords: cfg.keywords,
    });
  };

  // 19. Audio Binaural Beat, White/Pink Noise & Metronome Generator
  addStudioUtility({
    id: 'audio-binaural-noise-metronome',
    name: 'Binaural Beat, White/Pink Noise & Metronome WAV Maker',
    hiName: 'बायनॉरल बीट, शोर (Noise) और मेट्रोनोम WAV जनरेटर',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Synthesize calibrated stereo binaural beat tones, white/pink focus noise, or BPM metronome click tracks as 44.1 kHz WAV files.',
    hiShort: 'ब्राउज़र में बायनॉरल बीट, व्हाइट/पिंक नॉइज़ और मेट्रोनोम क्लिक ट्रैक WAV ऑडियो बनाएँ।',
    preset: 'binaural-noise',
    profileNote: '44.1 kHz Stereo PCM WAV Synthesizer',
    relatedTools: ['audio-tone-sine-generator', 'audio-wav-trimmer'],
    keywords: ['binaural beats generator', 'pink noise wav', 'metronome click track', 'audio synth'],
  });

  // 20. Audio Reverse & Loop Studio
  addStudioUtility({
    id: 'audio-reverse-loop-studio',
    name: 'Audio Reverser & Multi-Loop WAV Studio',
    hiName: 'ऑडियो रिवर्स और लूप WAV स्टूडियो',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Reverse local audio tracks sample-by-sample and repeat seamless 1x–8x loops offline into downloadable PCM WAV.',
    hiShort: 'लोकल ऑडियो को उल्टा (Reverse) करें और 1x–8x लूप करके WAV फ़ाइल डाउनलोड करें।',
    preset: 'audio-reverse',
    profileNote: 'Sample-Accurate Audio Reverse & Loop',
    relatedTools: ['audio-wav-trimmer', 'audio-fade-in-out-editor'],
    keywords: ['reverse audio', 'audio looper', 'reverse sound wav'],
  });

  // 21. Audio Stereo Channel Splitter
  addStudioUtility({
    id: 'audio-channel-splitter',
    name: 'Audio Stereo Channel Splitter (Left / Right / Mid-Side)',
    hiName: 'स्टीरियो ऑडियो चैनल स्प्लिटर (Left/Right)',
    category: 'image-utilities',
    subcategory: 'Audio Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Extract isolated Left, Right, Mid (L+R), or Side (L−R) audio tracks from stereo recordings into clean mono WAV files.',
    hiShort: 'स्टीरियो ऑडियो से Left, Right या Mid-Side मोनो ट्रैक अलग करके WAV में बदलें।',
    preset: 'audio-channel-split',
    profileNote: 'Channel Isolation Mono WAV Export',
    relatedTools: ['audio-stereo-to-mono-converter', 'audio-silence-detector'],
    keywords: ['split stereo audio', 'extract left right channel', 'mid side audio'],
  });

  // 22. Circle & Squircle Avatar Cropper
  addStudioUtility({
    id: 'image-circle-avatar-cropper',
    name: 'Circle & Squircle Transparent Avatar Cropper',
    hiName: 'सर्कल और गोल अवतार (Avatar Cropper) PNG टूल',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Crop profile photos into crisp transparent circular or squircle PNG avatars at 256px, 512px, or 1024px offline.',
    hiShort: 'फ़ोटो को पारदर्शी गोल (Circle) या Squircle PNG प्रोफ़ाइल अवतार में क्रॉप करें।',
    preset: 'circle-avatar',
    profileNote: '512×512 Alpha PNG Circle Crop',
    relatedTools: ['image-crop-rotate-studio', 'image-chroma-bg-remover'],
    keywords: ['circle image crop', 'round avatar png', 'profile picture cropper'],
  });

  // 23. Privacy Pixelation / Mosaic Redactor
  addStudioUtility({
    id: 'image-privacy-pixelate-redactor',
    name: 'Image Privacy Pixelate & Mosaic Redactor',
    hiName: 'इमेज गोपनीयता पिक्सेलेट (Blur/Mosaic) एडिटर',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Pixelate sensitive faces, plates, addresses, or tokens on local screenshots using irreversible block mosaic redaction.',
    hiShort: 'स्क्रीनशॉट या फ़ोटो में संवेदनशील हिस्से पर पिक्सेल मोज़ेक लगाकर सुरक्षित PNG डाउनलोड करें।',
    preset: 'privacy-pixelate',
    profileNote: 'Irreversible Mosaic Pixel Redaction',
    relatedTools: ['image-exif-metadata-stripper', 'pii-text-privacy-redactor'],
    keywords: ['pixelate image', 'blur screenshot region', 'mosaic redactor'],
  });

  // 24. Image Grid Tile Splitter + ZIP
  addStudioUtility({
    id: 'image-grid-tile-splitter',
    name: 'Image Grid Tile Splitter & Carousel Slicer',
    hiName: 'इमेज ग्रिड स्प्लिटर (Instagram Grid / Carousel)',
    category: 'image-utilities',
    subcategory: 'Image Studio',
    resultLayout: 'image-utilities',
    shortDescription: 'Slice panoramic banners or posters into Rows × Columns PNG tiles and download individually or inside one .zip file.',
    hiShort: 'बड़ी तस्वीर को कई पंक्तियों व कॉलम की टाइल्स में काटकर अलग-अलग या ZIP में डाउनलोड करें।',
    preset: 'tile-splitter',
    profileNote: 'Grid Rows × Cols PNG + ZIP Pack',
    relatedTools: ['image-crop-rotate-studio', 'zip-archive-creator-inspector'],
    keywords: ['split image grid', 'instagram grid maker', 'carousel image slicer'],
  });

  // 25. CSS & SVG Animation Loader Builder
  addStudioUtility({
    id: 'css-svg-animation-builder',
    name: 'Interactive SVG & CSS Loader Animation Builder',
    hiName: 'CSS और SVG लोडर एनीमेशन बिल्डर',
    category: 'developer-utilities',
    subcategory: 'CSS & Vector UI',
    resultLayout: 'developer-utilities',
    shortDescription: 'Customize animated SVG spinners, beacons, and equalizer bars with custom color and speed and export lightweight standalone SVG.',
    hiShort: 'कस्टम रंग और गति के साथ हल्का एनीमेटेड SVG स्पिनर/लोडर बनाएं और कोड या फ़ाइल डाउनलोड करें।',
    preset: 'svg-anim',
    profileNote: 'Pure Vector SMIL Animated SVG',
    relatedTools: ['svg-path-markup-cleaner', 'svg-to-png-rasterizer'],
    keywords: ['svg animation generator', 'css spinner builder', 'animated loader svg'],
  });

  // 26. PDF Signature Draw & Stamper
  addStudioUtility({
    id: 'pdf-signature-draw-stamper',
    name: 'PDF Hand-Drawn Signature Pad & Document Signer',
    hiName: 'PDF हस्ताक्षर (Draw & Stamp Signature) टूल',
    category: 'file-utilities',
    subcategory: 'PDF Document Studio',
    resultLayout: 'file-utilities',
    shortDescription: 'Draw a smooth signature on mobile or mouse canvas and embed it directly into a local PDF document using pdf-lib.',
    hiShort: 'कैनवास पर हाथ से हस्ताक्षर बनाकर सीधे अपनी लोकल PDF फ़ाइल पर जोड़ें और डाउनलोड करें।',
    preset: 'pdf-sign',
    profileNote: 'Canvas Signature + pdf-lib Local Signer',
    relatedTools: ['pdf-merger-organizer', 'pdf-watermark-stamper'],
    keywords: ['sign pdf online free', 'pdf signature pad', 'draw signature pdf'],
  });

  // 27. ZIP Archive Creator & Inspector
  addStudioUtility({
    id: 'zip-archive-creator-inspector',
    name: 'PKZIP Archive Creator & Contents Inspector',
    hiName: 'ZIP फ़ाइल निर्माता एवं सामग्री निरीक्षक',
    category: 'file-utilities',
    subcategory: 'Archives & Compression',
    resultLayout: 'file-utilities',
    shortDescription: 'Bundle multiple local files into a downloadable .zip archive OR inspect filenames, sizes, and CRC32 headers inside any local .zip.',
    hiShort: 'कई फ़ाइलों को .zip में पैक करें या किसी मौजूदा .zip की सामग्री, आकार और CRC32 देखें।',
    preset: 'zip-tool',
    profileNote: 'Pure JS PKZIP Pack & Central Directory Reader',
    relatedTools: ['client-file-hash-inspector', 'pdf-merger-organizer'],
    keywords: ['create zip online', 'inspect zip contents', 'pkzip browser'],
  });

  // 28. Barcode Code 128 & EAN-13 Studio
  reg(
    'बारकोड जनरेटर (Code 128-B व EAN-13 SVG/PNG)',
    'Code 128 या EAN-13 उत्पाद बारकोड तुरंत चेक-डिजिट, वेक्टर SVG और PNG के साथ बनाएँ।',
    {
      id: 'barcode-code128-ean13-generator',
      name: 'Barcode Generator (Code 128-B & EAN-13 SVG/PNG)',
      category: 'developer-utilities',
      subcategory: 'Barcodes & Encoding',
      resultLayout: 'developer-utilities',
      shortDescription: 'Generate scannable Code 128-B alphanumeric and retail EAN-13 barcodes with automatic check digits and SVG/PNG download.',
      fullDescription: 'Encodes Code 128 Set B ASCII labels or 12/13-digit EAN-13 retail barcodes into standards-compliant vector SVG bar geometry and high-DPI PNG.',
      purpose: 'Generate print-ready retail, SKU, warehouse, and asset barcodes offline.',
      whatIsItUsedFor: 'Product packaging labels, inventory SKUs, library books, and shipping tags.',
      whyIsItUseful: 'Computes modulo-103 Code 128 and modulo-10 EAN-13 check digits automatically.',
      whoShouldUseIt: 'Store owners, warehouse operators, web developers, and publishers.',
      howItWorks: 'Maps characters/digits onto ISO/IEC 15417 (Code 128) or GS1 EAN-13 bar bitstreams.',
      howToUseIt: 'Pick symbology, enter barcode payload, verify checksum, or use the live SVG/PNG exporter below.',
      formula: 'Code128 Check = (StartB + Σ idx·val) mod 103',
      calculationExplanation: 'Produces exact bar module strings and crisp SVG vector paths.',
      resultInterpretation: 'Verify 12-digit EAN inputs include the auto-computed 13th check digit before print.',
      inputs: [
        {
          name: 'symbology',
          label: 'Symbology',
          type: 'select',
          defaultValue: 'code128',
          options: [
            { label: 'Code 128 Set B (Alphanumeric)', value: 'code128' },
            { label: 'EAN-13 (12 or 13 Digits)', value: 'ean13' },
          ],
          required: true,
        },
        { name: 'payload', label: 'Barcode Data', type: 'text', defaultValue: 'WORLD-2026', required: true },
      ],
      outputDefinitions: [{ name: 'Encoded Barcode', description: 'Validated barcode string and SVG source.' }],
      validate: (inp) => {
        const sym = String(inp.symbology || 'code128');
        const payload = String(inp.payload ?? '');
        const check = sym === 'ean13' ? encodeEan13Svg(payload) : encodeCode128BSvg(payload);
        return { valid: check.valid, errors: check.valid ? {} : { payload: check.error || 'Invalid barcode input.' } };
      },
      calculate: (inp) => {
        const sym = String(inp.symbology || 'code128');
        const payload = String(inp.payload ?? '');
        if (sym === 'ean13') {
          const enc = encodeEan13Svg(payload);
          return {
            layoutCategory: 'developer-utilities',
            primary: { label: 'EAN-13 Validated Code', value: enc.ean13 || payload, subtitle: `Check Digit: ${enc.checkDigit} · 95 Total Modules` },
            secondaryMetrics: [
              { label: 'Symbology', value: 'GS1 EAN-13' },
              { label: 'Module Bits', value: String(enc.bits?.length || 95) },
            ],
            developerPayload: { formattedOutput: enc.svg || '', isValid: true, stats: [{ label: 'Bits', value: '95' }] },
            formula: 'GS1 Modulo-10 Check Digit',
            substitutedFormula: `Payload = ${enc.ean13}`,
            steps: [{ step: 1, title: 'Compute Checksum & L/G/R Bars', expression: payload, result: enc.ean13 || '' }],
            intermediateValues: [{ label: 'Check Digit', value: String(enc.checkDigit) }],
            interpretation: 'Use the interactive barcode panel below to preview and download crisp PNG or SVG labels.',
            roundingNote: 'Exact integer SVG bar coordinates.',
            assumptions: ['GS1 12-digit body + 1 check digit.'],
            limitations: ['Always test print a sample label with a physical scanner before bulk printing.'],
            interactiveWidget: 'expanded-utility-studio',
            interactivePreset: 'barcode-gen',
          };
        }
        const enc = encodeCode128BSvg(payload);
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: 'Code 128-B Encoded', value: payload, subtitle: `Mod-103 Checksum Value: ${enc.checksum}` },
          secondaryMetrics: [
            { label: 'Symbology', value: 'ISO Code 128-B' },
            { label: 'Module Width', value: `${enc.bits?.length || 0} bits` },
          ],
          developerPayload: { formattedOutput: enc.svg || '', isValid: true, stats: [{ label: 'Checksum', value: String(enc.checksum) }] },
          formula: '(104 + Σ pos·val) mod 103',
          substitutedFormula: `Payload="${payload}"`,
          steps: [{ step: 1, title: 'Compute Mod-103 Check Digit', expression: `Encode "${payload}"`, result: `Checksum ${enc.checksum}` }],
          intermediateValues: [{ label: 'Start Character', value: 'Start Code B (104)' }],
          interpretation: 'Scannable across retail, warehouse, and asset scanners.',
          roundingNote: 'Integer module width.',
          assumptions: ['Printable ASCII 32–126 characters.'],
          limitations: ['Maintain quiet white margins on both sides when printing.'],
          interactiveWidget: 'expanded-utility-studio',
          interactivePreset: 'barcode-gen',
        };
      },
      exampleInputs: [
        { title: 'Warehouse SKU Label', inputs: { symbology: 'code128', payload: 'WORLD-2026' }, explanation: 'Encodes alphanumeric SKU cleanly in Code 128 Set B.' },
        { title: 'Retail EAN-13 Body', inputs: { symbology: 'ean13', payload: '400638133393' }, explanation: 'Computes check digit 1 -> 4006381333931.' },
      ],
      benefits: ['Lossless SVG & Hi-Res PNG export', 'Auto-computes EAN-13 & Mod-103 check digits'],
      applications: ['Inventory tags', 'Product packaging'],
      limitations: ['Does not encode non-ASCII Unicode characters.'],
      accuracyNotes: ['Standard ISO/IEC 15417 & GS1 lookup tables.'],
      commonMistakes: ['Cropping off left/right white quiet zones prevents scanner lock.'],
      faqs: [{ question: 'Can I enter 12 digits for EAN-13?', answer: 'Yes! The 13th check digit is calculated automatically.' }],
      relatedTools: ['qr-code-generator', 'wifi-vcard-ics-qr-generator'],
      keywords: ['barcode generator', 'code 128', 'ean 13 svg'],
    }
  );

  // 29. Structured Wi-Fi / vCard / Calendar Event QR Studio
  addStudioUtility({
    id: 'wifi-vcard-ics-qr-generator',
    name: 'Wi-Fi, vCard Contact & Calendar Event (.ics) QR Generator',
    hiName: 'वाई-फ़ाई, vCard संपर्क और कैलेंडर (.ics) QR जनरेटर',
    category: 'developer-utilities',
    subcategory: 'Barcodes & Encoding',
    resultLayout: 'developer-utilities',
    shortDescription: 'Build standards-compliant Wi-Fi auto-join QR codes, vCard 3.0 business cards (.vcf), and calendar invite (.ics) QR codes offline.',
    hiShort: 'Wi-Fi पासवर्ड QR, संपर्क कार्ड (.vcf) और कैलेंडर इवेंट (.ics) QR कोड ब्राउज़र में बनाएँ।',
    preset: 'structured-qr',
    profileNote: 'WIFI / VCARD 3.0 / VEVENT QR Encoder',
    relatedTools: ['qr-code-generator', 'barcode-code128-ean13-generator'],
    keywords: ['wifi qr code', 'vcard qr generator', 'ics calendar qr'],
  });

  // 30. Markdown to Safe HTML Compiler
  reg(
    'मार्कडाउन से HTML कन्वर्टर एवं एक्सपोर्टर',
    'Markdown नोट्स को सुरक्षित साफ़ HTML में बदलें और .html फ़ाइल कॉपी या डाउनलोड करें।',
    {
      id: 'markdown-to-html-exporter',
      name: 'Markdown to Clean HTML Converter & Exporter',
      category: 'text-utilities',
      subcategory: 'Markdown & Publishing',
      resultLayout: 'developer-utilities',
      shortDescription: 'Convert Markdown headings, bold/italic text, lists, code blocks, and safe HTTPS links into escaped clean HTML and downloadable .html.',
      fullDescription: 'Parses Markdown syntax safely with strict HTML character escaping and http/https link validation so generated markup is safe for blogs, docs, and static pages.',
      purpose: 'Convert Markdown documentation cleanly into portable HTML.',
      whatIsItUsedFor: 'Static site posts, email newsletters, documentation pages, and README exports.',
      whyIsItUseful: 'Escapes raw HTML tags to prevent XSS injections and includes a complete standalone HTML5 wrapper download.',
      whoShouldUseIt: 'Technical writers, developers, bloggers, and students.',
      howItWorks: 'Escapes raw HTML entities first, then compiles headings, unordered lists, fenced code blocks, bold, italic, and HTTP/HTTPS links.',
      howToUseIt: 'Paste Markdown below and click Calculate to view, copy, or download the HTML file.',
      formula: 'Markdown AST -> Escaped Semantic HTML5',
      calculationExplanation: 'Deterministic single-pass block + inline parser.',
      resultInterpretation: 'Copy the snippet directly or click Download Clean HTML File for a full styled webpage.',
      inputs: [
        {
          name: 'markdown',
          label: 'Markdown Source',
          type: 'textarea',
          defaultValue: '# World Calculator Docs\n\nWrite **clean** notes with `inline code` and [links](https://example.org).\n\n- Fast browser execution\n- Zero server tracking',
          required: true,
        },
      ],
      outputDefinitions: [{ name: 'HTML Output', description: 'Clean semantic HTML markup.' }],
      validate: (inp) => {
        const txt = String(inp.markdown ?? '').trim();
        return { valid: txt.length > 0, errors: txt ? {} : { markdown: 'Enter Markdown content to convert.' } };
      },
      calculate: (inp) => {
        const res = compileSafeMarkdownToHtml(String(inp.markdown ?? ''));
        return {
          layoutCategory: 'developer-utilities',
          primary: { label: 'HTML Compiled Successfully', value: `${res.headingCount} headings · ${res.html.length} chars`, subtitle: 'Raw HTML tags safely escaped against XSS' },
          secondaryMetrics: [
            { label: 'HTML Fragment Size', value: `${res.html.length} chars` },
            { label: 'Standalone Doc Size', value: `${res.fullDocumentHtml.length} chars` },
          ],
          developerPayload: { formattedOutput: res.fullDocumentHtml, isValid: true, stats: [{ label: 'Headings', value: String(res.headingCount) }] },
          formula: 'Safe Entity Escape -> Semantic HTML Tags',
          substitutedFormula: `Compiled ${res.headingCount} heading blocks`,
          steps: [{ step: 1, title: 'Escape & Compile Blocks', expression: 'Convert headings, lists & code', result: `${res.html.length} chars` }],
          intermediateValues: [{ label: 'Sanitization', value: 'HTTP/HTTPS link filter active' }],
          interpretation: 'Copy formatted output above or export full styled HTML document below.',
          roundingNote: 'UTF-8 text output.',
          assumptions: ['Common subset Markdown syntax.'],
          limitations: ['Raw embedded HTML tags are intentionally escaped for security.'],
          interactiveWidget: 'expanded-utility-studio',
          interactivePreset: 'export-html',
        };
      },
      exampleInputs: [
        { title: 'Article Snippet', inputs: { markdown: '# Release Notes\n\n- Fixed **contrast**\n- Added `tools`' }, explanation: 'Produces clean <h1> and <ul> markup.' },
        { title: 'Code Tutorial', inputs: { markdown: '## Quick Start\n\n```js\nconsole.log("hi");\n```' }, explanation: 'Wraps code cleanly inside <pre><code>.' },
      ],
      benefits: ['Zero XSS script risk', 'Downloadable standalone HTML5 file'],
      applications: ['Static blog drafting', 'Docs conversion'],
      limitations: ['Does not render complex GFM pipe tables (use CSV->Markdown tool for tables).'],
      accuracyNotes: ['Deterministic line compiler.'],
      commonMistakes: ['Leaving blank lines out around fenced code blocks.'],
      faqs: [{ question: 'Why are <script> tags escaped?', answer: 'Escaping untrusted HTML guarantees downloaded and copied snippets stay safe from script injection.' }],
      relatedTools: ['document-outline-heading-auditor', 'word-counter'],
      keywords: ['markdown to html', 'md exporter', 'safe html converter'],
    }
  );

  // 31. CSV to Markdown Table & SQL INSERT Generator
  reg(
    'CSV से Markdown टेबल व SQL INSERT जनरेटर',
    'CSV डेटा को साफ़ Markdown तालिका और SQL INSERT INTO स्टेटमेंट में तुरंत बदलें।',
    {
      id: 'csv-to-markdown-sql-generator',
      name: 'CSV to Markdown Table & SQL INSERT Generator',
      category: 'developer-utilities',
      subcategory: 'Data Formats',
      resultLayout: 'developer-utilities',
      shortDescription: 'Convert RFC-4180 CSV rows into formatted Markdown pipe tables and single-quote-escaped SQL INSERT statements locally.',
      fullDescription: 'Parses comma-delimited CSV data (respecting quoted strings) and simultaneously builds a Markdown table and multi-row SQL INSERT statement for PostgreSQL, SQLite, or MySQL.',
      purpose: 'Turn spreadsheets or CSV exports into docs tables and SQL seed scripts quickly.',
      whatIsItUsedFor: 'Database seeding, GitHub PR Markdown tables, and documentation snippets.',
      whyIsItUseful: 'Safely escapes single quotes in SQL string values and detects numeric columns automatically.',
      whoShouldUseIt: 'Backend engineers, data analysts, and technical writers.',
      howItWorks: 'Parses quoted CSV cells and outputs both | Markdown | syntax and escaped SQL INSERT VALUES.',
      howToUseIt: 'Paste CSV with header row, enter target SQL table name, and choose preferred output format.',
      formula: 'RFC-4180 CSV -> Markdown Pipe / SQL INSERT',
      calculationExplanation: 'Wraps non-numeric strings in single quotes with doubled-quote escaping.',
      resultInterpretation: 'Verify target SQL dialect identifier quotes before executing against production databases.',
      inputs: [
        { name: 'csvText', label: 'CSV Input (Header + Rows)', type: 'textarea', defaultValue: 'id,name,score\n1,Alice,95.5\n2,Bob,88', required: true },
        { name: 'tableName', label: 'SQL Table Name', type: 'text', defaultValue: 'students', required: true },
        {
          name: 'mode',
          label: 'Primary Output Display',
          type: 'select',
          defaultValue: 'sql',
          options: [
            { label: 'SQL INSERT Statements', value: 'sql' },
            { label: 'GitHub Markdown Table', value: 'markdown' },
          ],
          required: true,
        },
      ],
      outputDefinitions: [{ name: 'Generated Output', description: 'SQL INSERT script or Markdown table.' }],
      validate: (inp) => {
        const res = convertCsvToMarkdownAndSql(String(inp.csvText ?? ''), String(inp.tableName || 'records'));
        return { valid: res.valid, errors: res.valid ? {} : { csvText: res.error || 'Invalid CSV input.' } };
      },
      calculate: (inp) => {
        const mode = String(inp.mode || 'sql');
        const res = convertCsvToMarkdownAndSql(String(inp.csvText ?? ''), String(inp.tableName || 'records'));
        const primaryOut = mode === 'markdown' ? res.markdown : res.sql;
        const altOut = mode === 'markdown' ? res.sql : res.markdown;
        return {
          layoutCategory: 'developer-utilities',
          primary: {
            label: mode === 'markdown' ? 'Markdown Table Generated' : 'SQL INSERT Script Generated',
            value: `${res.rowCount} rows × ${res.colCount} cols`,
            subtitle: 'RFC-4180 CSV parsed locally',
          },
          secondaryMetrics: [
            { label: 'Data Rows', value: String(res.rowCount), highlight: true },
            { label: 'Columns', value: String(res.colCount) },
          ],
          developerPayload: {
            formattedOutput: `${primaryOut}\n\n${mode === 'markdown' ? '-- SQL Seed:\n' : '<!-- Markdown Preview:\n'}${altOut}${mode === 'markdown' ? '' : '\n-->'}`,
            isValid: true,
            stats: [{ label: 'Rows', value: String(res.rowCount) }],
          },
          formula: 'CSV Parser -> Markdown | SQL',
          substitutedFormula: `Table="${String(inp.tableName || 'records')}", rows=${res.rowCount}`,
          steps: [{ step: 1, title: 'Parse Header & Quoted Rows', expression: `${res.colCount} columns detected`, result: `${res.rowCount} rows emitted` }],
          intermediateValues: [{ label: 'SQL Table Identifier', value: String(inp.tableName || 'records') }],
          interpretation: 'Review both primary output and alternate representation inside the code box above.',
          roundingNote: 'Exact cell strings preserved.',
          assumptions: ['First CSV row contains column names.'],
          limitations: ['Empty cells map to SQL NULL.'],
          interactiveWidget: 'expanded-utility-studio',
          interactivePreset: 'export-sql-md',
        };
      },
      exampleInputs: [
        { title: 'Seed Students SQL', inputs: { csvText: 'id,name,score\n1,Alice,95.5\n2,Bob,88', tableName: 'students', mode: 'sql' }, explanation: 'Generates multi-row SQL INSERT INTO "students".' },
        { title: 'PR Benchmark Table', inputs: { csvText: 'tool,latency_ms\nVite,18\nNext,42', tableName: 'metrics', mode: 'markdown' }, explanation: 'Produces clean GitHub-ready pipe table.' },
      ],
      benefits: ['Safe single-quote SQL escaping', 'Handles quoted commas properly'],
      applications: ['SQLite / Postgres seed scripts', 'Markdown documentation tables'],
      limitations: ['Uses comma delimiter.'],
      accuracyNotes: ['RFC-4180 compliant cell tokenizer.'],
      commonMistakes: ['Forgetting to quote strings containing internal commas in CSV.'],
      faqs: [{ question: 'How are numbers handled in SQL INSERT?', answer: 'Numeric cells stay unquoted while text values are single-quoted.' }],
      relatedTools: ['csv-to-json-converter', 'json-formatter'],
      keywords: ['csv to sql', 'csv to markdown table', 'sql insert generator'],
    }
  );

  // 32. JSON <-> TOML Config Converter
  reg(
    'JSON व TOML कॉन्फ़िग कन्वर्टर',
    'JSON और TOML (pyproject.toml / Cargo.toml) कॉन्फ़िगरेशन फ़ाइलों को आपस में बदलें।',
    {
      id: 'json-toml-config-converter',
      name: 'JSON ↔ TOML Config Converter',
      category: 'developer-utilities',
      subcategory: 'Data Formats',
      resultLayout: 'developer-utilities',
      shortDescription: 'Convert between formatted JSON objects and TOML configuration files ([section], arrays, numbers, strings, booleans).',
      fullDescription: 'Bidirectionally converts config snippets between JSON and TOML used by Rust Cargo.toml, Python pyproject.toml, and Hugo sites strictly in browser memory.',
      purpose: 'Translate configuration manifests cleanly between JSON and TOML.',
      whatIsItUsedFor: 'Cargo.toml, pyproject.toml, Wrangler configs, and CI config editing.',
      whyIsItUseful: 'Eliminates manual bracket and quoting syntax errors.',
      whoShouldUseIt: 'Rust/Python/JS developers and DevOps engineers.',
      howItWorks: 'Parses JSON AST or TOML [section]/key=value lines directly in TypeScript.',
      howToUseIt: 'Pick conversion direction, paste JSON or TOML input, and click Calculate.',
      formula: 'JSON Object ↔ TOML Key-Sections',
      calculationExplanation: 'Preserves booleans, integers, floats, strings, and scalar arrays cleanly.',
      resultInterpretation: 'Copy output or download config file directly.',
      inputs: [
        {
          name: 'direction',
          label: 'Conversion Direction',
          type: 'select',
          defaultValue: 'toml-to-json',
          options: [
            { label: 'TOML → JSON', value: 'toml-to-json' },
            { label: 'JSON → TOML', value: 'json-to-toml' },
          ],
          required: true,
        },
        {
          name: 'payload',
          label: 'JSON or TOML Content',
          type: 'textarea',
          defaultValue: 'title = "World Calculator"\nport = 3000\n\n[features]\nofficial = true\ntags = ["math", "finance"]',
          required: true,
        },
      ],
      outputDefinitions: [{ name: 'Converted Config', description: 'Formatted JSON or TOML string.' }],
      validate: (inp) => {
        const dir = (String(inp.direction || 'toml-to-json') as 'json-to-toml' | 'toml-to-json');
        const res = convertJsonToml(String(inp.payload ?? ''), dir);
        return { valid: res.valid, errors: res.valid ? {} : { payload: res.error || 'Conversion error.' } };
      },
      calculate: (inp) => {
        const dir = (String(inp.direction || 'toml-to-json') as 'json-to-toml' | 'toml-to-json');
        const res = convertJsonToml(String(inp.payload ?? ''), dir);
        return {
          layoutCategory: 'developer-utilities',
          primary: {
            label: dir === 'toml-to-json' ? 'Converted TOML → JSON' : 'Converted JSON → TOML',
            value: `${res.keyCount} key(s) converted`,
            subtitle: `${res.output.length} output characters`,
          },
          secondaryMetrics: [{ label: 'Keys Parsed', value: String(res.keyCount), highlight: true }],
          developerPayload: { formattedOutput: res.output, isValid: true, stats: [{ label: 'Keys', value: String(res.keyCount) }] },
          formula: 'AST Serialization',
          substitutedFormula: `Direction=${dir}, keys=${res.keyCount}`,
          steps: [{ step: 1, title: 'Parse & Emit Target Format', expression: dir, result: `${res.keyCount} keys` }],
          intermediateValues: [{ label: 'Target Format', value: dir === 'toml-to-json' ? 'JSON' : 'TOML' }],
          interpretation: 'Review converted configuration block above.',
          roundingNote: 'Preserves numeric & boolean primitives.',
          assumptions: ['Standard single-level [table] sections and scalar arrays.'],
          limitations: ['Deeply nested inline TOML arrays-of-tables [[a.b]] should be edited manually.'],
        };
      },
      exampleInputs: [
        { title: 'TOML to JSON', inputs: { direction: 'toml-to-json', payload: 'port = 3000\n[db]\nwal = true' }, explanation: 'Outputs formatted JSON object.' },
        { title: 'JSON to TOML', inputs: { direction: 'json-to-toml', payload: '{"name":"app","build":{"minify":true}}' }, explanation: 'Emits top-level keys plus [build] table.' },
      ],
      benefits: ['Bidirectional TOML & JSON', 'Detects invalid JSON or malformed key lines'],
      applications: ['Cargo / pyproject / Wrangler config editing'],
      limitations: ['Designed for flat and 1-level [section] config manifests.'],
      accuracyNotes: ['Explicit boolean & numeric type preservation.'],
      commonMistakes: ['Attempting to convert a root JSON array into TOML (TOML root must be a table/object).'],
      faqs: [{ question: 'Why must JSON root be an object for TOML?', answer: 'Every TOML document represents a top-level hash table of named key-value pairs.' }],
      relatedTools: ['json-to-yaml-converter', 'json-formatter'],
      keywords: ['json to toml', 'toml to json', 'config converter'],
    }
  );

  return { tools, hiEntries };
}
