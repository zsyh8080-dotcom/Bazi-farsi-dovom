import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Rocket,
  Sparkles,
  CheckCircle2,
  Volume2,
  ArrowLeft,
  Lightbulb,
} from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { AlienCharacter, BuzzCharacter, CharacterMood } from '../characters/ToyCharacters';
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
  formatSpellingOptionLetter,
  formatSpellingWordParts,
  getProgressiveHintLevel,
  prioritizeUnseenItems,
  scheduleSpacedReviewItem,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type SubMode = 'spelling' | 'tanvin';
type SpellingItem = (typeof curriculum.spellingRepairs)[number];
type TanvinItem = (typeof curriculum.tanvinWords)[number];

const SPELLING_COUNT = 5;
const TANVIN_COUNT = 4;

export function Station3AliensRocket() {
  const {
    addCoins,
    completeStation,
    completeSubSection,
    recordMissedWord,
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
    return pending === 'tanvin' ? 'tanvin' : 'spelling';
  });

  const [spellQueue, setSpellQueue] = useState<SpellingItem[]>(() =>
    prioritizeUnseenItems(
      curriculum.spellingRepairs,
      initialSeenRef.current,
      SPELLING_COUNT,
      sessionSeed,
    ),
  );
  const [tanvinQueue, setTanvinQueue] = useState<TanvinItem[]>(() =>
    prioritizeUnseenItems(
      curriculum.tanvinWords,
      initialSeenRef.current,
      TANVIN_COUNT,
      sessionSeed + 131,
    ),
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHintClicks, setManualHintClicks] = useState(0);
  const [combo, setCombo] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [clawDropping, setClawDropping] = useState(false);
  const [germWashed, setGermWashed] = useState(false);

  // Two-phase Tanvin rocket: first slot battery into sentence blank, THEN launch rocket!
  const [batterySlotted, setBatterySlotted] = useState(false);
  const [rocketLaunched, setRocketLaunched] = useState(false);

  const [shakingOpt, setShakingOpt] = useState<string | null>(null);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [guideMessage, setGuideMessage] = useState(
    'با چنگک آدم‌فضایی‌ها حرف هم‌صدای درست رو شکار کن!',
  );
  const [stageDone, setStageDone] = useState(false);

  const currentSpell = spellQueue[stepIndex];
  const currentTanvin = tanvinQueue[stepIndex];

  const letterOptions = useMemo(() => {
    if (!currentSpell) return [];
    return shuffleArray(
      [currentSpell.correctLetter, ...currentSpell.distractorLetters],
      sessionSeed + stepIndex * 23 + 53,
    );
  }, [currentSpell, sessionSeed, stepIndex]);

  const wordParts = useMemo(() => {
    if (!currentSpell) return null;
    return formatSpellingWordParts(
      currentSpell.before,
      currentSpell.after,
      [currentSpell.correctLetter, ...currentSpell.distractorLetters],
    );
  }, [currentSpell]);

  const tanvinBatteries = useMemo(() => {
    if (!currentTanvin) return [];
    return shuffleArray(
      [currentTanvin.correct, currentTanvin.wrong],
      sessionSeed + stepIndex * 29 + 71,
    );
  }, [currentTanvin, sessionSeed, stepIndex]);

  const hintLevel = getProgressiveHintLevel(wrongOnCurrent, manualHintClicks);
  const eliminatedLetter =
    hintLevel >= 2 && currentSpell ? currentSpell.distractorLetters[0] ?? null : null;
  const showFlashlight = hintLevel >= 3;

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['alien', 'buzz']);
  }, []);

  useEffect(() => {
    setLastActivity({
      screen: 'station3',
      subTab: subMode,
      label:
        subMode === 'spelling'
          ? 'ایستگاه ۳: چنگک املای آدم‌فضایی‌ها'
          : 'ایستگاه ۳: موشک تنوین باز',
    });
    const key = subMode === 'spelling' ? 'station3_spelling' : 'station3_tanvin';
    const line = soundEngine.playWoodySectionGuide(key);
    setGuideMessage(line);
  }, [subMode, setLastActivity]);

  useEffect(() => {
    if (subMode === 'spelling' && currentSpell) {
      soundEngine.preloadStaticVoice(`items/sp_${currentSpell.id}`);
    } else if (subMode === 'tanvin' && currentTanvin) {
      soundEngine.preloadStaticVoice(`items/tv_${currentTanvin.id}`);
    }
  }, [subMode, currentSpell, currentTanvin]);

  const playSpellingAudio = () => {
    if (!currentSpell) return;
    soundEngine.playStaticVoice(
      `items/sp_${currentSpell.id}`,
      `${currentSpell.correctWord}. ${currentSpell.hint}`,
      { character: 'alien', slow: true },
    );
  };

  const playTanvinAudio = () => {
    if (!currentTanvin) return;
    soundEngine.playStaticVoice(`items/tv_${currentTanvin.id}`, currentTanvin.sentence, {
      character: 'buzz',
      slow: true,
    });
  };

  const handleRequestHint = () => {
    const nextClicks = manualHintClicks + 1;
    setManualHintClicks(nextClicks);
    setMood('hint');
    const nextLevel = getProgressiveHintLevel(wrongOnCurrent, nextClicks);

    if (subMode === 'spelling' && currentSpell) {
      recordMissedWord({
        word: currentSpell.correctWord,
        sentence: currentSpell.hint,
      });
      if (nextLevel === 1) {
        setGuideMessage('💡 اول کلمه را گوش بده و به شکل نوشتن آن در کتاب فارسی دوم فکر کن!');
        playSpellingAudio();
      } else if (nextLevel === 2) {
        setGuideMessage('💡 یکی از حرف‌های نادرست خط خورد! بین دو حرف باقی‌مانده انتخاب کن.');
        soundEngine.playCharacterMotif('alien', 'hint');
      } else {
        setGuideMessage(soundEngine.triggerCharacterReaction('alien', 'hint'));
      }
    } else if (subMode === 'tanvin' && currentTanvin) {
      recordMissedWord({
        word: currentTanvin.correct,
        sentence: currentTanvin.sentence,
      });
      if (nextLevel === 1) {
        setGuideMessage('💡 این کلمه‌ها در پایان به جای حرف «ن»، نشانه‌ی تنوین «اً» دارند!');
        soundEngine.playCharacterMotif('buzz', 'hint');
      } else {
        setGuideMessage(soundEngine.triggerCharacterReaction('buzz', 'hint'));
      }
    }
  };

  const handleGrabLetter = (letter: string) => {
    if (clawDropping || germWashed || !currentSpell || letter === eliminatedLetter) return;

    if (letter === currentSpell.correctLetter) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHintClicks > 0);
      recordSkillResult('spelling', true, outcome);
      markItemsSeen([currentSpell.id]);
      if (outcome !== 'firstTry') {
        setSpellQueue((prev) => scheduleSpacedReviewItem(prev, stepIndex, currentSpell, 2));
      }

      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      const formattedCorrect = formatSpellingOptionLetter(
        currentSpell.correctLetter,
        currentSpell.before,
        currentSpell.after,
      );
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, Math.min(5, 2 + nextCombo));
      setClawDropping(true);
      setMood('happy');
      soundEngine.playBubblePop();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'alien',
        'correct',
        `اووووو... آفرین ${formatChildName(childName)}! «${currentSpell.correctWord}» با «${formattedCorrect}» نوشته می‌شه!`,
      );
      setGuideMessage(reaction);

      schedule(
        () => {
          setGermWashed(true);
        },
        shouldReduceMotion ? 60 : 320,
      );
    } else {
      recordSkillResult('spelling', false, 'needsReview');
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      setShakingOpt(letter);
      setMood('hint');
      recordMissedWord({
        word: currentSpell.correctWord,
        sentence: currentSpell.hint,
      });
      soundEngine.playSlinkyBoing();
      const nextLevel = getProgressiveHintLevel(nextWrong, manualHintClicks);
      if (nextLevel === 2) {
        setGuideMessage('💡 یکی از حرف‌های نادرست حذف شد! بین دو حرف دیگه انتخاب کن.');
      } else if (nextLevel >= 3) {
        setGuideMessage(soundEngine.triggerCharacterReaction('alien', 'hint'));
      } else {
        setGuideMessage(soundEngine.triggerCharacterReaction('alien', 'wrong'));
      }
      schedule(() => setShakingOpt(null), 420);
    }
  };

  const handleAdvanceSpelling = () => {
    soundEngine.playWoodClick();
    setClawDropping(false);
    setGermWashed(false);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setMood('idle');
    if (stepIndex + 1 < spellQueue.length) {
      setStepIndex((i) => i + 1);
      setGuideMessage('برچسب بعدی اومد! حرفِ هم‌صدای درست رو شکار کن.');
    } else {
      completeSubSection('station3:spelling');
      setSubMode('tanvin');
      setStepIndex(0);
    }
  };

  const handleChooseBattery = (choice: string) => {
    if (batterySlotted || !currentTanvin) return;

    if (choice === currentTanvin.correct) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHintClicks > 0);
      recordSkillResult('tanvin', true, outcome);
      markItemsSeen([currentTanvin.id]);
      if (outcome !== 'firstTry') {
        setTanvinQueue((prev) => scheduleSpacedReviewItem(prev, stepIndex, currentTanvin, 2));
      }

      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, Math.min(5, 2 + nextCombo));

      // Phase 1: Slot battery directly into sentence blank first!
      setBatterySlotted(true);
      setMood('happy');
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'buzz',
        'correct',
        `باتری «${currentTanvin.correct}» سر جایش نشست! ببین در پایانش تنوین «اً» دارد!`,
      );
      setGuideMessage(reaction);

      // Phase 2: Ignite & launch rocket AFTER child sees the slotted word in the sentence
      schedule(
        () => {
          setRocketLaunched(true);
          soundEngine.playRocketLaunch();
        },
        shouldReduceMotion ? 120 : 680,
      );
    } else {
      recordSkillResult('tanvin', false, 'needsReview');
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      setShakingOpt(choice);
      setMood('hint');
      recordMissedWord({
        word: currentTanvin.correct,
        sentence: currentTanvin.sentence,
      });
      soundEngine.playSlinkyBoing();
      const nextLevel = getProgressiveHintLevel(nextWrong, manualHintClicks);
      const reaction =
        nextLevel >= 3
          ? soundEngine.triggerCharacterReaction('buzz', 'hint')
          : soundEngine.triggerCharacterReaction(
              'buzz',
              'wrong',
              'یادت باشه قهرمان! این کلمه‌ها در پایان به جای «ن»، تنوین «اً» دارند!',
            );
      setGuideMessage(reaction);
      schedule(() => setShakingOpt(null), 420);
    }
  };

  const handleAdvanceTanvin = () => {
    soundEngine.playWoodClick();
    setBatterySlotted(false);
    setRocketLaunched(false);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setMood('idle');
    if (stepIndex + 1 < tanvinQueue.length) {
      setStepIndex((i) => i + 1);
      setGuideMessage('موشک بعدی آماده است! باتری با املای درست رو انتخاب کن!');
    } else {
      completeSubSection('station3:tanvin');
      const totalSteps = spellQueue.length + tanvinQueue.length;
      const stars = calculateStars(mistakes, totalSteps);
      completeStation('station3', stars, 25);
      emitStarFly(null, stars);
      soundEngine.playStageFanfare();
      soundEngine.triggerCharacterReaction('alien', 'victory');
      setStageDone(true);
    }
  };

  const resetStation = () => {
    clearTimers();
    const freshSeed = createRandomSeed();
    initialSeenRef.current = useGameStore.getState().seenItemIds;
    setSessionSeed(freshSeed);
    setSpellQueue(
      prioritizeUnseenItems(
        curriculum.spellingRepairs,
        initialSeenRef.current,
        SPELLING_COUNT,
        freshSeed,
      ),
    );
    setTanvinQueue(
      prioritizeUnseenItems(
        curriculum.tanvinWords,
        initialSeenRef.current,
        TANVIN_COUNT,
        freshSeed + 131,
      ),
    );
    setSubMode('spelling');
    setStepIndex(0);
    setMistakes(0);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setCombo(0);
    setCoinsEarned(0);
    setClawDropping(false);
    setGermWashed(false);
    setBatterySlotted(false);
    setRocketLaunched(false);
    setStageDone(false);
    setMood('idle');
    setGuideMessage(soundEngine.playWoodySectionGuide('station3_spelling'));
  };

  const totalSteps = spellQueue.length + tanvinQueue.length;
  const completedCount = subMode === 'spelling' ? stepIndex : spellQueue.length + stepIndex;

  const maskedSpellingHint = currentSpell
    ? germWashed
      ? currentSpell.hint
      : currentSpell.hint.replaceAll(currentSpell.correctWord, '.....')
    : '';

  const tanvinParts = useMemo(() => {
    if (!currentTanvin) return null;
    const idx = currentTanvin.sentence.indexOf(currentTanvin.correct);
    if (idx === -1) return { before: currentTanvin.sentence, after: '' };
    return {
      before: currentTanvin.sentence.slice(0, idx),
      after: currentTanvin.sentence.slice(idx + currentTanvin.correct.length),
    };
  }, [currentTanvin]);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="ایستگاه ۳: چنگک املا و موشک" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <StationHeaderBar
          character={subMode === 'spelling' ? 'alien' : 'buzz'}
          mood={mood}
          message={guideMessage}
          currentStep={completedCount}
          totalSteps={totalSteps}
          hintActive={hintLevel > 0}
          onRequestHint={handleRequestHint}
          onPlayWoodyGuide={() => {
            const key = subMode === 'spelling' ? 'station3_spelling' : 'station3_tanvin';
            setGuideMessage(soundEngine.playWoodySectionGuide(key));
          }}
          onSpeak={() => (subMode === 'spelling' ? playSpellingAudio() : playTanvinAudio())}
          tabs={[
            {
              id: 'spelling',
              label: '۱. چنگک املا',
              active: subMode === 'spelling',
              activeBg: 'bg-[#65A30D]',
              onClick: () => {
                clearTimers();
                soundEngine.playWoodClick();
                setSubMode('spelling');
                setStepIndex(0);
                setWrongOnCurrent(0);
                setManualHintClicks(0);
                setClawDropping(false);
                setGermWashed(false);
                setBatterySlotted(false);
                setRocketLaunched(false);
              },
            },
            {
              id: 'tanvin',
              label: '۲. موشک املای درست',
              active: subMode === 'tanvin',
              activeBg: 'bg-[#65A30D]',
              onClick: () => {
                clearTimers();
                soundEngine.playWoodClick();
                setSubMode('tanvin');
                setStepIndex(0);
                setWrongOnCurrent(0);
                setManualHintClicks(0);
                setClawDropping(false);
                setGermWashed(false);
                setBatterySlotted(false);
                setRocketLaunched(false);
              },
            },
          ]}
        />

        {subMode === 'spelling' && currentSpell && wordParts ? (
          <section
            className={`flex-1 min-h-0 overflow-hidden bg-[#0F172A] border-4 border-[#3B82F6] rounded-[22px] sm:rounded-[26px] p-2.5 sm:p-3.5 shadow-xl flex flex-col justify-between gap-2 ${
              combo >= 2 ? 'combo-aura' : ''
            }`}
          >
            <div className="flex-1 min-h-0 bg-[#E0F2FE] border-4 border-[#60A5FA] rounded-2xl p-2.5 sm:p-3.5 flex flex-col justify-between gap-2 relative overflow-hidden">
              {/* Iridescent Soap Bubbles Floating Up when Germ is Washed */}
              {germWashed && !shouldReduceMotion && (
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
                  {[12, 28, 48, 66, 82].map((leftPct, i) => (
                    <motion.span
                      key={i}
                      initial={{ y: 120, scale: 0.4, opacity: 0 }}
                      animate={{ y: -90, scale: [0.6, 1.15, 0.9], opacity: [0, 0.9, 0] }}
                      transition={{ duration: 1.5, delay: i * 0.14, ease: 'easeOut' }}
                      style={{ left: `${leftPct}%`, bottom: 0 }}
                      className="absolute w-7 h-7 rounded-full border-2 border-white bg-gradient-to-tr from-[#38BDF8]/40 via-[#F472B6]/30 to-white/75 shadow-sm"
                    />
                  ))}
                </div>
              )}

              <div className="flex items-start justify-between gap-2 shrink-0 relative z-20">
                <div className="flex items-center gap-2 shrink-0">
                  <AlienCharacter mood={mood} size={70} />
                  {combo >= 2 && (
                    <div className="inline-flex items-center gap-1 text-xs font-black text-[#15803D] bg-[#ECFCCB] border border-[#84CC16] px-2 py-0.5 rounded-xl shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{toPersianNumber(combo)} درست!</span>
                    </div>
                  )}
                </div>

                {/* Animated Arcade Claw Descending Directly Toward the Word Gap */}
                <motion.div
                  animate={
                    clawDropping && !shouldReduceMotion
                      ? { y: [0, 46, 14] }
                      : shouldReduceMotion
                        ? { y: 0 }
                        : { y: [0, 4, 0] }
                  }
                  transition={
                    clawDropping
                      ? { duration: 0.55, ease: 'easeInOut' }
                      : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="flex flex-col items-center relative z-20"
                  aria-hidden="true"
                >
                  <div className="w-2 h-5 bg-slate-600 rounded-full" />
                  <div className="w-11 h-3.5 bg-[#FFD13B] border-2 border-[#B45309] rounded-t-xl" />
                  <div className="flex items-center gap-3 -mt-1">
                    <span className="w-2 h-3.5 bg-slate-700 rounded-full rotate-25" />
                    <span className="w-2 h-3.5 bg-slate-700 rounded-full -rotate-25" />
                  </div>
                  {clawDropping && !germWashed && (
                    <span className="mt-0.5 px-2 py-0.5 rounded-lg bg-[#7AC943] text-white font-black text-base shadow-md">
                      {formatSpellingOptionLetter(
                        currentSpell.correctLetter,
                        currentSpell.before,
                        currentSpell.after,
                      )}
                    </span>
                  )}
                </motion.div>

                <button
                  type="button"
                  onClick={playSpellingAudio}
                  className="toy-btn min-h-[40px] px-3 rounded-xl bg-[#FFD13B] text-[#1E293B] border-b-[3px] border-[#CA8A04] font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>بشنو کلمه</span>
                </button>
              </div>

              {/* Word Puzzle Card: Holds Complete Word Readable After Repair */}
              <div className="my-auto relative z-20 flex flex-col sm:flex-row items-center justify-around gap-2.5 bg-[#FFFDF5] border-3 border-[#CBD5E1] rounded-2xl px-3.5 py-3 shadow-inner">
                <div className="text-center flex-1">
                  <AnimatePresence mode="wait">
                    {germWashed ? (
                      <motion.div
                        key="solved-word"
                        initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.82, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                        className="relative inline-flex items-center justify-center gap-2 bg-[#7AC943] text-white border-4 border-[#3F7D18] rounded-2xl px-5 py-2 shadow-md"
                      >
                        <SparklePop active={germWashed} />
                        <CheckCircle2 className="w-6 h-6 shrink-0" />
                        <span className="text-3xl sm:text-5xl font-black leading-normal">
                          {currentSpell.correctWord}
                        </span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="puzzle-word"
                        initial={{ opacity: 0.8 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center gap-1 text-3xl sm:text-5xl font-black text-[#1E293B] py-0.5 leading-normal"
                      >
                        {wordParts.displayBefore && <span>{wordParts.displayBefore}</span>}
                        <span className="inline-flex items-center justify-center min-w-[44px] sm:min-w-[54px] h-11 sm:h-13 px-2 rounded-xl border-3 bg-[#FEF3C7] text-[#E8453C] border-dashed border-[#E8453C]">
                          ؟
                        </span>
                        {wordParts.displayAfter && <span>{wordParts.displayAfter}</span>}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <p className="reading-text text-xs sm:text-base text-slate-700 mt-2 leading-snug">
                    <HighlightedText
                      text={maskedSpellingHint}
                      highlightWords={germWashed ? [currentSpell.correctWord] : []}
                    />
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center min-w-[84px] shrink-0">
                  {germWashed ? (
                    <motion.div
                      initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.6, rotate: -15 }}
                      animate={{ scale: 1, rotate: 0 }}
                      className="flex flex-col items-center text-[#15803D]"
                    >
                      <span className="text-3xl sm:text-4xl" aria-hidden="true">🫧✨</span>
                      <span className="text-[11px] font-black mt-0.5">تمیز شد!</span>
                    </motion.div>
                  ) : (
                    <motion.div
                      animate={shouldReduceMotion ? undefined : { rotate: [-5, 5, -5] }}
                      transition={
                        shouldReduceMotion ? undefined : { duration: 1.8, repeat: Infinity }
                      }
                      className="flex flex-col items-center"
                    >
                      <span className="text-3xl sm:text-4xl" aria-hidden="true">🦠</span>
                      <span className="text-[11px] font-black text-[#E8453C] mt-0.5">
                        میکروب روی برچسب!
                      </span>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Explicit Next Button So Child Can Study Complete Word */}
              {germWashed && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="relative z-20 bg-[#FFFDF5] border-3 border-[#7AC943] rounded-2xl px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md shrink-0"
                >
                  <span className="text-xs sm:text-base font-black text-[#14532D]">
                    ✨ کلمه‌ی «{currentSpell.correctWord}» کامل و تمیز شد! به شکل حروفش خوب نگاه کن.
                  </span>
                  <button
                    type="button"
                    onClick={handleAdvanceSpelling}
                    className="toy-btn btn-sheen min-h-[40px] sm:min-h-[44px] px-4 rounded-xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <span>برچسب بعدی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </div>

            {/* 3 Positional Letter Options */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              {letterOptions.map((letter) => {
                const isHint = showFlashlight && letter === currentSpell.correctLetter;
                const isEliminated = eliminatedLetter === letter && !germWashed;
                const isRight = germWashed && letter === currentSpell.correctLetter;
                const displayLetter = formatSpellingOptionLetter(
                  letter,
                  currentSpell.before,
                  currentSpell.after,
                );
                return (
                  <motion.button
                    key={letter}
                    type="button"
                    whileHover={clawDropping || isEliminated ? undefined : { y: -3, scale: 1.03 }}
                    whileTap={clawDropping || isEliminated ? undefined : { y: 2, scale: 0.96 }}
                    animate={
                      shakingOpt === letter && !shouldReduceMotion
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.28 }}
                    onClick={() => handleGrabLetter(letter)}
                    disabled={clawDropping || isEliminated}
                    className={`min-h-[60px] sm:min-h-[72px] rounded-2xl border-4 border-b-[6px] font-black text-3xl sm:text-4xl flex items-center justify-center shadow-lg transition-colors ${
                      isRight
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isEliminated
                          ? 'bg-slate-200 text-slate-400 border-slate-400 line-through opacity-50 cursor-not-allowed'
                          : isHint
                            ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                            : 'bg-[#FFFDF5] hover:bg-[#ECFCCB] text-[#1E293B] border-[#7AC943]'
                    }`}
                  >
                    {displayLetter}
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : currentTanvin && tanvinParts ? (
          <section
            className={`flex-1 min-h-0 overflow-hidden starry-space-bg border-4 border-[#F59E0B] rounded-[22px] sm:rounded-[26px] p-2.5 sm:p-3.5 shadow-xl flex flex-col justify-between gap-2 ${
              combo >= 2 ? 'combo-aura' : ''
            }`}
          >
            <div className="flex-1 min-h-0 bg-[#1E293B]/80 border-2 border-[#475569] rounded-2xl p-3 sm:p-4 flex flex-col justify-between gap-2.5 overflow-hidden">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 my-auto">
                <div className="flex items-center gap-2.5 w-full sm:w-auto sm:flex-1">
                  <BuzzCharacter mood={mood} size={74} laserActive={rocketLaunched} />
                  <div className="flex-1 text-right">
                    {/* Sentence with Visible Battery Slot */}
                    <p className="reading-text text-sm sm:text-2xl text-white mb-2 leading-snug">
                      <span>{tanvinParts.before}</span>
                      <span
                        className={`inline-flex items-center justify-center mx-1 px-2.5 py-0.5 rounded-xl border-2 font-black transition-all ${
                          batterySlotted
                            ? 'bg-[#7AC943] text-white border-[#FEF08A] shadow-[0_0_16px_rgba(122,201,67,0.7)] scale-105'
                            : 'bg-[#0F172A] text-[#FFD13B] border-dashed border-[#FFD13B]'
                        }`}
                      >
                        {batterySlotted ? `🔋 ${currentTanvin.correct}` : '🔋 ........'}
                      </span>
                      <span>{tanvinParts.after}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={playTanvinAudio}
                        className="toy-btn min-h-[40px] px-3.5 rounded-xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs sm:text-sm inline-flex items-center gap-1.5"
                      >
                        <Volume2 className="w-4 h-4" />
                        <span>بشنو جمله</span>
                      </button>

                      {hintLevel >= 1 && !batterySlotted && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#FEF9C3] bg-[#334155] border border-[#F59E0B] rounded-xl px-2 py-1">
                          <Lightbulb className="w-3.5 h-3.5 text-[#FFD13B]" />
                          <span>در پایانش تنوین «اً» دارد نه «ن»!</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Animated Rocket Launchpad with Ignition Rumble & Thruster Fire */}
                <motion.div
                  animate={
                    batterySlotted && !rocketLaunched && !shouldReduceMotion
                      ? { x: [-2, 2, -2, 2, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.25, repeat: batterySlotted && !rocketLaunched ? Infinity : 0 }}
                  className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl starry-space-bg border-2 border-[#475569] flex items-center justify-center shrink-0 overflow-hidden shadow-inner"
                >
                  <SparklePop active={rocketLaunched} />

                  {/* Vertical Thruster Smoke Trail on Liftoff */}
                  {rocketLaunched && !shouldReduceMotion && (
                    <motion.div
                      initial={{ scaleY: 0, opacity: 0.9 }}
                      animate={{ scaleY: 1, opacity: [0.95, 0.7, 0] }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      className="pointer-events-none absolute bottom-0 w-7 h-full origin-bottom bg-gradient-to-t from-[#F59E0B] via-[#FEF08A] to-transparent blur-[2px]"
                      aria-hidden="true"
                    />
                  )}

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${currentTanvin.id}-${stepIndex}`}
                      initial={{ y: 20, opacity: 0, scale: 0.92 }}
                      animate={
                        rocketLaunched
                          ? shouldReduceMotion
                            ? { y: -12, scale: 1.08, opacity: 1 }
                            : { y: -165, scale: 1.15, opacity: 0 }
                          : batterySlotted
                            ? { y: [0, -5, 0], scale: 1.06, opacity: 1 }
                            : { y: 0, scale: 1, opacity: 1 }
                      }
                      transition={
                        rocketLaunched
                          ? { duration: 0.85, ease: [0.4, 0, 1, 1] }
                          : { duration: 0.35 }
                      }
                      className="relative z-10 flex flex-col items-center"
                    >
                      <Rocket className="w-11 h-11 sm:w-14 sm:h-14 text-[#E8453C] fill-[#FFD13B] -rotate-45 drop-shadow-md" />
                      {batterySlotted && (
                        <motion.span
                          animate={shouldReduceMotion ? undefined : { scale: [0.9, 1.25, 0.9] }}
                          transition={{ duration: 0.25, repeat: Infinity }}
                          className="text-xs font-black text-[#FEF08A] mt-0.5"
                        >
                          {rocketLaunched ? '🔥🔥 پرتاب!' : '⚡🔥 آماده!'}
                        </motion.span>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </div>

              {/* Explicit Next Button after Rocket Launches */}
              {rocketLaunched && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#FFFDF5] border-3 border-[#7AC943] rounded-2xl px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md shrink-0"
                >
                  <span className="text-xs sm:text-base font-black text-[#14532D]">
                    🚀 آفرین! «{currentTanvin.correct}» با تنوین «اً» نشست و موشک پرتاب شد!
                  </span>
                  <button
                    type="button"
                    onClick={handleAdvanceTanvin}
                    className="toy-btn btn-sheen min-h-[40px] sm:min-h-[44px] px-4 rounded-xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <span>موشک بعدی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 shrink-0">
              {tanvinBatteries.map((bat) => {
                const isHint = showFlashlight && bat === currentTanvin.correct;
                const isRight = batterySlotted && bat === currentTanvin.correct;
                return (
                  <motion.button
                    key={bat}
                    type="button"
                    whileHover={batterySlotted ? undefined : { y: -3, scale: 1.03 }}
                    whileTap={batterySlotted ? undefined : { y: 2, scale: 0.96 }}
                    animate={
                      shakingOpt === bat && !shouldReduceMotion
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.28 }}
                    onClick={() => handleChooseBattery(bat)}
                    disabled={batterySlotted}
                    className={`min-h-[62px] sm:min-h-[76px] px-3 sm:px-4 py-2 rounded-2xl border-4 border-b-[6px] font-black text-2xl sm:text-4xl flex items-center justify-center gap-2 shadow-lg transition-colors ${
                      isRight
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isHint
                          ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                          : 'bg-[#FFFDF5] hover:bg-[#FEF3C7] text-[#1E293B] border-[#FFD13B]'
                    }`}
                  >
                    <span className="text-xl sm:text-2xl" aria-hidden="true">🔋</span>
                    <span>{bat}</span>
                    {isRight && <CheckCircle2 className="w-6 h-6" />}
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : null}
      </main>

      <StageCompleteModal
        open={stageDone}
        character="alien"
        stationTitle="ایستگاه ۳: چنگک املا و موشک"
        stars={calculateStars(mistakes, totalSteps)}
        coinsEarned={coinsEarned + 25}
        unlockedPrizeLabel="برچسب تمیز آدم‌فضایی"
        unlockedPrizeEmoji="🛸"
        onReplay={resetStation}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
