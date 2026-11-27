import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateCoinsForStep,
  calculateStars,
  checkDictationAssembly,
  createRandomSeed,
  formatChildName,
  formatSpellingOptionLetter,
  formatSpellingWordParts,
  generateParentMathChallenge,
  normalizeDigits,
  normalizePersianWord,
  PERSIAN_QUESTION_WORDS,
  pickHomophoneDistractor,
  prioritizeUnseenItems,
  shouldShowFlashlightHint,
  shuffleArray,
  splitWordIntoBlocks,
  toPersianNumber,
  validateParentMathAnswer,
} from './rules';

const curriculumPath = path.resolve(process.cwd(), 'src/data/curriculum.json');
const rawText = fs.readFileSync(curriculumPath, 'utf-8');
const curriculum = JSON.parse(rawText);

test('normalizePersianWord strips tatweel and normalizes Arabic letters', () => {
  assert.equal(normalizePersianWord('گنـ' + 'جشک'), 'گنجشک');
  assert.equal(normalizePersianWord('كثيف'), 'کثیف');
  assert.equal(normalizePersianWord('ل' + 'ذ' + 'ت'), 'لذت');
});

test('calculateStars never gives 0 stars (no-fail kid design)', () => {
  assert.equal(calculateStars(0, 5), 3);
  assert.equal(calculateStars(1, 5), 2);
  assert.equal(calculateStars(2, 5), 2);
  assert.equal(calculateStars(10, 5), 1);
});

test('calculateCoinsForStep grows with combo streak up to cap', () => {
  assert.equal(calculateCoinsForStep(1), 10);
  assert.equal(calculateCoinsForStep(2), 15);
  assert.equal(calculateCoinsForStep(3), 20);
  assert.equal(calculateCoinsForStep(10), 35);
});

test('flashlight hint triggers after 2 mistakes', () => {
  assert.equal(shouldShowFlashlightHint(0), false);
  assert.equal(shouldShowFlashlightHint(1), false);
  assert.equal(shouldShowFlashlightHint(2), true);
  assert.equal(shouldShowFlashlightHint(4), true);
});

test('parent math gate accepts both Persian and Latin digits', () => {
  const challenge = generateParentMathChallenge(42);
  assert.ok(challenge.a >= 10 && challenge.b >= 10);
  assert.equal(challenge.answer, challenge.a + challenge.b);
  assert.equal(validateParentMathAnswer(challenge, String(challenge.answer)), true);
  assert.equal(validateParentMathAnswer(challenge, toPersianNumber(challenge.answer)), true);
  assert.equal(validateParentMathAnswer(challenge, String(challenge.answer + 1)), false);
  assert.equal(validateParentMathAnswer(challenge, ''), false);
  assert.equal(normalizeDigits('۲۴'), '24');
});

test('custom dictation word splitting and distractor selection work cleanly', () => {
  const blocks = splitWordIntoBlocks('خرگوش');
  assert.ok(blocks.length >= 2);
  assert.equal(checkDictationAssembly(blocks, 'خرگوش'), true);
  assert.equal(pickHomophoneDistractor('مواظبت'), 'ز');
});

test('Persian spelling trap positional shaping renders initial/medial/final forms accurately', () => {
  // هویج: initial هـ connects to و
  assert.equal(formatSpellingOptionLetter('ه', '', 'ویج'), 'هـ');
  assert.equal(formatSpellingOptionLetter('ح', '', 'ویج'), 'حـ');
  assert.equal(formatSpellingOptionLetter('خ', '', 'ویج'), 'خـ');

  // کثیف: medial ـثـ connects to ک and ی
  assert.equal(formatSpellingOptionLetter('ث', 'ک', 'یف'), 'ـثـ');
  assert.equal(formatSpellingOptionLetter('س', 'ک', 'یف'), 'ـسـ');

  // لذّت: ذ connects on right to ل, non-joining on left -> ـذ
  const lezzat = formatSpellingWordParts('ل', 'ت', ['ذ', 'ز', 'ظ']);
  assert.equal(lezzat.displayBefore, 'لـ');
  assert.equal(lezzat.displayAfter, 'ت');
  assert.equal(formatSpellingOptionLetter('ذ', 'ل', 'ت'), 'ـذ');

  // مواظبت: ظ after ا (non-joining) before ب -> ظـ
  const movazebat = formatSpellingWordParts('موا', 'بت', ['ظ', 'ض', 'ط']);
  assert.equal(movazebat.displayBefore, 'موا');
  assert.equal(movazebat.displayAfter, 'ـبت');
  assert.equal(formatSpellingOptionLetter('ظ', 'موا', 'بت'), 'ظـ');
});

test('curriculum.json uses برفی (never برقی), standalone بی, and full Lessons 3 & 4 bank', () => {
  assert.equal(rawText.includes('برقی'), false, 'Rabbit name must be برفی, not برقی');
  assert.equal(rawText.includes('برفی'), true);

  assert.ok(curriculum.synonyms.length >= 20, 'Should include comprehensive synonyms bank');
  assert.ok(curriculum.antonyms.length >= 20, 'Should include comprehensive antonyms bank');
  assert.ok(curriculum.biPrefixes.length >= 14, 'Should include comprehensive بی prefix bank');
  assert.ok(curriculum.spellingRepairs.length >= 30, 'Should include comprehensive spelling traps');
  assert.ok(curriculum.dictationWords.length >= 22, 'Should include comprehensive dictation bank');
  assert.ok(curriculum.trueFalse.length >= 14, 'Should include comprehensive true/false bank');
  assert.ok(curriculum.comprehensionMcqs.length >= 10, 'Should include comprehensive comprehension MCQs');

  for (const listName of [
    'synonyms',
    'punctuation',
    'antonyms',
    'biPrefixes',
    'spellingRepairs',
    'tanvinWords',
    'dictationWords',
    'trueFalse',
    'comprehensionMcqs',
    'soundRadar',
  ]) {
    for (const item of curriculum[listName]) {
      assert.ok(
        typeof item.sourcePage === 'number' && item.sourcePage >= 16 && item.sourcePage <= 30,
        `${listName} item ${item.id} missing valid sourcePage`,
      );
    }
  }
});

test('curriculum.json dictation has Tier 1 (syllables) and Tier 2 (individual letters) reconstructing exact words', () => {
  const tier1 = curriculum.dictationWords.filter((d: { tier: number }) => d.tier === 1);
  const tier2 = curriculum.dictationWords.filter((d: { tier: number }) => d.tier === 2);
  assert.ok(tier1.length >= 10);
  assert.ok(tier2.length >= 6);
  for (const item of curriculum.dictationWords) {
    assert.equal(
      checkDictationAssembly(item.blocks, item.word),
      true,
      `Blocks for ${item.word} did not match`,
    );
  }
});

test('curriculum.json soundRadar items have real local MP3 audio assets', () => {
  assert.equal(curriculum.soundRadar.length, 4);
  for (const item of curriculum.soundRadar) {
    assert.ok(typeof item.audioUrl === 'string' && item.audioUrl.endsWith('.mp3'));
    const diskPath = path.resolve(process.cwd(), 'public', item.audioUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing sound asset on disk: ${diskPath}`);
  }
});

test('curriculum.json tanvin source pages accurately separate page 27 and page 30 (فوراً)', () => {
  assert.equal(curriculum.tanvinWords.length, 6);
  const foran = curriculum.tanvinWords.find((t: { correct: string }) => t.correct === 'فوراً');
  assert.equal(foran?.sourcePage, 30);
  const lotfan = curriculum.tanvinWords.find((t: { correct: string }) => t.correct === 'لطفاً');
  assert.equal(lotfan?.sourcePage, 27);
});

test('curriculum.json starPoem delivers 3 stars in exact order: baba -> madar -> sky', () => {
  assert.equal(curriculum.starPoem.sourcePage, 22);
  assert.deepEqual(
    curriculum.starPoem.deliveries.map((d: { targetId: string }) => d.targetId),
    ['baba', 'madar', 'sky'],
  );
});

test('createRandomSeed produces distinct seeds and shuffleArray preserves elements without mutating', () => {
  const seeds = new Set(Array.from({ length: 12 }, () => createRandomSeed()));
  assert.equal(seeds.size, 12);

  const original = [1, 2, 3, 4, 5, 6, 7, 8];
  const s1 = shuffleArray(original, 101);
  const s2 = shuffleArray(original, 999);
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual([...s1].sort((a, b) => a - b), original);
  assert.notDeepEqual(s1, s2);
});

test('preparePersianForTts vocalizes character names and Grade 2 words accurately', async () => {
  const { preparePersianForTts, getCharacterVoiceConfig } = await import(
    '../server/persianDiacritics'
  );
  const vocalized = preparePersianForTts(
    'کلانتر وودی توی اتاق اندی ضبط‌صوت رکس رو روشن کرد.',
  );
  assert.ok(vocalized.includes('کَلانتَر وُودی'));
  assert.ok(vocalized.includes('اُتاقِ اَندی'));
  assert.ok(vocalized.includes('ضَبطِ صَوت'));
  assert.ok(vocalized.includes('رِکس'));
  assert.ok(vocalized.includes('را روشن'));

  const normalRex = getCharacterVoiceConfig('rex', false);
  const slowRex = getCharacterVoiceConfig('rex', true);
  assert.equal(normalRex.voiceName, 'Puck');
  assert.ok(slowRex.style.includes('syllable by syllable'));
});

test('prioritizeUnseenItems prefers unseen items and wraps cleanly when exhausted', () => {
  const pool = [
    { id: 'a' },
    { id: 'b' },
    { id: 'c' },
    { id: 'd' },
    { id: 'e' },
  ];
  const pick1 = prioritizeUnseenItems(pool, ['a', 'b', 'c'], 3, 77);
  assert.equal(pick1.length, 3);
  const ids1 = pick1.map((x) => x.id);
  assert.ok(ids1.includes('d') && ids1.includes('e'), 'Must include both remaining unseen items');

  // When all items are seen, it still returns the requested count cleanly
  const pickAllSeen = prioritizeUnseenItems(pool, ['a', 'b', 'c', 'd', 'e'], 4, 99);
  assert.equal(pickAllSeen.length, 4);
  assert.equal(new Set(pickAllSeen.map((x) => x.id)).size, 4);
});

test('formatChildName and PERSIAN_QUESTION_WORDS behave cleanly', () => {
  assert.equal(formatChildName(''), 'قهرمان');
  assert.equal(formatChildName('   ', 'فضانورد'), 'فضانورد');
  assert.equal(formatChildName('  آرش  '), 'آرش');
  assert.ok(PERSIAN_QUESTION_WORDS.includes('آیا'));
  assert.ok(PERSIAN_QUESTION_WORDS.includes('چرا'));
  assert.ok(PERSIAN_QUESTION_WORDS.includes('کجا'));
});


