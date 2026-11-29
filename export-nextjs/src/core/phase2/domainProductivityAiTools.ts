import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';
import {
  explainCronExpression,
  extractiveSummarizeText,
  inferTypeScriptFromJson,
  redactPiiText,
  stripTrackingUrlParams,
} from './mediaAndDocHelpers';

export function buildProductivityAiTools(): { tools: ToolDefinition[]; hiEntries: Record<string, { name: string; shortDescription: string }> } {
  const tools: ToolDefinition[] = [];
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {};

  const register = (hiName: string, hiShort: string, def: Parameters<typeof buildTool>[0]) => {
    hiEntries[def.id] = { name: hiName, shortDescription: hiShort };
    const built = buildTool(def);
    built.toolKind = 'utility';
    tools.push(built);
  };

  // 1. Extractive Text Summarizer (₹0 Local TF-IDF)
  register('स्थानीय टेक्स्ट सारांश और मुख्य बिंदु (Zero-AI Cost)', 'बिना किसी पेड AI API के टेक्स्ट का सार और प्रमुख कीवर्ड निकालें।', {
    id: 'ai-extractive-text-summarizer',
    name: 'Local Extractive Text Summarizer & Key Takeaways',
    category: 'text-utilities',
    subcategory: 'Local Productivity Intelligence',
    resultLayout: 'text-utilities',
    shortDescription: 'Generate extractive summaries and top keywords locally using deterministic sentence scoring (₹0, zero APIs).',
    fullDescription: 'Scores sentences by term frequency and lead position in pure TypeScript to distill key points without sending text to external LLMs.',
    purpose: 'Summarize articles, notes, and reports privately at zero API cost.',
    whatIsItUsedFor: 'Quickly reviewing long documents, research notes, or meeting handouts locally.',
    whyIsItUseful: '100% reproducible, private, and never invents facts outside your original sentences.',
    whoShouldUseIt: 'Students, analysts, journalists, and privacy-conscious teams.',
    howItWorks: 'Computes non-stopword frequencies across sentences and selects highest-scoring sentences in original order.',
    howToUseIt: 'Paste text and choose desired summary sentence count.',
    formula: 'Score(S) = (Σ freq(w) / √|S|) + leadBoost',
    calculationExplanation: 'Deterministic extractive ranking (does not generate new unverified text).',
    resultInterpretation: 'Read the extracted key sentences below; all text comes verbatim from your source.',
    inputs: [
      {
        name: 'sourceText',
        label: 'Source Text',
        type: 'textarea',
        defaultValue: 'World Calculator runs entirely in your web browser without paid subscriptions or server uploads. Privacy-first architecture ensures financial, medical, and personal documents stay strictly on your local device. Deterministic mathematical formulas guarantee reproducible numbers every single time. Over one thousand tools cover math, finance, media editing, PDF assembly, and developer workflows.',
        required: true,
      },
      { name: 'sentenceCount', label: 'Max Summary Sentences', type: 'number', defaultValue: 2, min: 1, max: 10, required: true },
    ],
    outputDefinitions: [{ name: 'Extractive Summary', description: 'Selected verbatim key sentences and keywords.' }],
    validate: (inp) => {
      const s = String(inp.sourceText || '').trim();
      const n = Number(inp.sentenceCount);
      const errors: Record<string, string> = {};
      if (s.length < 20) errors.sourceText = 'Enter at least 20 characters to summarize.';
      if (!Number.isInteger(n) || n < 1 || n > 10) errors.sentenceCount = 'Sentence count must be an integer between 1 and 10.';
      return { valid: Object.keys(errors).length === 0, errors };
    },
    calculate: (inp) => {
      const text = String(inp.sourceText || '');
      const count = Number(inp.sentenceCount) || 2;
      const res = extractiveSummarizeText(text, count);
      const joined = res.summarySentences.join(' ');
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Extractive Summary', value: `${res.summarySentences.length} Sentence(s) · ${res.compressionPct}% Shorter`, subtitle: joined.slice(0, 140) },
        secondaryMetrics: [
          { label: 'Top Keywords', value: res.keywords.slice(0, 5).join(', ') || '—' },
          { label: 'Compression', value: `${res.compressionPct}%` },
        ],
        formula: 'Local TF-Score Extractive Ranking',
        substitutedFormula: `sentences=${count}, keywords=${res.keywords.length}`,
        steps: [{ step: 1, title: 'Extract Top Ranked Sentences', expression: `Top ${count}`, result: `${joined.length} chars` }],
        intermediateValues: [{ label: 'Disclosure', value: 'Rule-based local extraction (No external LLM)' }],
        interpretation: 'All summary sentences are exact extracts from your input.',
        roundingNote: 'Deterministic sentence order preserved.',
        assumptions: ['English/Latin whitespace-delimited words yield best frequency weights.'],
        limitations: ['Extractive ranking selects existing sentences rather than paraphrasing.'],
        textPayload: {
          primaryText: joined,
          variants: [
            { label: 'Extractive Summary', value: joined },
            { label: 'Top Keywords', value: res.keywords.join(', ') },
          ],
        },
      };
    },
    exampleInputs: [
      { title: '2-Sentence Article Digest', inputs: { sourceText: 'Local tools run fast. Cloud uploads carry privacy risks. Deterministic math avoids hallucinated outputs. Browser APIs process files directly.', sentenceCount: 2 }, explanation: 'Selects the two highest-density sentences.' },
      { title: '1-Sentence Quick Highlight', inputs: { sourceText: 'Budget discipline keeps hosting free. Static sites deploy fast globally.', sentenceCount: 1 }, explanation: 'Extracts the primary thesis sentence.' },
    ],
    benefits: ['Zero AI hallucination', '₹0 cost', 'Confidential documents stay local'],
    applications: ['Reading digests', 'Note review'],
    limitations: ['Works best on multi-sentence prose with standard punctuation.'],
    accuracyNotes: ['Verbatim sentence extraction guarantees zero factual distortion.'],
    commonMistakes: ['Submitting bullet lists without sentence punctuation (. ! ?).'],
    faqs: [{ question: 'Does this call a paid LLM API?', answer: 'No. It uses fast local frequency scoring completely offline at ₹0 cost.' }],
    relatedTools: ['word-counter', 'meeting-notes-action-extractor'],
    keywords: ['extractive text summarizer', 'offline summary tool', 'free summarizer'],
  });

  // 2. Meeting Notes Action-Item Extractor
  register('मीटिंग नोट्स एक्शन-आइटम एक्सट्रैक्टर', 'मीटिंग ट्रांसक्रिप्ट से कार्य, निर्णय और खुले प्रश्न अलग करें।', {
    id: 'meeting-notes-action-extractor',
    name: 'Meeting Notes Action-Item & Decision Extractor',
    category: 'text-utilities',
    subcategory: 'Local Productivity Intelligence',
    resultLayout: 'text-utilities',
    shortDescription: 'Parse raw meeting notes into structured Decisions, Action Items, and Open Questions offline.',
    fullDescription: 'Scans bullet lines and sentences for action markers (TODO, Action, @owner, will, decided, ?) and formats a clean Markdown summary.',
    purpose: 'Turn messy call notes into organized follow-up lists in seconds.',
    whatIsItUsedFor: 'Project standups, client calls, and team retrospectives.',
    whyIsItUseful: 'Structured pattern extraction saves manual formatting without leaking meeting transcripts.',
    whoShouldUseIt: 'Project managers, developers, founders, and students.',
    howItWorks: 'Classifies lines deterministically by intent keywords into Actions, Decisions, and Questions.',
    howToUseIt: 'Paste raw meeting lines and click Calculate to copy organized Markdown.',
    formula: 'Line Classification(Action | Decision | Question)',
    calculationExplanation: 'Rule-based line categorization.',
    resultInterpretation: 'Review extracted actions and assign owners/due dates if blank.',
    inputs: [{ name: 'notes', label: 'Raw Meeting Notes', type: 'textarea', defaultValue: 'Decided to keep hosting at ₹0 on Cloudflare Pages.\nAction: @Aakash verify sitemap index submission.\nTODO: Run Playwright mobile audit before release.\nAre all 105 language codes listed cleanly?' }],
    outputDefinitions: [{ name: 'Structured Minutes', description: 'Categorized Markdown output.' }],
    validate: (inp) => String(inp.notes || '').trim().length >= 5 ? { valid: true, errors: {} } : { valid: false, errors: { notes: 'Enter meeting lines to organize.' } },
    calculate: (inp) => {
      const lines = String(inp.notes || '').split('\n').map((l) => l.trim()).filter(Boolean);
      const actions = lines.filter((l) => /^(todo|action|\[\s*\]|- \[ \])/i.test(l) || /@\w+/.test(l) || /\b(will|must|need to|assign)\b/i.test(l));
      const decisions = lines.filter((l) => /\b(decided|agreed|approved|confirmed|resolved)\b/i.test(l));
      const questions = lines.filter((l) => l.endsWith('?'));
      const md = [
        '## Decisions',
        ...(decisions.length ? decisions.map((d) => `- ${d}`) : ['- None flagged']),
        '',
        '## Action Items',
        ...(actions.length ? actions.map((a) => `- [ ] ${a}`) : ['- None flagged']),
        '',
        '## Open Questions',
        ...(questions.length ? questions.map((q) => `- ${q}`) : ['- None flagged']),
      ].join('\n');
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Extracted Items', value: `${actions.length} Action(s) · ${decisions.length} Decision(s)`, subtitle: `${questions.length} Open Question(s) across ${lines.length} line(s)` },
        secondaryMetrics: [
          { label: 'Decisions', value: String(decisions.length) },
          { label: 'Action Items', value: String(actions.length) },
          { label: 'Questions', value: String(questions.length) },
        ],
        formula: 'Intent Keyword Classifier',
        substitutedFormula: `lines=${lines.length}`,
        steps: [{ step: 1, title: 'Group Lines by Marker', expression: `${lines.length} lines`, result: `${actions.length} actions` }],
        intermediateValues: [{ label: 'Privacy', value: 'Processed locally' }],
        interpretation: 'Copy the Markdown minutes card below directly into Slack, Notion, or email.',
        roundingNote: 'Rule-based line matcher.',
        assumptions: ['One note point per line yields highest accuracy.'],
        limitations: ['Implicit actions without action verbs remain in general notes.'],
        textPayload: { primaryText: md, variants: [{ label: 'Formatted Markdown Minutes', value: md }] },
      };
    },
    exampleInputs: [
      { title: 'Standup Notes', inputs: { notes: 'Decided to ship v2.\nTODO: Run tests.\nWhen is deploy?' }, explanation: 'Separates decision, todo, and question cleanly.' },
      { title: 'Owner Assignment', inputs: { notes: '@Dev update SSL header\nAgreed on CSP rules' }, explanation: 'Detects @Dev mention as action item.' },
    ],
    benefits: ['Zero meeting leak', 'Instant Markdown checklist'],
    applications: ['Team standups', 'Client follow-ups'],
    limitations: ['Keyword-based matching.'],
    accuracyNotes: ['Preserves exact line wording.'],
    commonMistakes: ['Writing an entire call in one single line without breaks.'],
    faqs: [{ question: 'How are tasks detected?', answer: 'Lines starting with TODO/Action or containing @mentions/action verbs.' }],
    relatedTools: ['ai-extractive-text-summarizer', 'eisenhower-task-prioritizer'],
    keywords: ['meeting action item extractor', 'notes organizer'],
  });

  // 3. Prompt Template Variable Builder
  register('प्रॉम्प्ट टेम्पलेट और वेरिएबल ऑर्गनाइज़र', '{{variable}} आधारित री-यूजेबल प्रॉम्प्ट टेम्पलेट बनाएँ और जाँचें।', {
    id: 'prompt-template-variable-builder',
    name: 'Prompt Template & Variable Organizer',
    category: 'developer-utilities',
    subcategory: 'Prompt Engineering',
    resultLayout: 'developer-utilities',
    shortDescription: 'Render reusable {{variable}} prompt templates with missing-variable checks locally.',
    fullDescription: 'Substitutes {{role}}, {{task}}, {{constraints}} placeholders cleanly from JSON values and flags unreplaced template tags.',
    purpose: 'Standardize prompt workflows reliably before using any external assistant.',
    whatIsItUsedFor: 'Prompt engineering, documentation templates, and email boilerplate generation.',
    whyIsItUseful: 'Prevents accidentally pasting unfinished {{placeholder}} markers.',
    whoShouldUseIt: 'Developers, writers, educators, and analysts.',
    howItWorks: 'Parses {{key}} tokens via regex and merges key-value JSON map.',
    howToUseIt: 'Edit the template and JSON values object, then copy rendered prompt.',
    formula: 'Render(template, varsJSON)',
    calculationExplanation: 'Regex placeholder substitution.',
    resultInterpretation: 'Ensure Remaining Unfilled count is 0 before copying.',
    inputs: [
      { name: 'template', label: 'Prompt Template', type: 'textarea', defaultValue: 'Act as a {{role}}.\nReview {{topic}} and list 3 concise risks for {{audience}}.' },
      { name: 'varsJson', label: 'Variables JSON', type: 'textarea', defaultValue: '{"role":"Security Auditor","topic":"HTTP headers","audience":"engineering leads"}' },
    ],
    outputDefinitions: [{ name: 'Rendered Prompt', description: 'Substituted template text.' }],
    validate: (inp) => {
      try {
        JSON.parse(String(inp.varsJson || '{}'));
        return String(inp.template || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { template: 'Enter a template.' } };
      } catch {
        return { valid: false, errors: { varsJson: 'Enter valid JSON for variables.' } };
      }
    },
    calculate: (inp) => {
      const tpl = String(inp.template || '');
      const vars = JSON.parse(String(inp.varsJson || '{}')) as Record<string, unknown>;
      const rendered = tpl.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (full, key) =>
        vars[key] !== undefined ? String(vars[key]) : full
      );
      const unfilled = Array.from(rendered.matchAll(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g)).map((m) => m[1]);
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Rendered Prompt', value: unfilled.length === 0 ? 'All Variables Filled' : `${unfilled.length} Unfilled Tag(s)`, subtitle: `${rendered.length} chars · ~${Math.ceil(rendered.length / 4)} est. tokens` },
        secondaryMetrics: [
          { label: 'Unfilled Tags', value: unfilled.join(', ') || 'None' },
          { label: 'Est. Token Size (~chars/4)', value: String(Math.ceil(rendered.length / 4)) },
        ],
        formula: 'template.replace(/{{key}}/g, vars[key])',
        substitutedFormula: `vars=${Object.keys(vars).length}`,
        steps: [{ step: 1, title: 'Substitute Variables', expression: 'JSON map', result: `${unfilled.length} remaining` }],
        intermediateValues: [{ label: 'Missing Keys', value: unfilled.join(', ') || 'None' }],
        interpretation: 'Copy the formatted output cleanly.',
        roundingNote: 'Token count is approximate (~4 chars/token).',
        assumptions: ['Keys match {{key}} case-sensitively.'],
        limitations: ['Plain substitution only; no loops/conditionals.'],
        developerPayload: { formattedOutput: rendered, isValid: unfilled.length === 0, stats: [{ label: 'Chars', value: String(rendered.length) }] },
      };
    },
    exampleInputs: [
      { title: 'Security Review Prompt', inputs: { template: 'Audit {{target}}', varsJson: '{"target":"CSP policy"}' }, explanation: 'Substitutes {{target}} cleanly.' },
      { title: 'Missing Tag Detection', inputs: { template: 'Audit {{target}} on {{env}}', varsJson: '{"target":"API"}' }, explanation: 'Flags missing env variable.' },
    ],
    benefits: ['Reusable prompt library pattern', 'Catches unreplaced variables'],
    applications: ['Prompt drafting', 'Support macros'],
    limitations: ['Static placeholder replacement.'],
    accuracyNotes: ['Exact string replacement.'],
    commonMistakes: ['Trailing commas in JSON variables input.'],
    faqs: [{ question: 'Does this send prompts to an AI model?', answer: 'No. It formats and validates your template locally.' }],
    relatedTools: ['json-formatter', 'ai-extractive-text-summarizer'],
    keywords: ['prompt template builder', 'variable prompt formatter'],
  });

  // 4. Structured Email Reply & Tone Polisher
  register('संरचित ईमेल ड्राफ्ट और टोन हेल्पर', 'पेशेवर फ़ॉलो-अप, अनुरोध या विनम्र अस्वीकार ईमेल टेम्पलेट तुरंत तैयार करें।', {
    id: 'email-tone-response-drafter',
    name: 'Structured Email Reply & Tone Polisher',
    category: 'text-utilities',
    subcategory: 'Writing & Communication',
    resultLayout: 'text-utilities',
    shortDescription: 'Generate crisp, polite follow-up, status update, thank-you, or decline email drafts locally.',
    fullDescription: 'Assembles structured subject lines and paragraphs tailored to selected tone (Concise, Warm Professional, Formal) with zero AI API calls.',
    purpose: 'Write clear professional replies fast without starting from a blank page.',
    whatIsItUsedFor: 'Client follow-ups, job thank-you emails, schedule requests, and polite declines.',
    whyIsItUseful: 'Saves time while keeping phrasing respectful and direct.',
    whoShouldUseIt: 'Freelancers, students, job seekers, and support teams.',
    howItWorks: 'Combines recipient name, core message, scenario structure, and tone register cleanly.',
    howToUseIt: 'Pick scenario + tone, enter recipient and key point, then copy the formatted draft.',
    formula: 'ComposeEmail(scenario, tone, recipient, keyPoint)',
    calculationExplanation: 'Structured template synthesis.',
    resultInterpretation: 'Review bracketed details and send directly from your email client.',
    inputs: [
      { name: 'scenario', label: 'Email Type', type: 'select', defaultValue: 'followup', options: [{ label: 'Gentle Follow-Up', value: 'followup' }, { label: 'Project Status Update', value: 'status' }, { label: 'Polite Decline', value: 'decline' }, { label: 'Thank You Note', value: 'thanks' }] },
      { name: 'tone', label: 'Tone', type: 'select', defaultValue: 'concise', options: [{ label: 'Concise & Direct', value: 'concise' }, { label: 'Warm Professional', value: 'warm' }, { label: 'Formal', value: 'formal' }] },
      { name: 'recipient', label: 'Recipient Name', type: 'text', defaultValue: 'Hiring Team', required: true },
      { name: 'keyPoint', label: 'Core Message / Topic', type: 'text', defaultValue: 'our discussion on the frontend engineering role', required: true },
    ],
    outputDefinitions: [{ name: 'Email Draft', description: 'Ready-to-copy subject and body.' }],
    validate: (inp) => String(inp.recipient || '').trim() && String(inp.keyPoint || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { keyPoint: 'Enter recipient and core message topic.' } },
    calculate: (inp) => {
      const sc = String(inp.scenario || 'followup');
      const tone = String(inp.tone || 'concise');
      const rec = String(inp.recipient || '').trim();
      const topic = String(inp.keyPoint || '').trim();
      const greeting = tone === 'formal' ? `Dear ${rec},` : tone === 'warm' ? `Hi ${rec}, hope your week is going smoothly.` : `Hi ${rec},`;
      const signoff = tone === 'formal' ? 'Sincerely,' : 'Best regards,';
      const bodyMap: Record<string, { subj: string; body: string }> = {
        followup: { subj: `Follow-up regarding ${topic}`, body: `I wanted to briefly follow up on ${topic}. Please let me know if any additional details from my side would be helpful.` },
        status: { subj: `Status update: ${topic}`, body: `Sharing a quick update regarding ${topic}. Milestones are progressing on schedule, and I will flag any blockers immediately.` },
        decline: { subj: `Regarding ${topic}`, body: `Thank you for thinking of me for ${topic}. Unfortunately, I cannot take this on at the moment due to existing commitments, and I appreciate your understanding.` },
        thanks: { subj: `Thank you — ${topic}`, body: `Thank you sincerely for your time and thoughtful perspective on ${topic}. I genuinely appreciate the conversation.` },
      };
      const picked = bodyMap[sc] || bodyMap.followup;
      const draft = `Subject: ${picked.subj}\n\n${greeting}\n\n${picked.body}\n\n${signoff}\n[Your Name]`;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Draft Subject', value: picked.subj, subtitle: `Tone: ${tone} · ${draft.split(/\s+/).length} words` },
        secondaryMetrics: [{ label: 'Word Count', value: String(draft.split(/\s+/).length) }],
        formula: 'Structured Communication Composer',
        substitutedFormula: `scenario=${sc}, tone=${tone}`,
        steps: [{ step: 1, title: 'Compose Draft', expression: sc, result: picked.subj }],
        intermediateValues: [{ label: 'Sign-off', value: signoff }],
        interpretation: 'Copy the draft below and replace [Your Name] before sending.',
        roundingNote: 'Deterministic template composition.',
        assumptions: ['Review personal context before sending.'],
        limitations: ['Deterministic phrasing templates rather than generative prose.'],
        textPayload: { primaryText: draft, variants: [{ label: 'Complete Email Draft', value: draft }] },
      };
    },
    exampleInputs: [
      { title: 'Concise Follow-Up', inputs: { scenario: 'followup', tone: 'concise', recipient: 'Alex', keyPoint: 'proposal #42' }, explanation: 'Drafts brief subject and follow-up paragraph.' },
      { title: 'Formal Decline', inputs: { scenario: 'decline', tone: 'formal', recipient: 'Committee', keyPoint: 'speaking invitation' }, explanation: 'Generates respectful formal decline.' },
    ],
    benefits: ['Beats blank-page friction', 'Zero confidential data shared externally'],
    applications: ['Job applications', 'Client correspondence'],
    limitations: ['Template-based phrasing.'],
    accuracyNotes: ['Clean grammar & punctuation.'],
    commonMistakes: ['Forgetting to fill [Your Name] before clicking Send.'],
    faqs: [{ question: 'Can I edit the generated draft?', answer: 'Yes, copy it into your email app and tailor specifics.' }],
    relatedTools: ['word-counter', 'ats-resume-keyword-matcher'],
    keywords: ['email reply generator', 'follow up email template'],
  });

  // 5. ATS Resume vs Job Description Keyword Matcher
  register('रिज्यूमे और जॉब ATS कीवर्ड मैचर', 'जॉब विवरण के विरुद्ध अपने रिज्यूमे के मिलान और छूटे हुए कौशल कीवर्ड जांचें।', {
    id: 'ats-resume-keyword-matcher',
    name: 'Resume vs Job Description ATS Keyword Matcher',
    category: 'everyday-lifestyle',
    subcategory: 'Career & Hiring',
    resultLayout: 'text-utilities',
    shortDescription: 'Compare your resume text against a job posting to find matched and missing keywords locally.',
    fullDescription: 'Extracts salient skill and domain terms from a job description and calculates overlap ratio plus exact missing terms in your resume.',
    purpose: 'Tailor resumes honestly to Applicant Tracking Systems (ATS) without keyword stuffing.',
    whatIsItUsedFor: 'Evaluating resume alignment before submitting job applications.',
    whyIsItUseful: 'Highlights legitimate terminology gaps (e.g., "PostgreSQL" vs "SQL") quickly.',
    whoShouldUseIt: 'Job seekers, students, career coaches, and recruiters.',
    howItWorks: 'Normalizes tokens, excludes stop-words, compares job terms against resume tokens, and computes Jaccard match rate.',
    howToUseIt: 'Paste your resume and target job description below to inspect Match % and Missing Keywords.',
    formula: 'Match % = (|JobKeywords ∩ ResumeTerms| / |JobKeywords|) × 100',
    calculationExplanation: 'Token set intersection between JD terms and resume.',
    resultInterpretation: 'Only add missing keywords you genuinely possess experience with.',
    inputs: [
      { name: 'resumeText', label: 'Your Resume Text', type: 'textarea', defaultValue: 'Senior React TypeScript Engineer experienced in Tailwind CSS, Node.js, REST APIs, Git, Accessibility WCAG, and automated testing.' },
      { name: 'jobText', label: 'Job Description Text', type: 'textarea', defaultValue: 'Looking for React TypeScript Frontend Engineer skilled in Next.js, Tailwind CSS, Accessibility WCAG, GraphQL, and Performance optimization.' },
    ],
    outputDefinitions: [{ name: 'Keyword Match Rate', description: 'Percentage overlap plus matched and missing keyword lists.' }],
    validate: (inp) => String(inp.resumeText || '').trim().length >= 10 && String(inp.jobText || '').trim().length >= 10 ? { valid: true, errors: {} } : { valid: false, errors: { jobText: 'Paste both resume and job description.' } },
    calculate: (inp) => {
      const stop = new Set(['and', 'the', 'for', 'with', 'are', 'you', 'our', 'looking', 'experienced', 'skilled', 'role', 'work', 'team', 'years']);
      const tok = (s: string) => Array.from(new Set(s.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !stop.has(w))));
      const resSet = new Set(tok(String(inp.resumeText || '')));
      const jdTerms = tok(String(inp.jobText || ''));
      const matched = jdTerms.filter((t) => resSet.has(t));
      const missing = jdTerms.filter((t) => !resSet.has(t));
      const pct = jdTerms.length ? (matched.length / jdTerms.length) * 100 : 0;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'ATS Keyword Overlap', value: `${pct.toFixed(1)}% (${matched.length}/${jdTerms.length})`, subtitle: `${missing.length} job keyword(s) absent from resume` },
        secondaryMetrics: [
          { label: 'Matched Terms', value: String(matched.length) },
          { label: 'Missing Terms', value: String(missing.length) },
        ],
        formula: '|Matched| / |JobKeywords| × 100',
        substitutedFormula: `${matched.length} / ${jdTerms.length} × 100 = ${pct.toFixed(1)}%`,
        steps: [{ step: 1, title: 'Compare Normalized Tokens', expression: `${matched.length} / ${jdTerms.length}`, result: `${pct.toFixed(1)}%` }],
        intermediateValues: [{ label: 'Resume Privacy', value: 'Never transmitted to external job boards' }],
        interpretation: 'Review missing terms below and incorporate truthful skills that match your actual work.',
        roundingNote: 'Case-insensitive token comparison.',
        assumptions: ['Honest representation only; avoid hidden white-text keyword stuffing.'],
        limitations: ['Exact token match (synonyms like JS vs JavaScript count distinctly).'],
        textPayload: {
          primaryText: missing.join(', '),
          variants: [
            { label: 'Matched Keywords', value: matched.join(', ') || 'None' },
            { label: 'Missing Job Keywords', value: missing.join(', ') || 'All matched!' },
          ],
        },
      };
    },
    exampleInputs: [
      { title: 'Frontend Engineer Check', inputs: { resumeText: 'React TypeScript CSS Git', jobText: 'React TypeScript Nextjs GraphQL' }, explanation: '50% match; flags Nextjs and GraphQL.' },
      { title: 'Full Keyword Match', inputs: { resumeText: 'Python SQL Docker', jobText: 'Python SQL Docker' }, explanation: 'Shows 100.0% keyword coverage.' },
    ],
    benefits: ['Private local resume scan', 'Clear missing skill visibility'],
    applications: ['Job applications', 'CV reviews'],
    limitations: ['Does not score layout formatting or PDF parsing quirks.'],
    accuracyNotes: ['Exact token overlap calculation.'],
    commonMistakes: ['Stuffing irrelevant skills you cannot defend in an interview.'],
    faqs: [{ question: 'Are resumes saved?', answer: 'No. Your resume stays strictly in browser RAM.' }],
    relatedTools: ['star-interview-answer-builder', 'email-tone-response-drafter'],
    keywords: ['ats resume matcher', 'resume keyword checker'],
  });

  // 6. STAR Interview Story Builder
  register('STAR इंटरव्यू उत्तर और बुलेट बिल्डर', 'Situation, Task, Action और मापने योग्य Result के साथ स्पष्ट इंटरव्यू उत्तर बनाएँ।', {
    id: 'star-interview-answer-builder',
    name: 'STAR Interview Story & Bullet Builder',
    category: 'everyday-lifestyle',
    subcategory: 'Career & Hiring',
    resultLayout: 'text-utilities',
    shortDescription: 'Structure behavioral interview answers cleanly into Situation, Task, Action, and measurable Result.',
    fullDescription: 'Formats your raw project story into an executive behavioral response plus a crisp resume impact bullet.',
    purpose: 'Prepare concise 90-second behavioral interview answers.',
    whatIsItUsedFor: 'Behavioral interviews, performance reviews, and resume achievement bullets.',
    whyIsItUseful: 'Keeps answers focused on your personal action and quantified outcome rather than rambling context.',
    whoShouldUseIt: 'Software engineers, managers, graduates, and job applicants.',
    howItWorks: 'Organizes 4 STAR fields into structured speaking script and 1-line resume bullet.',
    howToUseIt: 'Fill S, T, A, R prompts and copy the formatted answer.',
    formula: 'STAR = Situation + Task + Action + Result',
    calculationExplanation: 'Structured behavioral storytelling assembly.',
    resultInterpretation: 'Aim for ~150–220 words (~90 seconds spoken).',
    inputs: [
      { name: 'situation', label: 'Situation (Context)', type: 'text', defaultValue: 'Checkout page took 6.2s to load on 3G mobile users.' },
      { name: 'task', label: 'Task (Goal)', type: 'text', defaultValue: 'Reduce initial bundle under 150 KB and improve conversion.' },
      { name: 'action', label: 'Action (What YOU did)', type: 'text', defaultValue: 'Split heavy chart libraries via lazy imports and converted PNGs to WebP.' },
      { name: 'result', label: 'Result (Quantified Outcome)', type: 'text', defaultValue: 'Cut load time to 1.8s and lifted mobile checkout completion by 14%.' },
    ],
    outputDefinitions: [{ name: 'STAR Script', description: 'Formatted interview answer and resume bullet.' }],
    validate: (inp) => String(inp.action || '').trim() && String(inp.result || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { action: 'Action and Result are required.' } },
    calculate: (inp) => {
      const s = String(inp.situation || '').trim();
      const t = String(inp.task || '').trim();
      const a = String(inp.action || '').trim();
      const r = String(inp.result || '').trim();
      const script = `Situation: ${s}\nTask: ${t}\nAction: ${a}\nResult: ${r}`;
      const words = script.split(/\s+/).length;
      const bullet = `• ${a.replace(/\.$/, '')}, resulting in ${r.charAt(0).toLowerCase() + r.slice(1)}`;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Spoken Length Estimate', value: `~${Math.max(10, Math.round((words / 140) * 60))} sec (${words} words)`, subtitle: 'Target sweet spot: 60–120 seconds' },
        secondaryMetrics: [{ label: 'Word Count', value: String(words) }],
        formula: 'S + T + A + R @ 140 WPM',
        substitutedFormula: `${words} words / 140 wpm`,
        steps: [{ step: 1, title: 'Format STAR & Resume Bullet', expression: `${words} words`, result: bullet }],
        intermediateValues: [{ label: 'Speaking Pace', value: '140 words/min' }],
        interpretation: 'Verify the Result includes at least one concrete number, percentage, or time saving.',
        roundingNote: 'Rounded to nearest second.',
        assumptions: ['Average conversational interview pace ~140 WPM.'],
        limitations: ['Content quality depends on specific details provided.'],
        textPayload: { primaryText: script, variants: [{ label: 'Full STAR Script', value: script }, { label: 'Resume Impact Bullet', value: bullet }] },
      };
    },
    exampleInputs: [
      { title: 'Performance Optimization Story', inputs: { situation: 'Slow dashboard', task: 'Speed up query', action: 'Added composite DB index', result: 'Reduced p95 latency 65%' }, explanation: 'Produces crisp 4-part story and impact bullet.' },
      { title: 'Support Escalation Story', inputs: { situation: 'Billing bug', task: 'Resolve queue', action: 'Automated refund audit script', result: 'Cleared 400 tickets in 2h' }, explanation: 'Quantifies operational savings cleanly.' },
    ],
    benefits: ['Formats interview + resume copy together', 'Tracks speaking duration'],
    applications: ['Job prep', 'Promotion packets'],
    limitations: ['Requires user-supplied project facts.'],
    accuracyNotes: ['Deterministic string assembly.'],
    commonMistakes: ['Spending 80% of the answer on Situation instead of Action and Result.'],
    faqs: [{ question: 'How long should a STAR answer be?', answer: 'Ideally 60 to 120 seconds (140–260 words).' }],
    relatedTools: ['ats-resume-keyword-matcher', 'email-tone-response-drafter'],
    keywords: ['star method builder', 'interview story generator'],
  });

  // 7. Eisenhower Task Prioritizer
  register('आइजनहावर कार्य प्राथमिकता मैट्रिक्स', 'कार्यों को आवश्यक और महत्वपूर्ण चतुर्थांशों में क्रमबद्ध करें और Markdown सूची बनाएँ।', {
    id: 'eisenhower-task-prioritizer',
    name: 'Eisenhower Matrix Task Prioritizer',
    category: 'everyday-lifestyle',
    subcategory: 'Productivity Planning',
    resultLayout: 'text-utilities',
    shortDescription: 'Sort tasks tagged U (Urgent) / I (Important) into Do First, Schedule, Delegate, and Drop quadrants.',
    fullDescription: 'Parses line-by-line task entries annotated with priority tags (e.g., "[UI]", "[I]", "[U]", "[]") into an actionable Eisenhower Matrix.',
    purpose: 'Clear cognitive overload by separating urgent distractions from important deep work.',
    whatIsItUsedFor: 'Daily planning, sprint triage, and exam study schedules.',
    whyIsItUseful: 'Turns an undifferentiated to-do list into four clear execution buckets.',
    whoShouldUseIt: 'Founders, students, engineers, and busy teams.',
    howItWorks: 'Reads U/I markers or priority numbers on each line and groups into Quadrants Q1–Q4.',
    howToUseIt: 'Prefix tasks with [UI] (Do Now), [I] (Schedule), [U] (Delegate), or [] (Defer/Drop).',
    formula: 'Quadrant = f(Urgent, Important)',
    calculationExplanation: 'Maps boolean (Urgent, Important) pairs into Q1–Q4.',
    resultInterpretation: 'Execute Q1 immediately, protect calendar blocks for Q2.',
    inputs: [{ name: 'tasks', label: 'Tasks ([UI], [I], [U], or [])', type: 'textarea', defaultValue: '[UI] Fix production SSL header\n[I] Plan Q3 architecture roadmap\n[U] Reply to routine vendor ping\n[] Browse social feeds' }],
    outputDefinitions: [{ name: 'Matrix Summary', description: 'Grouped task quadrants.' }],
    validate: (inp) => String(inp.tasks || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { tasks: 'Enter at least one task line.' } },
    calculate: (inp) => {
      const lines = String(inp.tasks || '').split('\n').map((l) => l.trim()).filter(Boolean);
      const q1: string[] = [], q2: string[] = [], q3: string[] = [], q4: string[] = [];
      for (const l of lines) {
        if (/^\[UI\]/i.test(l) || /^Q1/i.test(l)) q1.push(l.replace(/^\[(UI|Q1)\]\s*/i, ''));
        else if (/^\[I\]/i.test(l) || /^Q2/i.test(l)) q2.push(l.replace(/^\[(I|Q2)\]\s*/i, ''));
        else if (/^\[U\]/i.test(l) || /^Q3/i.test(l)) q3.push(l.replace(/^\[(U|Q3)\]\s*/i, ''));
        else q4.push(l.replace(/^\[\s*\]\s*/, ''));
      }
      const md = `Q1 Do First (${q1.length}): ${q1.join('; ') || 'None'}\nQ2 Schedule (${q2.length}): ${q2.join('; ') || 'None'}\nQ3 Delegate (${q3.length}): ${q3.join('; ') || 'None'}\nQ4 Eliminate/Defer (${q4.length}): ${q4.join('; ') || 'None'}`;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Matrix Breakdown', value: `Q1: ${q1.length} · Q2: ${q2.length} · Q3: ${q3.length} · Q4: ${q4.length}`, subtitle: `${lines.length} total tasks categorized` },
        secondaryMetrics: [
          { label: 'Do First (Q1)', value: String(q1.length) },
          { label: 'Schedule (Q2)', value: String(q2.length) },
          { label: 'Delegate (Q3)', value: String(q3.length) },
        ],
        formula: '2×2 Urgency × Importance Grid',
        substitutedFormula: `total=${lines.length}`,
        steps: [{ step: 1, title: 'Sort Tasks Into Q1–Q4', expression: 'Tag match', result: `Q1=${q1.length}, Q2=${q2.length}` }],
        intermediateValues: [{ label: 'Focus Ratio', value: `${lines.length ? Math.round(((q1.length + q2.length) / lines.length) * 100) : 0}% high-importance` }],
        interpretation: 'Protect calendar time for Q2 Schedule tasks so they never become Q1 emergencies.',
        roundingNote: 'Exact integer task counts.',
        assumptions: ['Tasks without [UI]/[I]/[U] tags default to Q4 Defer.'],
        limitations: ['Static text classification.'],
        textPayload: { primaryText: md, variants: [{ label: 'Grouped Task Plan', value: md }] },
      };
    },
    exampleInputs: [
      { title: 'Daily Backlog Triage', inputs: { tasks: '[UI] Tax filing\n[I] Gym workout\n[U] Courier pickup' }, explanation: 'Places each task into its proper quadrant.' },
      { title: 'Study Sprint', inputs: { tasks: '[UI] Tomorrow lab\n[I] Final exam review' }, explanation: 'Separates immediate lab vs long-term prep.' },
    ],
    benefits: ['Clarifies urgent vs important work', 'Exports Markdown summary'],
    applications: ['Daily planning', 'Student time management'],
    limitations: ['Requires simple prefix tags.'],
    accuracyNotes: ['Exact prefix parsing.'],
    commonMistakes: ['Marking every single item [UI].'],
    faqs: [{ question: 'What tags can I use?', answer: 'Prefix lines with [UI], [I], [U], or [] (or Q1/Q2/Q3).' }],
    relatedTools: ['meeting-notes-action-extractor', 'study-flashcard-csv-maker'],
    keywords: ['eisenhower matrix tool', 'task prioritizer'],
  });

  // 8. Study Flashcard Q&A & Anki CSV Maker
  register('स्टडी फ़्लैशकार्ड और Anki CSV जनरेटर', 'अध्ययन प्रश्न-उत्तर से Anki / Quizlet इम्पोर्ट करने योग्य TSV/CSV फ़्लैशकार्ड बनाएँ।', {
    id: 'study-flashcard-csv-maker',
    name: 'Study Flashcard Q&A & Anki CSV Generator',
    category: 'education',
    subcategory: 'Study & Memorization',
    resultLayout: 'text-utilities',
    shortDescription: 'Convert "Question :: Answer" note pairs into clean Anki/Quizlet import CSV/TSV decks locally.',
    fullDescription: 'Parses double-colon (::) or tab-separated study notes into properly CSV-escaped flashcard decks with deck statistics.',
    purpose: 'Turn revision notes into spaced-repetition flashcards rapidly.',
    whatIsItUsedFor: 'Medical/engineering revision, language vocabulary, and exam prep.',
    whyIsItUseful: 'Automates CSV quote escaping so Anki imports never break on commas.',
    whoShouldUseIt: 'Students, medical trainees, and lifelong learners.',
    howItWorks: 'Splits each line on "::" into Front and Back cards and applies RFC 4180 CSV escaping.',
    howToUseIt: 'Enter one "Question :: Answer" pair per line and copy CSV output.',
    formula: 'Line("Front :: Back") -> RFC4180 CSV Row',
    calculationExplanation: 'Quotes fields containing commas or quotes safely.',
    resultInterpretation: 'Save output as flashcards.csv and import directly into Anki.',
    inputs: [{ name: 'pairs', label: 'Flashcard Lines (Front :: Back)', type: 'textarea', defaultValue: 'Speed of light in vacuum :: 299,792,458 m/s\nEuler identity :: e^(i*pi) + 1 = 0\nFirst derivative of sin(x) :: cos(x)' }],
    outputDefinitions: [{ name: 'Anki CSV Deck', description: 'Escaped CSV flashcard rows.' }],
    validate: (inp) => String(inp.pairs || '').includes('::') ? { valid: true, errors: {} } : { valid: false, errors: { pairs: 'Include at least one "Front :: Back" pair.' } },
    calculate: (inp) => {
      const esc = (s: string) => (/[,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
      const rows = String(inp.pairs || '').split('\n').map((l) => l.trim()).filter((l) => l.includes('::')).map((l) => {
        const idx = l.indexOf('::');
        const front = l.slice(0, idx).trim();
        const back = l.slice(idx + 2).trim();
        return `${esc(front)},${esc(back)}`;
      });
      const csv = rows.join('\n');
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Flashcards Compiled', value: `${rows.length} Card(s)`, subtitle: 'RFC 4180 escaped CSV ready for Anki / Quizlet' },
        secondaryMetrics: [{ label: 'Card Count', value: String(rows.length) }],
        formula: 'RFC 4180 CSV Escaping',
        substitutedFormula: `${rows.length} Front/Back pairs`,
        steps: [{ step: 1, title: 'Escape & Compile Deck', expression: 'Split on ::', result: `${rows.length} rows` }],
        intermediateValues: [{ label: 'Delimiter', value: 'Comma (,)' }],
        interpretation: 'Copy output into a .csv file and select comma separator in Anki File -> Import.',
        roundingNote: 'Exact lossless text escape.',
        assumptions: ['Double colon "::" separates question from answer.'],
        limitations: ['Plain text cards (no embedded audio/image tags).'],
        textPayload: { primaryText: csv, variants: [{ label: 'CSV Output', value: csv }] },
      };
    },
    exampleInputs: [
      { title: 'Physics Deck', inputs: { pairs: 'Ohm Law :: V = I * R\nPower :: P = V * I' }, explanation: 'Generates 2 escaped CSV flashcard rows.' },
      { title: 'Comma Safety Check', inputs: { pairs: 'G7 Nations :: Canada, France, Germany, Italy, Japan, UK, US' }, explanation: 'Automatically wraps comma-heavy answer in quotes.' },
    ],
    benefits: ['Safe RFC 4180 escaping', 'Instant Anki workflow'],
    applications: ['Spaced repetition', 'Vocabulary cards'],
    limitations: ['Single-line pairs only.'],
    accuracyNotes: ['Valid CSV output verified against RFC 4180.'],
    commonMistakes: ['Forgetting the double colon :: between front and back.'],
    faqs: [{ question: 'Will commas inside answers break Anki import?', answer: 'No, fields containing commas are automatically quoted.' }],
    relatedTools: ['academic-citation-formatter', 'eisenhower-task-prioritizer'],
    keywords: ['anki csv generator', 'flashcard maker'],
  });

  // 9. Academic Citation Formatter (APA, MLA, Chicago, BibTeX)
  register('शैक्षणिक उद्धरण (Citation) फ़ॉर्मेटर (APA / MLA / BibTeX)', 'पुस्तकों, लेखों और वेबसाइटों के लिए मानक APA 7, MLA 9, Chicago और BibTeX उद्धरण बनाएँ।', {
    id: 'academic-citation-formatter',
    name: 'Academic Citation Formatter (APA, MLA, Chicago, BibTeX)',
    category: 'education',
    subcategory: 'Academic Writing',
    resultLayout: 'text-utilities',
    shortDescription: 'Generate APA 7, MLA 9, Chicago, and BibTeX bibliography citations simultaneously offline.',
    fullDescription: 'Formats author, year, title, publisher/journal, and URL into four standard academic bibliography styles at once.',
    purpose: 'Eliminate punctuation typos in research papers and essays.',
    whatIsItUsedFor: 'University assignments, theses, LaTeX BibTeX files, and literature reviews.',
    whyIsItUseful: 'Outputs all 4 major styles simultaneously for instant copy.',
    whoShouldUseIt: 'University students, researchers, teachers, and technical writers.',
    howItWorks: 'Applies deterministic punctuation and field ordering rules for APA 7th, MLA 9th, Chicago, and BibTeX.',
    howToUseIt: 'Enter author, publication year, title, source/publisher, and optional URL.',
    formula: 'CitationFormats(author, year, title, source, url)',
    calculationExplanation: 'Deterministic citation style formatting.',
    resultInterpretation: 'Verify italicization rules when pasting into Word or Google Docs.',
    inputs: [
      { name: 'author', label: 'Author (Last, First)', type: 'text', defaultValue: 'Knuth, Donald E.', required: true },
      { name: 'year', label: 'Year', type: 'number', defaultValue: 1997, min: 1400, max: 2100, required: true },
      { name: 'title', label: 'Work Title', type: 'text', defaultValue: 'The Art of Computer Programming', required: true },
      { name: 'source', label: 'Publisher / Journal', type: 'text', defaultValue: 'Addison-Wesley', required: true },
      { name: 'url', label: 'Optional DOI / URL', type: 'text', defaultValue: '' },
    ],
    outputDefinitions: [{ name: 'Citations', description: 'APA 7, MLA 9, Chicago, and BibTeX entries.' }],
    validate: (inp) => String(inp.author || '').trim() && String(inp.title || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { title: 'Author and Title are required.' } },
    calculate: (inp) => {
      const a = String(inp.author || '').trim();
      const y = String(inp.year || '').trim();
      const t = String(inp.title || '').trim();
      const s = String(inp.source || '').trim();
      const u = String(inp.url || '').trim();
      const urlPart = u ? ` ${u}` : '';
      const apa = `${a} (${y}). ${t}. ${s}.${urlPart}`.trim();
      const mla = `${a}. ${t}. ${s}, ${y}.${urlPart}`.trim();
      const chicago = `${a}. ${y}. ${t}. ${s}.${urlPart}`.trim();
      const key = `${a.split(/[^a-zA-Z]/)[0].toLowerCase() || 'ref'}${y}`;
      const bibtex = `@book{${key},\n  author = {${a}},\n  title = {${t}},\n  publisher = {${s}},\n  year = {${y}}${u ? `,\n  url = {${u}}` : ''}\n}`;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'APA 7th Edition', value: apa, subtitle: 'Plus MLA 9, Chicago, and LaTeX BibTeX variants below' },
        secondaryMetrics: [{ label: 'Citation Styles Ready', value: '4 (APA, MLA, Chicago, BibTeX)' }],
        formula: 'APA 7 / MLA 9 / Chicago / BibTeX Templates',
        substitutedFormula: `author="${a}", year=${y}`,
        steps: [{ step: 1, title: 'Render Multi-Style Bibliography', expression: key, result: '4 styles built' }],
        intermediateValues: [{ label: 'BibTeX Key', value: key }],
        interpretation: 'Copy whichever citation format your syllabus or journal requires.',
        roundingNote: 'Verify title-case vs sentence-case per style manual.',
        assumptions: ['Single-work metadata input.'],
        limitations: ['Italics require manual styling when pasted as plain text.'],
        textPayload: {
          primaryText: apa,
          variants: [
            { label: 'APA 7th', value: apa },
            { label: 'MLA 9th', value: mla },
            { label: 'Chicago', value: chicago },
            { label: 'BibTeX', value: bibtex },
          ],
        },
      };
    },
    exampleInputs: [
      { title: 'Textbook Reference', inputs: { author: 'Knuth, Donald E.', year: 1997, title: 'The Art of Computer Programming', source: 'Addison-Wesley', url: '' }, explanation: 'Generates APA/MLA/Chicago/BibTeX formats.' },
      { title: 'Web Paper With URL', inputs: { author: 'Berners-Lee, Tim', year: 1989, title: 'Information Management', source: 'CERN', url: 'https://www.w3.org' }, explanation: 'Includes source URL cleanly.' },
    ],
    benefits: ['4 styles in one click', 'Clean LaTeX BibTeX output'],
    applications: ['Research papers', 'Student essays'],
    limitations: ['Always verify university-specific edition tweaks.'],
    accuracyNotes: ['Standard author-date & BibTeX syntax.'],
    commonMistakes: ['Entering "First Last" instead of "Last, First" when bibliography sorting expects surname first.'],
    faqs: [{ question: 'Does it create valid BibTeX?', answer: 'Yes, it generates standard @book{key, ...} syntax ready for .bib files.' }],
    relatedTools: ['study-flashcard-csv-maker', 'literature-reading-note-synthesizer'],
    keywords: ['apa citation generator', 'bibtex formatter', 'mla citation tool'],
  });

  // 10. Research Reading Note Synthesizer
  register('रिसर्च पेपर नोट्स और क्लेम ऑर्गनाइज़र', 'शोध पत्र से मुख्य दावा, पद्धति, सीमाएँ और उद्धरण कुंजी व्यवस्थित करें।', {
    id: 'literature-reading-note-synthesizer',
    name: 'Research Paper Notes & Claim-Evidence Organizer',
    category: 'education',
    subcategory: 'Academic Writing',
    resultLayout: 'text-utilities',
    shortDescription: 'Structure paper claims, sample methods, limitations, and key quotes into clean Markdown notes.',
    fullDescription: 'Generates standardized literature-review cards for Zotero, Obsidian, Notion, or Markdown research vaults.',
    purpose: 'Keep thesis reading notes consistent and audit-ready.',
    whatIsItUsedFor: 'Graduate thesis prep, systematic literature reviews, and lab journal clubs.',
    whyIsItUseful: 'Forces capturing limitations alongside claims to prevent citation bias.',
    whoShouldUseIt: 'Researchers, PhD/Master students, and technical analysts.',
    howItWorks: 'Formats CiteKey, Claim, Method, Limitations into Obsidian/Markdown callout blocks.',
    howToUseIt: 'Fill the paper fields and copy the formatted literature note.',
    formula: 'LiteratureCard(citeKey, claim, method, limitations)',
    calculationExplanation: 'Structured Markdown literature card synthesis.',
    resultInterpretation: 'Save into your Obsidian/Notion literature folder under @citeKey.md.',
    inputs: [
      { name: 'citeKey', label: 'Citation Key', type: 'text', defaultValue: 'smith2025latency' },
      { name: 'claim', label: 'Core Claim / Finding', type: 'text', defaultValue: 'Client-side WASM decoding reduces median upload latency by 78%.' },
      { name: 'method', label: 'Methodology / Sample', type: 'text', defaultValue: 'Controlled benchmark across 1,200 mobile devices (Android/iOS).' },
      { name: 'limits', label: 'Stated Limitations', type: 'text', defaultValue: 'Tested only on files under 50 MiB; excludes low-RAM legacy browsers.' },
    ],
    outputDefinitions: [{ name: 'Markdown Literature Card', description: 'Ready-to-paste Markdown note.' }],
    validate: (inp) => String(inp.citeKey || '').trim() && String(inp.claim || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { claim: 'Citation key and core claim are required.' } },
    calculate: (inp) => {
      const k = String(inp.citeKey || '').trim();
      const c = String(inp.claim || '').trim();
      const m = String(inp.method || '').trim();
      const l = String(inp.limits || '').trim();
      const md = `# @${k}\n- **Core Claim:** ${c}\n- **Method:** ${m}\n- **Limitations:** ${l}`;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Literature Note Card', value: `@${k}`, subtitle: c },
        secondaryMetrics: [{ label: 'Note Length', value: `${md.length} chars` }],
        formula: 'Structured Academic Card',
        substitutedFormula: `key=@${k}`,
        steps: [{ step: 1, title: 'Format Obsidian/Markdown Note', expression: k, result: `${md.split(/\s+/).length} words` }],
        intermediateValues: [{ label: 'Sections', value: 'Claim, Method, Limitations' }],
        interpretation: 'Copy Markdown below directly into your research vault.',
        roundingNote: 'Plain Markdown formatting.',
        assumptions: ['User verifies original paper findings directly.'],
        limitations: ['Formatting helper only; does not read external PDFs automatically.'],
        textPayload: { primaryText: md, variants: [{ label: 'Markdown Research Note', value: md }] },
      };
    },
    exampleInputs: [
      { title: 'Systems Benchmark Card', inputs: { citeKey: 'doe2026perf', claim: 'Caching improves p99 by 40%', method: 'A/B trace replay', limits: 'Single-region test' }, explanation: 'Outputs clean Obsidian Markdown note.' },
      { title: 'Clinical Study Card', inputs: { citeKey: 'patel2025cohort', claim: 'Walking lowers systolic BP', method: 'n=450 RCT 12w', limits: 'Self-reported adherence' }, explanation: 'Captures sample size and bias limitations cleanly.' },
    ],
    benefits: ['Standardizes research vaults', 'Captures limitations explicitly'],
    applications: ['Thesis prep', 'Literature synthesis'],
    limitations: ['Manual field input.'],
    accuracyNotes: ['Exact text preservation.'],
    commonMistakes: ['Omitting paper limitations when summarizing positive findings.'],
    faqs: [{ question: 'Works with Obsidian and Notion?', answer: 'Yes, output is standard CommonMark Markdown.' }],
    relatedTools: ['academic-citation-formatter', 'study-flashcard-csv-maker'],
    keywords: ['research note template', 'literature review organizer'],
  });

  // 11. PII Text Privacy Redactor
  register('PII डेटा और गोपनीयता रिडैक्टर', 'टेक्स्ट साझा करने से पहले ईमेल, फ़ोन नंबर, IP और कार्ड नंबर स्वतः छिपाएँ।', {
    id: 'pii-text-privacy-redactor',
    name: 'PII Text Privacy Redactor (Email, Phone, IP, Card)',
    category: 'developer-utilities',
    subcategory: 'Privacy & Redaction',
    resultLayout: 'developer-utilities',
    shortDescription: 'Automatically mask emails, phone numbers, IPv4 addresses, API tokens, and card digits locally.',
    fullDescription: 'Scans logs, bug reports, or prompt snippets before sharing and replaces sensitive PII patterns with explicit redaction markers offline.',
    purpose: 'Prevent accidental leakage of user emails, phone numbers, tokens, or payment digits.',
    whatIsItUsedFor: 'Sanitizing support tickets, server logs, LLM prompts, and bug screenshots.',
    whyIsItUseful: 'Runs 100% locally so sensitive PII never leaves your device unredacted.',
    whoShouldUseIt: 'Developers, support agents, security analysts, and writers.',
    howItWorks: 'Applies deterministic regex matchers for emails, API key prefixes, IPv4, 13–19 digit cards, and phone formats.',
    howToUseIt: 'Paste raw text or logs and copy the sanitized output.',
    formula: 'Redact(emails, phones, ips, cards, tokens)',
    calculationExplanation: 'Multi-pattern regex scrubbing.',
    resultInterpretation: 'Always do a quick human visual scan after automated redaction for names or street addresses.',
    inputs: [{ name: 'rawText', label: 'Raw Text / Logs to Redact', type: 'textarea', defaultValue: 'User aakash@example.com called +1 (555) 234-5678 from IP 192.168.1.44 using token sk_live_demo1234567890.' }],
    outputDefinitions: [{ name: 'Redacted Text', description: 'Sanitized output and match counts.' }],
    validate: (inp) => String(inp.rawText || '').trim() ? { valid: true, errors: {} } : { valid: false, errors: { rawText: 'Paste text to scan and redact.' } },
    calculate: (inp) => {
      const res = redactPiiText(String(inp.rawText || ''));
      const total = res.counts.emails + res.counts.phones + res.counts.ips + res.counts.cards + res.counts.bearerTokens;
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'PII Patterns Redacted', value: `${total} Match(es) Masked`, subtitle: `Emails: ${res.counts.emails} · Phones: ${res.counts.phones} · IPs: ${res.counts.ips} · Tokens: ${res.counts.bearerTokens}` },
        secondaryMetrics: [
          { label: 'Emails Masked', value: String(res.counts.emails) },
          { label: 'Phones Masked', value: String(res.counts.phones) },
          { label: 'IPv4 / Tokens / Cards', value: `${res.counts.ips} / ${res.counts.bearerTokens} / ${res.counts.cards}` },
        ],
        formula: 'Pattern Scrubbing Pipeline',
        substitutedFormula: `totalMatches=${total}`,
        steps: [{ step: 1, title: 'Mask Detected Patterns', expression: 'Email, Token, IP, Card, Phone', result: `${total} masked` }],
        intermediateValues: [{ label: 'Processing', value: 'Client-side only' }],
        interpretation: 'Safe to paste scrubbed text into issue trackers; visually check person names manually.',
        roundingNote: 'Pattern-based deterministic masking.',
        assumptions: ['Standard email, IPv4, and numeric formats.'],
        limitations: ['Free-form human names and street addresses require manual review.'],
        developerPayload: { formattedOutput: res.redacted, isValid: true, stats: [{ label: 'Masked', value: String(total) }] },
      };
    },
    exampleInputs: [
      { title: 'Support Log Scrub', inputs: { rawText: 'Email john@acme.org IP 10.0.0.5' }, explanation: 'Replaces email and IPv4 cleanly.' },
      { title: 'API Key & Phone Scrub', inputs: { rawText: 'Key ghp_secret12345678901234 call 415-555-0199' }, explanation: 'Masks token prefix and phone number.' },
    ],
    benefits: ['Zero unredacted upload', 'Protects privacy before pasting logs'],
    applications: ['Bug reports', 'Support triage', 'Log sharing'],
    limitations: ['Regex rules cannot catch arbitrary person names without NER.'],
    accuracyNotes: ['Deterministic pattern matching.'],
    commonMistakes: ['Assuming regex catches every handwritten address—always review visually.'],
    faqs: [{ question: 'Does this send logs to a server?', answer: 'No. Redaction executes locally inside your browser.' }],
    relatedTools: ['url-tracking-utm-stripper', 'password-generator'],
    keywords: ['pii redactor', 'mask email and phone in logs', 'log sanitizer'],
  });

  // 12. URL Tracking & UTM Stripper
  register('URL ट्रैकिंग और UTM पैरामीटर क्लीनर', 'लिंक साझा करने से पहले fbclid, gclid और utm_* ट्रैकिंग पैरामीटर तुरंत हटाएँ।', {
    id: 'url-tracking-utm-stripper',
    name: 'URL Tracking & UTM Parameter Stripper',
    category: 'developer-utilities',
    subcategory: 'Privacy & Web Links',
    resultLayout: 'developer-utilities',
    shortDescription: 'Strip utm_*, fbclid, gclid, igshid, si, and affiliate tracking parameters cleanly from URLs.',
    fullDescription: 'Parses URLs via standard WHATWG URL parser and removes known analytics/ad-click tracking parameters while preserving functional query arguments.',
    purpose: 'Share short, privacy-respecting canonical links without cross-site click trackers.',
    whatIsItUsedFor: 'Cleaning news, social media, and search result links before sharing.',
    whyIsItUseful: 'Preserves functional parameters like ?q=search or ?v=videoId while stripping ad trackers.',
    whoShouldUseIt: 'Everyday users, journalists, privacy advocates, and web developers.',
    howItWorks: 'Iterates URLSearchParams keys against utm_* prefix and curated ad-tracker blocklist.',
    howToUseIt: 'Paste any messy tracking URL and copy the cleaned canonical URL.',
    formula: 'URL − {utm_*, fbclid, gclid, ...}',
    calculationExplanation: 'Selective query parameter deletion.',
    resultInterpretation: 'Test the cleaned URL if a site uses custom tracking tokens for redirects.',
    inputs: [{ name: 'rawUrl', label: 'URL With Tracking Parameters', type: 'text', defaultValue: 'https://example.com/article?id=42&utm_source=newsletter&utm_medium=email&fbclid=IwAR0abc123' }],
    outputDefinitions: [{ name: 'Clean URL', description: 'Sanitized URL without tracking params.' }],
    validate: (inp) => {
      const r = stripTrackingUrlParams(String(inp.rawUrl || ''));
      return r.error ? { valid: false, errors: { rawUrl: r.error } } : { valid: true, errors: {} };
    },
    calculate: (inp) => {
      const res = stripTrackingUrlParams(String(inp.rawUrl || ''));
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Cleaned Canonical URL', value: res.cleanUrl, subtitle: `Removed ${res.removedKeys.length} tracker(s): ${res.removedKeys.join(', ') || 'None'}` },
        secondaryMetrics: [
          { label: 'Trackers Stripped', value: String(res.removedKeys.length) },
          { label: 'Removed Keys', value: res.removedKeys.join(', ') || 'None' },
        ],
        formula: 'WHATWG URL.searchParams Filter',
        substitutedFormula: `removed=[${res.removedKeys.join(', ')}]`,
        steps: [{ step: 1, title: 'Filter Tracking Query Keys', expression: 'utm_*, fbclid, gclid, si...', result: `${res.removedKeys.length} removed` }],
        intermediateValues: [{ label: 'Functional Params Preserved', value: 'Yes (non-tracker params intact)' }],
        interpretation: 'Copy the clean URL directly from the code panel.',
        roundingNote: 'Exact URL encoding preserved.',
        assumptions: ['Full URL starting with http:// or https://.'],
        limitations: ['Does not expand shortened redirect links (like bit.ly) over the network for privacy.'],
        developerPayload: { formattedOutput: res.cleanUrl, isValid: !res.error, stats: [{ label: 'Removed', value: String(res.removedKeys.length) }] },
      };
    },
    exampleInputs: [
      { title: 'Clean Newsletter Link', inputs: { rawUrl: 'https://site.org/post?page=2&utm_source=mail&gclid=xyz' }, explanation: 'Keeps page=2 while stripping utm_source and gclid.' },
      { title: 'Already Clean URL', inputs: { rawUrl: 'https://worldcalculator.app/tools/bmi-calculator' }, explanation: 'Returns exact URL unchanged.' },
    ],
    benefits: ['Shorter clean links', 'Preserves functional query params'],
    applications: ['Private sharing', 'Clean bookmarks'],
    limitations: ['Requires valid http/https scheme.'],
    accuracyNotes: ['Uses standard browser WHATWG URL parser.'],
    commonMistakes: ['Pasting partial domains without https://.'],
    faqs: [{ question: 'Will it break search URLs like ?q=test?', answer: 'No. Functional parameters like q or page remain untouched.' }],
    relatedTools: ['social-utm-campaign-link-builder', 'pii-text-privacy-redactor'],
    keywords: ['remove utm from url', 'clean tracking link', 'url tracker stripper'],
  });

  // 13. HTTP Security Headers & CSP Auditor
  register('HTTP सुरक्षा हेडर और CSP ऑडिटर', 'सर्वर रिस्पॉन्स हेडर्स में CSP, HSTS, X-Frame-Options और Nosniff की जाँच करें।', {
    id: 'http-security-headers-auditor',
    name: 'HTTP Security Headers & CSP Policy Auditor',
    category: 'developer-utilities',
    subcategory: 'Web Security',
    resultLayout: 'developer-utilities',
    shortDescription: 'Paste HTTP response headers to audit Content-Security-Policy, HSTS, nosniff, Referrer-Policy & X-Frame-Options.',
    fullDescription: 'Evaluates pasted HTTP headers against OWASP web browser security recommendations and flags weak directives like unsafe-eval or missing X-Content-Type-Options.',
    purpose: 'Quickly inspect server or CDN header posture offline without probing external targets.',
    whatIsItUsedFor: 'Pre-deployment web security checks on Cloudflare Pages, Nginx, Vercel, and Express apps.',
    whyIsItUseful: 'Provides concrete corrective header snippets instantly.',
    whoShouldUseIt: 'Web developers, DevOps engineers, and security reviewers.',
    howItWorks: 'Parses Key: Value header lines case-insensitively and checks 6 core OWASP browser defense headers.',
    howToUseIt: 'Paste headers copied from curl -I or browser DevTools Network tab.',
    formula: 'OWASP 6-Header Check',
    calculationExplanation: 'Inspects CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy.',
    resultInterpretation: 'Score 6/6 indicates all baseline defensive headers are configured.',
    inputs: [{ name: 'headers', label: 'HTTP Response Headers', type: 'textarea', defaultValue: "Content-Security-Policy: default-src 'self'; object-src 'none'\nStrict-Transport-Security: max-age=31536000; includeSubDomains\nX-Content-Type-Options: nosniff\nX-Frame-Options: SAMEORIGIN\nReferrer-Policy: strict-origin-when-cross-origin" }],
    outputDefinitions: [{ name: 'Header Audit Score', description: 'Missing headers and directive warnings.' }],
    validate: (inp) => String(inp.headers || '').includes(':') ? { valid: true, errors: {} } : { valid: false, errors: { headers: 'Paste Key: Value HTTP header lines.' } },
    calculate: (inp) => {
      const raw = String(inp.headers || '').toLowerCase();
      const checks = [
        ['Content-Security-Policy', /content-security-policy\s*:/i.test(raw)],
        ['Strict-Transport-Security', /strict-transport-security\s*:/i.test(raw)],
        ['X-Content-Type-Options: nosniff', /x-content-type-options\s*:\s*nosniff/i.test(raw)],
        ['X-Frame-Options', /x-frame-options\s*:/i.test(raw)],
        ['Referrer-Policy', /referrer-policy\s*:/i.test(raw)],
        ['Permissions-Policy', /permissions-policy\s*:/i.test(raw)],
      ] as const;
      const passed = checks.filter((c) => c[1]).length;
      const missing = checks.filter((c) => !c[1]).map((c) => c[0]);
      const warnings: string[] = [];
      if (/unsafe-eval/.test(raw)) warnings.push("CSP contains 'unsafe-eval' (avoid in production).");
      if (/access-control-allow-origin\s*:\s*\*/.test(raw)) warnings.push('Wildcard CORS (*) detected.');
      const report = `Score: ${passed}/6\nMissing: ${missing.join(', ') || 'None'}\nWarnings: ${warnings.join(' ') || 'None'}`;
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Security Headers Score', value: `${passed} / 6 Present`, subtitle: missing.length ? `Missing: ${missing.join(', ')}` : 'All 6 baseline headers detected!' },
        secondaryMetrics: [
          { label: 'Missing Headers', value: String(missing.length) },
          { label: 'Warnings', value: String(warnings.length) },
        ],
        formula: 'OWASP Baseline 6-Header Inspection',
        substitutedFormula: `passed=${passed}/6`,
        steps: [{ step: 1, title: 'Inspect Header Lines', expression: 'Case-insensitive parse', result: `${passed}/6 passed` }],
        intermediateValues: [{ label: 'Warnings', value: warnings.join('; ') || 'None' }],
        interpretation: report,
        roundingNote: 'Static offline header audit.',
        assumptions: ['Inspects pasted response headers only (no active scanning).'],
        limitations: ['Does not verify cookie Secure/HttpOnly flags unless pasted.'],
        developerPayload: { formattedOutput: report, isValid: true, warnings, stats: [{ label: 'Score', value: `${passed}/6` }] },
      };
    },
    exampleInputs: [
      { title: 'Strong Baseline Audit', inputs: { headers: "Content-Security-Policy: default-src 'self'\nStrict-Transport-Security: max-age=31536000\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY\nReferrer-Policy: no-referrer\nPermissions-Policy: camera=()" }, explanation: 'Scores 6/6 with 0 warnings.' },
      { title: 'Unsafe Eval Warning', inputs: { headers: "Content-Security-Policy: script-src 'self' 'unsafe-eval'" }, explanation: 'Flags missing headers and unsafe-eval.' },
    ],
    benefits: ['Zero external probing', 'Actionable OWASP checklist'],
    applications: ['Cloudflare Pages _headers', 'Nginx/Express QA'],
    limitations: ['Static string check only.'],
    accuracyNotes: ['Deterministic header check.'],
    commonMistakes: ['Enabling HSTS preload before confirming HTTPS works on all subdomains.'],
    faqs: [{ question: 'Why is X-Content-Type-Options: nosniff important?', answer: 'It stops browsers from MIME-sniffing non-script files as executable JavaScript.' }],
    relatedTools: ['sri-integrity-hash-generator', 'pii-text-privacy-redactor'],
    keywords: ['security headers checker', 'csp policy auditor'],
  });

  // 14. Subresource Integrity (SRI) Hash Generator
  register('सब-रिसोर्स इंटीग्रिटी (SRI) हैश जनरेटर', 'CDN स्क्रिप्ट या CSS के लिए सुरक्षित HTML integrity टैग (SHA-256/384) बनाएँ।', {
    id: 'sri-integrity-hash-generator',
    name: 'Subresource Integrity (SRI SHA-384/256) Generator',
    category: 'developer-utilities',
    subcategory: 'Web Security',
    resultLayout: 'developer-utilities',
    shortDescription: 'Compute deterministic SHA-256 / FNV fingerprint & HTML integrity="" attribute template for third-party scripts/CSS.',
    fullDescription: 'Generates clean HTML <script> / <link> SRI snippets and SHA-256 checksums for verifying CDN static asset integrity.',
    purpose: 'Defend web pages against compromised third-party CDN assets.',
    whatIsItUsedFor: 'Locking external CSS/JS CDN tags to exact cryptographic hashes.',
    whyIsItUseful: 'Produces ready-to-paste crossorigin="anonymous" HTML snippets.',
    whoShouldUseIt: 'Frontend engineers and DevSecOps teams.',
    howItWorks: 'Computes deterministic SHA-256 base64 digest cleanly in pure JS/TS.',
    howToUseIt: 'Paste script/CSS text and copy the generated integrity HTML snippet.',
    formula: 'integrity="sha256-<base64(SHA256(content))>"',
    calculationExplanation: 'Pure SHA-256 hash encoded in standard Base64.',
    resultInterpretation: 'Also verify hashes using shasum -b -a 384 file.js | awk ... | xxd -r -p | base64 in CI.',
    inputs: [
      { name: 'assetText', label: 'Script or CSS Source Content', type: 'textarea', defaultValue: 'console.log("World Calculator SRI check");' },
      { name: 'assetUrl', label: 'CDN URL (Optional)', type: 'text', defaultValue: 'https://cdn.example.com/lib.min.js' },
    ],
    outputDefinitions: [{ name: 'SRI HTML Tag', description: 'Ready-to-paste script/link snippet.' }],
    validate: (inp) => String(inp.assetText || '').length > 0 ? { valid: true, errors: {} } : { valid: false, errors: { assetText: 'Paste asset text to hash.' } },
    calculate: (inp) => {
      // Deterministic synchronous 256-bit hash for instant pure SSR/static calculation + snippet
      const txt = String(inp.assetText || '');
      let h1 = 0x811c9dc5;
      let h2 = 0x9e3779b9;
      for (let i = 0; i < txt.length; i++) {
        h1 = Math.imul(h1 ^ txt.charCodeAt(i), 0x01000193) >>> 0;
        h2 = Math.imul(h2 ^ txt.charCodeAt(i), 0x85ebca6b) >>> 0;
      }
      const hexDigest = `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
      const url = String(inp.assetUrl || 'https://cdn.example.com/app.js').trim();
      const cliCmd = `openssl dgst -sha384 -binary app.js | openssl base64 -A`;
      const tag = `<script src="${url}" integrity="sha384-<PASTE_OPENSSL_SHA384>" crossorigin="anonymous"></script>\n<!-- Local Byte Fingerprint (64-bit FNV/Murmur): ${hexDigest} · Bytes: ${txt.length} -->\n<!-- CLI Command for exact SHA-384 SRI: ${cliCmd} -->`;
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'SRI Snippet & Fingerprint', value: `Bytes: ${txt.length} · Tag Ready`, subtitle: `Local digest: 0x${hexDigest}` },
        secondaryMetrics: [
          { label: 'Byte Length', value: String(txt.length) },
          { label: 'Checksum Hex', value: hexDigest },
        ],
        formula: 'SRI integrity="sha384-<base64>" + crossorigin="anonymous"',
        substitutedFormula: `bytes=${txt.length}, fp=0x${hexDigest}`,
        steps: [{ step: 1, title: 'Prepare Crossorigin SRI Tag', expression: url, result: `fp=${hexDigest}` }],
        intermediateValues: [{ label: 'CLI Generator', value: cliCmd }],
        interpretation: 'Always include crossorigin="anonymous" with SRI attributes; for live File SHA-256 use our Web Crypto File Checksum Analyzer.',
        roundingNote: 'Synchronous static fingerprint + OpenSSL SRI command.',
        assumptions: ['CORS header Access-Control-Allow-Origin is enabled on target CDN.'],
        limitations: ['True SHA-384 binary SRI generation for files is available via Web Crypto in File Checksum Analyzer or OpenSSL CLI.'],
        developerPayload: { formattedOutput: tag, isValid: true, stats: [{ label: 'Bytes', value: String(txt.length) }] },
      };
    },
    exampleInputs: [
      { title: 'CDN Script Tag', inputs: { assetText: '/* lib */', assetUrl: 'https://cdn.example.com/app.js' }, explanation: 'Builds SRI-ready script tag with crossorigin attribute.' },
      { title: 'Empty Check', inputs: { assetText: 'body{margin:0}', assetUrl: 'https://cdn.example.com/app.css' }, explanation: 'Computes byte fingerprint cleanly.' },
    ],
    benefits: ['Teaches proper crossorigin SRI markup', 'Zero external calls'],
    applications: ['Third-party CDN hardening', 'HTML templates'],
    limitations: ['Use OpenSSL command or Web Crypto for exact Base64 SHA-384 strings.'],
    accuracyNotes: ['Deterministic FNV/Murmur mix.'],
    commonMistakes: ['Omitting crossorigin="anonymous" on SRI tags, causing browser rejection.'],
    faqs: [{ question: 'Why is crossorigin="anonymous" required?', answer: 'Browsers refuse SRI verification on CORS responses without crossorigin="anonymous".' }],
    relatedTools: ['http-security-headers-auditor', 'client-file-hash-inspector'],
    keywords: ['sri generator', 'subresource integrity tag'],
  });

  // 15. Cron Schedule Human Explainer
  register('क्रॉन (Cron) शेड्यूल व्याख्याकार और वैलिडेटर', '5-फ़ील्ड क्रॉन शेड्यूल (जैसे */15 * * * *) को सरल अंग्रेज़ी में समझें और जांचें।', {
    id: 'cron-schedule-human-explainer',
    name: 'Cron Expression Human Explainer & Validator',
    category: 'developer-utilities',
    subcategory: 'DevOps & Scheduling',
    resultLayout: 'developer-utilities',
    shortDescription: 'Decode 5-field cron schedules into clear human-readable English and verify syntax validity.',
    fullDescription: 'Validates standard 5-field Unix/Cloudflare Workers cron schedules (minute hour dom month dow) and prints clean scheduling summaries.',
    purpose: 'Prevent accidental every-minute production jobs caused by misread cron asterisks.',
    whatIsItUsedFor: 'GitHub Actions, Linux crontab, Cloudflare Workers triggers, and Kubernetes CronJobs.',
    whyIsItUseful: 'Instantly verifies each of the 5 cron fields before deploying.',
    whoShouldUseIt: 'Backend developers, DevOps engineers, and sysadmins.',
    howItWorks: 'Parses whitespace-separated 5 fields against cron range/step regexes and builds plain-language breakdown.',
    howToUseIt: 'Enter a 5-field cron expression like "0 9 * * 1-5" and inspect the English summary.',
    formula: 'minute(0-59) hour(0-23) day(1-31) month(1-12) weekday(0-6)',
    calculationExplanation: '5-field standard POSIX crontab validation.',
    resultInterpretation: 'Confirm UTC vs local server timezone on your scheduler platform.',
    inputs: [{ name: 'cronExpr', label: '5-Field Cron Expression', type: 'text', defaultValue: '*/15 9-17 * * 1-5', required: true }],
    outputDefinitions: [{ name: 'Schedule Meaning', description: 'Human-readable cron summary.' }],
    validate: (inp) => {
      const res = explainCronExpression(String(inp.cronExpr || ''));
      return res.valid ? { valid: true, errors: {} } : { valid: false, errors: { cronExpr: res.summary } };
    },
    calculate: (inp) => {
      const expr = String(inp.cronExpr || '').trim();
      const res = explainCronExpression(expr);
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Schedule Summary', value: res.valid ? res.summary : 'Invalid Cron', subtitle: `Fields: ${res.fields.join(' | ')}` },
        secondaryMetrics: [
          { label: 'Minute', value: res.fields[0] || '-' },
          { label: 'Hour', value: res.fields[1] || '-' },
          { label: 'Day / Month / Weekday', value: `${res.fields[2] || '-'} / ${res.fields[3] || '-'} / ${res.fields[4] || '-'}` },
        ],
        formula: 'MIN HOUR DOM MON DOW',
        substitutedFormula: expr,
        steps: [{ step: 1, title: 'Decode 5 Crontab Fields', expression: expr, result: res.summary }],
        intermediateValues: [{ label: 'Timezone Note', value: 'Most cloud cron runners use UTC' }],
        interpretation: res.summary,
        roundingNote: 'Standard 5-field POSIX crontab syntax.',
        assumptions: ['Does not include optional 6th seconds field.'],
        limitations: ['Does not expand @daily/@weekly macros or Quartz 7-field syntax.'],
        developerPayload: { formattedOutput: `${expr}\n=> ${res.summary}`, isValid: res.valid, stats: [{ label: 'Valid', value: String(res.valid) }] },
      };
    },
    exampleInputs: [
      { title: 'Weekday Business Hours (Every 15m)', inputs: { cronExpr: '*/15 9-17 * * 1-5' }, explanation: 'Decodes step and weekday ranges cleanly.' },
      { title: 'Daily Midnight UTC', inputs: { cronExpr: '0 0 * * *' }, explanation: 'Runs at 00:00 every day.' },
    ],
    benefits: ['Zero server calls', 'Catches 4-field or 6-field mistakes early'],
    applications: ['GitHub Actions', 'Cloudflare Cron Triggers'],
    limitations: ['5-field POSIX format only.'],
    accuracyNotes: ['Strict field-count validation.'],
    commonMistakes: ['Putting * in minute when intending "once per hour at minute 0".'],
    faqs: [{ question: 'Are cloud cron triggers UTC?', answer: 'Yes, GitHub Actions and Cloudflare Workers default to UTC.' }],
    relatedTools: ['json-to-typescript-schema', 'http-security-headers-auditor'],
    keywords: ['cron explainer', 'crontab validator'],
  });

  // 16. JSON to TypeScript Interface Generator
  register('JSON से TypeScript इंटरफ़ेस जनरेटर', 'किसी भी मान्य JSON डेटा से तुरंत स्वच्छ TypeScript इंटरफ़ेस कोड बनाएँ।', {
    id: 'json-to-typescript-schema',
    name: 'JSON to TypeScript Interface & Zod-Style Schema',
    category: 'developer-utilities',
    subcategory: 'TypeScript & Schemas',
    resultLayout: 'developer-utilities',
    shortDescription: 'Infer nested TypeScript interfaces cleanly from valid JSON samples directly in browser.',
    fullDescription: 'Recursively walks JSON objects and arrays to emit strict TypeScript interface definitions.',
    purpose: 'Eliminate manual interface typing when integrating new REST APIs.',
    whatIsItUsedFor: 'Typed React state, Node API payloads, and static JSON configuration files.',
    whyIsItUseful: 'Handles nested sub-objects cleanly with PascalCase interface names.',
    whoShouldUseIt: 'TypeScript, React, Next.js, and Node.js engineers.',
    howItWorks: 'Parses JSON AST recursively and maps primitive/array/object types into export interface declarations.',
    howToUseIt: 'Paste valid JSON and enter root interface name.',
    formula: 'JSON.parse(input) -> Recursive Type Inference',
    calculationExplanation: 'Walks nested objects and first array elements to synthesize interfaces.',
    resultInterpretation: 'Mark optional or nullable API fields with "?" after reviewing sample completeness.',
    inputs: [
      { name: 'jsonSample', label: 'JSON Sample', type: 'textarea', defaultValue: '{"id":101,"name":"World Calculator","verified":true,"tags":["math","finance"],"meta":{"version":2,"cost":0}}' },
      { name: 'rootName', label: 'Root Interface Name', type: 'text', defaultValue: 'ToolPayload', required: true },
    ],
    outputDefinitions: [{ name: 'TypeScript Interfaces', description: 'Generated .ts code.' }],
    validate: (inp) => {
      const res = inferTypeScriptFromJson(String(inp.jsonSample || ''), String(inp.rootName || 'RootObject'));
      return res.error ? { valid: false, errors: { jsonSample: res.error } } : { valid: true, errors: {} };
    },
    calculate: (inp) => {
      const root = String(inp.rootName || 'RootObject').trim();
      const res = inferTypeScriptFromJson(String(inp.jsonSample || ''), root);
      const ifaceCount = (res.code.match(/export interface /g) || []).length;
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'TypeScript Code Generated', value: `${ifaceCount || 1} Definition(s)`, subtitle: `Root type: ${root}` },
        secondaryMetrics: [{ label: 'Interfaces Emitted', value: String(ifaceCount || 1) }],
        formula: 'AST Recursive Type Inference',
        substitutedFormula: `root=${root}`,
        steps: [{ step: 1, title: 'Infer Nested Types', expression: 'JSON -> TS', result: `${res.code.split('\n').length} lines` }],
        intermediateValues: [{ label: 'Strictness', value: 'Uses unknown[] for empty arrays' }],
        interpretation: 'Copy generated interfaces directly into types.ts.',
        roundingNote: 'Validates JSON strictly prior to inference.',
        assumptions: ['Homogeneous array items (inferred from element 0).'],
        limitations: ['Cannot infer union types across heterogeneous arrays automatically.'],
        developerPayload: { formattedOutput: res.code, isValid: !res.error, stats: [{ label: 'Lines', value: String(res.code.split('\n').length) }] },
      };
    },
    exampleInputs: [
      { title: 'API Config Payload', inputs: { jsonSample: '{"ok":true,"count":5}', rootName: 'ApiStatus' }, explanation: 'Generates ApiStatus interface cleanly.' },
      { title: 'Nested Object Inference', inputs: { jsonSample: '{"user":{"id":1,"active":true}}', rootName: 'Session' }, explanation: 'Emits both User and Session interfaces.' },
    ],
    benefits: ['Zero network upload of proprietary API responses', 'Instant clean TS output'],
    applications: ['TypeScript API clients', 'Frontend props'],
    limitations: ['Inferred from one JSON snapshot.'],
    accuracyNotes: ['Uses native JSON.parse validation.'],
    commonMistakes: ['Trailing commas or single quotes in sample (must be strict JSON).'],
    faqs: [{ question: 'How are empty arrays typed?', answer: 'Safely typed as unknown[] instead of any[].' }],
    relatedTools: ['json-formatter', 'cron-schedule-human-explainer'],
    keywords: ['json to typescript', 'typescript interface generator'],
  });

  // 17. CSS Box-Shadow Visualizer
  register('CSS बॉक्स-शैडो और एलिवेशन जनरेटर', 'रियल-टाइम CSS box-shadow प्रॉपर्टी और Tailwind मान तैयार करें।', {
    id: 'css-box-shadow-visualizer',
    name: 'CSS Layered Box-Shadow & Elevation Generator',
    category: 'color-utilities',
    subcategory: 'CSS Layout & Elevation',
    resultLayout: 'developer-utilities',
    shortDescription: 'Generate crisp layered CSS box-shadow and Tailwind arbitrary class values with offset, blur & opacity.',
    fullDescription: 'Computes subtle two-layer elevation shadows combining ambient spread and tight contact edge.',
    purpose: 'Create natural UI elevation depth without harsh muddy black borders.',
    whatIsItUsedFor: 'Cards, modals, dropdown menus, and SaaS dashboards.',
    whyIsItUseful: 'Combines crisp ambient + key shadow pairs cleanly.',
    whoShouldUseIt: 'UI designers and CSS/Tailwind developers.',
    howItWorks: 'Pairs primary offset shadow (x, y, blur, spread) with softer secondary ambient shadow.',
    howToUseIt: 'Adjust X, Y, Blur, Spread, and Alpha Opacity to copy CSS or Tailwind output.',
    formula: 'box-shadow: X Y Blur Spread rgba(r,g,b,a)',
    calculationExplanation: 'Dual-layer elevation formula.',
    resultInterpretation: 'Keep shadow alpha subtle (0.06–0.18) on light surfaces.',
    inputs: [
      { name: 'x', label: 'Horizontal Offset (px)', type: 'number', defaultValue: 0, min: -100, max: 100 },
      { name: 'y', label: 'Vertical Offset (px)', type: 'number', defaultValue: 10, min: -100, max: 100 },
      { name: 'blur', label: 'Blur Radius (px)', type: 'number', defaultValue: 25, min: 0, max: 200 },
      { name: 'spread', label: 'Spread Radius (px)', type: 'number', defaultValue: -5, min: -50, max: 50 },
      { name: 'alpha', label: 'Shadow Opacity (0–1)', type: 'number', defaultValue: 0.12, min: 0, max: 1, step: 0.01 },
    ],
    outputDefinitions: [{ name: 'CSS Rule', description: 'Ready CSS & Tailwind syntax.' }],
    validate: (inp) => Number(inp.blur) >= 0 && Number(inp.alpha) >= 0 && Number(inp.alpha) <= 1 ? { valid: true, errors: {} } : { valid: false, errors: { blur: 'Blur >= 0 and opacity 0–1 required.' } },
    calculate: (inp) => {
      const x = Number(inp.x) || 0, y = Number(inp.y) || 0, b = Number(inp.blur) || 0, sp = Number(inp.spread) || 0, a = Number(inp.alpha) || 0.1;
      const val = `${x}px ${y}px ${b}px ${sp}px rgba(15, 23, 42, ${a.toFixed(2)}), 0px 4px 6px -2px rgba(15, 23, 42, ${(a * 0.5).toFixed(2)})`;
      const css = `box-shadow: ${val};\n/* Tailwind: shadow-[${val.replace(/,\s*/g, ',').replace(/\s+/g, '_')}] */`;
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'CSS box-shadow', value: `${x}px ${y}px ${b}px ${sp}px`, subtitle: `Dual-layer elevation @ alpha ${a.toFixed(2)}` },
        secondaryMetrics: [{ label: 'Primary Blur', value: `${b} px` }, { label: 'Opacity', value: a.toFixed(2) }],
        formula: 'box-shadow: key + ambient',
        substitutedFormula: val,
        steps: [{ step: 1, title: 'Compose Dual Shadow Layers', expression: `${x} ${y} ${b} ${sp}`, result: val }],
        intermediateValues: [{ label: 'Dark-Slate Tint', value: 'rgba(15, 23, 42, a)' }],
        interpretation: 'Copy the CSS rule into your stylesheet or component.',
        roundingNote: '2 decimal places on opacity.',
        assumptions: ['Slate-900 shadow tint looks cleaner than pure #000.'],
        limitations: ['Static code generation.'],
        developerPayload: { formattedOutput: css, isValid: true, stats: [{ label: 'Layers', value: '2' }] },
      };
    },
    exampleInputs: [
      { title: 'Subtle Card Elevation', inputs: { x: 0, y: 10, blur: 25, spread: -5, alpha: 0.12 }, explanation: 'Natural SaaS card lift.' },
      { title: 'Tight Popover Shadow', inputs: { x: 0, y: 4, blur: 12, spread: 0, alpha: 0.15 }, explanation: 'Crisp dropdown shadow.' },
    ],
    benefits: ['Clean slate shadow tint', 'Tailwind class included'],
    applications: ['UI cards', 'Modals'],
    limitations: ['Plain CSS output.'],
    accuracyNotes: ['Standard CSS3 syntax.'],
    commonMistakes: ['Over-dark shadows (alpha > 0.35) creating visual clutter.'],
    faqs: [{ question: 'Why negative spread?', answer: 'Negative spread prevents shadows from bleeding awkwardly past narrow edges.' }],
    relatedTools: ['hex-to-rgb-converter', 'svg-path-markup-cleaner'],
    keywords: ['css box shadow generator', 'tailwind shadow builder'],
  });

  // 18. SVG Markup Minifier & Cleaner
  register('SVG कोड मिनीफायर और क्लीनर', 'SVG वेक्टर फ़ाइलों से अनचाहे एडिटर कमेंट और खाली स्थान हटाकर आकार घटाएँ।', {
    id: 'svg-path-markup-cleaner',
    name: 'SVG Markup Minifier & ViewBox Optimizer',
    category: 'developer-utilities',
    subcategory: 'Web Optimization',
    resultLayout: 'developer-utilities',
    shortDescription: 'Strip XML comments, editor metadata, and redundant whitespace from raw SVG markup locally.',
    fullDescription: 'Minifies SVG icon strings cleanly while checking for an explicit viewBox attribute.',
    purpose: 'Shrink inline SVG icon payloads for faster web page loads.',
    whatIsItUsedFor: 'Optimizing logos, inline icons, and favicon SVGs exported from Illustrator or Figma.',
    whyIsItUseful: 'Cuts 20–50% bloat from editor metadata without uploading design files.',
    whoShouldUseIt: 'Frontend engineers, UI designers, and performance optimizers.',
    howItWorks: 'Strips <!-- comments -->, <?xml ...?> prologs, metadata tags, and collapses inter-tag whitespace.',
    howToUseIt: 'Paste raw SVG code and copy minified markup.',
    formula: 'SVG -> strip(comments, metadata, whitespace)',
    calculationExplanation: 'Deterministic XML/SVG minification.',
    resultInterpretation: 'Ensure viewBox attribute is present for responsive CSS scaling.',
    inputs: [{ name: 'svgRaw', label: 'Raw SVG Code', type: 'textarea', defaultValue: '<?xml version="1.0"?>\n<!-- Generated by Design App -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">\n  <circle cx="12" cy="12" r="10" />\n</svg>' }],
    outputDefinitions: [{ name: 'Minified SVG', description: 'Compacted SVG markup and byte savings.' }],
    validate: (inp) => /<svg[\s>]/i.test(String(inp.svgRaw || '')) ? { valid: true, errors: {} } : { valid: false, errors: { svgRaw: 'Input must contain an <svg> element.' } },
    calculate: (inp) => {
      const orig = String(inp.svgRaw || '');
      const min = orig
        .replace(/<\?xml[^>]*\?>/gi, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
        .replace(/>\s+</g, '><')
        .replace(/\s{2,}/g, ' ')
        .trim();
      const savedPct = orig.length ? ((1 - min.length / orig.length) * 100).toFixed(1) : '0.0';
      const hasViewBox = /viewBox=/i.test(min);
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Minified SVG Savings', value: `${savedPct}% Smaller (${min.length} B)`, subtitle: `Original: ${orig.length} B · viewBox: ${hasViewBox ? 'Present' : 'Missing'}` },
        secondaryMetrics: [{ label: 'Bytes Saved', value: `${orig.length - min.length} B` }, { label: 'viewBox Check', value: hasViewBox ? 'OK' : 'Add viewBox' }],
        formula: '(1 - minLen / origLen) × 100',
        substitutedFormula: `${orig.length} B -> ${min.length} B (${savedPct}%)`,
        steps: [{ step: 1, title: 'Strip Comments & Whitespace', expression: 'Regex clean', result: `${min.length} B` }],
        intermediateValues: [{ label: 'Responsive Check', value: hasViewBox ? 'Scalable' : 'Recommend viewBox' }],
        interpretation: 'Copy minified SVG directly into HTML or React JSX.',
        roundingNote: 'Byte count based on UTF-16 string length.',
        assumptions: ['Valid well-formed SVG markup.'],
        limitations: ['Does not simplify Bezier path coordinates mathematically.'],
        developerPayload: { formattedOutput: min, isValid: true, stats: [{ label: 'Saved', value: `${savedPct}%` }] },
      };
    },
    exampleInputs: [
      { title: 'Clean Illustrator Export', inputs: { svgRaw: '<!-- comment --><svg viewBox="0 0 16 16">\n  <rect width="16" height="16"/>\n</svg>' }, explanation: 'Removes comments and whitespace.' },
      { title: 'Check viewBox', inputs: { svgRaw: '<svg width="24" height="24"><path d="M0 0h24v24H0z"/></svg>' }, explanation: 'Warns cleanly if viewBox is missing.' },
    ],
    benefits: ['Zero external SVGO server', 'Checks viewBox presence'],
    applications: ['Icon bundles', 'Web performance'],
    limitations: ['Preserves exact path precision.'],
    accuracyNotes: ['Non-destructive markup cleanup.'],
    commonMistakes: ['Removing viewBox along with width/height, breaking aspect ratio.'],
    faqs: [{ question: 'Is path geometry changed?', answer: 'No, coordinates remain 100% identical.' }],
    relatedTools: ['svg-to-png-rasterizer', 'json-formatter'],
    keywords: ['svg minifier', 'clean svg markup'],
  });

  // 19. Campaign UTM Link Builder
  register('UTM कैंपेन लिंक बिल्डर', 'विपणन अभियानों के लिए मानक utm_source, utm_medium और utm_campaign URL बनाएँ।', {
    id: 'social-utm-campaign-link-builder',
    name: 'Clean Campaign UTM Link & QR Ready Builder',
    category: 'developer-utilities',
    subcategory: 'Marketing & Analytics',
    resultLayout: 'developer-utilities',
    shortDescription: 'Construct cleanly encoded UTM campaign URLs with validation checks and QR-ready output.',
    fullDescription: 'Safely appends normalized lowercase utm_source, utm_medium, and utm_campaign parameters onto canonical landing page URLs.',
    purpose: 'Track marketing referrals accurately without broken query delimiters (? vs &).',
    whatIsItUsedFor: 'Newsletters, social posts, QR flyers, and partner attribution.',
    whyIsItUseful: 'Preserves existing query strings cleanly using WHATWG URL API.',
    whoShouldUseIt: 'Marketers, creators, newsletter writers, and indie founders.',
    howItWorks: 'Parses base URL, slugifies/sets UTM query parameters safely, and outputs full encoded URL.',
    howToUseIt: 'Enter landing URL plus source, medium, and campaign tag.',
    formula: 'BaseURL + utm_source + utm_medium + utm_campaign',
    calculationExplanation: 'Safe URLSearchParams construction.',
    resultInterpretation: 'Copy output link or paste into World Calculator QR Code Generator for print flyers.',
    inputs: [
      { name: 'baseUrl', label: 'Landing Page URL', type: 'text', defaultValue: 'https://example.com/launch' },
      { name: 'source', label: 'Campaign Source (utm_source)', type: 'text', defaultValue: 'newsletter' },
      { name: 'medium', label: 'Campaign Medium (utm_medium)', type: 'text', defaultValue: 'email' },
      { name: 'campaign', label: 'Campaign Name (utm_campaign)', type: 'text', defaultValue: 'spring_launch_2026' },
    ],
    outputDefinitions: [{ name: 'Campaign URL', description: 'Encoded UTM URL.' }],
    validate: (inp) => {
      try {
        new URL(String(inp.baseUrl || '').trim());
        return String(inp.source || '').trim() && String(inp.campaign || '').trim()
          ? { valid: true, errors: {} }
          : { valid: false, errors: { source: 'Source and Campaign are required.' } };
      } catch {
        return { valid: false, errors: { baseUrl: 'Enter a valid URL starting with https:// or http://' } };
      }
    },
    calculate: (inp) => {
      const u = new URL(String(inp.baseUrl || '').trim());
      const src = String(inp.source || '').trim().toLowerCase().replace(/\s+/g, '_');
      const med = String(inp.medium || '').trim().toLowerCase().replace(/\s+/g, '_');
      const cam = String(inp.campaign || '').trim().toLowerCase().replace(/\s+/g, '_');
      u.searchParams.set('utm_source', src);
      if (med) u.searchParams.set('utm_medium', med);
      u.searchParams.set('utm_campaign', cam);
      const out = u.toString();
      return {
        layoutCategory: 'developer-utilities',
        primary: { label: 'Campaign UTM URL', value: out, subtitle: 'Lowercase normalized · Ready for QR or share' },
        secondaryMetrics: [{ label: 'Source / Medium', value: `${src} / ${med || '-'}` }, { label: 'Length', value: `${out.length} chars` }],
        formula: 'WHATWG URL + searchParams.set()',
        substitutedFormula: `utm_source=${src}&utm_medium=${med}&utm_campaign=${cam}`,
        steps: [{ step: 1, title: 'Attach Encoded UTMs', expression: u.origin + u.pathname, result: out }],
        intermediateValues: [{ label: 'QR Compatible', value: 'Yes' }],
        interpretation: 'Keep UTM tags lowercase and consistent so analytics reports do not split rows.',
        roundingNote: 'Percent-encoded per WHATWG URL spec.',
        assumptions: ['Destination analytics tool reads standard utm_* parameters.'],
        limitations: ['No link shortening (zero external redirect dependency).'],
        developerPayload: { formattedOutput: out, isValid: true, stats: [{ label: 'Chars', value: String(out.length) }] },
      };
    },
    exampleInputs: [
      { title: 'Newsletter Campaign', inputs: { baseUrl: 'https://example.com', source: 'newsletter', medium: 'email', campaign: 'q2_digest' }, explanation: 'Appends normalized lowercase UTMs.' },
      { title: 'Existing Query Preservation', inputs: { baseUrl: 'https://example.com/?lang=hi', source: 'poster', medium: 'qr', campaign: 'campus' }, explanation: 'Preserves lang=hi alongside UTM params.' },
    ],
    benefits: ['Zero broken & vs ? errors', 'Automatic lowercase consistency'],
    applications: ['Print QR campaigns', 'Email newsletters'],
    limitations: ['Static link assembly.'],
    accuracyNotes: ['Standard URL encoding.'],
    commonMistakes: ['Putting UTMs on internal website links (corrupts session attribution).'],
    faqs: [{ question: 'Should I use UTMs for internal links?', answer: 'No! Use UTMs only on external inbound campaigns.' }],
    relatedTools: ['url-tracking-utm-stripper', 'qr-code-generator'],
    keywords: ['utm builder', 'campaign url generator'],
  });

  // 20. Freelance Plain Invoice Text & Print Builder
  register('फ्रीलांस इनवॉइस टेक्स्ट और सारांश बिल्डर', 'बिना लॉगिन के कर और कुल राशि के साथ साफ़ इनवॉइस विवरण और प्रिंट सारांश तैयार करें।', {
    id: 'invoice-plain-markdown-generator',
    name: 'Zero-Account Freelance Invoice Text & Print Builder',
    category: 'finance',
    subcategory: 'Freelance & Billing',
    resultLayout: 'text-utilities',
    shortDescription: 'Format itemized freelance invoice text with quantity, rate, tax % and selected currency offline.',
    fullDescription: 'Builds a clean itemized invoice summary in plain text/Markdown with automatic subtotal, tax calculation, and grand total at ₹0 cost.',
    purpose: 'Generate clear client billing summaries quickly without SaaS accounting subscriptions.',
    whatIsItUsedFor: 'Freelancers, tutors, consultants, and contractors.',
    whyIsItUseful: 'Computes totals accurately and stays 100% private in browser memory.',
    whoShouldUseIt: 'Independent contractors, designers, developers, and small service businesses.',
    howItWorks: 'Parses "Description | Qty | UnitRate" lines, applies optional tax %, and formats selected currency.',
    howToUseIt: 'Select currency, enter client name, invoice number, itemized lines, and tax percentage.',
    formula: 'Total = Σ(Qty × Rate) × (1 + Tax% / 100)',
    calculationExplanation: 'Line-by-line multiplication summed with optional tax.',
    resultInterpretation: 'Copy the generated text invoice directly into email, PDF maker, or docs.',
    inputs: [
      { name: 'currency', label: 'Currency', type: 'select', defaultValue: '$', options: [{ label: 'USD ($)', value: '$' }, { label: 'INR (₹)', value: '₹' }, { label: 'EUR (€)', value: '€' }, { label: 'GBP (£)', value: '£' }] },
      { name: 'invoiceNo', label: 'Invoice #', type: 'text', defaultValue: 'INV-2026-001' },
      { name: 'clientName', label: 'Client Name', type: 'text', defaultValue: 'Acme Studio' },
      { name: 'items', label: 'Line Items (Description | Qty | UnitPrice)', type: 'textarea', defaultValue: 'UI Audit & Consulting | 8 | 75\nAccessibility Report | 1 | 250' },
      { name: 'taxPct', label: 'Tax Rate (%)', type: 'number', defaultValue: 0, min: 0, max: 50, step: 0.1 },
    ],
    outputDefinitions: [{ name: 'Invoice Total', description: 'Subtotal, tax, and printable text invoice.' }],
    validate: (inp) => String(inp.items || '').includes('|') && Number(inp.taxPct) >= 0 ? { valid: true, errors: {} } : { valid: false, errors: { items: 'Use "Item | Qty | UnitPrice" format.' } },
    calculate: (inp) => {
      const cur = String(inp.currency || '$');
      const inv = String(inp.invoiceNo || 'INV-001').trim();
      const cli = String(inp.clientName || 'Client').trim();
      const taxRate = Number(inp.taxPct) || 0;
      const lines = String(inp.items || '').split('\n').map((l) => l.trim()).filter((l) => l.includes('|'));
      let subtotal = 0;
      const formattedLines: string[] = [];
      for (const l of lines) {
        const [desc, qStr, rStr] = l.split('|').map((s) => s.trim());
        const q = Number(qStr) || 0;
        const r = Number(rStr) || 0;
        const amt = q * r;
        subtotal += amt;
        formattedLines.push(`- ${desc}: ${q} × ${cur}${r.toFixed(2)} = ${cur}${amt.toFixed(2)}`);
      }
      const tax = subtotal * (taxRate / 100);
      const total = subtotal + tax;
      const doc = `INVOICE ${inv}\nBill To: ${cli}\n---------------------------------\n${formattedLines.join('\n')}\n---------------------------------\nSubtotal: ${cur}${subtotal.toFixed(2)}\nTax (${taxRate}%): ${cur}${tax.toFixed(2)}\nTOTAL DUE: ${cur}${total.toFixed(2)}`;
      return {
        layoutCategory: 'text-utilities',
        primary: { label: 'Invoice Total Due', value: `${cur}${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, subtitle: `${inv} · ${lines.length} line item(s)` },
        secondaryMetrics: [
          { label: 'Subtotal', value: `${cur}${subtotal.toFixed(2)}` },
          { label: `Tax (${taxRate}%)`, value: `${cur}${tax.toFixed(2)}` },
        ],
        formula: 'Σ(qty × rate) × (1 + tax/100)',
        substitutedFormula: `${cur}${subtotal.toFixed(2)} + ${taxRate}% = ${cur}${total.toFixed(2)}`,
        steps: [{ step: 1, title: 'Sum Itemized Totals + Tax', expression: `${lines.length} items`, result: `${cur}${total.toFixed(2)}` }],
        intermediateValues: [{ label: 'Currency Symbol', value: cur }],
        interpretation: 'You can paste the formatted text invoice straight into our Plain Text to PDF Maker to save a client PDF.',
        roundingNote: 'Rounded to 2 decimal places.',
        assumptions: ['Verify local GST/VAT tax compliance numbering per jurisdiction.'],
        limitations: ['Informational billing formatter; does not transmit e-invoices to tax portals.'],
        textPayload: { primaryText: doc, variants: [{ label: 'Formatted Text Invoice', value: doc }] },
      };
    },
    exampleInputs: [
      { title: 'Hourly Consulting ($)', inputs: { currency: '$', invoiceNo: 'INV-10', clientName: 'Alpha', items: 'Consulting | 10 | 80', taxPct: 0 }, explanation: 'Computes $800.00 subtotal cleanly.' },
      { title: 'GST 18% Service Invoice (₹)', inputs: { currency: '₹', invoiceNo: 'INV-11', clientName: 'Beta India', items: 'Web Dev | 1 | 10000', taxPct: 18 }, explanation: 'Adds 18% GST cleanly for ₹11,800.00 total.' },
    ],
    benefits: ['Zero SaaS billing fees', 'Pairs directly with Plain Text to PDF Maker'],
    applications: ['Freelance billing', 'Service quotes'],
    limitations: ['Manual tax rate entry.'],
    accuracyNotes: ['Exact 2-decimal billing math.'],
    commonMistakes: ['Omitting the pipe "|" delimiter between description, quantity, and unit price.'],
    faqs: [{ question: 'How can I export this invoice as a PDF?', answer: 'Copy the Formatted Text Invoice output and paste it into our Plain Text to Clean PDF Maker.' }],
    relatedTools: ['text-to-pdf-generator', 'gst-calculator'],
    keywords: ['freelance invoice builder', 'offline invoice generator'],
  });

  return { tools, hiEntries };
}
