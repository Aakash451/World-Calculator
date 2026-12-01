import { buildTool } from './toolFactory';
import { ToolDefinition } from '../types';
import { computeTypingMetrics, getDailyChallengeText, TYPING_LESSONS } from './typingMasterHelpers';

export function buildTypingMasterTools(): {
  tools: ToolDefinition[];
  hiEntries: Record<string, { name: string; shortDescription: string }>;
} {
  const hiEntries: Record<string, { name: string; shortDescription: string }> = {
    'typing-master': {
      name: 'टाइपिंग मास्टर — इंटरैक्टिव टाइपिंग स्पीड व टच ट्यूटर',
      shortDescription:
        'लाइव QWERTY कीबोर्ड, उँगली मार्गदर्शन, अंग्रेज़ी व हिंदी अभ्यास, 1–15 मिनट टेस्ट और रीयल-टाइम WPM स्कोर के साथ।',
    },
  };

  const t = buildTool({
    id: 'typing-master',
    name: 'Typing Master — Interactive Touch Typing Tutor & Speed Test',
    category: 'typing-master',
    subcategory: 'Touch Typing Tutor',
    resultLayout: 'text-utilities',
    shortDescription:
      'Interactive QWERTY typing tutor with color-coded finger placement, Beginner to Advanced drills, English & Hindi practice, daily challenges, and timed 1–15 min WPM tests.',
    fullDescription:
      'WORLD CALCULATOR Typing Master provides a complete browser-local keyboard training studio with visual key highlighting, finger-zone badges, timed speed tests (1 to 15 minutes), Home Row and left/right-hand strengthening drills, punctuation and symbols modules, Hindi practice, custom text, and personal best history saved locally.',
    purpose: 'Train accurate touch typing muscle memory, reduce backspace errors, and benchmark net WPM locally.',
    whatIsItUsedFor: 'Daily typing drills, job exam preparation, English & Hindi typing practice, and WPM certification prep.',
    whyIsItUseful: 'Real-time character highlighting, weak-key tracking, and visual finger placement build speed without needing external apps.',
    whoShouldUseIt: 'Students, exam candidates, developers, writers, and anyone improving keyboard fluency.',
    howItWorks: 'Tracks typed keystrokes character-by-character against target passages using high-resolution timestamps to compute Gross WPM, Net WPM, CPM, Accuracy %, and weak keys.',
    howToUseIt: 'Click inside the Typing Master studio below, choose a drill or duration (1–15 min), and begin typing immediately—the timer starts on your first keystroke.',
    formula: 'Gross WPM = (TypedChars / 5) / Minutes · Accuracy = (CorrectChars / TypedChars) × 100',
    calculationExplanation: 'Follows international 5-character-per-word typing standards.',
    resultInterpretation: 'Aim for >= 96% accuracy before pushing faster speed; Net WPM penalizes uncorrected mistakes.',
    inputs: [
      {
        name: 'lessonMode',
        label: 'Practice Preset',
        type: 'select',
        defaultValue: 'beginner',
        options: TYPING_LESSONS.map((l) => ({ label: `${l.title} (${l.level})`, value: l.id })),
      },
      {
        name: 'durationSeconds',
        label: 'Timed Test Duration',
        type: 'select',
        defaultValue: '60',
        options: [
          { label: '1 Minute (60s)', value: '60' },
          { label: '2 Minutes (120s)', value: '120' },
          { label: '5 Minutes (300s)', value: '300' },
          { label: '10 Minutes (600s)', value: '600' },
          { label: '15 Minutes (900s)', value: '900' },
        ],
      },
      {
        name: 'sampleInput',
        label: 'Quick Score Check Passage (Optional)',
        type: 'text',
        defaultValue: 'the cat sat on the warm mat and saw a small bird',
        required: true,
      },
    ],
    outputDefinitions: [{ name: 'Typing Tutor Status', description: 'Live interactive QWERTY keyboard and benchmark summary.' }],
    validate: (inp) =>
      String(inp.sampleInput || '').trim().length > 0
        ? { valid: true, errors: {} }
        : { valid: false, errors: { sampleInput: 'Enter a quick check phrase or launch the live tutor below.' } },
    calculate: (inp) => {
      const mode = String(inp.lessonMode || 'beginner');
      const lesson = TYPING_LESSONS.find((l) => l.id === mode) || TYPING_LESSONS[1];
      const targetText = mode === 'daily-challenge' ? getDailyChallengeText() : lesson.text;
      const typed = String(inp.sampleInput || '');
      const durationSec = Math.max(15, Number(inp.durationSeconds || 60));
      const metrics = computeTypingMetrics(targetText, typed, 30);

      return {
        layoutCategory: 'text-utilities',
        primary: {
          label: 'Typing Master Studio Active',
          value: `${lesson.level} · ${Math.round(durationSec / 60)} Min Test`,
          subtitle: `Drill: ${lesson.title} · Sample Check Accuracy ${metrics.accuracyPct}%`,
        },
        secondaryMetrics: [
          { label: 'Selected Mode', value: lesson.title, highlight: true },
          { label: 'Test Duration', value: `${Math.round(durationSec / 60)} minute(s)` },
          { label: 'Language Track', value: lesson.language },
          { label: 'Sample Accuracy', value: `${metrics.accuracyPct}%` },
        ],
        formula: 'Net WPM = (CorrectChars / 5) / ElapsedMinutes',
        substitutedFormula: `drill=${mode}, duration=${durationSec}s`,
        steps: [
          { step: 1, title: 'Load Lesson & Visual QWERTY Keyboard', expression: lesson.title, result: 'Interactive keyboard ready' },
        ],
        intermediateValues: [{ label: 'Ergonomic Tip', value: lesson.tip }],
        interpretation: 'Type directly in the interactive Typing Master trainer below. Timer starts automatically on your first keystroke.',
        roundingNote: 'Standard 5 characters = 1 word WPM formula.',
        assumptions: ['All personal bests and drills stay 100% locally in your browser localStorage.'],
        limitations: ['Hindi Unicode typing requires your device OS or virtual Hindi keypad layout.'],
        interactiveWidget: 'typing-master',
        interactivePreset: mode,
      };
    },
    exampleInputs: [
      {
        title: '1-Minute Beginner Touch Typing Drill',
        inputs: { lessonMode: 'beginner', durationSeconds: '60', sampleInput: 'the cat sat on the warm mat and saw a small bird' },
        explanation: 'Loads the Beginner touch-typing lesson with a 1-minute countdown.',
      },
      {
        title: '5-Minute Numbers & Symbols Drill',
        inputs: { lessonMode: 'numbers-symbols', durationSeconds: '300', sampleInput: 'Order #4829 total is $1,250.75' },
        explanation: 'Loads top-row numbers & shifted punctuation practice for 5 minutes.',
      },
    ],
    benefits: ['Visual QWERTY keyboard with exact finger color zones', 'English & Hindi practice modes', 'No sign-up or external tracking'],
    applications: ['Touch typing education', 'Government/clerical typing exam practice', 'Developer speed training'],
    limitations: ['Personal best records are stored locally per browser.'],
    accuracyNotes: ['Uses standard 5-keystroke-per-word WPM computation.'],
    commonMistakes: ['Looking down at the physical keyboard instead of the on-screen finger guide.'],
    faqs: [
      { question: 'How is WPM calculated in Typing Master?', answer: 'Every 5 typed characters count as one standard word. Gross WPM divides total words by elapsed minutes, while Net WPM counts accurate characters.' },
      { question: 'Does Typing Master work on mobile and tablets?', answer: 'Yes. Tap inside the practice box on mobile to type with your phone keyboard while viewing live WPM, accuracy, and colored highlights.' },
    ],
    relatedTools: ['typing-speed-wpm-calculator', 'word-counter', 'character-counter'],
    keywords: ['typing master', 'touch typing tutor', 'typing speed test', 'wpm test', 'hindi typing practice'],
  });

  t.canonicalUrl = '/typing-master';
  t.seoTitle = 'Typing Master — Free Touch Typing Tutor & WPM Test | WORLD CALCULATOR';
  t.toolKind = 'utility';

  return { tools: [t], hiEntries };
}
