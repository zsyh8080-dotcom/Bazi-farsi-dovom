import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Headphones,
  Lightbulb,
  Mic,
  Sparkles,
  Volume2,
} from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { CharacterMood, JessieCharacter, WoodyCharacter } from '../characters/ToyCharacters';
import { StageCompleteModal } from '../ui/StageCompleteModal';
import { HighlightedText } from '../ui/HighlightedText';
import { SparklePop } from '../ui/SparklePop';
import { AmbientSkyRoom } from '../ui/AmbientSkyRoom';
import { emitCoinFly, emitStarFly } from '../ui/GameJuiceOverlay';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import {
  calculateCoinsForStep,
  calculateStars,
  classifyAttemptOutcome,
  createRandomSeed,
  formatChildName,
  getProgressiveHintLevel,
  getSynonymContextualClue,
  PERSIAN_QUESTION_WORDS,
  prioritizeUnseenItems,
  scheduleSpacedReviewItem,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type SubMode = 'synonyms' | 'punctuation';
type SynonymItem = (typeof curriculum.synonyms)[number];

const SYNONYM_ROUND_SIZE = 5;
const PUNCTUATION_ROUND_SIZE = 6;

export function Station1Train() {
  const {
    addCoins,
    completeStation,
    completeSubSection,
    recordSkillResult,
    markItemsSeen,
    seenItemIds,
    childName,
    setScreen,
    consumePendingSubTab,
    setLastActivity,
  } = useGameStore();

  const shouldReduceMotion = useReducedMotion();
  const timersRef = useRef<number[]>([]);
  const initialSeenRef = useRef<string[]>(seenItemIds);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => clearTimers, []);

  const [sessionSeed, setSessionSeed] = useState<number>(() => createRandomSeed());
  const [subMode, setSubMode] = useState<SubMode>(() => {
    const pending = consumePendingSubTab();
    return pending === 'punctuation' ? 'punctuation' : 'synonyms';
  });

  const [synQueue, setSynQueue] = useState<SynonymItem[]>(() =>
    prioritizeUnseenItems(
      curriculum.synonyms,
      initialSeenRef.current,
      SYNONYM_ROUND_SIZE,
      sessionSeed,
    ),
  );
  const punctuationItems = useMemo(() => {
    const round1 = prioritizeUnseenItems(
      curriculum.punctuation.filter((p) => !p.isListeningRound),
      initialSeenRef.current,
      4,
      sessionSeed + 101,
    );
    const round2 = shuffleArray(
      curriculum.punctuation.filter((p) => p.isListeningRound),
      sessionSeed + 211,
    );
    return [...round1, ...round2].slice(0, PUNCTUATION_ROUND_SIZE);
  }, [sessionSeed]);

  const [stepIndex, setStepIndex] = useState(0);
  const [readAloudPhase, setReadAloudPhase] = useState(false);
  const [readStatementDone, setReadStatementDone] = useState(false);
  const [readQuestionDone, setReadQuestionDone] = useState(false);

  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHintClicks, setManualHintClicks] = useState(0);
  const [combo, setCombo] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [shakingOption, setShakingOption] = useState<string | null>(null);
  const [shakingMark, setShakingMark] = useState<'.' | '؟' | null>(null);
  const [coupledWord, setCoupledWord] = useState<string | null>(null);
  const [departingId, setDepartingId] = useState<string | null>(null);
  const [switchChoice, setSwitchChoice] = useState<'.' | '؟' | null>(null);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [guideMessage, setGuideMessage] = useState(
    'واگن هم‌معنی درست رو بزن تا به قطار وصل بشه!',
  );
  const [stageDone, setStageDone] = useState(false);

  const currentSyn = synQueue[stepIndex];
  const currentPunc = punctuationItems[stepIndex];

  const synonymOptions = useMemo(() => {
    if (!currentSyn) return [];
    return shuffleArray(
      [currentSyn.correctSynonym, ...currentSyn.distractors],
      sessionSeed + stepIndex * 13 + 11,
    );
  }, [currentSyn, sessionSeed, stepIndex]);

  const hintLevel = getProgressiveHintLevel(wrongOnCurrent, manualHintClicks);
  const eliminatedSynonym = useMemo(() => {
    if (hintLevel < 2 || !currentSyn) return null;
    return currentSyn.distractors[0] ?? null;
  }, [hintLevel, currentSyn]);

  const showFlashlight = hintLevel >= 3;
  const isDeparting = Boolean(currentSyn && departingId === currentSyn.id);
  const isLocked = Boolean(coupledWord || departingId || switchChoice);

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['woody', 'jessie']);
    soundEngine.preloadStaticVoice('items/punc_punc-15');
    soundEngine.preloadStaticVoice('items/punc_punc-16');
  }, []);

  useEffect(() => {
    setLastActivity({
      screen: 'station1',
      subTab: subMode,
      label:
        subMode === 'synonyms'
          ? 'ایستگاه ۱: قطار هم‌معنی وودی'
          : 'ایستگاه ۱: ریل نقطه‌گذاری و لحن جسی',
    });
    const key = subMode === 'synonyms' ? 'station1_synonyms' : 'station1_punctuation';
    const line = soundEngine.playWoodySectionGuide(key);
    setGuideMessage(line);
  }, [subMode, setLastActivity]);

  useEffect(() => {
    if (subMode === 'punctuation' && currentPunc && !readAloudPhase) {
      soundEngine.preloadStaticVoice(`items/punc_${currentPunc.id}`);
    }
  }, [subMode, currentPunc, readAloudPhase]);

  const playPunctuationSentence = (item: typeof currentPunc) => {
    if (!item) return;
    setMood('talking');
    const textWithMark = `${item.sentenceBody}${item.mark}`;
    soundEngine.playStaticVoice(`items/punc_${item.id}`, textWithMark, {
      character: 'jessie',
      slow: Boolean(item.isListeningRound),
      onEnded: () => setMood('idle'),
    });
    schedule(() => setMood('idle'), 3200);
  };

  const handleRequestHint = () => {
    const nextClicks = manualHintClicks + 1;
    setManualHintClicks(nextClicks);
    setMood('hint');
    const nextLevel = getProgressiveHintLevel(wrongOnCurrent, nextClicks);

    if (subMode === 'synonyms' && currentSyn) {
      if (nextLevel === 1) {
        const clue = getSynonymContextualClue(currentSyn.promptWord);
        setGuideMessage(`💡 سرنخ وودی: ${clue}`);
        soundEngine.playWoodClick();
      } else if (nextLevel === 2) {
        setGuideMessage('💡 یکی از واگن‌های نادرست خط خورد! بین دو واگن باقی‌مانده انتخاب کن.');
        soundEngine.playCharacterMotif('woody', 'hint');
      } else {
        setGuideMessage(
          soundEngine.triggerCharacterReaction(
            'woody',
            'hint',
            `راهنما روی هم‌معنیِ «${currentSyn.promptWord}» روشن شد!`,
          ),
        );
      }
    } else if (subMode === 'punctuation' && currentPunc) {
      if (nextLevel === 1) {
        setGuideMessage(
          currentPunc.isListeningRound
            ? `💡 ${currentPunc.toneClue}`
            : '💡 ببین جمله سؤال می‌پرسه (؟) یا خبر می‌ده (.)؟ به کلمه‌های پرسشی دقّت کن!',
        );
        soundEngine.playCharacterMotif('jessie', 'hint');
      } else {
        setGuideMessage(soundEngine.triggerCharacterReaction('jessie', 'hint'));
      }
    }
  };

  const handleSelectSynonym = (word: string) => {
    if (isLocked || !currentSyn || word === eliminatedSynonym) return;

    if (word === currentSyn.correctSynonym) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHintClicks > 0);
      recordSkillResult('synonyms', true, outcome);
      markItemsSeen([currentSyn.id]);

      // Spaced review: if solved with hint or after a mistake, re-insert 2 steps later once
      if (outcome !== 'firstTry') {
        setSynQueue((prev) => scheduleSpacedReviewItem(prev, stepIndex, currentSyn, 2));
      }

      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, Math.min(5, 2 + nextCombo));
      setCoupledWord(word);
      setMood('happy');
      soundEngine.playTrainClank();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'woody',
        'correct',
        `آفرین ${formatChildName(childName)}! «${currentSyn.promptWord}» هم‌معنیِ «${currentSyn.correctSynonym}» است.`,
      );
      setGuideMessage(reaction);
    } else {
      recordSkillResult('synonyms', false, 'needsReview');
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      setShakingOption(word);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const nextLevel = getProgressiveHintLevel(nextWrong, manualHintClicks);
      if (nextLevel === 1) {
        setGuideMessage(`💡 سرنخ وودی: ${getSynonymContextualClue(currentSyn.promptWord)}`);
        soundEngine.playCharacterMotif('woody', 'wrong');
      } else if (nextLevel === 2) {
        setGuideMessage('💡 یکی از واگن‌های نادرست خط خورد! بین دو گزینه‌ی دیگه دقّت کن.');
        soundEngine.playCharacterMotif('woody', 'hint');
      } else {
        setGuideMessage(
          soundEngine.triggerCharacterReaction(
            'woody',
            'hint',
            `راهنما روی هم‌معنیِ «${currentSyn.promptWord}» روشن شد!`,
          ),
        );
      }
      schedule(() => setShakingOption(null), 420);
    }
  };

  const handleAdvanceSynonym = () => {
    if (!currentSyn || departingId) return;
    soundEngine.playWoodClick();
    const solvedId = currentSyn.id;
    setDepartingId(solvedId);

    schedule(
      () => {
        setCoupledWord(null);
        setDepartingId(null);
        setWrongOnCurrent(0);
        setManualHintClicks(0);
        setMood('idle');
        if (stepIndex + 1 < synQueue.length) {
          setStepIndex((i) => i + 1);
          setGuideMessage('واگن بعدی رسید! هم‌معنیِ درستش رو انتخاب کن.');
        } else {
          completeSubSection('station1:synonyms');
          setSubMode('punctuation');
          setStepIndex(0);
          setReadAloudPhase(false);
        }
      },
      shouldReduceMotion ? 120 : 620,
    );
  };

  const handleSelectPunctuation = (mark: '.' | '؟') => {
    if (isLocked || !currentPunc) return;

    if (mark === currentPunc.mark) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHintClicks > 0);
      recordSkillResult('punctuation', true, outcome);
      markItemsSeen([currentPunc.id]);
      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, Math.min(5, 2 + nextCombo));
      setSwitchChoice(mark);
      setMood('happy');
      soundEngine.playTrainClank();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'jessie',
        'correct',
        `ایول ${formatChildName(childName)}! ${currentPunc.explanation}`,
      );
      setGuideMessage(reaction);
    } else {
      recordSkillResult('punctuation', false, 'needsReview');
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      setShakingMark(mark);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const nextLevel = getProgressiveHintLevel(nextWrong, manualHintClicks);
      const reaction =
        nextLevel >= 3
          ? soundEngine.triggerCharacterReaction('jessie', 'hint')
          : soundEngine.triggerCharacterReaction(
              'jessie',
              'wrong',
              currentPunc.isListeningRound
                ? `دوباره به صدای جمله گوش بده! ${currentPunc.toneClue}`
                : 'ببین جمله سؤال می‌پرسه یا خبر می‌ده! به کلمه‌های رنگی دقّت کن!',
            );
      setGuideMessage(reaction);
      schedule(() => setShakingMark(null), 420);
    }
  };

  const handleAdvancePunctuation = () => {
    soundEngine.playWoodClick();
    setSwitchChoice(null);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setMood('idle');
    if (stepIndex + 1 < punctuationItems.length) {
      const nextItem = punctuationItems[stepIndex + 1];
      setStepIndex((i) => i + 1);
      if (nextItem?.isListeningRound) {
        setGuideMessage(
          'دور ۲ (شنیداری): اول تفاوت دو لحن رو بشنو، بعد فقط با گوش دادن دروازه رو انتخاب کن!',
        );
      } else {
        setGuideMessage('جمله‌ی بعدی رسید! نقطه (.) یا علامت پرسش (؟)؟');
      }
    } else {
      setReadAloudPhase(true);
      setGuideMessage('دور ۳ (بلندخوانی): حالا خودت این جمله رو یک بار خبری و یک بار پرسشی بخون!');
    }
  };

  const handleFinishStation1 = () => {
    recordSkillResult('reading', true, 'firstTry');
    completeSubSection('station1:punctuation');
    const totalSteps = synQueue.length + punctuationItems.length + 1;
    const earnedStars = calculateStars(mistakes, totalSteps);
    completeStation('station1', earnedStars, 25);
    emitStarFly(null, earnedStars);
    soundEngine.playStageFanfare();
    soundEngine.triggerCharacterReaction('woody', 'victory');
    setStageDone(true);
  };

  const resetStation = () => {
    clearTimers();
    const freshSeed = createRandomSeed();
    initialSeenRef.current = useGameStore.getState().seenItemIds;
    setSessionSeed(freshSeed);
    setSynQueue(
      prioritizeUnseenItems(
        curriculum.synonyms,
        initialSeenRef.current,
        SYNONYM_ROUND_SIZE,
        freshSeed,
      ),
    );
    setSubMode('synonyms');
    setStepIndex(0);
    setReadAloudPhase(false);
    setReadStatementDone(false);
    setReadQuestionDone(false);
    setMistakes(0);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setCombo(0);
    setCoinsEarned(0);
    setCoupledWord(null);
    setDepartingId(null);
    setSwitchChoice(null);
    setShakingMark(null);
    setStageDone(false);
    setMood('idle');
    setGuideMessage(soundEngine.playWoodySectionGuide('station1_synonyms'));
  };

  const totalSteps = synQueue.length + punctuationItems.length + 1;
  const completedCount =
    subMode === 'synonyms'
      ? stepIndex
      : readAloudPhase
        ? synQueue.length + punctuationItems.length
        : synQueue.length + stepIndex;

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="ایستگاه ۱: قطار وودی و جسی" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <StationHeaderBar
          character={subMode === 'synonyms' ? 'woody' : 'jessie'}
          mood={mood}
          message={guideMessage}
          currentStep={completedCount}
          totalSteps={totalSteps}
          hintActive={hintLevel > 0}
          onRequestHint={handleRequestHint}
          onPlayWoodyGuide={() => {
            const key = subMode === 'synonyms' ? 'station1_synonyms' : 'station1_punctuation';
            setGuideMessage(soundEngine.playWoodySectionGuide(key));
          }}
          onSpeak={() =>
            subMode === 'synonyms' && currentSyn
              ? soundEngine.speakPersian(`هم‌معنیِ کلمه‌ی ${currentSyn.promptWord} چیست؟`, {
                  character: 'woody',
                })
              : playPunctuationSentence(currentPunc)
          }
          tabs={[
            {
              id: 'synonyms',
              label: '۱. هم‌معنی‌ها',
              active: subMode === 'synonyms',
              activeBg: 'bg-[#E8453C]',
              onClick: () => {
                clearTimers();
                soundEngine.playWoodClick();
                setSubMode('synonyms');
                setStepIndex(0);
                setReadAloudPhase(false);
                setWrongOnCurrent(0);
                setManualHintClicks(0);
                setCoupledWord(null);
                setDepartingId(null);
              },
            },
            {
              id: 'punctuation',
              label: '۲. نقطه‌گذاری و لحن',
              active: subMode === 'punctuation',
              activeBg: 'bg-[#E8453C]',
              onClick: () => {
                clearTimers();
                soundEngine.playWoodClick();
                setSubMode('punctuation');
                setStepIndex(0);
                setReadAloudPhase(false);
                setWrongOnCurrent(0);
                setManualHintClicks(0);
                setCoupledWord(null);
                setDepartingId(null);
                setSwitchChoice(null);
              },
            },
          ]}
        />

        {/* Game Stage */}
        <section
          className={`flex-1 min-h-0 overflow-hidden rug-surface border-4 border-[#1F633C] rounded-[22px] sm:rounded-[26px] p-2 sm:p-3.5 shadow-xl flex flex-col justify-between gap-2 ${
            combo >= 2 ? 'combo-aura' : ''
          }`}
        >
          {subMode === 'synonyms' && currentSyn ? (
            <>
              {/* Train Track Showcase */}
              <div className="flex-1 min-h-0 bg-[#1E5631]/45 border-2 border-white/20 rounded-2xl p-2 sm:p-3 flex flex-col justify-between relative overflow-hidden">
                <div className="flex items-center justify-between gap-2 relative z-20 shrink-0">
                  <div className="flex items-center gap-2">
                    <WoodyCharacter mood={mood} size={64} className="sm:w-[76px] sm:h-[76px]" />
                    <div className="bg-[#FFFDF5]/95 border-2 border-[#FFD13B] rounded-xl px-2.5 py-1 shadow-sm">
                      <span className="text-[11px] sm:text-sm font-black text-[#1E293B] block">
                        کلانتر وودی: هم‌معنی یعنی مساوی (=)!
                      </span>
                    </div>
                  </div>
                  {combo >= 2 && (
                    <motion.div
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="inline-flex items-center gap-1 text-xs font-black text-[#1E293B] bg-[#FFD13B] border-2 border-[#B45309] px-2.5 py-0.5 rounded-xl shrink-0 shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{toPersianNumber(combo)} پیاپی!</span>
                    </motion.div>
                  )}
                </div>

                {/* Contextual Scaffolding Clue Banner (Tier 1 Hint) */}
                <AnimatePresence>
                  {hintLevel >= 1 && !coupledWord && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-2.5 bg-[#FEF9C3] border-2 border-[#F59E0B] rounded-2xl px-3.5 py-2 flex items-center gap-2 text-[#1E293B] shadow-xs"
                    >
                      <Lightbulb className="w-5 h-5 text-[#B45309] shrink-0" />
                      <p className="text-xs sm:text-sm font-extrabold leading-relaxed">
                        سرنخ: {getSynonymContextualClue(currentSyn.promptWord)}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Main Track in LTR */}
                <div
                  dir="ltr"
                  className="relative flex-1 min-h-0 flex items-center justify-between gap-2 py-2 sm:py-3 px-1 sm:px-3 overflow-hidden"
                >
                  <div
                    className="absolute inset-x-0 bottom-2 h-3 border-y-2 border-[#C68B59] bg-[#784421]/85 rounded-full"
                    aria-hidden="true"
                  />

                  <div
                    dir="rtl"
                    className="hidden sm:flex relative z-20 flex-col items-center justify-center bg-[#C68B59] border-4 border-[#8A5629] rounded-2xl px-3.5 py-2.5 text-[#FFFDF5] shadow-md shrink-0"
                  >
                    <span className="text-xl leading-none" aria-hidden="true">📦</span>
                    <span className="text-xs font-black mt-0.5">ایستگاه قطار</span>
                  </div>

                  <div className="flex-1 min-w-0 w-full flex items-center justify-center sm:justify-end sm:pr-4 overflow-visible scale-[0.84] sm:scale-100 origin-center">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={`${currentSyn.id}-${stepIndex}`}
                        initial={shouldReduceMotion ? { opacity: 1 } : { x: 96, opacity: 0.45 }}
                        animate={
                          isDeparting
                            ? shouldReduceMotion
                              ? { opacity: 0 }
                              : { x: -480, opacity: 0 }
                            : coupledWord && !shouldReduceMotion
                              ? { x: [0, -6, 3, 0], opacity: 1 }
                              : { x: 0, opacity: 1 }
                        }
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={
                          isDeparting
                            ? { duration: 0.65, ease: [0.32, 0, 0.2, 1] }
                            : coupledWord && !shouldReduceMotion
                              ? { duration: 0.36, ease: 'easeOut' }
                              : { type: 'spring', stiffness: 280, damping: 24 }
                        }
                        className="relative z-10 flex items-end gap-1.5 sm:gap-2"
                      >
                        {/* Red Locomotive with Animated Cotton Steam Puffs */}
                        <div className="relative flex flex-col items-center">
                          {/* Floating Cotton Steam Puffs rising from chimney */}
                          {!shouldReduceMotion && (
                            <div
                              className="pointer-events-none absolute -top-12 left-1.5 w-12 h-12 z-20"
                              aria-hidden="true"
                            >
                              {[0, 0.55, 1.1].map((delay, i) => (
                                <motion.span
                                  key={i}
                                  animate={{
                                    y: [18, -14 - i * 4],
                                    x: [0, 12 + i * 7],
                                    scale: [0.45, 1.15, 0.7],
                                    opacity: [0, 0.9, 0],
                                  }}
                                  transition={{
                                    duration: coupledWord ? 1.1 : 1.9,
                                    delay,
                                    repeat: Infinity,
                                    ease: 'easeOut',
                                  }}
                                  className="absolute bottom-0 left-1 w-5 h-5 rounded-full bg-white/90 shadow-xs"
                                />
                              ))}
                            </div>
                          )}

                          <div
                            dir="rtl"
                            className="relative bg-[#E8453C] border-4 border-[#991B1B] rounded-2xl px-4 sm:px-6 py-2 sm:py-3.5 text-white shadow-lg flex items-center justify-center min-w-[110px] sm:min-w-[176px] min-h-[64px] sm:min-h-[84px]"
                          >
                            <span
                              className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-3 h-6 bg-[#FFD13B] border border-[#92400E] rounded-l-md"
                              aria-hidden="true"
                            />
                            <span
                              className="absolute -top-4 left-3.5 w-4.5 h-4 bg-[#991B1B] rounded-t-md"
                              aria-hidden="true"
                            />
                            <span className="text-2xl sm:text-5xl font-black tracking-tight leading-none drop-shadow-xs">
                              {currentSyn.promptWord}
                            </span>
                          </div>
                          <div className="flex items-center justify-around w-full px-3 -mt-2">
                            {[0, 1].map((w) => (
                              <motion.span
                                key={w}
                                animate={
                                  (coupledWord || isDeparting) && !shouldReduceMotion
                                    ? { rotate: -540 }
                                    : { rotate: 0 }
                                }
                                transition={{ duration: 0.85, ease: 'linear' }}
                                className="w-5 h-5 rounded-full bg-[#1E293B] border-2 border-[#FFD13B] flex items-center justify-center"
                              >
                                <span className="w-3 h-0.5 bg-[#FFD13B] rounded-full" />
                              </motion.span>
                            ))}
                          </div>
                        </div>

                        {/* Equal Sign Coupler */}
                        <div
                          className={`mb-5 px-2 py-1.5 rounded-xl border-2 shadow-sm flex flex-col items-center justify-center gap-1.5 transition-all duration-300 ${
                            coupledWord
                              ? 'bg-[#7AC943] border-[#3F7D18] scale-110'
                              : 'bg-[#FFD13B] border-[#92400E]'
                          }`}
                          aria-label="مساوی هم‌معنی"
                        >
                          <span
                            className={`block w-5 sm:w-6 h-1.5 rounded-full ${
                              coupledWord ? 'bg-white' : 'bg-[#78350F]'
                            }`}
                          />
                          <span
                            className={`block w-5 sm:w-6 h-1.5 rounded-full ${
                              coupledWord ? 'bg-white' : 'bg-[#78350F]'
                            }`}
                          />
                        </div>

                        {/* Trailing Synonym Wagon Slot */}
                        <div className="flex flex-col items-center">
                          <div
                            dir="rtl"
                            className={`relative min-w-[104px] sm:min-w-[172px] min-h-[70px] sm:min-h-[92px] rounded-2xl border-4 flex items-center justify-center px-3 sm:px-6 py-2.5 sm:py-3 transition-colors ${
                              coupledWord
                                ? 'bg-[#7AC943] border-[#3F7D18] text-white border-solid shadow-lg'
                                : 'bg-[#FFFDF5]/95 border-[#FFD13B] border-dashed text-[#1E293B]'
                            }`}
                          >
                            <SparklePop active={Boolean(coupledWord)} />
                            {coupledWord ? (
                              <motion.div
                                initial={shouldReduceMotion ? { opacity: 0 } : { x: 42, scale: 0.82, opacity: 0 }}
                                animate={{ x: 0, scale: 1, opacity: 1 }}
                                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                                className="flex items-center gap-2"
                              >
                                <CheckCircle2 className="w-6 h-6 shrink-0" />
                                <span className="text-2xl sm:text-4xl font-black leading-none">
                                  {coupledWord}
                                </span>
                              </motion.div>
                            ) : (
                              <span className="text-sm sm:text-base font-extrabold text-slate-600">
                                واگن هم‌معنی؟
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-around w-full px-3 -mt-2">
                            {[0, 1].map((w) => (
                              <motion.span
                                key={w}
                                animate={
                                  (coupledWord || isDeparting) && !shouldReduceMotion
                                    ? { rotate: -540 }
                                    : { rotate: 0 }
                                }
                                transition={{ duration: 0.85, ease: 'linear' }}
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                  coupledWord
                                    ? 'bg-[#1E293B] border-[#FFD13B]'
                                    : 'bg-slate-400/60 border-white/50'
                                }`}
                              >
                                <span
                                  className={`w-3 h-0.5 rounded-full ${
                                    coupledWord ? 'bg-[#FFD13B]' : 'bg-white/60'
                                  }`}
                                />
                              </motion.span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Readable Book Sentence + Explicit "بعدی" Button After Coupling */}
                <AnimatePresence>
                  {coupledWord && !isDeparting && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="mt-1 bg-[#FFFDF5] border-3 border-[#7AC943] rounded-2xl px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md shrink-0"
                    >
                      <p className="reading-text text-xs sm:text-base text-[#1E293B] text-center sm:text-right leading-snug">
                        ✨ <HighlightedText text={currentSyn.sentence} highlightWords={[currentSyn.promptWord, currentSyn.correctSynonym]} />
                      </p>
                      <button
                        type="button"
                        onClick={handleAdvanceSynonym}
                        className="toy-btn btn-sheen min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-1.5 shrink-0"
                      >
                        <span>واگن بعدی</span>
                        <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Siding Rail Track with 3 Answer Wagons */}
              <div className="bg-[#FFFDF5] rounded-2xl px-2.5 sm:px-4 py-2 sm:py-3 border-2 border-[#E2D4B7] shrink-0">
                <p className="text-center text-xs sm:text-base font-extrabold text-slate-700 mb-2 flex flex-wrap items-center justify-center gap-1.5 leading-snug">
                  <span>هم‌معنیِ</span>
                  <span className="inline-block text-xl sm:text-3xl font-black text-[#D7261E] bg-[#FEE2E2] border-2 border-[#FCA5A5] rounded-xl px-2.5 py-0.5 shadow-2xs leading-tight">
                    «{currentSyn.promptWord}»
                  </span>
                  <span>کدام واگنِ روی ریل فرعی است؟</span>
                </p>

                <div className="relative pt-1 pb-3">
                  {/* Siding Railroad Track underneath wagons */}
                  <div
                    className="absolute inset-x-2 bottom-1 h-2.5 bg-[#784421]/75 border-y border-[#C68B59] rounded-full"
                    aria-hidden="true"
                  />
                  <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3">
                    {synonymOptions.map((opt) => {
                      const isCorrectHint = showFlashlight && opt === currentSyn.correctSynonym;
                      const isEliminated = eliminatedSynonym === opt && !coupledWord;
                      const isShaking = shakingOption === opt;
                      const isPicked = coupledWord === opt;
                      return (
                        <div key={opt} className="flex flex-col items-center">
                          <motion.button
                            type="button"
                            whileHover={isLocked || isEliminated ? undefined : { y: -3, scale: 1.03 }}
                            whileTap={isLocked || isEliminated ? undefined : { y: 2, scale: 0.96 }}
                            animate={
                              isShaking && !shouldReduceMotion
                                ? { x: [0, -8, 8, -5, 5, 0] }
                                : { x: 0 }
                            }
                            transition={{ duration: 0.25 }}
                            onClick={() => handleSelectSynonym(opt)}
                            disabled={isLocked || isEliminated}
                            className={`touch-manipulation w-full min-h-[60px] sm:min-h-[72px] px-2 sm:px-4 py-2 rounded-2xl border-3 border-b-[6px] font-black text-lg sm:text-3xl flex items-center justify-center gap-1.5 shadow-md transition-colors ${
                              isPicked
                                ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                                : isEliminated
                                  ? 'bg-slate-100 text-slate-400 border-slate-300 line-through opacity-55 cursor-not-allowed'
                                  : isCorrectHint
                                    ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                                    : 'bg-[#FFFDF5] hover:bg-[#FEF9C3] text-[#1E293B] border-[#4AA9E6]'
                            }`}
                          >
                            <span aria-hidden="true" className="hidden sm:inline text-xl">🚃</span>
                            <span>{opt}</span>
                          </motion.button>
                          {/* Siding Wagon Wheels */}
                          <div className="flex items-center justify-around w-3/4 -mt-1.5 pointer-events-none" aria-hidden="true">
                            <span className="w-3.5 h-3.5 rounded-full bg-[#1E293B] border-2 border-[#FFD13B]" />
                            <span className="w-3.5 h-3.5 rounded-full bg-[#1E293B] border-2 border-[#FFD13B]" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : readAloudPhase ? (
            /* Round 3 of Punctuation: Child Reads Aloud Both Statement & Question Intonations! */
            <div className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
              <div className="bg-[#FFFDF5] border-4 border-[#FFD13B] rounded-3xl p-3 sm:p-5 text-center shadow-lg flex flex-col items-center justify-between gap-2.5 sm:gap-3.5 h-full min-h-0 overflow-hidden">
                <div className="flex items-center gap-2.5 shrink-0">
                  <JessieCharacter mood="happy" size={68} />
                  <div className="text-right">
                    <span className="inline-block text-[11px] font-black text-[#1E293B] bg-[#FEF3C7] border border-[#F59E0B] rounded-lg px-2 py-0.5 mb-0.5">
                      دور ۳ از ۳ • تمرین بلندخوانی
                    </span>
                    <h2 className="text-sm sm:text-lg font-black text-[#1E293B]">
                      حالا نوبت توست! این جمله رو با هر دو لحن بلند بخون:
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 w-full max-w-2xl my-auto">
                  {/* Statement Card */}
                  <div className="bg-[#E0F2FE] border-3 border-[#4AA9E6] rounded-2xl p-2.5 sm:p-4 flex flex-col items-center gap-2">
                    <span className="text-[11px] sm:text-xs font-black text-[#0F172A] bg-white/90 px-2.5 py-0.5 rounded-lg">
                      ۱. لحن خبری (آرام خبر بده)
                    </span>
                    <p className="reading-text text-lg sm:text-2xl text-[#0F172A]">
                      امروز هوا سرد است.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
                      <button
                        type="button"
                        onClick={() =>
                          soundEngine.playStaticVoice('items/punc_punc-16', 'امروز هوا سرد است.', {
                            character: 'jessie',
                          })
                        }
                        className="toy-btn min-h-[40px] px-3 rounded-xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs flex items-center gap-1"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>بشنو نمونه</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playComboDing(2);
                          setReadStatementDone(true);
                        }}
                        className={`toy-btn min-h-[40px] px-3 rounded-xl border-b-4 font-black text-xs flex items-center gap-1 ${
                          readStatementDone
                            ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                            : 'bg-white text-[#1E293B] border-[#94A3B8]'
                        }`}
                      >
                        <Mic className="w-4 h-4" />
                        <span>{readStatementDone ? 'خواندم ✓' : 'بلند خواندم'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Question Card */}
                  <div className="bg-[#FEF3C7] border-3 border-[#F59E0B] rounded-2xl p-2.5 sm:p-4 flex flex-col items-center gap-2">
                    <span className="text-[11px] sm:text-xs font-black text-[#78350F] bg-white/90 px-2.5 py-0.5 rounded-lg">
                      ۲. لحن پرسشی (سؤال بپرس!)
                    </span>
                    <p className="reading-text text-lg sm:text-2xl text-[#0F172A]">
                      امروز هوا سرد است؟
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
                      <button
                        type="button"
                        onClick={() =>
                          soundEngine.playStaticVoice('items/punc_punc-15', 'امروز هوا سرد است؟', {
                            character: 'jessie',
                          })
                        }
                        className="toy-btn min-h-[40px] px-3 rounded-xl bg-[#FFD13B] hover:bg-[#F59E0B] text-[#1E293B] border-b-4 border-[#B45309] font-black text-xs flex items-center gap-1"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>بشنو نمونه</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playComboDing(3);
                          setReadQuestionDone(true);
                        }}
                        className={`toy-btn min-h-[40px] px-3 rounded-xl border-b-4 font-black text-xs flex items-center gap-1 ${
                          readQuestionDone
                            ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                            : 'bg-white text-[#1E293B] border-[#94A3B8]'
                        }`}
                      >
                        <Mic className="w-4 h-4" />
                        <span>{readQuestionDone ? 'خواندم ✓' : 'بلند خواندم'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleFinishStation1}
                  className="toy-btn btn-sheen min-h-[46px] sm:min-h-[50px] px-6 rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-2 shadow-lg shrink-0"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    {readStatementDone && readQuestionDone
                      ? 'عالی خوندم! پایان ایستگاه ۱'
                      : 'خواندم و آماده‌ی گرفتن ستاره هستم!'}
                  </span>
                </button>
              </div>
            </div>
          ) : currentPunc ? (
            <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
              {/* Side-by-Side Intonation Comparison Strip during Round 2 (Pure Listening) */}
              {currentPunc.isListeningRound && (
                <div className="bg-[#FFFDF5] border-3 border-[#4AA9E6] rounded-2xl px-2.5 py-2 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-1.5 shrink-0">
                  <div className="flex items-center gap-1.5 text-[11px] sm:text-sm font-black text-[#0F172A]">
                    <Headphones className="w-4 h-4 text-[#1D6DA4] shrink-0" />
                    <span>مقایسه‌ی دو لحن:</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        soundEngine.playStaticVoice('items/punc_punc-16', 'امروز هوا سرد است.', {
                          character: 'jessie',
                        })
                      }
                      className="toy-btn min-h-[38px] px-2.5 rounded-xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-3 border-[#1D6DA4] font-black text-[11px] sm:text-xs flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>امروز هوا سرد است. (خبری)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        soundEngine.playStaticVoice('items/punc_punc-15', 'امروز هوا سرد است؟', {
                          character: 'jessie',
                        })
                      }
                      className="toy-btn min-h-[38px] px-2.5 rounded-xl bg-[#FFD13B] hover:bg-[#F59E0B] text-[#1E293B] border-b-3 border-[#B45309] font-black text-[11px] sm:text-xs flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>امروز هوا سرد است؟ (پرسشی)</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex-1 min-h-0 notebook-paper border-4 border-[#FFD13B] rounded-2xl sm:rounded-3xl p-3 sm:p-4 text-center shadow-lg flex flex-col items-center justify-center gap-2 sm:gap-3 overflow-hidden">
                <div className="flex items-center gap-2.5 shrink-0">
                  <JessieCharacter mood={mood} size={68} />
                  <div className="text-right">
                    <span className="inline-block text-[11px] sm:text-xs font-black text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-lg px-2 py-0.5 mb-0.5">
                      {currentPunc.isListeningRound
                        ? 'دور ۲ از ۳ • گوش دادن به لحن'
                        : 'دور ۱ از ۳ • نشانه‌های متنی'}
                    </span>
                    <div className="text-xs sm:text-base font-black text-[#1E293B]">
                      {currentPunc.isListeningRound && !switchChoice
                        ? 'متن پنهانه! فقط به لحن صدا گوش بده و دروازه رو انتخاب کن:'
                        : 'جسی: آخر این جمله چه علامتی بذاریم؟'}
                    </div>
                  </div>
                </div>

                {/* Sentence display (HIDDEN before answer during pure listening round!) */}
                {currentPunc.isListeningRound && !switchChoice ? (
                  <div className="bg-[#FEF3C7] border-3 border-dashed border-[#F59E0B] rounded-2xl px-5 py-4 max-w-lg w-full flex flex-col items-center gap-2">
                    <span className="text-3xl" aria-hidden="true">🎧</span>
                    <p className="text-sm sm:text-lg font-black text-[#78350F]">
                      جمله‌ی مرموز! روی دکمه‌ی «گوش دادن به این سؤال» بزن
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-lg sm:text-3xl font-black text-[#1E293B] reading-text">
                    <span>
                      <HighlightedText
                        text={currentPunc.sentenceBody}
                        highlightWords={
                          wrongOnCurrent > 0 || hintLevel > 0 || switchChoice
                            ? [...PERSIAN_QUESTION_WORDS]
                            : []
                        }
                      />
                    </span>
                    <span
                      className={`relative inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-3 border-dashed ${
                        switchChoice
                          ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                          : 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]'
                      }`}
                    >
                      <SparklePop active={Boolean(switchChoice)} />
                      {switchChoice ?? '؟ / .'}
                    </span>
                  </div>
                )}

                {/* Animated Mini Train Crossing Chosen Gate on Success */}
                {switchChoice && (
                  <div className="w-full max-w-xl bg-[#ECFCCB] border-2 border-[#7AC943] rounded-2xl px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-right">
                      <motion.span
                        initial={shouldReduceMotion ? { opacity: 1 } : { x: 64, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                        className="text-2xl shrink-0"
                        aria-hidden="true"
                      >
                        🚂💨
                      </motion.span>
                      <p className="text-xs sm:text-sm font-extrabold text-[#14532D] leading-snug">
                        {currentPunc.explanation}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAdvancePunctuation}
                      className="toy-btn btn-sheen min-h-[40px] px-4 rounded-xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0"
                    >
                      <span>جمله‌ی بعدی</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => playPunctuationSentence(currentPunc)}
                    className="toy-btn min-h-[42px] px-4 rounded-xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs sm:text-sm flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>
                      {currentPunc.isListeningRound
                        ? 'گوش دادن به این سؤال'
                        : 'گوش دادن به لحن جمله'}
                    </span>
                  </button>

                  {currentPunc.isListeningRound && (hintLevel > 0 || switchChoice) && (
                    <span className="text-xs font-extrabold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-xl px-2.5 py-1">
                      {currentPunc.toneClue}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 shrink-0">
                <motion.button
                  type="button"
                  whileHover={isLocked ? undefined : { y: -3, scale: 1.02 }}
                  whileTap={isLocked ? undefined : { y: 2, scale: 0.96 }}
                  animate={
                    shakingMark === '.' && !shouldReduceMotion
                      ? { x: [0, -8, 8, -5, 5, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.3 }}
                  onClick={() => handleSelectPunctuation('.')}
                  disabled={isLocked}
                  className={`min-h-[64px] sm:min-h-[78px] p-2.5 sm:p-3.5 rounded-2xl bg-[#FFFDF5] hover:bg-[#E0F2FE] border-4 border-[#4AA9E6] border-b-[6px] flex items-center justify-center gap-2.5 shadow-lg ${
                    showFlashlight && currentPunc.mark === '.' ? 'flashlight-hint bg-[#FEF9C3]' : ''
                  }`}
                >
                  <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#4AA9E6] text-[#0F172A] text-3xl sm:text-4xl font-black flex items-center justify-center pb-2 shrink-0">
                    .
                  </span>
                  <div className="text-right">
                    <div className="text-sm sm:text-xl font-black text-[#1E293B]">نقطه (.)</div>
                    <div className="text-[11px] sm:text-xs font-bold text-slate-600">جمله‌ی خبری</div>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={isLocked ? undefined : { y: -3, scale: 1.02 }}
                  whileTap={isLocked ? undefined : { y: 2, scale: 0.96 }}
                  animate={
                    shakingMark === '؟' && !shouldReduceMotion
                      ? { x: [0, -8, 8, -5, 5, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.3 }}
                  onClick={() => handleSelectPunctuation('؟')}
                  disabled={isLocked}
                  className={`min-h-[64px] sm:min-h-[78px] p-2.5 sm:p-3.5 rounded-2xl bg-[#FFFDF5] hover:bg-[#FEF3C7] border-4 border-[#F59E0B] border-b-[6px] flex items-center justify-center gap-2.5 shadow-lg ${
                    showFlashlight && currentPunc.mark === '؟' ? 'flashlight-hint bg-[#FEF9C3]' : ''
                  }`}
                >
                  <span className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#F59E0B] text-[#0F172A] text-2xl sm:text-3xl font-black flex items-center justify-center shrink-0">
                    ؟
                  </span>
                  <div className="text-right">
                    <div className="text-sm sm:text-xl font-black text-[#1E293B]">پرسش (؟)</div>
                    <div className="text-[11px] sm:text-xs font-bold text-slate-600">جمله‌ی سؤالی</div>
                  </div>
                </motion.button>
              </div>
            </div>
          ) : null}
        </section>
      </main>

      <StageCompleteModal
        open={stageDone}
        character="woody"
        stationTitle="ایستگاه ۱: قطار وودی و جسی"
        stars={calculateStars(mistakes, totalSteps)}
        coinsEarned={coinsEarned + 25}
        unlockedPrizeLabel="قطار چوبی کلمات"
        unlockedPrizeEmoji="🚂"
        onReplay={resetStation}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
