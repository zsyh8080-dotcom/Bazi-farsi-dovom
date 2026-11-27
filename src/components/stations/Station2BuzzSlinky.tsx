import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Magnet, CheckCircle2, ArrowLeftRight, Sparkles } from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { BuzzCharacter, CharacterMood, SlinkyCharacter } from '../characters/ToyCharacters';
import { StageCompleteModal } from '../ui/StageCompleteModal';
import { HighlightedText } from '../ui/HighlightedText';
import { SparklePop } from '../ui/SparklePop';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import {
  calculateCoinsForStep,
  calculateStars,
  createRandomSeed,
  formatChildName,
  prioritizeUnseenItems,
  shouldShowFlashlightHint,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type SubMode = 'antonyms' | 'bi-prefix';

const ANTONYM_COUNT = 5;
const BI_COUNT = 4;

/**
 * Kid-friendly visual cues so a 7-year-old immediately sees & understands the meaning of every word
 * and grasps the "opposite / مخالف" relationship visually!
 */
const WORD_VISUALS: Record<string, { emoji: string; badgeBg: string; border: string; text: string }> = {
  کثیف: { emoji: '🦠', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  تمیز: { emoji: '✨', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  بیمار: { emoji: '🤒', badgeBg: 'bg-rose-100', border: 'border-rose-500', text: 'text-rose-950' },
  سالم: { emoji: '💪', badgeBg: 'bg-lime-100', border: 'border-lime-500', text: 'text-lime-950' },
  گرسنه: { emoji: '🍽️', badgeBg: 'bg-orange-100', border: 'border-orange-500', text: 'text-orange-950' },
  سیر: { emoji: '🍯', badgeBg: 'bg-yellow-100', border: 'border-yellow-500', text: 'text-yellow-950' },
  ناراحت: { emoji: '😢', badgeBg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-950' },
  'خوش‌حال': { emoji: '😄', badgeBg: 'bg-yellow-100', border: 'border-amber-500', text: 'text-amber-950' },
  زشت: { emoji: '🥀', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  زیبا: { emoji: '🌸', badgeBg: 'bg-pink-100', border: 'border-pink-500', text: 'text-pink-950' },
  کم: { emoji: '💧', badgeBg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-950' },
  زیاد: { emoji: '🌊', badgeBg: 'bg-cyan-100', border: 'border-cyan-500', text: 'text-cyan-950' },
  'اوّل': { emoji: '🏁', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  آخر: { emoji: '🏆', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  سکوت: { emoji: '🤫', badgeBg: 'bg-teal-100', border: 'border-teal-500', text: 'text-teal-950' },
  شلوغی: { emoji: '📢', badgeBg: 'bg-red-100', border: 'border-red-500', text: 'text-red-950' },
  خواب: { emoji: '😴', badgeBg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-950' },
  بیدار: { emoji: '🌞', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  آهسته: { emoji: '🐢', badgeBg: 'bg-lime-100', border: 'border-lime-500', text: 'text-lime-950' },
  تند: { emoji: '⚡', badgeBg: 'bg-yellow-100', border: 'border-orange-500', text: 'text-orange-950' },
  صبح: { emoji: '🌅', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  شب: { emoji: '🌙', badgeBg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-950' },
  بالا: { emoji: '⬆️', badgeBg: 'bg-sky-100', border: 'border-sky-500', text: 'text-sky-950' },
  پایین: { emoji: '⬇️', badgeBg: 'bg-purple-100', border: 'border-purple-500', text: 'text-purple-950' },
  باادب: { emoji: '🌟', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  'بی‌ادب': { emoji: '🙈', badgeBg: 'bg-rose-100', border: 'border-rose-500', text: 'text-rose-950' },
  باحوصله: { emoji: '😊', badgeBg: 'bg-teal-100', border: 'border-teal-500', text: 'text-teal-950' },
  'بی‌حوصله': { emoji: '😮‍💨', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  باهنر: { emoji: '🎨', badgeBg: 'bg-fuchsia-100', border: 'border-fuchsia-500', text: 'text-fuchsia-950' },
  'بی‌هنر': { emoji: '⬜', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  باسواد: { emoji: '📚', badgeBg: 'bg-blue-100', border: 'border-blue-500', text: 'text-blue-950' },
  'بی‌سواد': { emoji: '❓', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  باسلیقه: { emoji: '🎀', badgeBg: 'bg-pink-100', border: 'border-pink-500', text: 'text-pink-950' },
  'بی‌سلیقه': { emoji: '🧺', badgeBg: 'bg-stone-200', border: 'border-stone-500', text: 'text-stone-900' },
  پرسش: { emoji: '❓', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  پاسخ: { emoji: '💡', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  خطرناک: { emoji: '⚠️', badgeBg: 'bg-red-100', border: 'border-red-500', text: 'text-red-950' },
  'بی‌خطر': { emoji: '🛡️', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  'پُر': { emoji: '🧺', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  خالی: { emoji: '🕳️', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  // Common distractors
  خسته: { emoji: '😫', badgeBg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-800' },
  بسیار: { emoji: '✨', badgeBg: 'bg-yellow-100', border: 'border-yellow-400', text: 'text-amber-900' },
  آرام: { emoji: '🌿', badgeBg: 'bg-green-100', border: 'border-green-400', text: 'text-green-900' },
  'بی‌کار': { emoji: '🛋️', badgeBg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-800' },
  آغاز: { emoji: '🚦', badgeBg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-900' },
  آرامش: { emoji: '🕊️', badgeBg: 'bg-teal-100', border: 'border-teal-400', text: 'text-teal-900' },
  آسمان: { emoji: '☁️', badgeBg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-900' },
  باد: { emoji: '💨', badgeBg: 'bg-cyan-100', border: 'border-cyan-400', text: 'text-cyan-900' },
  'بی‌هدف': { emoji: '🧭', badgeBg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-800' },
  سؤال: { emoji: '❔', badgeBg: 'bg-amber-100', border: 'border-amber-400', text: 'text-amber-900' },
};

function getWordVisual(word: string) {
  return (
    WORD_VISUALS[word] ?? {
      emoji: '⭐',
      badgeBg: 'bg-violet-100',
      border: 'border-violet-400',
      text: 'text-slate-900',
    }
  );
}

export function Station2BuzzSlinky() {
  const {
    addCoins,
    completeStation,
    recordSkillResult,
    markItemsSeen,
    seenItemIds,
    childName,
    setScreen,
  } = useGameStore();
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
  const [subMode, setSubMode] = useState<SubMode>('antonyms');
  const [stepIndex, setStepIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHint, setManualHint] = useState(false);
  const [combo, setCombo] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [laserHitWord, setLaserHitWord] = useState<string | null>(null);
  const [shakingOpt, setShakingOpt] = useState<string | null>(null);
  const [slinkySnapped, setSlinkySnapped] = useState(false);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [guideMessage, setGuideMessage] = useState(
    'متضاد یعنی «برعکس و مخالف»! مخالفِ کلمه‌ی هدف رو پیدا کن تا باز لایت‌یر با لیزر بزنش!',
  );
  const [stageDone, setStageDone] = useState(false);

  const antonymItems = useMemo(
    () =>
      prioritizeUnseenItems(
        curriculum.antonyms,
        initialSeenRef.current,
        ANTONYM_COUNT,
        sessionSeed,
      ),
    [sessionSeed],
  );
  const biItems = useMemo(
    () =>
      prioritizeUnseenItems(
        curriculum.biPrefixes,
        initialSeenRef.current,
        BI_COUNT,
        sessionSeed + 107,
      ),
    [sessionSeed],
  );

  const currentAnt = antonymItems[stepIndex];
  const currentBi = biItems[stepIndex];

  const antOptions = useMemo(() => {
    if (!currentAnt) return [];
    return shuffleArray(
      [currentAnt.opposite, ...currentAnt.distractors],
      sessionSeed + stepIndex * 17 + 21,
    );
  }, [currentAnt, sessionSeed, stepIndex]);

  const biRootOptions = useMemo(() => {
    if (!currentBi) return [];
    return shuffleArray(
      [currentBi.root, ...currentBi.rootDistractors],
      sessionSeed + stepIndex * 19 + 37,
    );
  }, [currentBi, sessionSeed, stepIndex]);

  const showHint = manualHint || shouldShowFlashlightHint(wrongOnCurrent);

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['buzz', 'slinky']);
  }, []);

  useEffect(() => {
    const key = subMode === 'antonyms' ? 'station2_antonyms' : 'station2_bi';
    const line = soundEngine.playWoodySectionGuide(key);
    setGuideMessage(line);
  }, [subMode]);

  const handleFireLaser = (word: string) => {
    if (laserHitWord || !currentAnt) return;

    if (word === currentAnt.opposite) {
      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      recordSkillResult('antonyms', true);
      markItemsSeen([currentAnt.id]);
      setLaserHitWord(word);
      setMood('happy');
      soundEngine.playLaser();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'buzz',
        'correct',
        `آفرین ${formatChildName(childName, 'فضانورد')}! مخالفِ «${currentAnt.word}» می‌شود «${currentAnt.opposite}»!`,
      );
      setGuideMessage(reaction);

      schedule(() => {
        setLaserHitWord(null);
        setWrongOnCurrent(0);
        setManualHint(false);
        setMood('idle');
        if (stepIndex + 1 < antonymItems.length) {
          setStepIndex((i) => i + 1);
          setGuideMessage('هدف بعدی آماده است! مخالفش رو پیدا کن و با لیزر بزن!');
        } else {
          setSubMode('bi-prefix');
          setStepIndex(0);
          setSlinkySnapped(false);
        }
      }, 1400);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      recordSkillResult('antonyms', false);
      setShakingOpt(word);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const reaction = shouldShowFlashlightHint(nextWrong)
        ? soundEngine.triggerCharacterReaction('buzz', 'hint')
        : soundEngine.triggerCharacterReaction(
            'buzz',
            'wrong',
            `دوباره به برعکس و مخالفِ «${currentAnt.word}» فکر کن ${formatChildName(childName, 'فضانورد')}!`,
          );
      setGuideMessage(reaction);
      schedule(() => setShakingOpt(null), 460);
    }
  };

  const handlePickBiRoot = (rootChoice: string) => {
    if (!currentBi || slinkySnapped) return;

    if (rootChoice === currentBi.root) {
      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      recordSkillResult('biPrefix', true);
      markItemsSeen([currentBi.id]);
      setSlinkySnapped(true);
      setMood('happy');
      soundEngine.playSlinkyBoing();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'slinky',
        'correct',
        `بویینگ! «بی» + «${currentBi.root}» = «${currentBi.combined}»!`,
      );
      setGuideMessage(reaction);

      schedule(() => {
        setSlinkySnapped(false);
        setWrongOnCurrent(0);
        setManualHint(false);
        setMood('idle');
        if (stepIndex + 1 < biItems.length) {
          setStepIndex((i) => i + 1);
          setGuideMessage('معمای بعدی رسید! کلمه‌ی درست رو به فنر «بی» بچسبون!');
        } else {
          const totalSteps = antonymItems.length + biItems.length;
          const stars = calculateStars(mistakes, totalSteps);
          completeStation('station2', stars, 25);
          soundEngine.playStageFanfare();
          soundEngine.triggerCharacterReaction('buzz', 'victory');
          setStageDone(true);
        }
      }, 1450);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      recordSkillResult('biPrefix', false);
      setShakingOpt(rootChoice);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const reaction = shouldShowFlashlightHint(nextWrong)
        ? soundEngine.triggerCharacterReaction('slinky', 'hint')
        : soundEngine.triggerCharacterReaction(
            'slinky',
            'wrong',
            `معما می‌گه: «${currentBi.riddle}» پس کدام کلمه درسته؟`,
          );
      setGuideMessage(reaction);
      schedule(() => setShakingOpt(null), 460);
    }
  };

  const resetStation = () => {
    clearTimers();
    initialSeenRef.current = useGameStore.getState().seenItemIds;
    setSessionSeed(createRandomSeed());
    setSubMode('antonyms');
    setStepIndex(0);
    setMistakes(0);
    setWrongOnCurrent(0);
    setManualHint(false);
    setCombo(0);
    setCoinsEarned(0);
    setLaserHitWord(null);
    setSlinkySnapped(false);
    setStageDone(false);
    setMood('idle');
    setGuideMessage(soundEngine.playWoodySectionGuide('station2_antonyms'));
  };

  const totalSteps = antonymItems.length + biItems.length;
  const completedCount = subMode === 'antonyms' ? stepIndex : antonymItems.length + stepIndex;
  const srcVisual = currentAnt ? getWordVisual(currentAnt.word) : null;
  const oppVisual = currentAnt ? getWordVisual(currentAnt.opposite) : null;

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col andy-wallpaper">
      <TopHud title="ایستگاه ۲: ماموریت باز و اسلینکی" />

      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-2">
        <StationHeaderBar
          character={subMode === 'antonyms' ? 'buzz' : 'slinky'}
          mood={mood}
          message={guideMessage}
          currentStep={completedCount}
          totalSteps={totalSteps}
          hintActive={showHint}
          onRequestHint={() => {
            setManualHint(true);
            setMood('hint');
            soundEngine.triggerCharacterReaction(subMode === 'antonyms' ? 'buzz' : 'slinky', 'hint');
          }}
          onPlayWoodyGuide={() => {
            const key = subMode === 'antonyms' ? 'station2_antonyms' : 'station2_bi';
            setGuideMessage(soundEngine.playWoodySectionGuide(key));
          }}
          onSpeak={() =>
            soundEngine.speakPersian(
              subMode === 'antonyms' && currentAnt
                ? `مخالف و متضادِ کلمه‌ی ${currentAnt.word} چیست؟`
                : currentBi
                  ? `${currentBi.riddle} کدام کلمه را به بی بچسبانیم؟`
                  : guideMessage,
              { character: subMode === 'antonyms' ? 'buzz' : 'slinky' },
            )
          }
          tabs={[
            {
              id: 'antonyms',
              label: '۱. لیزر متضادها (مخالف)',
              active: subMode === 'antonyms',
              activeBg: 'bg-[#7C3AED]',
              onClick: () => {
                clearTimers();
                soundEngine.playWoodClick();
                setSubMode('antonyms');
                setStepIndex(0);
                setWrongOnCurrent(0);
                setManualHint(false);
                setLaserHitWord(null);
                setSlinkySnapped(false);
              },
            },
            {
              id: 'bi-prefix',
              label: '۲. آهنربای «بی» اسلینکی',
              active: subMode === 'bi-prefix',
              activeBg: 'bg-[#7C3AED]',
              onClick: () => {
                clearTimers();
                soundEngine.playWoodClick();
                setSubMode('bi-prefix');
                setStepIndex(0);
                setWrongOnCurrent(0);
                setManualHint(false);
                setLaserHitWord(null);
                setSlinkySnapped(false);
              },
            },
          ]}
        />

        {subMode === 'antonyms' && currentAnt && srcVisual && oppVisual ? (
          <section className="flex-1 min-h-0 bg-gradient-to-b from-[#1E1B4B] via-[#272060] to-[#17143A] border-4 border-[#6D28D9] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col justify-between gap-2.5 sm:gap-3.5 overflow-y-auto overflow-x-hidden relative">
            {/* Subtle Cosmic Starfield Accent */}
            <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden="true">
              <span className="absolute top-3 right-8 text-yellow-200 text-xs">✦</span>
              <span className="absolute top-10 left-12 text-cyan-200 text-sm">✧</span>
              <span className="absolute bottom-28 right-1/3 text-lime-200 text-xs">✦</span>
            </div>

            {/* Graphical Opposite Arena: Buzz + Illustrated Source Card  ⇄  Laser Beam  ⇄  Target Opposite Portal */}
            <div className="relative z-10 flex-1 min-h-0 bg-[#312E81]/65 border-2 border-[#818CF8]/40 rounded-2xl p-3 sm:p-4 flex flex-col justify-between gap-2.5">
              {/* Visual Concept Banner explaining Opposite clearly for 7-year-olds */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 bg-[#1E1B4B]/85 border border-[#A5F3FC]/40 rounded-xl px-2.5 py-1">
                  <ArrowLeftRight className="w-4 h-4 text-[#FFD13B]" />
                  <span className="text-[11px] sm:text-xs font-black text-[#E0F2FE]">
                    ماموریت برعکس! مخالفِ این کلمه کدومه؟
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {combo >= 2 && (
                    <motion.span
                      key={combo}
                      initial={{ scale: 0.7 }}
                      animate={{ scale: 1 }}
                      className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-[#1E1B4B] bg-[#FFD13B] border border-[#F59E0B] px-2.5 py-0.5 rounded-full shadow-sm whitespace-nowrap shrink-0"
                    >
                      🔥 {toPersianNumber(combo)} پیاپی!
                    </motion.span>
                  )}
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs font-black text-[#BEF264] bg-[#3F7D18]/40 border border-[#7AC943]/40 px-2.5 py-1 rounded-xl whitespace-nowrap">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>برعکس = متضاد</span>
                  </span>
                </div>
              </div>

              {/* Center Graphical Contrast Stage */}
              <div className="flex-1 flex flex-col sm:flex-row items-center justify-around gap-2.5 sm:gap-4 my-auto">
                {/* Buzz + Source Word Visual Card */}
                <div className="flex items-center gap-2.5 sm:gap-3.5">
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <BuzzCharacter mood={mood} size={102} laserActive={Boolean(laserHitWord)} />
                    <span className="text-xs font-black text-[#BEF264]">باز لایت‌یر</span>
                  </div>

                  <motion.div
                    key={currentAnt.id}
                    initial={{ scale: 0.92, y: 6 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className={`${srcVisual.badgeBg} border-4 ${srcVisual.border} rounded-2xl px-4 sm:px-5 py-2.5 sm:py-3.5 shadow-xl flex flex-col items-center min-w-[126px] sm:min-w-[152px]`}
                  >
                    <motion.span
                      animate={{ y: [0, -5, 0], scale: [1, 1.08, 1] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="text-3xl sm:text-4xl leading-none mb-1.5 inline-block"
                      aria-hidden="true"
                    >
                      {srcVisual.emoji}
                    </motion.span>
                    <span className={`text-xl sm:text-3xl font-black ${srcVisual.text}`}>
                      {currentAnt.word}
                    </span>
                  </motion.div>
                </div>

                {/* Center Opposite Emblem + Shooting Laser Beam (Cleanly Centered on Both Mobile & Desktop) */}
                <div className="flex sm:flex-1 flex-col items-center justify-center gap-1.5 w-full sm:w-auto px-2">
                  <motion.div
                    animate={
                      laserHitWord
                        ? { scale: 1.14 }
                        : { scale: 1 }
                    }
                    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    className={`inline-flex items-center gap-1 border-2 rounded-full px-3.5 py-1 shadow-md shrink-0 whitespace-nowrap transition-colors ${
                      laserHitWord
                        ? 'bg-[#7AC943] text-white border-[#FEF08A]'
                        : 'bg-[#E8453C] text-white border-[#FFD13B]'
                    }`}
                  >
                    <ArrowLeftRight className="w-4 h-4 shrink-0" />
                    <span className="text-xs sm:text-sm font-black">مخالف ≠</span>
                  </motion.div>

                  <div className="w-48 sm:w-full h-3 flex items-center justify-center relative">
                    <AnimatePresence>
                      {laserHitWord ? (
                        <motion.div
                          key="laser-beam"
                          initial={{ scaleX: 0, opacity: 0.4 }}
                          animate={{ scaleX: 1, opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.22, ease: 'easeOut' }}
                          className="w-full h-3 origin-center sm:origin-right rounded-full bg-gradient-to-l from-[#7AC943] via-[#BEF264] to-[#FFD13B] shadow-[0_0_20px_#7AC943]"
                        />
                      ) : (
                        <div className="w-full border-t-2 border-dashed border-[#A5F3FC]/45" />
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Target Opposite Portal — Rock-Solid 2D Spring Pop + Golden SparklePop Burst (Zero 3D Squish on Mobile!) */}
                <motion.div
                  key={laserHitWord ? `hit-${currentAnt.id}` : `wait-${currentAnt.id}`}
                  initial={laserHitWord ? { scale: 0.78, opacity: 0.4 } : { scale: 0.96, opacity: 1 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className={`relative rounded-2xl border-4 px-5 py-2.5 sm:py-3.5 min-w-[144px] sm:min-w-[160px] flex flex-col items-center justify-center shadow-xl transition-colors ${
                    laserHitWord
                      ? `${oppVisual.badgeBg} ${oppVisual.border}`
                      : 'bg-[#1E1B4B]/85 border-dashed border-[#7AC943]'
                  }`}
                >
                  <SparklePop active={Boolean(laserHitWord)} />
                  <motion.span
                    animate={
                      laserHitWord
                        ? { scale: 1.12 }
                        : { scale: 1 }
                    }
                    transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                    className="text-3xl sm:text-4xl leading-none mb-1.5 inline-block"
                    aria-hidden="true"
                  >
                    {laserHitWord ? oppVisual.emoji : '🎯'}
                  </motion.span>
                  <span
                    className={`text-xl sm:text-3xl font-black whitespace-nowrap ${
                      laserHitWord ? oppVisual.text : 'text-[#BEF264]'
                    }`}
                  >
                    {laserHitWord ? laserHitWord : '؟'}
                  </span>
                </motion.div>
              </div>

              {/* Reward Story Sentence on Hit */}
              {laserHitWord && (
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center text-xs sm:text-sm font-extrabold text-[#FEF9C3] bg-[#1E1B4B]/75 rounded-xl px-3 py-1.5"
                >
                  ✨ {currentAnt.context}
                </motion.p>
              )}
            </div>

            {/* 3 Illustrated Laser Target Buttons */}
            <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              {antOptions.map((opt) => {
                const isHintTarget = showHint && opt === currentAnt.opposite;
                const isHit = laserHitWord === opt;
                const vis = getWordVisual(opt);
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileHover={laserHitWord ? undefined : { y: -4, scale: 1.04 }}
                    whileTap={laserHitWord ? undefined : { y: 3, scale: 0.96 }}
                    animate={
                      shakingOpt === opt
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : isHit
                          ? { scale: [1, 1.08, 1] }
                          : { x: 0 }
                    }
                    transition={{ duration: 0.32 }}
                    onClick={() => handleFireLaser(opt)}
                    disabled={Boolean(laserHitWord)}
                    className={`min-h-[68px] sm:min-h-[82px] px-2 sm:px-3 py-2 rounded-2xl border-4 border-b-[6px] font-black text-base sm:text-2xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 shadow-lg transition-colors ${
                      isHit
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isHintTarget
                          ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                          : 'bg-[#FFFDF5] hover:bg-[#EDE9FE] text-[#1E293B] border-[#A78BFA]'
                    }`}
                  >
                    <span className="text-xl sm:text-2xl leading-none" aria-hidden="true">
                      {vis.emoji}
                    </span>
                    <span>{opt}</span>
                    {isHit && <Zap className="hidden sm:block w-5 h-5 text-white fill-white shrink-0" />}
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : currentBi ? (
          <section className="flex-1 min-h-0 bg-[#FFFDF5] border-4 border-[#C68B59] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col justify-between gap-2.5 sm:gap-3.5 overflow-y-auto overflow-x-hidden">
            <div className="flex-1 min-h-0 bg-gradient-to-b from-[#FEF3C7] to-[#FDE68A]/70 border-2 border-[#F59E0B] rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center gap-3 sm:gap-4 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div className="inline-flex items-center gap-1.5 bg-[#92400E] text-[#FEF9C3] rounded-xl px-3 py-1 text-xs font-black">
                  <Magnet className="w-3.5 h-3.5" />
                  <span>«بی» یعنی ندارد! معما رو بخوان و وصل کن</span>
                </div>
                {combo >= 2 && (
                  <motion.span
                    key={combo}
                    initial={{ scale: 0.7 }}
                    animate={{ scale: 1 }}
                    className="inline-flex items-center gap-1 text-xs font-black text-[#78350F] bg-[#FFD13B] border-2 border-[#B45309] px-2.5 py-0.5 rounded-full shadow-xs"
                  >
                    🔥 {toPersianNumber(combo)} پیاپی!
                  </motion.span>
                )}
              </div>

              <motion.div
                key={currentBi.id}
                initial={{ scale: 0.94, y: 8 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="bg-[#FFFDF5] border-3 border-[#C68B59] rounded-2xl px-4 sm:px-6 py-2.5 sm:py-3 max-w-xl w-full shadow-sm"
              >
                <p className="text-base sm:text-2xl font-extrabold text-[#1E293B] leading-relaxed">
                  <HighlightedText
                    text={currentBi.riddle}
                    highlightWords={[currentBi.root, 'ندارد']}
                  />
                </p>
              </motion.div>

              {/* Prominent Slinky + Animated Magnetic Coil Spring */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4">
                <div className="flex flex-col items-center gap-1 shrink-0">
                  <SlinkyCharacter mood={mood} size={104} stretchSpring={slinkySnapped} />
                  <span className="text-xs font-black text-[#92400E]">اسلینکی</span>
                </div>

                {slinkySnapped ? (
                  <motion.div
                    initial={{ scale: 0.65, rotate: -6 }}
                    animate={{ scale: [0.65, 1.12, 1], rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                    className="relative bg-[#7AC943] border-4 border-[#3F7D18] text-white rounded-2xl px-5 py-2.5 text-2xl sm:text-4xl font-black shadow-md flex items-center gap-2"
                  >
                    <SparklePop active={slinkySnapped} />
                    <CheckCircle2 className="w-7 h-7" />
                    <span>{currentBi.combined}</span>
                  </motion.div>
                ) : (
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <motion.div
                      animate={{ x: [0, -4, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                      className="min-h-[54px] px-4 rounded-2xl bg-[#E8453C] text-white border-b-4 border-[#991B1B] font-black text-2xl sm:text-3xl flex items-center gap-1.5 shadow-md"
                    >
                      <Magnet className="w-5 h-5" />
                      <span>بی</span>
                    </motion.div>

                    {/* Visual Slinky Coiled Spring SVG */}
                    <motion.svg
                      animate={{ scaleX: [0.92, 1.12, 0.92] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                      width="44"
                      height="24"
                      viewBox="0 0 44 24"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0 text-[#92400E]"
                    >
                      <path
                        d="M2 12 C6 2, 10 2, 12 12 C14 22, 18 22, 20 12 C22 2, 26 2, 28 12 C30 22, 34 22, 36 12 C38 6, 40 6, 42 12"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                    </motion.svg>

                    <motion.div
                      animate={{ scale: [1, 1.04, 1] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="min-h-[54px] min-w-[82px] px-4 rounded-2xl bg-white border-3 border-dashed border-[#C68B59] font-black text-2xl text-slate-400 flex items-center justify-center shadow-inner"
                    >
                      ؟
                    </motion.div>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              {biRootOptions.map((rootOpt) => {
                const isHintTarget = showHint && rootOpt === currentBi.root;
                const isRight = slinkySnapped && rootOpt === currentBi.root;
                return (
                  <motion.button
                    key={rootOpt}
                    type="button"
                    whileHover={slinkySnapped ? undefined : { y: -4, scale: 1.04 }}
                    whileTap={slinkySnapped ? undefined : { y: 3, scale: 0.96 }}
                    animate={
                      shakingOpt === rootOpt
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : isRight
                          ? { scale: [1, 1.07, 1] }
                          : { x: 0 }
                    }
                    transition={{ duration: 0.32 }}
                    onClick={() => handlePickBiRoot(rootOpt)}
                    disabled={slinkySnapped}
                    className={`min-h-[64px] sm:min-h-[76px] px-2 sm:px-4 py-2.5 rounded-2xl border-4 border-b-[6px] font-black text-lg sm:text-3xl flex items-center justify-center shadow-md transition-colors ${
                      isRight
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isHintTarget
                          ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                          : 'bg-[#FFFDF5] hover:bg-[#FEF3C7] text-[#1E293B] border-[#C68B59]'
                    }`}
                  >
                    <span>{rootOpt}</span>
                  </motion.button>
                );
              })}
            </div>
          </section>
        ) : null}
      </main>

      <StageCompleteModal
        open={stageDone}
        character="buzz"
        stationTitle="ایستگاه ۲: ماموریت باز و اسلینکی"
        stars={calculateStars(mistakes, totalSteps)}
        coinsEarned={coinsEarned + 25}
        unlockedPrizeLabel="موشک باز و اسلینکی فنری"
        unlockedPrizeEmoji="🚀"
        onReplay={resetStation}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
