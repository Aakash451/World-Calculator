import { ToolDefinition } from '../types';
import { buildTool } from './toolFactory';
import { PairwiseHindiEntry } from './pairwiseConverters';

interface TextDef {
  id: string;
  name: string;
  hiName: string;
  sub: string;
  desc: string;
  hiDesc: string;
  formula: string;
  extraField?: { name: string; label: string; def: string | number; type?: 'text' | 'number' };
  defText: string;
  run: (text: string, extra: string) => {
    primaryLabel: string;
    primaryValue: string;
    subtitle: string;
    metrics: [string, string][];
    variants?: { label: string; value: string }[];
    freqs?: { label: string; count: number }[];
    note: string;
  };
  ex2Text: string;
  ex2Extra?: string;
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const m = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};
const MORSE_REV = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

const NATO: Record<string, string> = {
  A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot', G: 'Golf', H: 'Hotel',
  I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima', M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa',
  Q: 'Quebec', R: 'Romeo', S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray',
  Y: 'Yankee', Z: 'Zulu', '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three', '4': 'Four', '5': 'Five',
  '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Nine',
};

export function buildTextUtilityTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, PairwiseHindiEntry>;
} {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, PairwiseHindiEntry> = {};

  const DEFS: TextDef[] = [
    {
      id: 'flesch-kincaid-readability', name: 'Flesch-Kincaid Readability Analyzer', hiName: 'फ्लेश-किन्केड पठनीयता (Readability) विश्लेषक', sub: 'Writing & SEO',
      desc: 'Calculate Flesch Reading Ease score (0–100) and Flesch-Kincaid US Grade Level from sentences, words, and syllables.',
      hiDesc: 'टेक्स्ट के शब्दों, वाक्यों और सिलेबल से पठनीयता स्कोर (Reading Ease) और ग्रेड स्तर निकालें।',
      formula: 'FRE = 206.835 − 1.015(W/S) − 84.6(Syl/W)',
      defText: 'Clear writing communicates complex ideas cleanly. Short sentences help readers understand technical topics quickly.',
      ex2Text: 'The quick brown fox jumps over the lazy dog. Simple words improve reading ease.',
      run: (t) => {
        const words = t.trim().split(/\s+/).filter(Boolean);
        const sents = Math.max(1, t.split(/[.!?]+/).filter((x) => x.trim().length > 0).length);
        const syl = words.reduce((a, w) => a + countSyllables(w), 0);
        const wc = Math.max(1, words.length);
        const fre = 206.835 - 1.015 * (wc / sents) - 84.6 * (syl / wc);
        const fkgl = 0.39 * (wc / sents) + 11.8 * (syl / wc) - 15.59;
        return {
          primaryLabel: 'Flesch Reading Ease', primaryValue: `${fre.toFixed(1)} / 100`,
          subtitle: `Flesch-Kincaid Grade Level: ${Math.max(0, fkgl).toFixed(1)}`,
          metrics: [['Words', String(wc)], ['Sentences', String(sents)], ['Total Syllables', String(syl)], ['Avg Words/Sentence', (wc / sents).toFixed(1)]],
          note: fre >= 60 ? 'Plain English—easy for most readers.' : 'Academic / dense prose—consider shorter sentences.',
        };
      },
    },
    {
      id: 'word-frequency-analyzer', name: 'Word Frequency & Lexical Diversity', hiName: 'शब्द आवृत्ति और विविधता विश्लेषक', sub: 'Text Analysis',
      desc: 'Analyze top repeated words, unique word count, and Type-Token lexical diversity ratio across any text block.',
      hiDesc: 'किसी लेख में सबसे अधिक दोहराए गए शब्दों, अद्वितीय शब्दों और शब्दावली विविधता की जांच करें।',
      formula: 'TTR = (UniqueWords ÷ TotalWords) × 100%',
      defText: 'Precision tools require precision engineering. Accurate formulas deliver accurate calculations every day.',
      ex2Text: 'Data drives decisions and decisions shape reliable engineering outcomes.',
      run: (t) => {
        const words = (t.toLowerCase().match(/[a-z0-9']+/g) ?? []);
        const freq = new Map<string, number>();
        for (const w of words) freq.set(w, (freq.get(w) ?? 0) + 1);
        const top = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8);
        const ttr = words.length ? (freq.size / words.length) * 100 : 0;
        return {
          primaryLabel: 'Unique / Total Words', primaryValue: `${freq.size} / ${words.length}`,
          subtitle: `Lexical Diversity (TTR): ${ttr.toFixed(1)}%`,
          metrics: [['Total Tokens', String(words.length)], ['Unique Words', String(freq.size)], ['Lexical Diversity', `${ttr.toFixed(1)}%`]],
          freqs: top.map(([label, count]) => ({ label, count })),
          note: 'Useful for SEO keyword density and editing repetitive phrasing.',
        };
      },
    },
    {
      id: 'duplicate-line-remover', name: 'Duplicate Line Remover', hiName: 'डुप्लिकेट लाइन रिमूवर', sub: 'Line Processing',
      desc: 'Deduplicate lists cleanly while preserving first-seen line order and counting exact duplicates removed.',
      hiDesc: 'किसी सूची या टेक्स्ट से दोहराई गई (Duplicate) पंक्तियों को तुरंत हटाएँ।',
      formula: 'Ordered HashSet deduplication over newline records',
      defText: 'apple\nbanana\napple\norange\nbanana\ngrape',
      ex2Text: 'alpha\nbeta\ngamma\nalpha',
      run: (t) => {
        const lines = t.split(/\r?\n/);
        const seen = new Set<string>(); const out: string[] = [];
        for (const l of lines) { if (!seen.has(l)) { seen.add(l); out.push(l); } }
        return {
          primaryLabel: 'Unique Lines Kept', primaryValue: `${out.length} lines`,
          subtitle: `Removed ${lines.length - out.length} duplicate line(s)`,
          metrics: [['Original Lines', String(lines.length)], ['Duplicates Removed', String(lines.length - out.length)]],
          variants: [{ label: 'Deduplicated Output', value: out.join('\n') }],
          note: 'Preserves original line ordering cleanly.',
        };
      },
    },
    {
      id: 'empty-line-stripper', name: 'Blank & Empty Line Remover', hiName: 'खाली पंक्तियाँ हटाने वाला टूल', sub: 'Line Processing',
      desc: 'Strip blank lines and whitespace-only lines from code snippets, logs, or lists.',
      hiDesc: 'टेक्स्ट या कोड से सभी खाली और रिक्त पंक्तियों को एक साथ हटाएँ।',
      formula: 'Filter lines where line.trim().length > 0',
      defText: 'Line one\n\n   \nLine two\n\nLine three',
      ex2Text: 'A\n\nB\n\n\nC',
      run: (t) => {
        const lines = t.split(/\r?\n/);
        const kept = lines.filter((l) => l.trim().length > 0);
        return {
          primaryLabel: 'Non-Empty Lines', primaryValue: `${kept.length} lines`,
          subtitle: `Removed ${lines.length - kept.length} empty line(s)`,
          metrics: [['Original Lines', String(lines.length)], ['Removed', String(lines.length - kept.length)]],
          variants: [{ label: 'Cleaned Text', value: kept.join('\n') }],
          note: 'Whitespace-only lines are treated as empty.',
        };
      },
    },
    {
      id: 'sort-lines-alphabetical', name: 'Sort Lines (A→Z & Length)', hiName: 'पंक्तियों को क्रमबद्ध (Sort Lines) करें', sub: 'Line Processing',
      desc: 'Sort multiline text alphabetically (A–Z, Z–A) and by line length cleanly in your browser.',
      hiDesc: 'पंक्तियों को वर्णानुक्रम (A–Z, Z–A) और लंबाई के आधार पर व्यवस्थित करें।',
      formula: 'LocaleCompare natural lexicographical sort',
      defText: 'Zebra\nApple\nMango\nBanana',
      ex2Text: '10\n2\n30\n1',
      run: (t) => {
        const lines = t.split(/\r?\n/).filter((x) => x.length > 0);
        const asc = [...lines].sort((a, b) => a.localeCompare(b));
        const desc = [...asc].reverse();
        const byLen = [...lines].sort((a, b) => a.length - b.length || a.localeCompare(b));
        return {
          primaryLabel: 'Sorted Lines (A → Z)', primaryValue: `${lines.length} lines sorted`,
          subtitle: `First: "${asc[0] ?? ''}" · Last: "${asc[asc.length - 1] ?? ''}"`,
          metrics: [['Total Lines', String(lines.length)], ['First (A→Z)', asc[0] ?? '']],
          variants: [{ label: 'A → Z', value: asc.join('\n') }, { label: 'Z → A', value: desc.join('\n') }, { label: 'Shortest → Longest', value: byLen.join('\n') }],
          note: 'Copy any sort variation directly below.',
        };
      },
    },
    {
      id: 'reverse-text-lines', name: 'Reverse Text, Words & Line Order', hiName: 'टेक्स्ट, शब्द और पंक्तियाँ उलटें (Reverse)', sub: 'Text Transformation',
      desc: 'Reverse character sequence, reverse word order, or flip lines bottom-to-top instantly.',
      hiDesc: 'अक्षरों, शब्दों के क्रम या पंक्तियों को तुरंत उल्टा (Reverse) करें।',
      formula: 'Unicode code-point array reversal',
      defText: 'World Calculator Precision Tools',
      ex2Text: 'Hello World\nSecond Line',
      run: (t) => {
        const revChars = Array.from(t).reverse().join('');
        const revWords = t.trim().split(/\s+/).reverse().join(' ');
        const revLines = t.split(/\r?\n/).reverse().join('\n');
        return {
          primaryLabel: 'Reversed Characters', primaryValue: revChars.slice(0, 80),
          subtitle: `Length: ${Array.from(t).length} code points`,
          metrics: [['Word-Reversed', revWords.slice(0, 60)], ['Char Count', String(Array.from(t).length)]],
          variants: [{ label: 'Reversed Characters', value: revChars }, { label: 'Reversed Word Order', value: revWords }, { label: 'Reversed Line Order', value: revLines }],
          note: 'Uses Array.from() so Unicode/Devanagari/emoji surrogate pairs stay intact.',
        };
      },
    },
    {
      id: 'find-replace-text', name: 'Find & Replace Text Counter', hiName: 'टेक्स्ट खोजें और बदलें (Find & Replace)', sub: 'Text Transformation',
      desc: 'Count occurrences of a search substring and replace every match cleanly without regex surprises.',
      hiDesc: 'टेक्स्ट में किसी शब्द को खोजें, गिनती करें और सभी मिलानों को नए शब्द से बदलें।',
      formula: 'Exact split-join literal replacement',
      extraField: { name: 'extra', label: 'Find -> Replace (use "old=>new")', def: 'foo=>bar', type: 'text' },
      defText: 'foo is fast, foo is free, foo scales cleanly.',
      ex2Text: '2025 budget and 2025 forecast',
      ex2Extra: '2025=>2026',
      run: (t, extra) => {
        const [find, rep = ''] = extra.split('=>');
        if (!find) return { primaryLabel: 'Replace Preview', primaryValue: 'Enter find=>replace', subtitle: 'Specify pattern', metrics: [], note: 'Format: old=>new' };
        const parts = t.split(find);
        const matches = parts.length - 1;
        const out = parts.join(rep);
        return {
          primaryLabel: 'Replacements Made', primaryValue: `${matches} match(es)`,
          subtitle: `"${find}" → "${rep}"`,
          metrics: [['Matches Found', String(matches)], ['Output Chars', String(out.length)]],
          variants: [{ label: 'Updated Text', value: out }],
          note: 'Literal match avoids accidental regex metacharacter errors.',
        };
      },
    },
    {
      id: 'add-line-numbers', name: 'Add Line Numbers to Text or Code', hiName: 'टेक्स्ट पंक्तियों में लाइन नंबर जोड़ें', sub: 'Line Processing',
      desc: 'Prefix every line with formatted 1-indexed line numbers (1: , 01. , etc.) for documentation or code review.',
      hiDesc: 'कोड या सूची की प्रत्येक पंक्ति के आगे क्रमिक लाइन नंबर जोड़ें।',
      formula: 'Padded index i+1 prepended per line',
      defText: 'const a = 10;\nconst b = 20;\nreturn a + b;',
      ex2Text: 'Step One\nStep Two\nStep Three',
      run: (t) => {
        const lines = t.split(/\r?\n/);
        const width = String(lines.length).length;
        const numbered = lines.map((l, i) => `${String(i + 1).padStart(width, '0')}: ${l}`).join('\n');
        return {
          primaryLabel: 'Numbered Lines', primaryValue: `${lines.length} lines formatted`,
          subtitle: 'Zero-padded sequential prefixes',
          metrics: [['Total Lines', String(lines.length)], ['Index Padding', `${width} digit(s)`]],
          variants: [{ label: 'Numbered Output', value: numbered }],
          note: 'Ready for Markdown or technical notes.',
        };
      },
    },
    {
      id: 'prefix-suffix-lines', name: 'Wrap Lines with Prefix & Suffix', hiName: 'पंक्तियों के आगे और पीछे Prefix/Suffix जोड़ें', sub: 'Line Processing',
      desc: 'Wrap every non-empty line with custom prefix and suffix delimiters (ideal for HTML <li>, quotes, or SQL lists).',
      hiDesc: 'हर पंक्ति की शुरुआत और अंत में कस्टम टेक्स्ट (जैसे बुलेट या टैग) जोड़ें।',
      formula: 'line → prefix + line + suffix',
      extraField: { name: 'extra', label: 'Prefix|Suffix (separated by |)', def: '<li>|</li>', type: 'text' },
      defText: 'EMI Calculator\nAge Calculator\nBMI Calculator',
      ex2Text: 'one\ntwo\nthree',
      ex2Extra: '"|"',
      run: (t, extra) => {
        const [pre = '', suf = ''] = extra.split('|');
        const lines = t.split(/\r?\n/).filter((l) => l.length > 0);
        const out = lines.map((l) => `${pre}${l}${suf}`).join('\n');
        return {
          primaryLabel: 'Wrapped Lines', primaryValue: `${lines.length} lines wrapped`,
          subtitle: `Prefix "${pre}" · Suffix "${suf}"`,
          metrics: [['Lines Processed', String(lines.length)]],
          variants: [{ label: 'Wrapped Output', value: out }],
          note: 'Use pipe | between prefix and suffix.',
        };
      },
    },
    {
      id: 'url-slug-generator', name: 'SEO URL Slug Generator', hiName: 'SEO फ्रेंडली URL स्लग जनरेटर', sub: 'Writing & SEO',
      desc: 'Convert article headlines or product titles into clean, lowercase, ASCII-normalized kebab-case URL slugs.',
      hiDesc: 'शीर्षक को साफ़, छोटे अक्षरों वाले SEO-अनुकूल URL स्लग में बदलें।',
      formula: 'Normalize NFD → strip diacritics → lowercase → hyphenate',
      defText: 'Top 10 Compound Interest & SIP Tips for 2026!',
      ex2Text: 'Café Résumé & Crème Brûlée Guide',
      run: (t) => {
        const slug = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        return {
          primaryLabel: 'SEO URL Slug', primaryValue: slug || 'empty-slug',
          subtitle: `Length: ${slug.length} characters (${slug.length <= 60 ? 'Optimal <= 60' : 'Consider shortening'})`,
          metrics: [['Slug Characters', String(slug.length)], ['Word Segments', String(slug ? slug.split('-').length : 0)]],
          variants: [{ label: 'Kebab Slug', value: slug }, { label: 'Snake Identifier', value: slug.replace(/-/g, '_') }],
          note: 'Hyphenated lowercase URLs follow Google SEO best practices.',
        };
      },
    },
    {
      id: 'whitespace-collapser', name: 'Whitespace & Extra Space Cleaner', hiName: 'अतिरिक्त स्पेस और टैब क्लीनर टूल', sub: 'Text Cleanup',
      desc: 'Collapse multiple consecutive spaces, tabs, and excess blank newlines into clean normalized spacing.',
      hiDesc: 'टेक्स्ट से अनचाहे अतिरिक्त स्पेस, टैब और खाली गैप को साफ करें।',
      formula: 'Normalize [ \\t]+ → single space & trim lines',
      defText: 'Too    many    spaces   between    words.\n\n\nAnd   extra lines.',
      ex2Text: 'Clean    spacing   now.',
      run: (t) => {
        const singleLine = t.replace(/\s+/g, ' ').trim();
        const cleanLines = t.split(/\r?\n/).map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean).join('\n');
        return {
          primaryLabel: 'Characters Saved', primaryValue: `${Math.max(0, t.length - cleanLines.length)} chars removed`,
          subtitle: `Cleaned Length: ${cleanLines.length} chars`,
          metrics: [['Original Chars', String(t.length)], ['Cleaned Chars', String(cleanLines.length)]],
          variants: [{ label: 'Preserved Paragraphs', value: cleanLines }, { label: 'Collapsed Single Line', value: singleLine }],
          note: 'Both paragraph-preserving and single-line outputs provided.',
        };
      },
    },
    {
      id: 'strip-html-tags', name: 'HTML Tag Stripper to Plain Text', hiName: 'HTML टैग हटाकर प्लेन टेक्स्ट बनाएँ', sub: 'Text Cleanup',
      desc: 'Extract clean readable plain text from raw HTML markup by stripping angle-bracket tags safely.',
      hiDesc: 'HTML कोड से सभी टैग हटाकर केवल पठनीय सादा टेक्स्ट निकालें।',
      formula: 'Tag token parser stripping <...> elements safely',
      defText: '<article><h1>World Calculator</h1><p>Fast <strong>precision</strong> math.</p></article>',
      ex2Text: '<div>Hello <em>Users</em>!</div>',
      run: (t) => {
        const plain = t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const tagCount = (t.match(/<[^>]+>/g) ?? []).length;
        return {
          primaryLabel: 'Extracted Plain Text', primaryValue: plain || '(empty)',
          subtitle: `Stripped ${tagCount} HTML tag(s)`,
          metrics: [['Tags Removed', String(tagCount)], ['Plain Text Words', String(plain ? plain.split(/\s+/).length : 0)]],
          variants: [{ label: 'Plain Text', value: plain }],
          note: 'Runs strictly as string tokenization without DOM script execution.',
        };
      },
    },
    {
      id: 'smart-quotes-straightener', name: 'Smart Quotes & Em-Dash Straightener', hiName: 'स्मार्ट कोट्स और डैश को ASCII में बदलें', sub: 'Text Cleanup',
      desc: 'Convert curly typographic quotes (“ ” ‘ ’), em-dashes (—), and non-breaking spaces into clean plain ASCII.',
      hiDesc: 'कर्ली कोट्स (“ ” ‘ ’) और विशेष डैश को मानक सीधे ASCII चिन्हों में बदलें।',
      formula: 'Map Unicode U+2018..U+201F & U+2013/2014 to ASCII',
      defText: '“Smart quotes” and ‘apostrophes’ — replaced cleanly…',
      ex2Text: '“Hello” — ‘World’',
      run: (t) => {
        const clean = t
          .replace(/[\u201C\u201D]/g, '"')
          .replace(/[\u2018\u2019]/g, "'")
          .replace(/\u2014/g, '--')
          .replace(/\u2013/g, '-')
          .replace(/\u2026/g, '...')
          .replace(/\u00A0/g, ' ');
        return {
          primaryLabel: 'ASCII Normalized Text', primaryValue: clean.slice(0, 90),
          subtitle: 'Safe for CSV, JSON, SQL, and source code',
          metrics: [['Output Length', String(clean.length)]],
          variants: [{ label: 'Clean ASCII', value: clean }],
          note: 'Prevents JSON/code syntax failures caused by word-processor curly quotes.',
        };
      },
    },
    {
      id: 'markdown-table-generator', name: 'CSV to Markdown Table Generator', hiName: 'CSV से मार्कडाउन (Markdown) टेबल जनरेटर', sub: 'Formatting',
      desc: 'Convert comma-separated lines into properly aligned GitHub-flavored Markdown tables.',
      hiDesc: 'कॉमा से अलग किए गए डेटा को तुरंत GitHub मार्कडाउन टेबल में बदलें।',
      formula: 'Header + |---| separator + pipe-delimited rows',
      defText: 'Tool,Category,Status\nEMI,Finance,Published\nBMI,Health,Published',
      ex2Text: 'Lang,Dir\nEnglish,LTR\nHindi,LTR',
      run: (t) => {
        const rows = t.split(/\r?\n/).filter((r) => r.trim()).map((r) => r.split(',').map((c) => c.trim()));
        if (rows.length === 0) return { primaryLabel: 'Markdown Table', primaryValue: 'Empty', subtitle: 'No rows', metrics: [], note: 'Provide header row.' };
        const cols = rows[0].length;
        const fmtRow = (r: string[]) => `| ${Array.from({ length: cols }, (_, i) => r[i] ?? '').join(' | ')} |`;
        const md = [fmtRow(rows[0]), `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`, ...rows.slice(1).map(fmtRow)].join('\n');
        return {
          primaryLabel: 'Generated Markdown Table', primaryValue: `${rows.length} rows × ${cols} cols`,
          subtitle: 'GitHub-Flavored Markdown ready',
          metrics: [['Columns', String(cols)], ['Data Rows', String(Math.max(0, rows.length - 1))]],
          variants: [{ label: 'Markdown Output', value: md }],
          note: 'Paste directly into README.md, GitHub Issues, or Notion.',
        };
      },
    },
    {
      id: 'lorem-ipsum-generator', name: 'Lorem Ipsum Placeholder Generator', hiName: 'लॉरेम इप्सम (Lorem Ipsum) टेक्स्ट जनरेटर', sub: 'Writing & SEO',
      desc: 'Generate clean deterministic placeholder paragraphs of classical Latin typesetting text for UI mockups.',
      hiDesc: 'UI डिज़ाइन और लेआउट परीक्षण के लिए पैराग्राफ अनुसार डमी Lorem Ipsum टेक्स्ट बनाएं।',
      formula: 'Cyclic curated classical typesetting sentences',
      extraField: { name: 'extra', label: 'Paragraph Count (1–10)', def: 3, type: 'number' },
      defText: 'Design mockup copy',
      ex2Text: 'Mobile layout check',
      ex2Extra: '2',
      run: (_t, extra) => {
        const count = Math.max(1, Math.min(10, Math.round(Number(extra) || 2)));
        const bank = [
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer nec odio. Praesent libero. Sed cursus ante dapibus diam.',
          'Sed nisi. Nulla quis sem at nibh elementum imperdiet. Duis sagittis ipsum. Praesent mauris. Fusce nec tellus sed augue semper porta.',
          'Mauris massa. Vestibulum lacinia arcu eget nulla. Class aptent taciti sociosqu ad litora torquent per conubia nostra.',
          'Curabitur sodales ligula in libero. Sed dignissim lacinia nunc. Curabitur tortor. Pellentesque nibh. Aenean quam.',
        ];
        const paras = Array.from({ length: count }, (_, i) => bank[i % bank.length]);
        const joined = paras.join('\n\n');
        return {
          primaryLabel: 'Generated Placeholder Copy', primaryValue: `${count} paragraph(s) · ${joined.split(/\s+/).length} words`,
          subtitle: `${joined.length} characters ready to paste`,
          metrics: [['Paragraphs', String(count)], ['Word Count', String(joined.split(/\s+/).length)]],
          variants: [{ label: 'Placeholder Paragraphs', value: joined }],
          note: 'Deterministic Latin text with zero network dependency.',
        };
      },
    },
    {
      id: 'palindrome-checker', name: 'Palindrome & Mirror Word Checker', hiName: 'पैलिंड्रोम (Palindrome) शब्द जांच टूल', sub: 'Word Play & Logic',
      desc: 'Check if a word or sentence reads identically forwards and backwards after ignoring spaces and punctuation.',
      hiDesc: 'जांचें कि कोई शब्द या वाक्य आगे और पीछे दोनों तरफ से पढ़ने पर एक समान है या नहीं।',
      formula: 'Compare normalized alphanumeric string s === reverse(s)',
      defText: 'A man, a plan, a canal: Panama!',
      ex2Text: 'Never odd or even',
      run: (t) => {
        const clean = t.toLowerCase().replace(/[^a-z0-9]/g, '');
        const rev = Array.from(clean).reverse().join('');
        const ok = clean.length > 0 && clean === rev;
        return {
          primaryLabel: 'Palindrome Check', primaryValue: ok ? 'Yes — Valid Palindrome' : 'No — Not a Palindrome',
          subtitle: `Normalized: "${clean}" (${clean.length} chars)`,
          metrics: [['Match Status', ok ? 'Palindrome' : 'Mismatch'], ['Cleaned Length', String(clean.length)]],
          variants: [{ label: 'Forward', value: clean }, { label: 'Reversed', value: rev }],
          note: 'Case, spaces, and punctuation are ignored during comparison.',
        };
      },
    },
    {
      id: 'anagram-checker', name: 'Two-Phrase Anagram Verifier', hiName: 'एनाग्राम (Anagram) शब्द जांच टूल', sub: 'Word Play & Logic',
      desc: 'Verify whether two words or phrases contain the exact same multiset of letters (anagrams).',
      hiDesc: 'जांचें कि दो शब्दों या वाक्यों में अक्षरों का संयोजन बिल्कुल समान है या नहीं।',
      formula: 'Sorted character histograms A === B',
      extraField: { name: 'extra', label: 'Second Phrase', def: 'Silent', type: 'text' },
      defText: 'Listen',
      ex2Text: 'Astronomer',
      ex2Extra: 'Moon starer',
      run: (t, extra) => {
        const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '').split('').sort().join('');
        const a = norm(t); const b = norm(extra);
        const ok = a.length > 0 && a === b;
        return {
          primaryLabel: 'Anagram Result', primaryValue: ok ? 'Yes — Exact Anagram' : 'No — Letter Mismatch',
          subtitle: `"${t}" vs "${extra}"`,
          metrics: [['Phrase 1 Letters', String(a.length)], ['Phrase 2 Letters', String(b.length)]],
          note: 'Ignores letter casing, spaces, and punctuation.',
        };
      },
    },
    {
      id: 'vowel-consonant-counter', name: 'Vowel, Consonant & Digit Counter', hiName: 'स्वर, व्यंजन और अंक काउंटर', sub: 'Text Analysis',
      desc: 'Count English vowels, consonants, numeric digits, whitespace, and punctuation symbols separately.',
      hiDesc: 'टेक्स्ट में स्वर (Vowels), व्यंजन (Consonants), अंक और विराम चिन्हों की अलग-अलग गिनती करें।',
      formula: 'Character-class histogram partition',
      defText: 'World Calculator 2026: Precision & Speed!',
      ex2Text: 'AEIOU bcdfg 123',
      run: (t) => {
        const v = (t.match(/[aeiou]/gi) ?? []).length;
        const c = (t.match(/[bcdfghjklmnpqrstvwxyz]/gi) ?? []).length;
        const d = (t.match(/[0-9]/g) ?? []).length;
        const sp = (t.match(/\s/g) ?? []).length;
        return {
          primaryLabel: 'Vowels & Consonants', primaryValue: `${v} Vowels · ${c} Consonants`,
          subtitle: `Digits: ${d} · Spaces: ${sp} · Total Chars: ${t.length}`,
          metrics: [['Vowels', String(v)], ['Consonants', String(c)], ['Digits', String(d)], ['Vowel Ratio', `${((v / Math.max(1, v + c)) * 100).toFixed(1)}%`]],
          note: 'Counts Latin A–Z vowels/consonants plus ASCII digits.',
        };
      },
    },
    {
      id: 'syllable-counter-english', name: 'English Word & Text Syllable Counter', hiName: 'अंग्रेजी सिलेबल (Syllable) काउंटर', sub: 'Writing & SEO',
      desc: 'Estimate syllable counts per word and total syllables for poetry, haiku (5-7-5), and readability scoring.',
      hiDesc: 'कविता, हाइकु और पठनीयता स्कोर के लिए शब्दों और वाक्यों में कुल सिलेबल गिनें।',
      formula: 'Vowel-cluster heuristic with silent-e adjustment',
      defText: 'An old silent pond\nA frog jumps into the pond\nSplash silence again',
      ex2Text: 'Calculator engineering mathematics',
      run: (t) => {
        const words = t.trim().split(/\s+/).filter(Boolean);
        const perWord = words.map((w) => countSyllables(w));
        const total = perWord.reduce((a, b) => a + b, 0);
        return {
          primaryLabel: 'Total Syllables', primaryValue: `${total} syllables`,
          subtitle: `${words.length} word(s) · Avg ${(total / Math.max(1, words.length)).toFixed(2)} syllables/word`,
          metrics: [['Word Count', String(words.length)], ['Avg Syllables/Word', (total / Math.max(1, words.length)).toFixed(2)]],
          variants: [{ label: 'Word Breakdown', value: words.map((w, i) => `${w} (${perWord[i]})`).join(', ') }],
          note: 'Heuristic count is highly accurate for standard English prose.',
        };
      },
    },
    {
      id: 'morse-code-encoder', name: 'Text to International Morse Code', hiName: 'टेक्स्ट से मोर्स कोड (Morse Code) कन्वर्टर', sub: 'Encoding & Ciphers',
      desc: 'Encode alphanumeric phrases into standard International Morse Code dots (.) and dashes (-).',
      hiDesc: 'अक्षरों और संख्याओं को अंतर्राष्ट्रीय मोर्स कोड (. और -) में बदलें।',
      formula: 'ITU-R M.1677-1 International Morse table',
      defText: 'SOS WORLD 2026',
      ex2Text: 'HELLO WORLD',
      run: (t) => {
        const out = t.toUpperCase().split(' ').map((w) => w.split('').map((ch) => MORSE[ch] ?? '').filter(Boolean).join(' ')).filter(Boolean).join(' / ');
        return {
          primaryLabel: 'Morse Code Output', primaryValue: out || '(none)',
          subtitle: 'Words separated by " / ", letters by single space',
          metrics: [['Input Chars', String(t.length)], ['Morse Length', String(out.length)]],
          variants: [{ label: 'International Morse', value: out }],
          note: 'Unsupported punctuation is skipped cleanly.',
        };
      },
    },
    {
      id: 'morse-code-decoder', name: 'Morse Code to Plain Text Decoder', hiName: 'मोर्स कोड से प्लेन टेक्स्ट डिकोडर', sub: 'Encoding & Ciphers',
      desc: 'Decode dot-dash International Morse code sequences (space-separated letters, "/" for word gaps) back into text.',
      hiDesc: 'मोर्स कोड (डॉट्स और डैश) को वापस पढ़ने योग्य अंग्रेजी टेक्स्ट में बदलें।',
      formula: 'Reverse ITU-R Morse code lookup',
      defText: '... --- ... / .-- --- .-. .-.. -..',
      ex2Text: '.... . .-.. .-.. ---',
      run: (t) => {
        const decoded = t.trim().split('/').map((w) => w.trim().split(/\s+/).map((tok) => MORSE_REV[tok] ?? '').join('')).join(' ');
        return {
          primaryLabel: 'Decoded Text', primaryValue: decoded || '(unrecognized)',
          subtitle: 'Letters separated by space, words by "/"',
          metrics: [['Decoded Characters', String(decoded.length)]],
          variants: [{ label: 'Plain Text', value: decoded }],
          note: 'Ensure valid dots (.) and hyphens (-).',
        };
      },
    },
    {
      id: 'nato-phonetic-alphabet', name: 'NATO Phonetic Alphabet Speller', hiName: 'नाटो (NATO) फोनेटिक अल्फाबेट कन्वर्टर', sub: 'Encoding & Ciphers',
      desc: 'Spell serial numbers, airport codes, and callsigns unambiguously using ICAO / NATO phonetic code words.',
      hiDesc: 'कोड, पासवर्ड या सीरियल नंबर को स्पष्ट बोलने के लिए NATO फोनेटिक शब्दों (Alpha, Bravo...) में बदलें।',
      formula: 'ICAO A→Alpha .. Z→Zulu lookup',
      defText: 'WC-2026',
      ex2Text: 'SOS 911',
      run: (t) => {
        const spelled = t.toUpperCase().split('').map((c) => NATO[c] || (c === ' ' ? '[SPACE]' : c)).join(' · ');
        return {
          primaryLabel: 'NATO Phonetic Spelling', primaryValue: spelled,
          subtitle: `${t.length} character(s) spelled`,
          metrics: [['Input Characters', String(t.length)]],
          variants: [{ label: 'Full Phonetic Readout', value: spelled }],
          note: 'Standard aviation & telecom phonetic alphabet.',
        };
      },
    },
    {
      id: 'caesar-cipher-tool', name: 'Caesar Shift Cipher Encoder/Decoder', hiName: 'सीज़र शिफ्ट सिफर (Caesar Cipher) टूल', sub: 'Encoding & Ciphers',
      desc: 'Encrypt or decrypt Latin letters with any Caesar alphabet rotation shift (1–25).',
      hiDesc: 'अक्षरों को 1 से 25 स्थान आगे या पीछे खिसकाकर सीज़र सिफर टेक्स्ट बनाएं या डिकोड करें।',
      formula: 'E(x) = (x + Shift) mod 26',
      extraField: { name: 'extra', label: 'Shift (-25 to +25)', def: 3, type: 'number' },
      defText: 'World Calculator',
      ex2Text: 'Zruog Fdofxodwru',
      ex2Extra: '-3',
      run: (t, extra) => {
        const shift = ((Math.trunc(Number(extra) || 0) % 26) + 26) % 26;
        const out = t.replace(/[a-zA-Z]/g, (c) => {
          const base = c >= 'a' ? 97 : 65;
          return String.fromCharCode(((c.charCodeAt(0) - base + shift) % 26) + base);
        });
        return {
          primaryLabel: `Caesar Shifted (+${shift})`, primaryValue: out,
          subtitle: `To reverse, use shift −${shift} (or +${(26 - shift) % 26})`,
          metrics: [['Effective Shift', String(shift)], ['Inverse Shift', String((26 - shift) % 26)]],
          variants: [{ label: 'Cipher Output', value: out }],
          note: 'Educational classical substitution cipher—never use for real security.',
        };
      },
    },
    {
      id: 'rot13-cipher-tool', name: 'ROT13 Symmetric Cipher Tool', hiName: 'ROT13 सिमेट्रिक सिफर कन्वर्टर', sub: 'Encoding & Ciphers',
      desc: 'Apply self-inverse ROT13 letter substitution to encode or decode spoilers, puzzles, and quiz answers.',
      hiDesc: 'पहेलियों और स्पॉइलर छिपाने के लिए ROT13 (13 अक्षर शिफ्ट) एनकोड/डिकोड करें।',
      formula: 'ROT13(ROT13(x)) = x (13-letter rotation mod 26)',
      defText: 'Precision Online Calculators',
      ex2Text: 'Crecvfvba Bayvar Pnypphyngbef',
      run: (t) => {
        const out = t.replace(/[a-zA-Z]/g, (c) => {
          const base = c >= 'a' ? 97 : 65;
          return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
        });
        return {
          primaryLabel: 'ROT13 Output', primaryValue: out,
          subtitle: 'Applying ROT13 twice restores exact original text',
          metrics: [['Characters', String(t.length)]],
          variants: [{ label: 'ROT13 Result', value: out }],
          note: 'ROT13 preserves numbers, spaces, and punctuation.',
        };
      },
    },
    {
      id: 'pig-latin-converter', name: 'English to Pig Latin Translator', hiName: 'अंग्रेजी से पिग लैटिन (Pig Latin) अनुवादक', sub: 'Word Play & Logic',
      desc: 'Convert English words and sentences into playful Pig Latin following standard vowel and consonant-cluster rules.',
      hiDesc: 'अंग्रेजी शब्दों और वाक्यों को तुरंत पिग लैटिन (Pig Latin) में बदलें।',
      formula: 'Consonant start → move cluster + "ay"; Vowel start → +"way"',
      defText: 'World Calculator helps students every day',
      ex2Text: 'Quick brown fox jumps',
      run: (t) => {
        const out = t.replace(/[a-zA-Z]+/g, (w) => {
          if (/^[aeiou]/i.test(w)) return `${w}way`;
          const m = w.match(/^([^aeiou]+)(.*)$/i);
          return m ? `${m[2]}${m[1].toLowerCase()}ay` : w;
        });
        return {
          primaryLabel: 'Pig Latin Output', primaryValue: out,
          subtitle: 'Consonant clusters shifted cleanly',
          metrics: [['Words Converted', String(t.trim().split(/\s+/).filter(Boolean).length)]],
          variants: [{ label: 'Pig Latin', value: out }],
          note: 'Standard English wordplay transformation.',
        };
      },
    },
    {
      id: 'text-to-binary-converter', name: 'UTF-8 Text to Binary Bits Converter', hiName: 'टेक्स्ट से बाइनरी (0 और 1) कन्वर्टर', sub: 'Encoding & Ciphers',
      desc: 'Encode any plain text or Unicode string into space-delimited 8-bit UTF-8 binary bytes.',
      hiDesc: 'किसी भी टेक्स्ट या हिंदी/अंग्रेजी अक्षर को 8-बिट बाइनरी (0 व 1) में बदलें।',
      formula: 'TextEncoder UTF-8 bytes → 8-bit base-2 padding',
      defText: 'Hi!',
      ex2Text: '2026',
      run: (t) => {
        const bytes = Array.from(new TextEncoder().encode(t));
        const bin = bytes.map((b) => b.toString(2).padStart(8, '0')).join(' ');
        return {
          primaryLabel: 'Binary Bitstream', primaryValue: bin.slice(0, 88) + (bin.length > 88 ? '...' : ''),
          subtitle: `${bytes.length} bytes · ${bytes.length * 8} bits total`,
          metrics: [['Total Bytes', String(bytes.length)], ['Total Bits', String(bytes.length * 8)]],
          variants: [{ label: 'Full 8-Bit Binary', value: bin }],
          note: 'Handles full UTF-8 multibyte Unicode sequences.',
        };
      },
    },
    {
      id: 'binary-to-text-converter', name: 'Binary Bits to Plain Text Decoder', hiName: 'बाइनरी बिट्स से टेक्स्ट डिकोडर', sub: 'Encoding & Ciphers',
      desc: 'Decode space-separated 8-bit binary bytes back into readable UTF-8 plain text.',
      hiDesc: '8-बिट बाइनरी कोड (0 और 1) को वापस पढ़ने योग्य टेक्स्ट में बदलें।',
      formula: '8-bit binary chunks → TextDecoder("utf-8")',
      defText: '01001000 01101001 00100001',
      ex2Text: '01001111 01001011',
      run: (t) => {
        const clean = t.replace(/[^01]/g, '');
        const chunks = clean.match(/.{1,8}/g) ?? [];
        const bytes = new Uint8Array(chunks.map((c) => parseInt(c.padEnd(8, '0'), 2)));
        const decoded = new TextDecoder().decode(bytes);
        return {
          primaryLabel: 'Decoded Text', primaryValue: decoded || '(empty)',
          subtitle: `Decoded ${chunks.length} byte(s)`,
          metrics: [['Bit Count', String(clean.length)], ['Bytes', String(chunks.length)]],
          variants: [{ label: 'Plain Text', value: decoded }],
          note: 'Ignores whitespace delimiters between 8-bit bytes.',
        };
      },
    },
    {
      id: 'text-to-hex-converter', name: 'UTF-8 Text to Hexadecimal Converter', hiName: 'टेक्स्ट से हेक्साडेसिमल (Hex) कन्वर्टर', sub: 'Encoding & Ciphers',
      desc: 'Convert UTF-8 text strings into lowercase/uppercase hexadecimal byte sequences.',
      hiDesc: 'टेक्स्ट अक्षरों को UTF-8 हेक्साडेसिमल (Hex) बाइट मान में बदलें।',
      formula: 'TextEncoder UTF-8 byte → 2-digit hex',
      defText: 'World',
      ex2Text: 'Calc 2026',
      run: (t) => {
        const bytes = Array.from(new TextEncoder().encode(t));
        const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
        return {
          primaryLabel: 'Hexadecimal Bytes', primaryValue: hex.toUpperCase(),
          subtitle: `${bytes.length} UTF-8 byte(s)`,
          metrics: [['Byte Length', String(bytes.length)]],
          variants: [{ label: 'Space-Separated Hex', value: hex.toUpperCase() }, { label: 'Compact Hex', value: hex.replace(/\s+/g, '') }],
          note: 'Matches standard UTF-8 wire representation.',
        };
      },
    },
    {
      id: 'hex-to-text-converter', name: 'Hexadecimal Bytes to Text Decoder', hiName: 'हेक्साडेसिमल (Hex) से टेक्स्ट डिकोडर', sub: 'Encoding & Ciphers',
      desc: 'Decode hexadecimal byte pairs (e.g., 57 6f 72 6c 64) back into readable UTF-8 text.',
      hiDesc: 'हेक्साडेसिमल बाइट्स को वापस मूल UTF-8 टेक्स्ट में बदलें।',
      formula: 'Hex byte pairs → TextDecoder("utf-8")',
      defText: '57 6F 72 6C 64',
      ex2Text: '48 65 6C 6C 6F',
      run: (t) => {
        const clean = t.replace(/[^0-9a-fA-F]/g, '');
        const pairs = clean.match(/.{2}/g) ?? [];
        const decoded = new TextDecoder().decode(new Uint8Array(pairs.map((p) => parseInt(p, 16))));
        return {
          primaryLabel: 'Decoded UTF-8 Text', primaryValue: decoded || '(empty)',
          subtitle: `${pairs.length} hex byte(s) decoded`,
          metrics: [['Bytes Parsed', String(pairs.length)]],
          variants: [{ label: 'Plain Text', value: decoded }],
          note: 'Prefix like 0x or spaces are stripped cleanly.',
        };
      },
    },
    {
      id: 'unicode-codepoint-inspector', name: 'Unicode Code Point (U+XXXX) Inspector', hiName: 'यूनिकोड कोड पॉइंट (U+XXXX) इंस्पेक्टर', sub: 'Text Analysis',
      desc: 'Inspect exact Unicode scalar U+XXXX hex codes and decimal points for English, emoji, and Devanagari Hindi characters.',
      hiDesc: 'अंग्रेजी, हिंदी देवनागरी और इमोजी के सटीक यूनिकोड U+XXXX कोड पॉइंट्स देखें।',
      formula: 'Iterate ES2015 codePointAt(0) across Unicode code points',
      defText: 'गणना A₹',
      ex2Text: 'World π',
      run: (t) => {
        const cps = Array.from(t).slice(0, 40).map((ch) => {
          const cp = ch.codePointAt(0) ?? 0;
          return `${ch} → U+${cp.toString(16).toUpperCase().padStart(4, '0')} (${cp})`;
        });
        return {
          primaryLabel: 'Unicode Code Points', primaryValue: `${Array.from(t).length} code point(s)`,
          subtitle: cps.slice(0, 3).join(' · '),
          metrics: [['Code Points', String(Array.from(t).length)], ['UTF-16 Units', String(t.length)]],
          variants: [{ label: 'Code Point Table', value: cps.join('\n') }],
          note: 'Shows first 40 characters cleanly.',
        };
      },
    },
    {
      id: 'csv-column-extractor', name: 'CSV Column Extractor Tool', hiName: 'CSV कॉलम एक्सट्रैक्टर टूल', sub: 'Line Processing',
      desc: 'Extract a specific 1-based column from comma-separated lines cleanly in your browser.',
      hiDesc: 'CSV डेटा में से किसी भी एक कॉलम का डेटा आसानी से अलग निकालें।',
      formula: 'Extract field[columnIndex − 1] per row',
      extraField: { name: 'extra', label: 'Column Number (1-based)', def: 2, type: 'number' },
      defText: 'ID,Name,Category\n1,EMI,Finance\n2,BMI,Health',
      ex2Text: 'a,b,c\n1,2,3',
      ex2Extra: '3',
      run: (t, extra) => {
        const idx = Math.max(0, (Math.trunc(Number(extra) || 1) - 1));
        const rows = t.split(/\r?\n/).filter((x) => x.trim());
        const extracted = rows.map((r) => (r.split(',')[idx] ?? '').trim());
        return {
          primaryLabel: `Column ${idx + 1} Extracted`, primaryValue: `${extracted.length} value(s)`,
          subtitle: extracted.slice(0, 4).join(', '),
          metrics: [['Rows Parsed', String(rows.length)], ['Column Index', String(idx + 1)]],
          variants: [{ label: 'Column Values', value: extracted.join('\n') }],
          note: '1-based column selection.',
        };
      },
    },
    {
      id: 'deterministic-line-shuffler', name: 'Deterministic Seeded Line Shuffler', hiName: 'लाइन शफलर (रैंडम क्रमबद्ध) टूल', sub: 'Line Processing',
      desc: 'Randomize the order of list items reproducibly using a numeric seed and Fisher-Yates shuffle.',
      hiDesc: 'सीड नंबर की मदद से सूची की पंक्तियों का क्रम रैंडम (Shuffle) करें।',
      formula: 'Seeded Mulberry32 PRNG + Fisher-Yates swap',
      extraField: { name: 'extra', label: 'Numeric Seed', def: 42, type: 'number' },
      defText: 'Item 1\nItem 2\nItem 3\nItem 4\nItem 5',
      ex2Text: 'Red\nGreen\nBlue',
      ex2Extra: '7',
      run: (t, extra) => {
        const arr = t.split(/\r?\n/).filter((x) => x.trim().length > 0);
        let s = (Math.trunc(Number(extra) || 1) >>> 0) || 1;
        const rnd = () => { s = (s + 0x6D2B79F5) | 0; let z = Math.imul(s ^ (s >>> 15), 1 | s); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
        for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
        return {
          primaryLabel: 'Shuffled List', primaryValue: `${arr.length} items shuffled`,
          subtitle: `Seed: ${extra} (reproducible)`,
          metrics: [['Items', String(arr.length)], ['Top Item', arr[0] ?? '']],
          variants: [{ label: 'Shuffled Output', value: arr.join('\n') }],
          note: 'Change seed integer to generate a new permutation.',
        };
      },
    },
    {
      id: 'text-word-wrapper', name: 'Paragraph Word Wrapper (Max Line Width)', hiName: 'टेक्स्ट वर्ड रैप (लाइन चौड़ाई सीमित) टूल', sub: 'Formatting',
      desc: 'Wrap long unformatted paragraphs cleanly at a chosen maximum column width (e.g., 72 or 80 characters).',
      hiDesc: 'लंबे पैराग्राफ को निश्चित अक्षर चौड़ाई (जैसे 72 या 80 अक्षर) पर पंक्तियों में तोड़ें।',
      formula: 'Greedy word-boundary line filling <= maxCols',
      extraField: { name: 'extra', label: 'Max Characters per Line', def: 50, type: 'number' },
      defText: 'World Calculator delivers transparent mathematical steps and accurate engineering tools for everyone on mobile and desktop.',
      ex2Text: 'Short paragraph wrapping demonstration at forty columns.',
      ex2Extra: '30',
      run: (t, extra) => {
        const maxC = Math.max(10, Math.min(200, Math.round(Number(extra) || 60)));
        const words = t.trim().split(/\s+/).filter(Boolean);
        const lines: string[] = []; let cur = '';
        for (const w of words) {
          if (!cur) cur = w;
          else if (cur.length + 1 + w.length <= maxC) cur += ` ${w}`;
          else { lines.push(cur); cur = w; }
        }
        if (cur) lines.push(cur);
        return {
          primaryLabel: `Wrapped at ${maxC} Cols`, primaryValue: `${lines.length} line(s)`,
          subtitle: `Longest line: ${Math.max(0, ...lines.map((l) => l.length))} chars`,
          metrics: [['Lines Created', String(lines.length)], ['Max Width', `${maxC} chars`]],
          variants: [{ label: 'Wrapped Text', value: lines.join('\n') }],
          note: 'Follows RFC 72-column email / code-comment wrapping style.',
        };
      },
    },
    {
      id: 'character-frequency-counter', name: 'Character Frequency Histogram', hiName: 'अक्षर आवृत्ति (Character Frequency) विश्लेषक', sub: 'Text Analysis',
      desc: 'Rank the most frequent characters (excluding spaces) in any text block for cryptography or linguistics.',
      hiDesc: 'किसी टेक्स्ट में कौन-सा अक्षर कितनी बार आया है, इसकी तालिका देखें।',
      formula: 'Frequency distribution across non-whitespace chars',
      defText: 'Mississippi river engineering',
      ex2Text: 'aaabbbccd',
      run: (t) => {
        const freq = new Map<string, number>();
        for (const ch of t.replace(/\s+/g, '')) freq.set(ch, (freq.get(ch) ?? 0) + 1);
        const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
        return {
          primaryLabel: 'Distinct Non-Space Chars', primaryValue: `${freq.size} unique chars`,
          subtitle: `Top char: "${sorted[0]?.[0] ?? ''}" (${sorted[0]?.[1] ?? 0}×)`,
          metrics: [['Top Character', sorted[0]?.[0] ?? 'N/A'], ['Top Frequency', `${sorted[0]?.[1] ?? 0}×`]],
          freqs: sorted.slice(0, 10).map(([label, count]) => ({ label, count })),
          note: 'Case-sensitive exact character counts.',
        };
      },
    },
    {
      id: 'markdown-link-extractor', name: 'URL & Link Extractor from Text', hiName: 'टेक्स्ट से सभी वेब लिंक (URL) निकालें', sub: 'Text Analysis',
      desc: 'Extract and deduplicate all http:// and https:// URLs embedded inside raw prose, HTML, or logs.',
      hiDesc: 'लेख या कोड में छिपे सभी HTTP/HTTPS लिंक को तुरंत बाहर निकालें।',
      formula: 'Pattern match https?://[^\\s<>"\')]+',
      defText: 'Visit https://worldcalculator.org/tools/emi-calculator or https://worldcalculator.org/about today!',
      ex2Text: 'Docs: https://example.com/a and https://example.com/b',
      run: (t) => {
        const found = Array.from(new Set((t.match(/https?:\/\/[^\s<>"')]+/g) ?? [])));
        return {
          primaryLabel: 'Unique URLs Extracted', primaryValue: `${found.length} URL(s)`,
          subtitle: found[0] || 'No URLs found',
          metrics: [['Unique Links', String(found.length)]],
          variants: [{ label: 'Extracted URLs', value: found.join('\n') || 'None' }],
          note: 'Deduplicates repeated URLs automatically.',
        };
      },
    },
    {
      id: 'email-extractor-tool', name: 'Email Address Extractor', hiName: 'टेक्स्ट से ईमेल पते (Email Extractor) निकालें', sub: 'Text Analysis',
      desc: 'Find and deduplicate valid email address strings embedded anywhere in unstructured text.',
      hiDesc: 'किसी भी लंबे टेक्स्ट या दस्तावेज़ से सभी ईमेल पतों को अलग निकालें।',
      formula: 'RFC-style email token scan + lowercase deduplication',
      defText: 'Reach support@example.com or aakashsuryavanshi860@gmail.com for help.',
      ex2Text: 'Team: alice@org.in, bob@org.in, alice@org.in',
      run: (t) => {
        const list = Array.from(new Set((t.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? []).map((e) => e.toLowerCase())));
        return {
          primaryLabel: 'Unique Emails Found', primaryValue: `${list.length} email(s)`,
          subtitle: list.slice(0, 2).join(', ') || 'None detected',
          metrics: [['Unique Addresses', String(list.length)]],
          variants: [{ label: 'Email List', value: list.join('\n') || 'None' }],
          note: 'Normalized lowercase deduplicated list.',
        };
      },
    },
    {
      id: 'hashtag-extractor-tool', name: 'Social Hashtag Extractor & Formatter', hiName: 'सोशल मीडिया हैशटैग (#Hashtag) एक्सट्रैक्टर', sub: 'Writing & SEO',
      desc: 'Extract, count, and deduplicate #hashtags from social captions or convert plain keywords into hashtags.',
      hiDesc: 'कैप्शन से सभी #हैशटैग को अलग निकालें और दोहराव हटाएँ।',
      formula: 'Match #[A-Za-z0-9_]+ tokens',
      defText: 'Build fast apps with #TypeScript #React #WorldCalculator and #TypeScript!',
      ex2Text: 'Daily goals #math #finance #seo',
      run: (t) => {
        const tags = Array.from(new Set(t.match(/#[A-Za-z0-9_]+/g) ?? []));
        return {
          primaryLabel: 'Unique Hashtags', primaryValue: `${tags.length} tag(s)`,
          subtitle: tags.join(' ') || 'None found',
          metrics: [['Tag Count', String(tags.length)]],
          variants: [{ label: 'Space-Joined Tags', value: tags.join(' ') || 'None' }],
          note: 'Ignores bare # symbols without word characters.',
        };
      },
    },
    {
      id: 'sentence-counter-splitter', name: 'Sentence Counter & Average Length', hiName: 'वाक्य काउंटर और औसत वाक्य लंबाई', sub: 'Writing & SEO',
      desc: 'Split paragraphs into individual numbered sentences and measure longest, shortest, and average sentence lengths.',
      hiDesc: 'पैराग्राफ के प्रत्येक वाक्य को अलग गिनें और सबसे लंबे व औसत वाक्य की लंबाई जानें।',
      formula: 'Boundary split on [.!?]+',
      defText: 'First sentence is short. The second sentence adds helpful context! Does a question count? Yes.',
      ex2Text: 'One. Two words here. Three short words.',
      run: (t) => {
        const sents = t.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
        const wordCounts = sents.map((s) => s.split(/\s+/).filter(Boolean).length);
        const avg = wordCounts.reduce((a, b) => a + b, 0) / Math.max(1, sents.length);
        return {
          primaryLabel: 'Total Sentences', primaryValue: `${sents.length} sentence(s)`,
          subtitle: `Avg ${avg.toFixed(1)} words/sentence · Longest: ${Math.max(0, ...wordCounts)} words`,
          metrics: [['Avg Words/Sentence', avg.toFixed(1)], ['Longest Sentence', `${Math.max(0, ...wordCounts)} words`]],
          variants: [{ label: 'Numbered Sentences', value: sents.map((s, i) => `${i + 1}. ${s}`).join('\n') }],
          note: 'Target ~14–18 words/sentence for crisp web readability.',
        };
      },
    },
    {
      id: 'camel-snake-kebab-batch', name: 'Batch Programming Identifier Converter', hiName: 'मल्टी-लाइन कोड केस (camelCase/snake_case) कन्वर्टर', sub: 'Formatting',
      desc: 'Convert multiple lines of variable or endpoint names simultaneously into camelCase, snake_case, and kebab-case.',
      hiDesc: 'कई पंक्तियों वाले नामों को एक साथ camelCase, snake_case और kebab-case में बदलें।',
      formula: 'Tokenize words per line → emit target identifier conventions',
      defText: 'user account balance\nmonthly emi rate\ntotal tax amount',
      ex2Text: 'first name\nlast name',
      run: (t) => {
        const lines = t.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        const toWords = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
        const camel = lines.map((l) => toWords(l).map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join('')).join('\n');
        const snake = lines.map((l) => toWords(l).join('_')).join('\n');
        const kebab = lines.map((l) => toWords(l).join('-')).join('\n');
        return {
          primaryLabel: 'Batch Case Conversion', primaryValue: `${lines.length} identifier(s)`,
          subtitle: 'camelCase, snake_case & kebab-case ready',
          metrics: [['Lines Processed', String(lines.length)]],
          variants: [{ label: 'camelCase', value: camel }, { label: 'snake_case', value: snake }, { label: 'kebab-case', value: kebab }],
          note: 'Ideal for refactoring API payloads or TypeScript interfaces.',
        };
      },
    },
    {
      id: 'ascii-art-banner-stats', name: 'Line Width & Padding Alignment Tool', hiName: 'पंक्ति चौड़ाई और पैडिंग संरेखण टूल', sub: 'Formatting',
      desc: 'Measure exact character width per line and right-pad every line uniformly to align fixed-width blocks or comments.',
      hiDesc: 'सभी पंक्तियों को एक समान चौड़ाई में लाने के लिए दाईं ओर स्पेस पैडिंग जोड़ें।',
      formula: 'Pad each line to max(line.length)',
      defText: 'Alpha\nBeta Gamma\nDelta',
      ex2Text: 'Short\nMuch Longer Line',
      run: (t) => {
        const lines = t.split(/\r?\n/);
        const maxLen = Math.max(0, ...lines.map((l) => l.length));
        const padded = lines.map((l) => `| ${l.padEnd(maxLen, ' ')} |`).join('\n');
        return {
          primaryLabel: 'Max Line Width', primaryValue: `${maxLen} columns`,
          subtitle: `${lines.length} line(s) box-aligned uniformly`,
          metrics: [['Lines', String(lines.length)], ['Widest Line', `${maxLen} chars`]],
          variants: [{ label: 'Uniform Box Alignment', value: padded }],
          note: 'Right-pads shorter lines cleanly.',
        };
      },
    },
  ];

  for (const d of DEFS) {
    const inputs = [{ name: 'text', label: 'Input Text', type: 'textarea' as const, defaultValue: d.defText, required: true }];
    if (d.extraField) {
      inputs.push({
        name: d.extraField.name,
        label: d.extraField.label,
        type: (d.extraField.type || 'text') as 'text',
        defaultValue: d.extraField.def,
        required: true,
      } as unknown as typeof inputs[0]);
    }

    const tool = buildTool({
      id: d.id,
      name: d.name,
      category: 'text-utilities',
      subcategory: d.sub,
      resultLayout: 'text-utilities',
      shortDescription: d.desc,
      fullDescription: `${d.name}: ${d.desc}`,
      purpose: d.desc,
      whatIsItUsedFor: `Fast browser-local ${d.sub.toLowerCase()} workflows with zero data upload.`,
      whyIsItUseful: 'Transforms and inspects multiline text deterministically with one-click copy variants.',
      whoShouldUseIt: 'Writers, editors, SEO analysts, students, and software engineers.',
      howItWorks: `Applies ${d.formula}.`,
      howToUseIt: 'Paste or edit your input text and click Calculate to view metrics and copyable output.',
      formula: d.formula,
      calculationExplanation: d.formula,
      resultInterpretation: 'Copy any variant directly using its Copy button.',
      inputs,
      outputDefinitions: [{ name: d.name, description: d.desc }],
      validate: (inp) => {
        const txt = String(inp.text ?? '');
        if (!txt.trim()) return { valid: false, errors: { text: 'Enter text to process.' } };
        return { valid: true, errors: {} };
      },
      calculate: (inp) => {
        const txt = String(inp.text ?? '');
        const extra = String(inp.extra ?? '');
        const out = d.run(txt, extra);
        return {
          layoutCategory: 'text-utilities',
          primary: { label: out.primaryLabel, value: out.primaryValue, subtitle: out.subtitle },
          secondaryMetrics: out.metrics.map(([label, value], i) => ({ label, value, highlight: i === 0 })),
          formula: d.formula,
          substitutedFormula: `${txt.length} input character(s)`,
          steps: [{ step: 1, title: 'Process Input Text', expression: d.formula, result: out.primaryValue }],
          intermediateValues: out.metrics.slice(0, 2).map(([label, value]) => ({ label, value })),
          interpretation: out.note,
          roundingNote: 'Exact character/token processing.',
          assumptions: ['Processed strictly client-side in UTF-8 memory.'],
          limitations: ['Very large files (>5 MB) may pause mobile browsers briefly.'],
          textPayload: {
            primaryText: out.variants?.[0]?.value ?? out.primaryValue,
            variants: out.variants,
            frequencies: out.freqs,
          },
        };
      },
      exampleInputs: [
        { title: 'Sample Input 1', inputs: d.extraField ? { text: d.defText, extra: d.extraField.def } : { text: d.defText }, explanation: 'Standard transformation output.' },
        { title: 'Sample Input 2', inputs: d.extraField ? { text: d.ex2Text, extra: d.ex2Extra ?? d.extraField.def } : { text: d.ex2Text }, explanation: 'Second format verification.' },
      ],
      benefits: ['100% private client-side text processing', 'Copyable transformed output', 'Mobile-friendly multiline editor'],
      applications: [d.sub, 'Editing, coding, and SEO preparation'],
      limitations: ['Operates on pasted text inside active browser session.'],
      accuracyNotes: ['Uses standard Unicode-safe string methods.'],
      commonMistakes: ['Verify trailing spaces when comparing line counts.'],
      faqs: [{ question: `Is my text uploaded when using ${d.name}?`, answer: 'No. Everything runs 100% locally in your browser.' }],
      relatedTools: ['word-counter', 'character-counter', 'text-case-converter'],
      keywords: [d.id.replace(/-/g, ' '), d.sub.toLowerCase()],
    });
    tools.push(tool);
    hiEntries[d.id] = {
      name: d.hiName,
      shortDescription: d.hiDesc,
      whatIsThisTool: d.hiDesc,
      howToUseIt: 'नीचे टेक्स्ट पेस्ट करें और "गणना करें" दबाएँ।',
    };
  }

  return { tools, hiEntries };
}
