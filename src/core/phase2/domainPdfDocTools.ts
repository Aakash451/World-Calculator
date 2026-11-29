import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';
import { parsePageRanges } from './mediaAndDocHelpers';

export function buildPdfDocTools(): { tools: ToolDefinition[]; hiEntries: Record<string, { name: string; shortDescription: string }> } {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  const addPdfTool = (cfg: {
    id: string;
    name: string;
    hiName: string;
    shortDescription: string;
    hiShort: string;
    preset: string;
    defaultNote: string;
    keywords: string[];
  }) => {
    hiEntries[cfg.id] = { name: cfg.hiName, shortDescription: cfg.hiShort };
    const t = buildTool({
      id: cfg.id,
      name: cfg.name,
      category: 'file-utilities',
      subcategory: 'PDF & Document Studio',
      resultLayout: 'file-utilities',
      shortDescription: cfg.shortDescription,
      fullDescription: `${cfg.name} runs entirely in your browser using pdf-lib at ₹0 cost. Your PDF documents stay strictly on your device.`,
      purpose: cfg.shortDescription,
      whatIsItUsedFor: 'Private client-side PDF assembly, page editing, cleanup, and conversion without uploading sensitive documents.',
      whyIsItUseful: 'Safe for bank statements, resumes, IDs, contracts, and notes since zero bytes touch any external server.',
      whoShouldUseIt: 'Students, professionals, legal teams, accountants, and teachers.',
      howItWorks: `Executes binary PDF transformations via pdf-lib ("${cfg.preset}") directly inside browser memory.`,
      howToUseIt: 'Review your page selection or profile below, then pick local file(s) inside the PDF Workbench to build and download.',
      formula: `pdf-lib Engine: ${cfg.preset}`,
      calculationExplanation: `Local binary PDF assembly (${cfg.defaultNote}).`,
      resultInterpretation: 'Click Process & Build Downloadable PDF inside the workbench below to save your new PDF file.',
      inputs: [
        { name: 'workflowNote', label: 'Document Profile', type: 'text', defaultValue: cfg.defaultNote, required: true },
      ],
      outputDefinitions: [{ name: 'PDF Workbench Status', description: 'Local pdf-lib processor readiness.' }],
      validate: (inp) =>
        String(inp.workflowNote || '').trim()
          ? { valid: true, errors: {} }
          : { valid: false, errors: { workflowNote: 'Enter a brief document note.' } },
      calculate: (inp) => ({
        layoutCategory: 'file-utilities',
        primary: {
          label: 'PDF Studio Ready',
          value: 'Local pdf-lib Active',
          subtitle: `${cfg.name} · ${String(inp.workflowNote || cfg.defaultNote)}`,
        },
        secondaryMetrics: [
          { label: 'Engine', value: 'pdf-lib (Client Browser)' },
          { label: 'Operation', value: cfg.preset },
          { label: 'Server Upload', value: '0 Bytes' },
        ],
        formula: `PDFDocument -> ${cfg.preset}`,
        substitutedFormula: `mode=${cfg.preset}, maxCap=50MiB`,
        steps: [{ step: 1, title: 'Initialize Local pdf-lib Workbench', expression: cfg.preset, result: 'Ready for local PDF file(s)' }],
        intermediateValues: [{ label: 'Security', value: 'Zero server persistence' }],
        interpretation: 'Select local files in the Real Browser PDF Workbench card below and click Process.',
        roundingNote: 'Standard PDF 1.7 output.',
        assumptions: ['Unencrypted standard PDF documents or PNG/JPEG images.'],
        limitations: ['Password-locked PDFs require unlocking before browser editing.'],
        interactiveWidget: 'pdf-studio',
        interactivePreset: cfg.preset,
      }),
      exampleInputs: [
        { title: 'Standard Document Workflow', inputs: { workflowNote: cfg.defaultNote }, explanation: 'Prepares local pdf-lib studio with 0-byte upload privacy.' },
        { title: 'Mobile Quick Edit Workflow', inputs: { workflowNote: `${cfg.defaultNote} (Mobile)` }, explanation: 'Works cleanly on Android mobile browsers.' },
      ],
      benefits: ['Zero server file upload', 'No daily task limits or watermarks', 'Works offline once loaded'],
      applications: ['Document prep', 'Resumes & applications', 'Academic notes'],
      limitations: ['Files above 50 MiB total are blocked to protect browser memory.'],
      accuracyNotes: ['Preserves crisp vector text and embedded fonts across copied PDF pages.'],
      commonMistakes: ['Attempting to merge DRM/password-encrypted bank PDFs without unlocking first.'],
      faqs: [{ question: 'Are my PDFs sent to a server?', answer: 'No. pdf-lib modifies the PDF binary entirely in your browser tab.' }],
      relatedTools: ['client-file-hash-inspector', 'download-time-bandwidth-calculator'],
      keywords: cfg.keywords,
    });
    t.toolKind = 'utility';
    tools.push(t);
  };

  addPdfTool({
    id: 'pdf-merger-organizer',
    name: 'PDF File Merger & Combiner',
    hiName: 'PDF फ़ाइल मर्जर और कंबाइनर',
    shortDescription: 'Merge two or more local PDF files into one combined document with zero uploads.',
    hiShort: 'बिना अपलोड किए दो या अधिक PDF फ़ाइलों को एक दस्तावेज़ में जोड़ें।',
    preset: 'merge',
    defaultNote: 'Combine Multi-PDF Sequence',
    keywords: ['merge pdf', 'combine pdf offline', 'pdf merger free'],
  });
  addPdfTool({
    id: 'pdf-page-splitter-extractor',
    name: 'PDF Page Range Splitter & Extractor',
    hiName: 'PDF पेज स्प्लिटर और एक्सट्रैक्टर',
    shortDescription: 'Extract exact page ranges (e.g., 1-3, 5) from any local PDF into a new file.',
    hiShort: 'किसी भी PDF से चुनिंदा पेज रेंज (जैसे 1-3, 5) अलग फ़ाइल में निकालें।',
    preset: 'split',
    defaultNote: 'Extract Range (e.g., 1-3, 5)',
    keywords: ['split pdf', 'extract pdf pages', 'pdf page splitter'],
  });
  addPdfTool({
    id: 'pdf-page-rotator',
    name: 'PDF Page Rotator (90 / 180 / 270 deg)',
    hiName: 'PDF पेज रोटेटर (90 / 180 / 270 डिग्री)',
    shortDescription: 'Permanently rotate upside-down or sideways scanned PDF pages by 90, 180, or 270 deg.',
    hiShort: 'उलटे या तिरछे स्कैन किए गए PDF पेजों को स्थायी रूप से घुमाएँ।',
    preset: 'rotate',
    defaultNote: '90 / 180 / 270 Degree Page Rotation',
    keywords: ['rotate pdf', 'fix upside down pdf', 'pdf rotator'],
  });
  addPdfTool({
    id: 'pdf-page-remover-reorder',
    name: 'PDF Page Deleter & Reorder Workbench',
    hiName: 'PDF पेज डिलीटर और रीऑर्डर टूल',
    shortDescription: 'Drop unwanted cover/blank pages or reorder PDF pages in custom index sequences.',
    hiShort: 'अवांछित PDF पेज हटाएँ या अपनी पसंद के क्रम में व्यवस्थित करें।',
    preset: 'reorder',
    defaultNote: 'Keep & Reorder Page Sequence',
    keywords: ['delete pdf pages', 'reorder pdf', 'remove blank pdf page'],
  });
  addPdfTool({
    id: 'pdf-metadata-editor',
    name: 'PDF Title, Author & Metadata Cleaner',
    hiName: 'PDF शीर्षक और मेटाडेटा क्लीनर',
    shortDescription: 'Update Title/Author fields or scrub hidden creator metadata before sharing PDFs.',
    hiShort: 'साझा करने से पहले PDF के लेखक और निर्माता मेटाडेटा को साफ़ या संपादित करें।',
    preset: 'metadata',
    defaultNote: 'Scrub / Edit PDF Title & Author',
    keywords: ['pdf metadata editor', 'remove pdf author', 'clean pdf metadata'],
  });
  addPdfTool({
    id: 'pdf-watermark-stamper',
    name: 'PDF Diagonal Text Watermark Stamper',
    hiName: 'PDF डायगोनल वॉटरमार्क स्टाम्पर',
    shortDescription: 'Stamp diagonal DRAFT, CONFIDENTIAL, or custom watermark text across PDF pages.',
    hiShort: 'सभी PDF पेजों पर DRAFT या कस्टम वॉटरमार्क टेक्स्ट लगाएँ।',
    preset: 'watermark',
    defaultNote: 'Diagonal Stamp Across All Pages',
    keywords: ['pdf watermark', 'stamp draft on pdf', 'watermark pdf offline'],
  });
  addPdfTool({
    id: 'pdf-page-numbering-tool',
    name: 'PDF Footer Page Number Stamper',
    hiName: 'PDF फ़ुटर पेज नंबर स्टाम्पर',
    shortDescription: 'Stamp clean centered "Page X of Y" footers onto existing multi-page PDF documents.',
    hiShort: 'मौजूदा PDF पेजों के नीचे "Page X of Y" फ़ुटर नंबर जोड़ें।',
    preset: 'page-numbers',
    defaultNote: 'Centered Footer Page X of Y',
    keywords: ['add page numbers to pdf', 'pdf footer numberer'],
  });
  addPdfTool({
    id: 'text-to-pdf-generator',
    name: 'Plain Text & Notes to Clean PDF Maker',
    hiName: 'टेक्स्ट और नोट्स से स्वच्छ PDF निर्माता',
    shortDescription: 'Convert plain text or structured notes into paginated A4 PDF files offline.',
    hiShort: 'सादा टेक्स्ट या नोट्स को ऑफ़लाइन A4 PDF दस्तावेज़ में बदलें।',
    preset: 'text-to-pdf',
    defaultNote: 'Plain Text -> Paginated A4 PDF',
    keywords: ['text to pdf', 'notes to pdf', 'offline pdf generator'],
  });
  addPdfTool({
    id: 'images-to-pdf-compiler',
    name: 'PNG / JPEG Images to Multi-Page PDF Compiler',
    hiName: 'PNG / JPEG चित्रों से मल्टी-पेज PDF कंपाइलर',
    shortDescription: 'Bundle multiple PNG and JPEG photos or scans into one clean multi-page PDF.',
    hiShort: 'कई PNG या JPEG फ़ोटो/स्कैन को एक मल्टी-पेज PDF में जोड़ें।',
    preset: 'images-to-pdf',
    defaultNote: 'Images -> Multi-Page PDF',
    keywords: ['images to pdf', 'jpg to pdf offline', 'png to pdf'],
  });

  // PDF Page Range Validator + Document Structure Accessibility Auditor (10th tool in Batch 2)
  hiEntries['document-outline-heading-auditor'] = {
    name: 'दस्तावेज़ संरचना और हेडिंग ऑडिटर',
    shortDescription: 'Markdown या HTML दस्तावेज़ में H1-H6 क्रम, छूटे हुए Alt टेक्स्ट और पठनीयता जाँचें।',
  };
  const docAuditor = buildTool({
    id: 'document-outline-heading-auditor',
    name: 'Document Structure & Accessibility Heading Auditor',
    category: 'text-utilities',
    subcategory: 'Document QA',
    resultLayout: 'text-utilities',
    shortDescription: 'Audit Markdown/HTML heading hierarchy, skipped heading levels, and image alt coverage.',
    fullDescription: 'Inspects Markdown (# H1..H6) or HTML headings (<h1>..<h6>) and image tags to catch skipped hierarchy levels, missing H1, or empty alt descriptions.',
    purpose: 'Ensure WCAG-friendly document structure before publishing articles or exporting PDFs.',
    whatIsItUsedFor: 'Validating blog posts, technical docs, reports, and accessible PDF source outlines.',
    whyIsItUseful: 'Screen readers and search engines rely on logical H1 -> H2 -> H3 progression.',
    whoShouldUseIt: 'Writers, SEO editors, accessibility testers, and educators.',
    howItWorks: 'Extracts headings sequentially, checks delta jumps > 1 level, and scans image alt attributes.',
    howToUseIt: 'Paste Markdown or HTML document text and click Calculate to view outline warnings and structure.',
    formula: 'Check(h_i <= h_{i-1} + 1) & ImageAltCoverage',
    calculationExplanation: 'Audits sequential heading level transitions and non-empty alt attributes.',
    resultInterpretation: 'Aim for exactly one H1, zero skipped levels (like H1 -> H3), and 100% image alt text.',
    inputs: [
      {
        name: 'docText',
        label: 'Markdown or HTML Document',
        type: 'textarea',
        defaultValue: '# Annual Report 2026\n## Executive Summary\n### Key Highlights\n![Revenue Chart](chart.png)\n## Financial Appendix\n![](missing-alt.png)',
        required: true,
      },
      {
        name: 'targetPdfPages',
        label: 'Optional Page Range Check (e.g., 1-3, 5)',
        type: 'text',
        defaultValue: '1-4',
      },
    ],
    outputDefinitions: [{ name: 'Structure Score', description: 'Hierarchy warnings and outline summary.' }],
    validate: (inp) =>
      String(inp.docText || '').trim().length >= 5
        ? { valid: true, errors: {} }
        : { valid: false, errors: { docText: 'Paste at least 5 characters of Markdown or HTML.' } },
    calculate: (inp) => {
      const text = String(inp.docText || '');
      const headings: { level: number; title: string }[] = [];
      for (const line of text.split('\n')) {
        const md = line.match(/^\s*(#{1,6})\s+(.+)$/);
        if (md) headings.push({ level: md[1].length, title: md[2].trim() });
      }
      const htmlMatches = text.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi);
      for (const m of htmlMatches) {
        headings.push({ level: Number(m[1]), title: m[2].replace(/<[^>]+>/g, '').trim() });
      }
      const skipped: string[] = [];
      for (let i = 1; i < headings.length; i++) {
        if (headings[i].level > headings[i - 1].level + 1) {
          skipped.push(`H${headings[i - 1].level} -> H${headings[i].level} ("${headings[i].title}")`);
        }
      }
      const h1Count = headings.filter((h) => h.level === 1).length;
      const mdImgs = Array.from(text.matchAll(/!\[(.*?)\]\([^)]+\)/g));
      const missingAlt = mdImgs.filter((m) => !m[1].trim()).length;
      const pageCheck = parsePageRanges(String(inp.targetPdfPages || '1'), Math.max(10, headings.length + 5));

      const issueCount = (h1Count !== 1 ? 1 : 0) + skipped.length + missingAlt;
      return {
        layoutCategory: 'text-utilities',
        primary: {
          label: 'Accessibility & Outline Audit',
          value: issueCount === 0 ? 'Clean Structure (0 Issues)' : `${issueCount} Structural Issue(s)`,
          subtitle: `${headings.length} heading(s) · ${h1Count} H1 · ${missingAlt} image(s) missing alt`,
        },
        secondaryMetrics: [
          { label: 'Total Headings', value: String(headings.length) },
          { label: 'H1 Count', value: String(h1Count) },
          { label: 'Skipped Jumps', value: String(skipped.length) },
          { label: 'Missing Image Alts', value: String(missingAlt) },
          { label: 'Page Selection Valid', value: pageCheck.error ? pageCheck.error : `${pageCheck.pages.length} pages` },
        ],
        formula: 'WCAG 1.3.1 Heading Hierarchy Audit',
        substitutedFormula: `h1=${h1Count}, skips=${skipped.length}, missingAlt=${missingAlt}`,
        steps: [{ step: 1, title: 'Inspect Heading Levels', expression: headings.map((h) => `H${h.level}`).join(' -> ') || 'None', result: `${issueCount} issue(s)` }],
        intermediateValues: [{ label: 'Skipped Detail', value: skipped.join('; ') || 'None' }],
        interpretation: issueCount === 0 ? 'Document outline follows clean hierarchical order.' : `Resolve: ${skipped.join('; ') || 'Ensure 1 H1 and fill all image alt texts.'}`,
        roundingNote: 'Deterministic static document check.',
        assumptions: ['Inspects Markdown (#) and HTML (<h1-6>) tags.'],
        limitations: ['Does not check visual CSS contrast or live DOM ARIA roles.'],
        textPayload: {
          primaryText: headings.map((h) => `${'  '.repeat(h.level - 1)}H${h.level}: ${h.title}`).join('\n'),
          variants: [
            {
              label: 'Document Outline Tree',
              value: headings.map((h) => `${'  '.repeat(h.level - 1)}H${h.level}: ${h.title}`).join('\n') || 'No headings detected.',
            },
          ],
        },
      };
    },
    exampleInputs: [
      { title: 'Clean Outline Check', inputs: { docText: '# Guide\n## Setup\n![Diagram](img.png)', targetPdfPages: '1-2' }, explanation: 'Reports 0 issues for valid H1 -> H2 progression with alt text.' },
      { title: 'Skipped H1->H3 & Empty Alt', inputs: { docText: '# Title\n### Skipped\n![](img.png)', targetPdfPages: '1' }, explanation: 'Flags heading jump and empty alt attribute.' },
    ],
    benefits: ['Improves screen reader navigation', 'Catches missing image alt text early'],
    applications: ['Technical writing', 'PDF preflight checks'],
    limitations: ['Static text inspection only.'],
    accuracyNotes: ['Deterministic AST-free regex outline inspection.'],
    commonMistakes: ['Using H3 purely for font size instead of semantic subheadings.'],
    faqs: [{ question: 'Why should documents have one H1?', answer: 'A single H1 defines the clear primary document topic for assistive tools and SEO.' }],
    relatedTools: ['text-to-pdf-generator', 'word-counter'],
    keywords: ['document heading checker', 'markdown accessibility audit', 'alt text checker'],
  });
  docAuditor.toolKind = 'utility';
  tools.push(docAuditor);

  return { tools, hiEntries };
}
