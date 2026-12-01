export type FingerZone =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'
  | 'thumb';

export interface KeyCapSpec {
  id: string;
  label: string;
  shiftLabel?: string;
  chars: string[];
  finger: FingerZone;
  widthClass?: string;
}

export const FINGER_ZONE_META: Record<FingerZone, { label: string; badgeClass: string; activeBg: string }> = {
  'left-pinky': { label: 'Left Pinky', badgeClass: 'bg-[#EAF5FA] border-[#4C95D5] text-[#38678B]', activeBg: 'bg-[#4C95D5] text-white' },
  'left-ring': { label: 'Left Ring', badgeClass: 'bg-[#FFF7E0] border-[#F5B82E] text-[#38678B]', activeBg: 'bg-[#F5B82E] text-[#232428]' },
  'left-middle': { label: 'Left Middle', badgeClass: 'bg-[#EAF5FA] border-[#38678B] text-[#38678B]', activeBg: 'bg-[#38678B] text-white' },
  'left-index': { label: 'Left Index', badgeClass: 'bg-[#E6F4EA] border-[#4C95D5] text-[#232428]', activeBg: 'bg-[#4C95D5] text-white' },
  'right-index': { label: 'Right Index', badgeClass: 'bg-[#E6F4EA] border-[#4C95D5] text-[#232428]', activeBg: 'bg-[#4C95D5] text-white' },
  'right-middle': { label: 'Right Middle', badgeClass: 'bg-[#EAF5FA] border-[#38678B] text-[#38678B]', activeBg: 'bg-[#38678B] text-white' },
  'right-ring': { label: 'Right Ring', badgeClass: 'bg-[#FFF7E0] border-[#F5B82E] text-[#38678B]', activeBg: 'bg-[#F5B82E] text-[#232428]' },
  'right-pinky': { label: 'Right Pinky', badgeClass: 'bg-[#EAF5FA] border-[#4C95D5] text-[#38678B]', activeBg: 'bg-[#4C95D5] text-white' },
  thumb: { label: 'Thumb (Space)', badgeClass: 'bg-[#EAF5FA] border-[#4C95D5] text-[#38678B]', activeBg: 'bg-[#4C95D5] text-white' },
};

export const QWERTY_ROWS: KeyCapSpec[][] = [
  [
    { id: 'Backquote', label: '`', shiftLabel: '~', chars: ['`', '~'], finger: 'left-pinky' },
    { id: 'Digit1', label: '1', shiftLabel: '!', chars: ['1', '!'], finger: 'left-pinky' },
    { id: 'Digit2', label: '2', shiftLabel: '@', chars: ['2', '@'], finger: 'left-ring' },
    { id: 'Digit3', label: '3', shiftLabel: '#', chars: ['3', '#'], finger: 'left-middle' },
    { id: 'Digit4', label: '4', shiftLabel: '$', chars: ['4', '$'], finger: 'left-index' },
    { id: 'Digit5', label: '5', shiftLabel: '%', chars: ['5', '%'], finger: 'left-index' },
    { id: 'Digit6', label: '6', shiftLabel: '^', chars: ['6', '^'], finger: 'right-index' },
    { id: 'Digit7', label: '7', shiftLabel: '&', chars: ['7', '&'], finger: 'right-index' },
    { id: 'Digit8', label: '8', shiftLabel: '*', chars: ['8', '*'], finger: 'right-middle' },
    { id: 'Digit9', label: '9', shiftLabel: '(', chars: ['9', '('], finger: 'right-ring' },
    { id: 'Digit0', label: '0', shiftLabel: ')', chars: ['0', ')'], finger: 'right-pinky' },
    { id: 'Minus', label: '-', shiftLabel: '_', chars: ['-', '_'], finger: 'right-pinky' },
    { id: 'Equal', label: '=', shiftLabel: '+', chars: ['=', '+'], finger: 'right-pinky' },
    { id: 'Backspace', label: 'Bksp', chars: ['\b'], finger: 'right-pinky', widthClass: 'min-w-[54px]' },
  ],
  [
    { id: 'Tab', label: 'Tab', chars: ['\t'], finger: 'left-pinky', widthClass: 'min-w-[46px]' },
    { id: 'KeyQ', label: 'Q', chars: ['q', 'Q'], finger: 'left-pinky' },
    { id: 'KeyW', label: 'W', chars: ['w', 'W'], finger: 'left-ring' },
    { id: 'KeyE', label: 'E', chars: ['e', 'E'], finger: 'left-middle' },
    { id: 'KeyR', label: 'R', chars: ['r', 'R'], finger: 'left-index' },
    { id: 'KeyT', label: 'T', chars: ['t', 'T'], finger: 'left-index' },
    { id: 'KeyY', label: 'Y', chars: ['y', 'Y'], finger: 'right-index' },
    { id: 'KeyU', label: 'U', chars: ['u', 'U'], finger: 'right-index' },
    { id: 'KeyI', label: 'I', chars: ['i', 'I'], finger: 'right-middle' },
    { id: 'KeyO', label: 'O', chars: ['o', 'O'], finger: 'right-ring' },
    { id: 'KeyP', label: 'P', chars: ['p', 'P'], finger: 'right-pinky' },
    { id: 'BracketLeft', label: '[', shiftLabel: '{', chars: ['[', '{'], finger: 'right-pinky' },
    { id: 'BracketRight', label: ']', shiftLabel: '}', chars: [']', '}'], finger: 'right-pinky' },
    { id: 'Backslash', label: '\\', shiftLabel: '|', chars: ['\\', '|'], finger: 'right-pinky' },
  ],
  [
    { id: 'Caps', label: 'Caps', chars: [], finger: 'left-pinky', widthClass: 'min-w-[54px]' },
    { id: 'KeyA', label: 'A', chars: ['a', 'A'], finger: 'left-pinky' },
    { id: 'KeyS', label: 'S', chars: ['s', 'S'], finger: 'left-ring' },
    { id: 'KeyD', label: 'D', chars: ['d', 'D'], finger: 'left-middle' },
    { id: 'KeyF', label: 'F', chars: ['f', 'F'], finger: 'left-index' },
    { id: 'KeyG', label: 'G', chars: ['g', 'G'], finger: 'left-index' },
    { id: 'KeyH', label: 'H', chars: ['h', 'H'], finger: 'right-index' },
    { id: 'KeyJ', label: 'J', chars: ['j', 'J'], finger: 'right-index' },
    { id: 'KeyK', label: 'K', chars: ['k', 'K'], finger: 'right-middle' },
    { id: 'KeyL', label: 'L', chars: ['l', 'L'], finger: 'right-ring' },
    { id: 'Semicolon', label: ';', shiftLabel: ':', chars: [';', ':'], finger: 'right-pinky' },
    { id: 'Quote', label: "'", shiftLabel: '"', chars: ["'", '"'], finger: 'right-pinky' },
    { id: 'Enter', label: 'Enter', chars: ['\n'], finger: 'right-pinky', widthClass: 'min-w-[60px]' },
  ],
  [
    { id: 'ShiftLeft', label: 'Shift', chars: [], finger: 'left-pinky', widthClass: 'min-w-[64px]' },
    { id: 'KeyZ', label: 'Z', chars: ['z', 'Z'], finger: 'left-pinky' },
    { id: 'KeyX', label: 'X', chars: ['x', 'X'], finger: 'left-ring' },
    { id: 'KeyC', label: 'C', chars: ['c', 'C'], finger: 'left-middle' },
    { id: 'KeyV', label: 'V', chars: ['v', 'V'], finger: 'left-index' },
    { id: 'KeyB', label: 'B', chars: ['b', 'B'], finger: 'left-index' },
    { id: 'KeyN', label: 'N', chars: ['n', 'N'], finger: 'right-index' },
    { id: 'KeyM', label: 'M', chars: ['m', 'M'], finger: 'right-index' },
    { id: 'Comma', label: ',', shiftLabel: '<', chars: [',', '<'], finger: 'right-middle' },
    { id: 'Period', label: '.', shiftLabel: '>', chars: ['.', '>'], finger: 'right-ring' },
    { id: 'Slash', label: '/', shiftLabel: '?', chars: ['/', '?'], finger: 'right-pinky' },
    { id: 'ShiftRight', label: 'Shift', chars: [], finger: 'right-pinky', widthClass: 'min-w-[64px]' },
  ],
  [
    { id: 'Space', label: 'Space Bar', chars: [' '], finger: 'thumb', widthClass: 'flex-1 max-w-[340px]' },
  ],
];

export type TypingModeId =
  | 'home-row'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'left-hand'
  | 'right-hand'
  | 'numbers-symbols'
  | 'punctuation'
  | 'words'
  | 'sentences'
  | 'paragraphs'
  | 'hindi'
  | 'daily-challenge'
  | 'custom';

export interface TypingLesson {
  id: TypingModeId;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Custom';
  language: 'English' | 'Hindi';
  text: string;
  tip: string;
}

export const TYPING_LESSONS: TypingLesson[] = [
  {
    id: 'home-row',
    title: 'Home Row Mastery (ASDF JKL;)',
    level: 'Beginner',
    language: 'English',
    text: 'asdf jkl; fjdk slaj asdf jkl; dad sad lad ask fall flask glass half; a tall lad asks all dads; jkl; fdsa',
    tip: 'Keep your left index on F and right index on J (feel the tactile bumps) and return after every stroke.',
  },
  {
    id: 'beginner',
    title: 'Beginner Touch Typing',
    level: 'Beginner',
    language: 'English',
    text: 'the cat sat on the warm mat and saw a small bird fly past the tall green tree near the quiet lake.',
    tip: 'Prioritize rhythm and accuracy over speed. Look at the screen, never down at the keys.',
  },
  {
    id: 'intermediate',
    title: 'Intermediate Speed Drill',
    level: 'Intermediate',
    language: 'English',
    text: 'Modern web applications run fast calculations locally in your browser without sending personal data across networks.',
    tip: 'Anticipate two letters ahead while keeping wrists neutral and relaxed.',
  },
  {
    id: 'advanced',
    title: 'Advanced Technical Paragraph',
    level: 'Advanced',
    language: 'English',
    text: 'Precision engineering requires deterministic formulas, clean TypeScript architecture, strict edge-case validation, and sub-50ms responsiveness at scale.',
    tip: 'Watch uppercase Shift transitions and hyphenated compound words.',
  },
  {
    id: 'left-hand',
    title: 'Left-Hand Finger Strengthening',
    level: 'Beginner',
    language: 'English',
    text: 'we read fast text after great water starts; fewer stars scatter westward as clever trades create steady rates.',
    tip: 'Every word uses only left-hand QWERTY keys (Q W E R T A S D F G Z X C V B).',
  },
  {
    id: 'right-hand',
    title: 'Right-Hand Finger Strengthening',
    level: 'Beginner',
    language: 'English',
    text: 'you look upon my pink lily hill; join only minimum noisy plum ink; pull up my puppy pool hoop in July noon.',
    tip: 'Every word uses only right-hand QWERTY keys (Y U I O P H J K L N M).',
  },
  {
    id: 'numbers-symbols',
    title: 'Numbers & Symbols Drill',
    level: 'Intermediate',
    language: 'English',
    text: 'Order #4829 total is $1,250.75 (+18% GST). Code: @dev_90! Check 2026-11-30: 100% pass & 0 errors (5/5).',
    tip: 'Stretch from the home row to the top number row and use the opposite hand Shift key for symbols.',
  },
  {
    id: 'punctuation',
    title: 'Punctuation & Quotes Practice',
    level: 'Intermediate',
    language: 'English',
    text: '"Wait," she asked, "is today\'s deadline 5:30 p.m.?" Yes—it\'s confirmed! Check items: speed, accuracy; focus.',
    tip: 'Use your right ring and pinky fingers smoothly for comma, period, semicolon, and quotation marks.',
  },
  {
    id: 'words',
    title: 'High-Frequency English Words',
    level: 'Beginner',
    language: 'English',
    text: 'time person year way day thing man world life hand part child eye woman place work week case point government company number group problem fact',
    tip: 'Treat short common words as single muscle-memory bursts rather than individual letters.',
  },
  {
    id: 'sentences',
    title: 'Structured Sentence Fluency',
    level: 'Intermediate',
    language: 'English',
    text: 'Practice ten minutes daily to build effortless muscle memory. Consistent accuracy always unlocks lasting speed.',
    tip: 'Pause briefly on periods and keep Space Bar strokes crisp with your thumb.',
  },
  {
    id: 'paragraphs',
    title: 'Long-Form Endurance Paragraph',
    level: 'Advanced',
    language: 'English',
    text: 'Good typing speed transforms how quickly you write code, draft documentation, reply to messages, and organize research notes. Rather than forcing rapid bursts full of typos, steady cadence paired with ninety-eight percent accuracy compounds naturally over weeks of focused practice.',
    tip: 'Maintain relaxed shoulders across multi-line paragraphs to prevent fatigue.',
  },
  {
    id: 'hindi',
    title: 'Hindi Practice (अभ्यास वाक्य)',
    level: 'Intermediate',
    language: 'Hindi',
    text: 'नियमित अभ्यास से हिंदी टाइपिंग की गति और शुद्धता दोनों में तेज़ी से सुधार होता है। शांत मन और सही उँगली स्थिति सफलता की कुंजी है।',
    tip: 'Switch your OS keyboard to Hindi InScript / Mangal or Google Input Tools, or tap the Hindi word keys below.',
  },
  {
    id: 'daily-challenge',
    title: 'Daily Typing Challenge',
    level: 'Intermediate',
    language: 'English',
    text: 'Consistent effort beats intensity: measure every keystroke, fix weak keys early, and beat yesterday by two words per minute.',
    tip: 'Rotates deterministically every calendar day to benchmark your personal daily best.',
  },
];

const DAILY_POOL = [
  'Consistent effort beats intensity: measure every keystroke, fix weak keys early, and beat yesterday by two words per minute.',
  'Browser-local tools protect privacy while delivering instant answers across finance, math, typing practice, and media editing.',
  'Accuracy above ninety-six percent is the fastest shortcut to crossing eighty words per minute on any standard QWERTY keyboard.',
  'Strong touch typists never chase speed with backspace; they build calm finger accuracy from home row foundations outward.',
  'Clean code, clear writing, and confident communication all benefit from effortless keyboard fluency every single day.',
];

export function getDailyChallengeText(date = new Date()): string {
  const dayKey = date.getUTCFullYear() * 372 + (date.getUTCMonth() + 1) * 31 + date.getUTCDate();
  return DAILY_POOL[Math.abs(dayKey) % DAILY_POOL.length];
}

export function findKeyForChar(ch: string): { key: KeyCapSpec | null; needsShift: boolean } {
  if (!ch) return { key: null, needsShift: false };
  for (const row of QWERTY_ROWS) {
    for (const key of row) {
      if (key.chars.includes(ch)) {
        const needsShift =
          (key.shiftLabel && key.shiftLabel === ch) ||
          (ch.length === 1 && ch >= 'A' && ch <= 'Z');
        return { key, needsShift: Boolean(needsShift) };
      }
    }
  }
  return { key: null, needsShift: false };
}

export interface TypingMetrics {
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracyPct: number;
  correctChars: number;
  errorChars: number;
  totalTyped: number;
  completionPct: number;
  weakKeys: { char: string; misses: number }[];
}

export function computeTypingMetrics(target: string, typed: string, elapsedSeconds: number): TypingMetrics {
  const safeTarget = target || '';
  const safeTyped = typed || '';
  const totalTyped = safeTyped.length;
  let correctChars = 0;
  let errorChars = 0;
  const missMap = new Map<string, number>();

  const len = Math.min(safeTarget.length, safeTyped.length);
  for (let i = 0; i < len; i++) {
    if (safeTyped[i] === safeTarget[i]) {
      correctChars++;
    } else {
      errorChars++;
      const expected = safeTarget[i] === ' ' ? 'Space' : safeTarget[i];
      missMap.set(expected, (missMap.get(expected) || 0) + 1);
    }
  }
  if (safeTyped.length > safeTarget.length) {
    errorChars += safeTyped.length - safeTarget.length;
  }

  const minutes = Math.max(elapsedSeconds / 60, 1 / 60);
  const grossWpm = totalTyped === 0 ? 0 : Math.round((totalTyped / 5) / minutes);
  const netWpm = totalTyped === 0 ? 0 : Math.max(0, Math.round((correctChars / 5) / minutes));
  const cpm = totalTyped === 0 ? 0 : Math.round(totalTyped / minutes);
  const accuracyPct = totalTyped === 0 ? 100 : Number(((correctChars / totalTyped) * 100).toFixed(1));
  const completionPct =
    safeTarget.length === 0 ? 0 : Number((Math.min(100, (len / safeTarget.length) * 100)).toFixed(1));

  const weakKeys = Array.from(missMap.entries())
    .map(([char, misses]) => ({ char, misses }))
    .sort((a, b) => b.misses - a.misses)
    .slice(0, 6);

  return {
    grossWpm,
    netWpm,
    cpm,
    accuracyPct,
    correctChars,
    errorChars,
    totalTyped,
    completionPct,
    weakKeys,
  };
}
