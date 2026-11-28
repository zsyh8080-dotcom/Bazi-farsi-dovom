import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateCoinsForStep,
  calculateStars,
  checkDictationAssembly,
  checkSentencePostmanOrder,
  classifyAttemptOutcome,
  createRandomSeed,
  evaluateStation4Completion,
  formatChildName,
  formatSpellingOptionLetter,
  formatSpellingWordParts,
  generateParentMathChallenge,
  getProgressiveHintLevel,
  getSynonymContextualClue,
  normalizeDigits,
  normalizePersianWord,
  PERSIAN_QUESTION_WORDS,
  pickHomophoneDistractor,
  prioritizeUnseenItems,
  scheduleSpacedReviewItem,
  shouldShowFlashlightHint,
  shuffleArray,
  splitWordIntoBlocks,
  toPersianNumber,
  validateParentMathAnswer,
} from './rules';
import {
  createDefaultSkillStats,
  deserializeProgressSnapshot,
  serializeProgressSnapshot,
} from '../store/gameStore';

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
  assert.equal(formatSpellingOptionLetter('ه', '', 'ویج'), 'هـ');
  assert.equal(formatSpellingOptionLetter('ح', '', 'ویج'), 'حـ');
  assert.equal(formatSpellingOptionLetter('خ', '', 'ویج'), 'خـ');

  assert.equal(formatSpellingOptionLetter('ث', 'ک', 'یف'), 'ـثـ');
  assert.equal(formatSpellingOptionLetter('س', 'ک', 'یف'), 'ـسـ');

  const lezzat = formatSpellingWordParts('ل', 'ت', ['ذ', 'ز', 'ظ']);
  assert.equal(lezzat.displayBefore, 'لـ');
  assert.equal(lezzat.displayAfter, 'ت');
  assert.equal(formatSpellingOptionLetter('ذ', 'ل', 'ت'), 'ـذ');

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
  const pool = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'e' }];
  const pick1 = prioritizeUnseenItems(pool, ['a', 'b', 'c'], 3, 77);
  assert.equal(pick1.length, 3);
  const ids1 = pick1.map((x) => x.id);
  assert.ok(ids1.includes('d') && ids1.includes('e'), 'Must include both remaining unseen items');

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

// === NEW REGRESSION & FEATURE UNIT TESTS ===

test('Station 4 REGRESSION: jumping straight to Star Poem NEVER awards full Station 4 completion', () => {
  const onlyPoem = evaluateStation4Completion({
    dictation: false,
    stories: false,
    radar: false,
    poem: true,
  });
  assert.equal(onlyPoem.allComplete, false);
  assert.equal(onlyPoem.completedCount, 1);
  assert.equal(onlyPoem.remainingTabs.length, 3);
  assert.equal(onlyPoem.nextIncompleteTab, 'dictation');

  const threeDone = evaluateStation4Completion({
    dictation: true,
    stories: true,
    radar: false,
    poem: true,
  });
  assert.equal(threeDone.allComplete, false);
  assert.equal(threeDone.nextIncompleteTab, 'radar');

  const allFourDone = evaluateStation4Completion({
    dictation: true,
    stories: true,
    radar: true,
    poem: true,
  });
  assert.equal(allFourDone.allComplete, true);
  assert.equal(allFourDone.completedCount, 4);
  assert.equal(allFourDone.nextIncompleteTab, null);
});

test('2-tier progressive scaffolding hints & contextual synonym clues work cleanly', () => {
  assert.equal(getProgressiveHintLevel(0, 0), 0);
  assert.equal(getProgressiveHintLevel(1, 0), 1);
  assert.equal(getProgressiveHintLevel(0, 1), 1);
  assert.equal(getProgressiveHintLevel(1, 1), 2);
  assert.equal(getProgressiveHintLevel(2, 1), 3);

  const clue = getSynonymContextualClue('مراقبت');
  assert.ok(clue.includes('نگهداری'), 'Should return contextual clue for مراقبت');
  assert.equal(clue.includes('مواظبت'), false, 'Tier 1 clue must not spoil the answer directly');
});

test('3-state skill classification and spaced review scheduling work accurately', () => {
  assert.equal(classifyAttemptOutcome(0, false), 'firstTry');
  assert.equal(classifyAttemptOutcome(0, true), 'withHint');
  assert.equal(classifyAttemptOutcome(1, true), 'withHint');
  assert.equal(classifyAttemptOutcome(2, false), 'needsReview');

  const queue = [{ id: 'w1' }, { id: 'w2' }, { id: 'w3' }, { id: 'w4' }];
  const withReview = scheduleSpacedReviewItem(queue, 0, queue[0], 2);
  assert.equal(withReview.length, 5);
  assert.equal(withReview[3].id, 'w1');
  // Calling again does not duplicate endlessly
  const deduped = scheduleSpacedReviewItem(withReview, 0, queue[0], 2);
  assert.equal(deduped.length, 5);
});

test('Sentence Postman chunk validation normalizes Persian punctuation/connectors', () => {
  assert.equal(
    checkSentencePostmanOrder(
      ['خرس کوچولو', 'دست‌هایش را', 'خوب شست'],
      ['خرس کوچولو', 'دست‌هایش را', 'خوب شست'],
    ),
    true,
  );
  assert.equal(
    checkSentencePostmanOrder(
      ['خوب شست', 'خرس کوچولو', 'دست‌هایش را'],
      ['خرس کوچولو', 'دست‌هایش را', 'خوب شست'],
    ),
    false,
  );
});

test('localStorage persistence snapshot serializes and restores stars, room items, sub-tabs, and 3-state stats', () => {
  const stats = createDefaultSkillStats();
  stats.synonyms = { correct: 5, attempts: 6, firstTry: 4, withHint: 1, needsReview: 1 };
  const raw = serializeProgressSnapshot({
    childName: 'سارا',
    coins: 145,
    stationStars: { station1: 3, station2: 2, station3: 0, station4: 0 },
    subSectionProgress: { 'station4:poem': true, 'rex-studio': true },
    lastActivity: { screen: 'station4', subTab: 'poem', label: 'ایستگاه ۴: شعر ستاره' },
    missedWords: [],
    customDictationWords: [],
    savedSentences: ['من دست‌هایم را می‌شویم.'],
    seenItemIds: ['syn-1', 'punc-15'],
    skillStats: stats,
    placedRoomItems: { 'toy-star-lamp': { slotId: 'nightstand', lit: true } },
    musicEnabled: false,
    sfxEnabled: true,
    voiceEnabled: true,
  });

  const restored = deserializeProgressSnapshot(raw);
  assert.equal(restored.childName, 'سارا');
  assert.equal(restored.coins, 145);
  assert.equal(restored.stationStars?.station1, 3);
  assert.equal(restored.stationStars?.station4, 0);
  assert.equal(restored.subSectionProgress?.['station4:poem'], true);
  assert.equal(restored.placedRoomItems?.['toy-star-lamp']?.lit, true);
  assert.equal(restored.musicEnabled, false);
  assert.equal(restored.skillStats?.synonyms.firstTry, 4);
  assert.equal(restored.skillStats?.synonyms.withHint, 1);
  assert.equal(restored.lastActivity?.subTab, 'poem');
});

test('offline static MP3 assets exist on disk with distinct statement/question intonation clips', () => {
  const voicesDir = path.resolve(process.cwd(), 'public/assets/voices');
  const requiredFiles = [
    'poem_full.mp3',
    'poem_verse_1.mp3',
    'poem_verse_2.mp3',
    'poem_verse_3.mp3',
    'poem_verse_4.mp3',
    'read_1.mp3',
    'read_2.mp3',
    'read_3.mp3',
    'read_4.mp3',
    'items/punc_punc-15.mp3',
    'items/punc_punc-16.mp3',
  ];

  for (const rel of requiredFiles) {
    const full = path.join(voicesDir, rel);
    assert.ok(fs.existsSync(full), `Missing static MP3: ${rel}`);
    assert.ok(fs.statSync(full).size > 5000, `MP3 too small / corrupt: ${rel}`);
  }

  // Verify question (punc-15) and statement (punc-16) are genuinely distinct recordings
  const qBuf = fs.readFileSync(path.join(voicesDir, 'items/punc_punc-15.mp3'));
  const sBuf = fs.readFileSync(path.join(voicesDir, 'items/punc_punc-16.mp3'));
  assert.equal(qBuf.equals(sBuf), false, 'Question and statement MP3s must not be identical!');

  // Verify all 22 curriculum dictation words have offline word-only & slow MP3 clips
  for (let i = 1; i <= 22; i++) {
    assert.ok(
      fs.existsSync(path.join(voicesDir, `items/dic_word_dic-${i}.mp3`)),
      `Missing dic_word_dic-${i}.mp3`,
    );
    assert.ok(
      fs.existsSync(path.join(voicesDir, `items/dic_slow_dic-${i}.mp3`)),
      `Missing dic_slow_dic-${i}.mp3`,
    );
  }
});
