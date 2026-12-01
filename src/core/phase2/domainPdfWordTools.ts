import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';

interface PdfWordSpec {
  id: string;
  name: string;
  hiName: string;
  preset: string;
  shortDescription: string;
  hiShort: string;
  defaultNote: string;
  keywords: string[];
}

const PDF_WORD_SPECS: PdfWordSpec[] = [
  {
    id: 'word-to-pdf-converter',
    name: 'Word DOCX to PDF Converter',
    hiName: 'Word (DOCX) से PDF कन्वर्टर',
    preset: 'word-to-pdf',
    shortDescription: 'Convert local Microsoft Word .docx documents into clean paginated A4 PDFs offline.',
    hiShort: 'स्थानीय .docx फ़ाइलों को बिना अपलोड किए स्वच्छ A4 PDF में बदलें।',
    defaultNote: 'Parse OOXML paragraphs & headings -> Paginated A4 PDF',
    keywords: ['word to pdf', 'docx to pdf offline', 'convert word to pdf free'],
  },
  {
    id: 'pdf-to-word-converter',
    name: 'PDF to Word DOCX Converter',
    hiName: 'PDF से Word (DOCX) कन्वर्टर',
    preset: 'pdf-to-word',
    shortDescription: 'Extract selectable PDF text page-by-page into a valid downloadable .docx Word document.',
    hiShort: 'PDF से टेक्स्ट निकालकर सीधे खोलने योग्य .docx Word फ़ाइल बनाएँ।',
    defaultNote: 'Extract selectable text via pdfjs-dist -> Real OOXML .docx',
    keywords: ['pdf to word', 'pdf to docx converter', 'extract pdf to word'],
  },
  {
    id: 'pdf-to-text-converter',
    name: 'PDF Text Extractor & Reader',
    hiName: 'PDF से टेक्स्ट एक्सट्रैक्टर व रीडर',
    preset: 'pdf-to-text',
    shortDescription: 'Extract, preview, copy, and export selectable plain text (.txt) from any local PDF.',
    hiShort: 'किसी भी PDF से पेज-दर-पेज टेक्स्ट निकालें, कॉपी करें या .txt डाउनलोड करें।',
    defaultNote: 'Page-by-page text extraction + .txt export',
    keywords: ['pdf to text', 'extract text from pdf', 'pdf reader online'],
  },
  {
    id: 'pdf-compressor-tool',
    name: 'PDF File Compressor & Optimizer',
    hiName: 'PDF फ़ाइल कंप्रेसर और ऑप्टिमाइज़र',
    preset: 'pdf-compress',
    shortDescription: 'Shrink local PDF file size using object-stream compaction or configurable JPEG DPI compression.',
    hiShort: 'ऑब्जेक्ट-स्ट्रीम कॉम्पैक्शन या JPEG गुणवत्ता नियंत्रण से PDF आकार घटाएँ।',
    defaultNote: 'Object-stream compact save + optional raster JPEG size reduction',
    keywords: ['compress pdf', 'reduce pdf size', 'pdf optimizer offline'],
  },
  {
    id: 'pdf-metadata-viewer',
    name: 'PDF Metadata & Spec Viewer',
    hiName: 'PDF मेटाडेटा और विवरण व्यूअर',
    preset: 'pdf-metadata-view',
    shortDescription: 'Inspect read-only PDF Title, Author, Producer, creation date, encryption state, and page sizes.',
    hiShort: 'PDF के शीर्षक, लेखक, निर्माता, दिनांक और पेज आकार की पूरी जानकारी देखें।',
    defaultNote: 'Non-destructive PDF header & info dictionary inspection',
    keywords: ['pdf metadata viewer', 'inspect pdf properties', 'pdf details checker'],
  },
  {
    id: 'pdf-page-counter',
    name: 'PDF Page Count & Size Inspector',
    hiName: 'PDF पेज काउंटर और आकार जांचकर्ता',
    preset: 'pdf-page-count',
    shortDescription: 'Count total PDF pages and audit A4, US Letter, Portrait, and Landscape dimensions per page.',
    hiShort: 'PDF के कुल पेज गिनें और प्रत्येक पेज का आकार (A4/Letter) जांचें।',
    defaultNote: 'Exact page count + per-page A4/Letter/Portrait/Landscape audit',
    keywords: ['pdf page counter', 'check pdf dimensions', 'count pdf pages'],
  },
  {
    id: 'pdf-image-extractor',
    name: 'PDF Page Image Exporter',
    hiName: 'PDF पेज इमेज एक्सपोर्टर',
    preset: 'pdf-extract-images',
    shortDescription: 'Render local PDF pages at crisp 1.5×/2× scale into downloadable PNG or JPEG images.',
    hiShort: 'PDF पेजों को उच्च-गुणवत्ता PNG या JPEG चित्रों के रूप में सेव करें।',
    defaultNote: 'Render high-DPI PNG/JPEG images from PDF pages',
    keywords: ['pdf image extractor', 'save pdf page as image', 'pdf to png'],
  },
  {
    id: 'docx-word-viewer',
    name: 'Word DOCX Reader & Text Viewer',
    hiName: 'Word (DOCX) रीडर और टेक्स्ट व्यूअर',
    preset: 'docx-viewer',
    shortDescription: 'Open local .docx Word files offline to read headings, paragraphs, word count, and export .txt.',
    hiShort: 'बिना Word इंस्टॉल किए ब्राउज़र में .docx फ़ाइल पढ़ें और शब्द गिनें।',
    defaultNote: 'Read .docx OOXML locally with word count & plain-text export',
    keywords: ['docx viewer online', 'open word file in browser', 'word document reader'],
  },
  {
    id: 'pdf-encryption-status-protector',
    name: 'PDF Privacy Sanitizer & Lock Check',
    hiName: 'PDF गोपनीयता सैनिटाइज़र और लॉक जांच',
    preset: 'pdf-lock-check',
    shortDescription: 'Verify PDF encryption lock status and scrub hidden tracking metadata before sharing.',
    hiShort: 'साझा करने से पहले PDF एन्क्रिप्शन स्थिति जांचें और छिपा मेटाडेटा हटाएँ।',
    defaultNote: 'Inspect PDF encryption flag & strip Author/Creator metadata cleanly',
    keywords: ['pdf encryption check', 'sanitize pdf privacy', 'pdf lock checker'],
  },
];

export function buildPdfWordTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, { name: string; shortDescription: string }>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  for (const spec of PDF_WORD_SPECS) {
    hiEntries[spec.id] = { name: spec.hiName, shortDescription: spec.hiShort };
    const t = buildTool({
      id: spec.id,
      name: spec.name,
      category: 'pdf-word-tools',
      subcategory: 'Word & PDF Converters',
      resultLayout: 'file-utilities',
      shortDescription: spec.shortDescription,
      fullDescription: `${spec.name} operates 100% inside browser memory using pdf-lib, pdfjs-dist, and native OOXML parsing. Zero document bytes leave your device.`,
      purpose: spec.shortDescription,
      whatIsItUsedFor: 'Private conversion and inspection of Word (.docx) and PDF documents without cloud uploads.',
      whyIsItUseful: 'Protects resumes, invoices, contracts, and study notes while delivering instant downloadable files.',
      whoShouldUseIt: 'Students, office teams, legal staff, HR professionals, and freelancers.',
      howItWorks: `Runs browser-local binary parsing (${spec.defaultNote}) with real before/after byte reporting.`,
      howToUseIt: 'Select your local .docx or .pdf file inside the Word & PDF Workbench below and click Run.',
      formula: `Browser Document Engine: ${spec.preset}`,
      calculationExplanation: spec.defaultNote,
      resultInterpretation: 'Upload a local file inside the interactive Word & PDF Studio panel below to process and download.',
      inputs: [
        { name: 'workflowNote', label: 'Conversion Profile', type: 'text', defaultValue: spec.defaultNote, required: true },
      ],
      outputDefinitions: [{ name: 'Document Processor Status', description: 'Local Word/PDF engine readiness.' }],
      validate: (inp) =>
        String(inp.workflowNote || '').trim()
          ? { valid: true, errors: {} }
          : { valid: false, errors: { workflowNote: 'Provide a conversion profile note.' } },
      calculate: (inp) => ({
        layoutCategory: 'file-utilities',
        primary: {
          label: spec.name,
          value: 'Browser Document Engine Ready',
          subtitle: String(inp.workflowNote || spec.defaultNote),
        },
        secondaryMetrics: [
          { label: 'Mode', value: spec.preset, highlight: true },
          { label: 'Privacy', value: '0 Bytes Uploaded' },
          { label: 'Max Recommended Size', value: '50 MiB' },
        ],
        formula: `OOXML / PDF Engine -> ${spec.preset}`,
        substitutedFormula: `mode=${spec.preset}`,
        steps: [{ step: 1, title: 'Initialize Word & PDF Workbench', expression: spec.preset, result: 'Ready for local file' }],
        intermediateValues: [{ label: 'Security', value: 'Runs locally in RAM' }],
        interpretation: 'Drop or pick a local file inside the Word & PDF Studio below.',
        roundingNote: 'Honest local file processing without fake cloud metrics.',
        assumptions: ['Standard unencrypted .docx or .pdf documents.'],
        limitations: [
          'Complex Word tables/floating diagrams simplify to clean readable paragraphs; legacy binary .doc requires saving as .docx first.',
        ],
        interactiveWidget: 'pdf-word-studio',
        interactivePreset: spec.preset,
      }),
      exampleInputs: [
        { title: 'Standard Desktop Conversion', inputs: { workflowNote: spec.defaultNote }, explanation: 'Prepares local browser engine for document conversion.' },
        { title: 'Mobile Document Check', inputs: { workflowNote: `${spec.defaultNote} (Mobile)` }, explanation: 'Runs identically in mobile browsers.' },
      ],
      benefits: ['Zero server upload', 'Real downloadable .pdf / .docx / .txt output', 'Cross-linked with existing PDF merge, split & rotate tools'],
      applications: ['Resume prep', 'Office document conversion', 'Document QA'],
      limitations: ['Browser pdf-lib v1.17.1 cannot create AES-256 password-encrypted PDFs (disclosed transparently).'],
      accuracyNotes: ['Exact byte counts shown before and after compression/conversion.'],
      commonMistakes: ['Uploading scanned image-only PDFs for text extraction (use OCR or PDF-to-Image export instead).'],
      faqs: [{ question: 'Are my Word or PDF files uploaded to a server?', answer: 'Never. Conversion runs completely inside your browser tab.' }],
      relatedTools: ['pdf-merger-organizer', 'pdf-page-splitter-extractor', 'text-to-pdf-generator'].filter((r) => r !== spec.id),
      keywords: spec.keywords,
    });
    t.toolKind = 'utility';
    tools.push(t);
  }

  return { tools, hiEntries };
}
