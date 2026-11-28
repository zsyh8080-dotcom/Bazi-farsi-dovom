export interface MathChallenge {
  a: number;
  b: number;
  answer: number;
}

export interface DictationItem {
  id: string;
  word: string;
  blocks: string[];
  distractor: string;
  sentence: string;
  lesson?: number;
  isCustom?: boolean;
}

/**
 * Normalizes Persian word strings by removing kashida/tatweel connectors (ـ)
 * used on wooden syllable blocks and normalizing Arabic variants (ي/ك) to Persian (ی/ک).
 */
export function normalizePersianWord(word: string): string {
  return word
    .trim()
    .replace(/\u0640/g, '') // remove tatweel (ـ)
    .replace(/\u200c/g, '') // ignore ZWNJ (نیم‌فاصله) differences when joining blocks
    .replace(/\u0651/g, '') // ignore tashdid differences when comparing assembled blocks
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\s+/g, ' ');
}

/**
 * Converts Latin or Persian digits to standard Latin digits for math validation.
 */
export function normalizeDigits(input: string): string {
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  return input
    .trim()
    .split('')
    .map((ch) => {
      const pIdx = persianDigits.indexOf(ch);
      if (pIdx !== -1) return String(pIdx);
      const aIdx = arabicDigits.indexOf(ch);
      if (aIdx !== -1) return String(aIdx);
      return ch;
    })
    .join('');
}

/**
 * Formats an integer using Persian numerals for kid-friendly display.
 */
export function toPersianNumber(num: number): string {
  const digits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(Math.round(num)).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

/**
 * No-fail star calculation (always awards 1 to 3 stars).
 */
export function calculateStars(mistakes: number, totalSteps: number): 1 | 2 | 3 {
  if (totalSteps <= 0) return 3;
  if (mistakes === 0) return 3;
  if (mistakes <= Math.max(2, Math.floor(totalSteps * 0.5))) return 2;
  return 1;
}

/**
 * Coins earned per correct answer, scaling gently with combo streak.
 */
export function calculateCoinsForStep(combo: number): number {
  const safeCombo = Math.max(1, Math.min(combo, 6));
  return 10 + (safeCombo - 1) * 5;
}

/**
 * Toy flashlight hint triggers after 2 mistakes on the same item.
 */
export function shouldShowFlashlightHint(wrongAttempts: number): boolean {
  return wrongAttempts >= 2;
}

/**
 * Joins wooden syllable/letter blocks and compares against expected word.
 */
export function checkDictationAssembly(
  selectedBlocks: string[],
  expectedWord: string,
): boolean {
  const joined = normalizePersianWord(selectedBlocks.join(''));
  const target = normalizePersianWord(expectedWord);
  return joined.length > 0 && joined === target;
}

const PERSIAN_COMBINING_RE = /[\u064B-\u065F\u0670\u0640]/g;
const PERSIAN_LETTER_RE = /[\u0621-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC]/;

/**
 * Persian letters that only connect to the preceding (right) letter and NEVER
 * connect to the following (left) letter.
 */
const NON_LEFT_JOINING_LETTERS = new Set([
  'ا',
  'آ',
  'أ',
  'إ',
  'د',
  'ذ',
  'ر',
  'ز',
  'ژ',
  'و',
  'ؤ',
  'ة',
  'ء',
]);

function getFirstBaseLetter(str: string): string {
  const stripped = str.replace(PERSIAN_COMBINING_RE, '').trim();
  const chars = Array.from(stripped);
  return chars[0] ?? '';
}

function getLastBaseLetter(str: string): string {
  const stripped = str.replace(PERSIAN_COMBINING_RE, '').trim();
  const chars = Array.from(stripped);
  return chars[chars.length - 1] ?? '';
}

/**
 * Returns true if a Persian letter connects visually to the letter that follows it (to its left in RTL).
 */
export function canPersianLetterJoinLeft(ch: string): boolean {
  const base = getLastBaseLetter(ch);
  if (!base || !PERSIAN_LETTER_RE.test(base)) return false;
  return !NON_LEFT_JOINING_LETTERS.has(base);
}

/**
 * Formats the visible prefix/suffix of a fill-in-the-blank Persian spelling word
 * using authentic tatweel (ـ) connectors so middle/initial/final forms match textbook orthography.
 * Example: کثیف -> before: "کـ", after: "ـیف"
 */
export function formatSpellingWordParts(
  before: string,
  after: string,
  candidateLetters: readonly string[],
): { displayBefore: string; displayAfter: string; connectsFromBefore: boolean; connectsToAfter: boolean } {
  const cleanBefore = before.replace(/\u0640+$/, '');
  const cleanAfter = after.replace(/^\u0640+/, '').replace(/^\u0651/, '');
  const connectsFromBefore = Boolean(cleanBefore && canPersianLetterJoinLeft(cleanBefore));
  const hasAfterLetter = Boolean(getFirstBaseLetter(cleanAfter));
  const allCandidatesJoinLeft =
    hasAfterLetter &&
    candidateLetters.length > 0 &&
    candidateLetters.every((letter) => canPersianLetterJoinLeft(letter));

  return {
    displayBefore: connectsFromBefore ? `${cleanBefore}ـ` : cleanBefore,
    displayAfter: allCandidatesJoinLeft ? `ـ${cleanAfter}` : cleanAfter,
    connectsFromBefore,
    connectsToAfter: allCandidatesJoinLeft,
  };
}

/**
 * Formats a single candidate letter button in its true in-word Persian positional shape.
 * Example: for ک[؟]یف -> "ـثـ", "ـسـ", "ـصـ"; for [؟]ویج -> "هـ", "حـ", "خـ"; for ل[؟]ت -> "ـذ", "ـز", "ـضـ"
 */
export function formatSpellingOptionLetter(
  letter: string,
  before: string,
  after: string,
): string {
  const cleanLetter = letter.replace(/\u0640/g, '').trim();
  if (!cleanLetter) return letter;
  const connectsRight = Boolean(before && canPersianLetterJoinLeft(before));
  const connectsLeft = Boolean(getFirstBaseLetter(after) && canPersianLetterJoinLeft(cleanLetter));
  return `${connectsRight ? 'ـ' : ''}${cleanLetter}${connectsLeft ? 'ـ' : ''}`;
}

/**
 * Automatically splits a parent-provided Persian word into 2-4 wooden blocks
 * with authentic tatweel (ـ) connectors so medial/initial/final letter shapes stay true.
 */
export function splitWordIntoBlocks(word: string): string[] {
  const clean = word.trim().replace(/\s+/g, '');
  // Group combining diacritics (e.g. tashdid) with their preceding base letter
  const graphemes: string[] = [];
  for (const ch of Array.from(clean)) {
    if (/[\u064B-\u065F\u0670]/.test(ch) && graphemes.length > 0) {
      graphemes[graphemes.length - 1] += ch;
    } else {
      graphemes.push(ch);
    }
  }

  let rawChunks: string[];
  if (graphemes.length <= 2) {
    rawChunks = graphemes;
  } else if (graphemes.length === 3) {
    rawChunks = [graphemes[0], graphemes[1], graphemes[2]];
  } else if (graphemes.length === 4) {
    rawChunks = [graphemes.slice(0, 2).join(''), graphemes.slice(2).join('')];
  } else {
    rawChunks = [];
    for (let i = 0; i < graphemes.length; i += 2) {
      rawChunks.push(graphemes.slice(i, i + 2).join(''));
    }
  }

  return rawChunks.map((chunk, idx) => {
    const prev = idx > 0 ? rawChunks[idx - 1] : '';
    const next = idx < rawChunks.length - 1 ? rawChunks[idx + 1] : '';
    const joinsRight = Boolean(prev && canPersianLetterJoinLeft(prev));
    const joinsLeft = Boolean(next && canPersianLetterJoinLeft(chunk));
    return `${joinsRight ? 'ـ' : ''}${chunk}${joinsLeft ? 'ـ' : ''}`;
  });
}

/**
 * Picks a realistic homophone distractor letter for a custom Persian word.
 */
export function pickHomophoneDistractor(word: string): string {
  const pairs: Array<[string, string]> = [
    ['ث', 'س'],
    ['س', 'ص'],
    ['ص', 'س'],
    ['ذ', 'ز'],
    ['ز', 'ظ'],
    ['ظ', 'ز'],
    ['ض', 'ز'],
    ['ط', 'ت'],
    ['ت', 'ط'],
    ['ح', 'ه'],
    ['ه', 'ح'],
    ['غ', 'ق'],
    ['ق', 'غ'],
  ];
  for (const [target, alt] of pairs) {
    if (word.includes(target)) return alt;
  }
  return 'ص';
}

/**
 * Generates a two-digit addition problem for the Parent Gate lock.
 */
export function generateParentMathChallenge(seed?: number): MathChallenge {
  const rng =
    typeof seed === 'number'
      ? () => {
          const x = Math.sin(seed * 9301 + 49297) * 10000;
          return x - Math.floor(x);
        }
      : Math.random;
  const a = 14 + Math.floor(rng() * 35); // 14..48
  const b = 12 + Math.floor(((typeof seed === 'number' ? Math.abs(Math.cos(seed * 17)) : Math.random()) % 1) * 35); // 12..46
  return { a, b, answer: a + b };
}

/**
 * Validates parent math gate answer supporting both Persian and Latin digits.
 */
export function validateParentMathAnswer(
  challenge: MathChallenge,
  input: string,
): boolean {
  const normalized = normalizeDigits(input);
  if (!/^\d+$/.test(normalized)) return false;
  return Number(normalized) === challenge.answer;
}

let sessionSeedCounter = 0;

/**
 * Generates a fresh non-repeating integer seed each time a child enters or replays a station,
 * guaranteeing varied question order and option placement across sessions.
 */
export function createRandomSeed(): number {
  sessionSeedCounter += 1;
  const entropy = Math.floor(Math.random() * 1_000_000);
  return ((Date.now() % 1_000_000) + entropy + sessionSeedCounter * 7919) >>> 0;
}

/**
 * Deterministic shuffle helper using Fisher-Yates (non-mutating).
 */
export function shuffleArray<T>(items: readonly T[], seed?: number): T[] {
  const copy = [...items];
  let s = typeof seed === 'number' ? seed : createRandomSeed();
  const nextRand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Common Persian interrogative words taught in Grade 2 to help children
 * visually recognize why a sentence ends with a question mark (؟).
 */
export const PERSIAN_QUESTION_WORDS: readonly string[] = [
  'آیا',
  'چرا',
  'کجا',
  'چه کسی',
  'چه چیزی',
  'چگونه',
  'چطور',
  'چند',
  'کدام',
  'کی',
  'چه',
];

/**
 * Selects a round of items from a curriculum bank while prioritizing items
 * the child has not yet seen in the current session (smart spaced variety).
 */
export function prioritizeUnseenItems<T extends { id: string }>(
  items: readonly T[],
  seenIds: readonly string[],
  count: number,
  seed?: number,
): T[] {
  const seenSet = new Set(seenIds);
  const unseen = shuffleArray(
    items.filter((item) => !seenSet.has(item.id)),
    seed,
  );
  const seen = shuffleArray(
    items.filter((item) => seenSet.has(item.id)),
    typeof seed === 'number' ? seed + 7919 : undefined,
  );
  return [...unseen, ...seen].slice(0, count);
}

/**
 * Formats an optional child name for warm Persian encouragement messages.
 */
export function formatChildName(childName: string, fallback = 'قهرمان'): string {
  const clean = childName.trim();
  return clean.length > 0 ? clean : fallback;
}

export type RexTabId = 'dictation' | 'stories' | 'radar' | 'poem';

export const REX_TAB_ORDER: readonly RexTabId[] = ['dictation', 'stories', 'radar', 'poem'];

/**
 * Pure evaluator for Station 4 (Rex Corner).
 * Guarantees that completing ONLY one sub-tab (e.g. jumping directly to Star Poem)
 * NEVER completes Station 4 or awards the full-station 3-star medal.
 */
export function evaluateStation4Completion(
  completedTabs: Record<RexTabId, boolean>,
): {
  allComplete: boolean;
  completedCount: number;
  remainingTabs: RexTabId[];
  nextIncompleteTab: RexTabId | null;
} {
  const remainingTabs = REX_TAB_ORDER.filter((tab) => !completedTabs[tab]);
  return {
    allComplete: remainingTabs.length === 0,
    completedCount: REX_TAB_ORDER.length - remainingTabs.length,
    remainingTabs,
    nextIncompleteTab: remainingTabs[0] ?? null,
  };
}

/**
 * 2-tier progressive scaffolding hint level:
 * 0 = no hint
 * 1 = meaningful contextual clue (helps child think without giving away the answer)
 * 2 = eliminate one wrong option
 * 3 = flashlight glow on the correct answer
 */
export function getProgressiveHintLevel(
  wrongAttempts: number,
  manualHintClicks: number,
): 0 | 1 | 2 | 3 {
  const total = Math.max(0, wrongAttempts) + Math.max(0, manualHintClicks);
  if (total <= 0) return 0;
  if (total === 1) return 1;
  if (total === 2) return 2;
  return 3;
}

export type SkillOutcome = 'firstTry' | 'withHint' | 'needsReview';

/**
 * Classifies how a child answered an item for the 3-state parent report.
 */
export function classifyAttemptOutcome(
  wrongAttemptsBeforeSuccess: number,
  usedHint: boolean,
): SkillOutcome {
  if (wrongAttemptsBeforeSuccess === 0 && !usedHint) return 'firstTry';
  if (wrongAttemptsBeforeSuccess <= 1 && usedHint) return 'withHint';
  return 'needsReview';
}

/**
 * Contextual Grade 2 clues for Synonym Train (Tier 1 hint — never directly spoils the answer!).
 */
const SYNONYM_CLUES: Record<string, string> = {
  پاکیزه: 'وقتی دست‌ها و کلاس هیچ گرد و خاکی نداره، چطوریه؟',
  'خوش‌حال': 'وقتی جایزه می‌گیری و لبخند می‌زنی، چه حسی داری؟',
  آهسته: 'لاک‌پشت بدون عجله و یواش راه می‌ره؛ چه کلمه‌ای هم‌معنیشه؟',
  مراقبت: 'وقتی از گوش‌هات خوب نگهداری می‌کنی، داری ازشون چه کار می‌کنی؟',
  پاسخ: 'وقتی معلّم سؤال می‌پرسه، تو چی بهش می‌دی؟',
  'اوّل': 'نقطه‌ی شروع یک مسابقه یا داستان رو چی می‌گن؟',
  تلاش: 'وقتی برای یاد گرفتن یک کار سخت زحمت می‌کشی، داری چی کار می‌کنی؟',
  خیلی: 'وقتی ستاره‌ها بیش از حد قشنگ باشن، به جای «خیلی» چی می‌گیم؟',
  زیبا: 'وقتی حنایی خودش رو شست، خال‌خالی گفت چقدر قشنگ و ... شدی!',
  سالم: 'کسی که هیچ بیماری نداره و بدنش قویه چطوریه؟',
  'معلّم': 'کسی که توی کلاس درس می‌ده و به ما چیزهای خوب یاد می‌ده کیه؟',
  پاکیزگی: 'شست‌وشو و تمیز نگه داشتن بدن و محیط رو چی می‌گن؟',
  پرسش: 'وقتی چیزی رو نمی‌دونی و از معلّم می‌پرسی، داری چی مطرح می‌کنی؟',
  گفت: 'برای بزرگان و پیامبر(ص) به جای کلمه‌ی «گفت» از چه کلمه‌ی محترمانه‌ای استفاده می‌کنیم؟',
  سرانجام: 'آخر و نتیجه‌ی یک داستان رو با چه کلمه‌ای می‌گن؟',
  'فوراً': 'وقتی پرنده‌ها خیلی تند و بدون معطلی حنایی رو بلند کردند، یعنی چطوری؟',
  راز: 'چیز پنهان و مهمی که همه‌ی مردم راز تندرستی رو باهاش فهمیدند چیه؟',
  سفارش: 'حرف خوب و نکته‌ای که پیامبر(ص) برای سلامتی به مردم یاد دادند چیه؟',
  شاداب: 'وقتی خوب استراحت می‌کنی و پرانرژی می‌شی، چه حالتی داری؟',
  دوست: 'کسی که کنارت می‌مونه و کمکت می‌کنه مثل خال‌خالی برای حنایی، کیه؟',
};

export function getSynonymContextualClue(promptWord: string): string {
  return (
    SYNONYM_CLUES[promptWord] ??
    `به معنی «${promptWord}» توی جمله‌ی کتاب فکر کن؛ کدام واگن دقیقاً همین معنی رو می‌ده؟`
  );
}

/**
 * Schedules a word solved with a hint/mistake to reappear 2-3 steps later in the session queue
 * for authentic spaced review without endless duplication.
 */
export function scheduleSpacedReviewItem<T extends { id: string }>(
  queue: readonly T[],
  currentIndex: number,
  item: T,
  offset = 2,
): T[] {
  const alreadyAhead = queue.slice(currentIndex + 1).some((q) => q.id === item.id);
  if (alreadyAhead) return [...queue];
  const insertAt = Math.min(queue.length, currentIndex + 1 + Math.max(1, offset));
  const next = [...queue];
  next.splice(insertAt, 0, item);
  return next;
}

/**
 * Validates chunk assembly in Sentence Postman ("پستچیِ جمله‌ها").
 */
export function checkSentencePostmanOrder(
  selectedChunks: readonly string[],
  expectedChunks: readonly string[],
): boolean {
  if (selectedChunks.length !== expectedChunks.length) return false;
  return selectedChunks.every(
    (chunk, idx) => normalizePersianWord(chunk) === normalizePersianWord(expectedChunks[idx]),
  );
}

export interface RoomPrizeDefinition {
  id: string;
  name: string;
  emoji: string;
  unlockRequirementLabel: string;
  unlockBy:
    | { type: 'station'; station: 'station1' | 'station2' | 'station3' | 'station4' }
    | { type: 'subsection'; key: string };
  defaultSlot: string;
  glowWhenPlaced?: boolean;
}

export const ROOM_PRIZES: readonly RoomPrizeDefinition[] = [
  {
    id: 'toy-train',
    name: 'قطار چوبی کلمات',
    emoji: '🚂',
    unlockRequirementLabel: 'تکمیل ایستگاه ۱ (یا هم‌معنی‌ها)',
    unlockBy: { type: 'subsection', key: 'station1:synonyms' },
    defaultSlot: 'rug-right',
  },
  {
    id: 'toy-buzz-rocket',
    name: 'موشک باز لایت‌یر',
    emoji: '🚀',
    unlockRequirementLabel: 'تکمیل ایستگاه ۲ یا ۳',
    unlockBy: { type: 'subsection', key: 'station2:antonyms' },
    defaultSlot: 'shelf-left',
  },
  {
    id: 'toy-alien-claw',
    name: 'برچسب تمیز آدم‌فضایی',
    emoji: '🛸',
    unlockRequirementLabel: 'تکمیل چنگک املا',
    unlockBy: { type: 'subsection', key: 'station3:spelling' },
    defaultSlot: 'desk-left',
  },
  {
    id: 'toy-carrot-basket',
    name: 'سبد هویج خرگوش‌ها',
    emoji: '🥕',
    unlockRequirementLabel: 'تکمیل دیکته یا قصه‌های رکس',
    unlockBy: { type: 'subsection', key: 'station4:dictation' },
    defaultSlot: 'rug-left',
  },
  {
    id: 'toy-star-lamp',
    name: 'چراغ شب‌خواب ستاره',
    emoji: '🌟',
    unlockRequirementLabel: 'کامل کردن شعر «ستاره»',
    unlockBy: { type: 'subsection', key: 'station4:poem' },
    defaultSlot: 'nightstand',
    glowWhenPlaced: true,
  },
  {
    id: 'toy-rex-mic',
    name: 'ضبط‌صوت صداخانه‌ی رکس',
    emoji: '🎙️',
    unlockRequirementLabel: 'تمرین در صداخانه‌ی رکس',
    unlockBy: { type: 'subsection', key: 'rex-studio' },
    defaultSlot: 'desk-right',
  },
  {
    id: 'toy-postman-bag',
    name: 'صندوق پستِ جمله‌ها',
    emoji: '📮',
    unlockRequirementLabel: 'رساندن نامه‌ها در پستچیِ جمله‌ها',
    unlockBy: { type: 'subsection', key: 'sentence-postman' },
    defaultSlot: 'shelf-right',
  },
];


