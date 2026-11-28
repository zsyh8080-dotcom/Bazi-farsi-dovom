import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Zap,
  Magnet,
  CheckCircle2,
  ArrowLeftRight,
  ArrowLeft,
  Sparkles,
  Volume2,
  Lightbulb,
} from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { BuzzCharacter, CharacterMood, SlinkyCharacter } from '../characters/ToyCharacters';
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
  prioritizeUnseenItems,
  scheduleSpacedReviewItem,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type SubMode = 'antonyms' | 'bi-prefix';
type AntonymItem = (typeof curriculum.antonyms)[number];
type BiItem = (typeof curriculum.biPrefixes)[number];

const ANTONYM_COUNT = 5;
const BI_COUNT = 4;

interface WordVisual {
  emoji: string;
  caption: string;
  badgeBg: string;
  border: string;
  text: string;
}

const WORD_VISUALS: Record<string, WordVisual> = {
  کثیف: { emoji: '🦠', caption: 'پر از میکروب', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  تمیز: { emoji: '✨', caption: 'پاکیزه و براق', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  بیمار: { emoji: '🤒', caption: 'نیاز به استراحت', badgeBg: 'bg-rose-100', border: 'border-rose-500', text: 'text-rose-950' },
  سالم: { emoji: '💪', caption: 'قوی و تندرست', badgeBg: 'bg-lime-100', border: 'border-lime-500', text: 'text-lime-950' },
  گرسنه: { emoji: '🍽️', caption: 'بشقاب خالی', badgeBg: 'bg-orange-100', border: 'border-orange-500', text: 'text-orange-950' },
  سیر: { emoji: '🍯', caption: 'غذا خورده', badgeBg: 'bg-yellow-100', border: 'border-yellow-500', text: 'text-yellow-950' },
  ناراحت: { emoji: '😢', caption: 'غمگین', badgeBg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-950' },
  'خوش‌حال': { emoji: '😄', caption: 'خندان و شاد', badgeBg: 'bg-yellow-100', border: 'border-amber-500', text: 'text-amber-950' },
  زشت: { emoji: '🥀', caption: 'نامرتّب', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  زیبا: { emoji: '🌸', caption: 'قشنگ و خوشگل', badgeBg: 'bg-pink-100', border: 'border-pink-500', text: 'text-pink-950' },
  کم: { emoji: '💧', caption: 'یک قطره', badgeBg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-950' },
  زیاد: { emoji: '🌊', caption: 'خیلی بسیار', badgeBg: 'bg-cyan-100', border: 'border-cyan-500', text: 'text-cyan-950' },
  'اوّل': { emoji: '🏁', caption: 'نقطه‌ی شروع', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  آخر: { emoji: '🏆', caption: 'پایان مسیر', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  سکوت: { emoji: '🤫', caption: 'آرام و بی‌صدا', badgeBg: 'bg-teal-100', border: 'border-teal-500', text: 'text-teal-950' },
  شلوغی: { emoji: '📢', caption: 'پر از سروصدا', badgeBg: 'bg-red-100', border: 'border-red-500', text: 'text-red-950' },
  خواب: { emoji: '😴', caption: 'چشم بسته', badgeBg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-950' },
  بیدار: { emoji: '🌞', caption: 'سرحال و هوشیار', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  آهسته: { emoji: '🐢', caption: 'یواش و آرام', badgeBg: 'bg-lime-100', border: 'border-lime-500', text: 'text-lime-950' },
  تند: { emoji: '⚡', caption: 'خیلی سریع', badgeBg: 'bg-yellow-100', border: 'border-orange-500', text: 'text-orange-950' },
  صبح: { emoji: '🌅', caption: 'طلوع خورشید', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  شب: { emoji: '🌙', caption: 'ماه و ستاره', badgeBg: 'bg-indigo-100', border: 'border-indigo-500', text: 'text-indigo-950' },
  بالا: { emoji: '⬆️', caption: 'سمت آسمان', badgeBg: 'bg-sky-100', border: 'border-sky-500', text: 'text-sky-950' },
  پایین: { emoji: '⬇️', caption: 'سمت زمین', badgeBg: 'bg-purple-100', border: 'border-purple-500', text: 'text-purple-950' },
  باادب: { emoji: '🌟', caption: 'ادب دارد', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  'بی‌ادب': { emoji: '🙈', caption: 'ادب ندارد', badgeBg: 'bg-rose-100', border: 'border-rose-500', text: 'text-rose-950' },
  باحوصله: { emoji: '😊', caption: 'صبور و آرام', badgeBg: 'bg-teal-100', border: 'border-teal-500', text: 'text-teal-950' },
  'بی‌حوصله': { emoji: '😮‍💨', caption: 'حوصله ندارد', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  باهنر: { emoji: '🎨', caption: 'هنرمند', badgeBg: 'bg-fuchsia-100', border: 'border-fuchsia-500', text: 'text-fuchsia-950' },
  'بی‌هنر': { emoji: '⬜', caption: 'هنر ندارد', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  باسواد: { emoji: '📚', caption: 'خواندن می‌داند', badgeBg: 'bg-blue-100', border: 'border-blue-500', text: 'text-blue-950' },
  'بی‌سواد': { emoji: '❓', caption: 'سواد ندارد', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  باسلیقه: { emoji: '🎀', caption: 'سلیقه دارد', badgeBg: 'bg-pink-100', border: 'border-pink-500', text: 'text-pink-950' },
  'بی‌سلیقه': { emoji: '🧺', caption: 'سلیقه ندارد', badgeBg: 'bg-stone-200', border: 'border-stone-500', text: 'text-stone-900' },
  پرسش: { emoji: '❓', caption: 'سؤال کردن', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  پاسخ: { emoji: '💡', caption: 'جواب دادن', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  خطرناک: { emoji: '⚠️', caption: 'خطر دارد', badgeBg: 'bg-red-100', border: 'border-red-500', text: 'text-red-950' },
  'بی‌خطر': { emoji: '🛡️', caption: 'امن و بدون خطر', badgeBg: 'bg-emerald-100', border: 'border-emerald-500', text: 'text-emerald-950' },
  'پُر': { emoji: '🧺', caption: 'لبالب از هویج', badgeBg: 'bg-amber-100', border: 'border-amber-500', text: 'text-amber-950' },
  خالی: { emoji: '🕳️', caption: 'هیچی توش نیست', badgeBg: 'bg-slate-200', border: 'border-slate-500', text: 'text-slate-900' },
  خسته: { emoji: '😫', caption: 'بی‌انرژی', badgeBg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-800' },
  بسیار: { emoji: '✨', caption: 'خیلی زیاد', badgeBg: 'bg-yellow-100', border: 'border-yellow-400', text: 'text-amber-900' },
  آرام: { emoji: '🌿', caption: 'یواش', badgeBg: 'bg-green-100', border: 'border-green-400', text: 'text-green-900' },
  'بی‌کار': { emoji: '🛋️', caption: 'کار ندارد', badgeBg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-800' },
  آغاز: { emoji: '🚦', caption: 'شروع', badgeBg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-900' },
  آرامش: { emoji: '🕊️', caption: 'سکوت', badgeBg: 'bg-teal-100', border: 'border-teal-400', text: 'text-teal-900' },
  آسمان: { emoji: '☁️', caption: 'بالای سر', badgeBg: 'bg-sky-100', border: 'border-sky-400', text: 'text-sky-900' },
  باد: { emoji: '💨', caption: 'نسیم', badgeBg: 'bg-cyan-100', border: 'border-cyan-400', text: 'text-cyan-900' },
  'بی‌هدف': { emoji: '🧭', caption: 'هدف ندارد', badgeBg: 'bg-slate-100', border: 'border-slate-400', text: 'text-slate-800' },
  سؤال: { emoji: '❔', caption: 'پرسش', badgeBg: 'bg-amber-100', border: 'border-amber-400', text: 'text-amber-900' },
};

function getWordVisual(word: string): WordVisual {
  return (
    WORD_VISUALS[word] ?? {
      emoji: '⭐',
      caption: '',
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
    return pending === 'bi-prefix' ? 'bi-prefix' : 'antonyms';
  });

  const [antQueue, setAntQueue] = useState<AntonymItem[]>(() =>
    prioritizeUnseenItems(
      curriculum.antonyms,
      initialSeenRef.current,
      ANTONYM_COUNT,
      sessionSeed,
    ),
  );
  const [biQueue, setBiQueue] = useState<BiItem[]>(() =>
    prioritizeUnseenItems(
      curriculum.biPrefixes,
      initialSeenRef.current,
      BI_COUNT,
      sessionSeed + 107,
    ),
  );

  const [stepIndex, setStepIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHintClicks, setManualHintClicks] = useState(0);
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

  const currentAnt = antQueue[stepIndex];
  const currentBi = biQueue[stepIndex];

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

  const hintLevel = getProgressiveHintLevel(wrongOnCurrent, manualHintClicks);
  const eliminatedAnt = hintLevel >= 2 && currentAnt ? currentAnt.distractors[0] ?? null : null;
  const eliminatedBi = hintLevel >= 2 && currentBi ? currentBi.rootDistractors[0] ?? null : null;
  const showFlashlight = hintLevel >= 3;

  // In «بی» Magnet: Round 1 (steps 0..1) highlights root; Round 2 (steps 2+) hides highlight so child finds root independently!
  const isBiIndependentRound = stepIndex >= 2;

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['buzz', 'slinky']);
  }, []);

  useEffect(() => {
    setLastActivity({
      screen: 'station2',
      subTab: subMode,
      label:
        subMode === 'antonyms'
          ? 'ایستگاه ۲: لیزر متضادهای باز'
          : 'ایستگاه ۲: آهنربای «بی» اسلینکی',
    });
    const key = subMode === 'antonyms' ? 'station2_antonyms' : 'station2_bi';
    const line = soundEngine.playWoodySectionGuide(key);
    setGuideMessage(line);
  }, [subMode, setLastActivity]);

  const handleRequestHint = () => {
    const nextClicks = manualHintClicks + 1;
    setManualHintClicks(nextClicks);
    setMood('hint');
    const nextLevel = getProgressiveHintLevel(wrongOnCurrent, nextClicks);

    if (subMode === 'antonyms' && currentAnt) {
      if (nextLevel === 1) {
        const src = getWordVisual(currentAnt.word);
        setGuideMessage(
          `💡 به تصویر «${currentAnt.word}» (${src.caption || currentAnt.word}) نگاه کن؛ دقیقاً حالت برعکسش کدومه؟`,
        );
        soundEngine.playCharacterMotif('buzz', 'hint');
      } else if (nextLevel === 2) {
        setGuideMessage('💡 یکی از گزینه‌های نادرست خط خورد! بین دو گزینه‌ی دیگه انتخاب کن.');
        soundEngine.playCharacterMotif('buzz', 'hint');
      } else {
        setGuideMessage(soundEngine.triggerCharacterReaction('buzz', 'hint'));
      }
    } else if (subMode === 'bi-prefix' && currentBi) {
      if (nextLevel === 1) {
        setGuideMessage(`💡 با دقّت بخون: «${currentBi.riddle}» — چه چیزی را ندارد؟`);
        soundEngine.playCharacterMotif('slinky', 'hint');
      } else if (nextLevel === 2) {
        setGuideMessage('💡 یکی از گزینه‌های نادرست خط خورد! کلمه‌ی اصلی داخل معما کدومه؟');
        soundEngine.playCharacterMotif('slinky', 'hint');
      } else {
        setGuideMessage(soundEngine.triggerCharacterReaction('slinky', 'hint'));
      }
    }
  };

  const handleFireLaser = (word: string) => {
    if (laserHitWord || !currentAnt || word === eliminatedAnt) return;

    if (word === currentAnt.opposite) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHintClicks > 0);
      recordSkillResult('antonyms', true, outcome);
      markItemsSeen([currentAnt.id]);
      if (outcome !== 'firstTry') {
        setAntQueue((prev) => scheduleSpacedReviewItem(prev, stepIndex, currentAnt, 2));
      }

      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, Math.min(5, 2 + nextCombo));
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
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      recordSkillResult('antonyms', false, 'needsReview');
      setShakingOpt(word);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const nextLevel = getProgressiveHintLevel(nextWrong, manualHintClicks);
      if (nextLevel === 2) {
        setGuideMessage('💡 یکی از گزینه‌های نادرست حذف شد! بین دو گزینه‌ی دیگه انتخاب کن.');
      } else if (nextLevel >= 3) {
        setGuideMessage(soundEngine.triggerCharacterReaction('buzz', 'hint'));
      } else {
        setGuideMessage(
          soundEngine.triggerCharacterReaction(
            'buzz',
            'wrong',
            `دوباره به برعکس و مخالفِ «${currentAnt.word}» فکر کن ${formatChildName(childName, 'فضانورد')}!`,
          ),
        );
      }
      schedule(() => setShakingOpt(null), 420);
    }
  };

  const handleAdvanceAntonym = () => {
    soundEngine.playWoodClick();
    setLaserHitWord(null);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setMood('idle');
    if (stepIndex + 1 < antQueue.length) {
      setStepIndex((i) => i + 1);
      setGuideMessage('هدف بعدی آماده است! مخالفش رو پیدا کن و با لیزر بزن!');
    } else {
      completeSubSection('station2:antonyms');
      setSubMode('bi-prefix');
      setStepIndex(0);
      setSlinkySnapped(false);
    }
  };

  const handlePickBiRoot = (rootChoice: string) => {
    if (!currentBi || slinkySnapped || rootChoice === eliminatedBi) return;

    if (rootChoice === currentBi.root) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHintClicks > 0);
      recordSkillResult('biPrefix', true, outcome);
      markItemsSeen([currentBi.id]);
      if (outcome !== 'firstTry') {
        setBiQueue((prev) => scheduleSpacedReviewItem(prev, stepIndex, currentBi, 2));
      }

      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, Math.min(5, 2 + nextCombo));
      setSlinkySnapped(true);
      setMood('happy');
      soundEngine.playSlinkyBoing();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'slinky',
        'correct',
        `بویینگ! «بی» + «${currentBi.root}» = «${currentBi.combined}»! حالا بلند بخونش!`,
      );
      setGuideMessage(reaction);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      recordSkillResult('biPrefix', false, 'needsReview');
      setShakingOpt(rootChoice);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const nextLevel = getProgressiveHintLevel(nextWrong, manualHintClicks);
      if (nextLevel === 2) {
        setGuideMessage('💡 یکی از گزینه‌های نادرست حذف شد! کلمه‌ی درست توی معما کدومه؟');
      } else if (nextLevel >= 3) {
        setGuideMessage(soundEngine.triggerCharacterReaction('slinky', 'hint'));
      } else {
        setGuideMessage(
          soundEngine.triggerCharacterReaction(
            'slinky',
            'wrong',
            `معما می‌گه: «${currentBi.riddle}» پس کدام کلمه درسته؟`,
          ),
        );
      }
      schedule(() => setShakingOpt(null), 420);
    }
  };

  const handleAdvanceBi = () => {
    soundEngine.playWoodClick();
    setSlinkySnapped(false);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setMood('idle');
    if (stepIndex + 1 < biQueue.length) {
      setStepIndex((i) => i + 1);
      setGuideMessage(
        stepIndex + 1 >= 2
          ? 'دور مستقل! این بار بدون رنگی شدن کلمه، خودت ریشه رو توی معما پیدا کن!'
          : 'معمای بعدی رسید! کلمه‌ی درست رو به فنر «بی» بچسبون!',
      );
    } else {
      completeSubSection('station2:bi');
      const totalSteps = antQueue.length + biQueue.length;
      const stars = calculateStars(mistakes, totalSteps);
      completeStation('station2', stars, 25);
      emitStarFly(null, stars);
      soundEngine.playStageFanfare();
      soundEngine.triggerCharacterReaction('buzz', 'victory');
      setStageDone(true);
    }
  };

  const resetStation = () => {
    clearTimers();
    const freshSeed = createRandomSeed();
    initialSeenRef.current = useGameStore.getState().seenItemIds;
    setSessionSeed(freshSeed);
    setAntQueue(
      prioritizeUnseenItems(curriculum.antonyms, initialSeenRef.current, ANTONYM_COUNT, freshSeed),
    );
    setBiQueue(
      prioritizeUnseenItems(
        curriculum.biPrefixes,
        initialSeenRef.current,
        BI_COUNT,
        freshSeed + 107,
      ),
    );
    setSubMode('antonyms');
    setStepIndex(0);
    setMistakes(0);
    setWrongOnCurrent(0);
    setManualHintClicks(0);
    setCombo(0);
    setCoinsEarned(0);
    setLaserHitWord(null);
    setSlinkySnapped(false);
    setStageDone(false);
    setMood('idle');
    setGuideMessage(soundEngine.playWoodySectionGuide('station2_antonyms'));
  };

  const totalSteps = antQueue.length + biQueue.length;
  const completedCount = subMode === 'antonyms' ? stepIndex : antQueue.length + stepIndex;
  const srcVisual = currentAnt ? getWordVisual(currentAnt.word) : null;
  const oppVisual = currentAnt ? getWordVisual(currentAnt.opposite) : null;

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="ایستگاه ۲: ماموریت باز و اسلینکی" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <StationHeaderBar
          character={subMode === 'antonyms' ? 'buzz' : 'slinky'}
          mood={mood}
          message={guideMessage}
          currentStep={completedCount}
          totalSteps={totalSteps}
          hintActive={hintLevel > 0}
          onRequestHint={handleRequestHint}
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
                setManualHintClicks(0);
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
                setManualHintClicks(0);
                setLaserHitWord(null);
                setSlinkySnapped(false);
              },
            },
          ]}
        />

        {subMode === 'antonyms' && currentAnt && srcVisual && oppVisual ? (
          <section
            className={`flex-1 min-h-0 overflow-hidden starry-space-bg border-4 border-[#6D28D9] rounded-[22px] sm:rounded-[26px] p-2.5 sm:p-3.5 shadow-xl flex flex-col justify-between gap-2 relative ${
              combo >= 2 ? 'combo-aura' : ''
            }`}
          >
            <div className="relative z-10 flex-1 min-h-0 bg-[#312E81]/60 border-2 border-[#818CF8]/40 rounded-2xl p-2.5 sm:p-3.5 flex flex-col justify-between gap-2 overflow-hidden">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="inline-flex items-center gap-1.5 bg-[#1E1B4B]/85 border border-[#A5F3FC]/40 rounded-xl px-2.5 py-1">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#FFD13B]" />
                  <span className="text-[11px] sm:text-xs font-black text-[#E0F2FE]">
                    ماموریت برعکس! مخالفِ این کلمه کدومه؟
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {combo >= 2 && (
                    <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-[#1E1B4B] bg-[#FFD13B] border border-[#F59E0B] px-2 py-0.5 rounded-xl shadow-sm whitespace-nowrap shrink-0">
                      🔥 {toPersianNumber(combo)} پیاپی!
                    </span>
                  )}
                  <span className="hidden sm:inline-flex items-center gap-1 text-xs font-black text-[#BEF264] bg-[#3F7D18]/40 border border-[#7AC943]/40 px-2.5 py-0.5 rounded-xl whitespace-nowrap">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>برعکس = متضاد</span>
                  </span>
                </div>
              </div>

              {/* Center Visual Contrast Cards */}
              <div className="flex-1 min-h-0 flex flex-col sm:flex-row items-center justify-around gap-2 sm:gap-4 my-auto py-1">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="flex flex-col items-center gap-0.5 shrink-0">
                    <BuzzCharacter mood={mood} size={74} laserActive={Boolean(laserHitWord)} />
                    <span className="text-[11px] font-black text-[#BEF264]">باز لایت‌یر</span>
                  </div>

                  <motion.div
                    key={`${currentAnt.id}-${stepIndex}`}
                    initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.92, y: 6 }}
                    animate={{ scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    className={`${srcVisual.badgeBg} border-4 ${srcVisual.border} rounded-2xl px-3.5 sm:px-5 py-2 sm:py-3 shadow-xl flex flex-col items-center min-w-[116px] sm:min-w-[152px]`}
                  >
                    <span className="text-2xl sm:text-4xl leading-none mb-1" aria-hidden="true">
                      {srcVisual.emoji}
                    </span>
                    <span className={`text-lg sm:text-3xl font-black ${srcVisual.text}`}>
                      {currentAnt.word}
                    </span>
                    {srcVisual.caption && (
                      <span className="mt-0.5 text-[10px] sm:text-xs font-extrabold text-slate-700 bg-white/75 rounded-lg px-2 py-0.5">
                        {srcVisual.caption}
                      </span>
                    )}
                  </motion.div>
                </div>

                {/* Opposite Neon Laser Beam + Travelling Energy Pulse */}
                <div className="flex sm:flex-1 flex-col items-center justify-center gap-1 w-full sm:w-auto px-2">
                  <div
                    className={`inline-flex items-center gap-1 border-2 rounded-xl px-3 py-0.5 shadow-md shrink-0 whitespace-nowrap transition-colors ${
                      laserHitWord
                        ? 'bg-[#7AC943] text-white border-[#FEF08A]'
                        : 'bg-[#E8453C] text-white border-[#FFD13B]'
                    }`}
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] sm:text-sm font-black">مخالف ≠</span>
                  </div>

                  <div className="w-48 sm:w-full h-4 flex items-center justify-center relative overflow-hidden">
                    {laserHitWord ? (
                      <>
                        <motion.div
                          key="laser-beam"
                          initial={{ scaleX: 0, opacity: 0.5 }}
                          animate={{ scaleX: 1, opacity: 1 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="w-full h-3 origin-center sm:origin-right rounded-full bg-gradient-to-l from-[#7AC943] via-[#BEF264] to-[#FEF08A] shadow-[0_0_24px_#7AC943]"
                        />
                        {!shouldReduceMotion && (
                          <motion.span
                            initial={{ x: '48%', scale: 0.8, opacity: 1 }}
                            animate={{ x: '-52%', scale: 1.5, opacity: 0 }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                            className="absolute w-7 h-3 rounded-full bg-white shadow-[0_0_18px_#BEF264]"
                            aria-hidden="true"
                          />
                        )}
                      </>
                    ) : (
                      <div className="w-full border-t-2 border-dashed border-[#A5F3FC]/45" />
                    )}
                  </div>
                </div>

                {/* Target Opposite Visual Card with Impact Recoil */}
                <motion.div
                  key={laserHitWord ? `hit-${currentAnt.id}` : `wait-${currentAnt.id}`}
                  initial={
                    laserHitWord && !shouldReduceMotion
                      ? { scale: 0.72, x: -16, opacity: 0.6 }
                      : { scale: 1, opacity: 1 }
                  }
                  animate={
                    laserHitWord && !shouldReduceMotion
                      ? { scale: [1.14, 0.96, 1], x: [0, -6, 0], opacity: 1 }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={
                    laserHitWord && !shouldReduceMotion
                      ? { duration: 0.36, ease: 'easeOut' }
                      : { type: 'spring', stiffness: 320, damping: 16 }
                  }
                  className={`relative rounded-2xl border-4 px-4 py-2 sm:py-3 min-w-[126px] sm:min-w-[158px] flex flex-col items-center justify-center shadow-xl transition-colors ${
                    laserHitWord
                      ? `${oppVisual.badgeBg} ${oppVisual.border} ring-4 ring-[#BEF264]/70`
                      : 'bg-[#1E1B4B]/85 border-dashed border-[#7AC943]'
                  }`}
                >
                  <SparklePop active={Boolean(laserHitWord)} />
                  <span className="text-2xl sm:text-4xl leading-none mb-1" aria-hidden="true">
                    {laserHitWord ? oppVisual.emoji : '🎯'}
                  </span>
                  <span
                    className={`text-lg sm:text-3xl font-black whitespace-nowrap ${
                      laserHitWord ? oppVisual.text : 'text-[#BEF264]'
                    }`}
                  >
                    {laserHitWord ? laserHitWord : '؟'}
                  </span>
                  {laserHitWord && oppVisual.caption && (
                    <span className="mt-0.5 text-[10px] sm:text-xs font-extrabold text-slate-700 bg-white/80 rounded-lg px-2 py-0.5">
                      {oppVisual.caption}
                    </span>
                  )}
                </motion.div>
              </div>

              {/* Readable Context Sentence + Explicit Next Button */}
              {laserHitWord && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#FFFDF5] border-3 border-[#7AC943] rounded-2xl px-3 py-2 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md shrink-0"
                >
                  <p className="reading-text text-xs sm:text-base text-[#1E293B] text-center sm:text-right leading-snug">
                    ✨{' '}
                    <HighlightedText
                      text={currentAnt.context}
                      highlightWords={[currentAnt.word, currentAnt.opposite]}
                    />
                  </p>
                  <button
                    type="button"
                    onClick={handleAdvanceAntonym}
                    className="toy-btn btn-sheen min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <span>هدف بعدی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </div>

            {/* 3 Illustrated Laser Target Buttons */}
            <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              {antOptions.map((opt) => {
                const isHintTarget = showFlashlight && opt === currentAnt.opposite;
                const isEliminated = eliminatedAnt === opt && !laserHitWord;
                const isHit = laserHitWord === opt;
                const vis = getWordVisual(opt);
                return (
                  <motion.button
                    key={opt}
                    type="button"
                    whileHover={laserHitWord || isEliminated ? undefined : { y: -3, scale: 1.03 }}
                    whileTap={laserHitWord || isEliminated ? undefined : { y: 2, scale: 0.96 }}
                    animate={
                      shakingOpt === opt && !shouldReduceMotion
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.28 }}
                    onClick={() => handleFireLaser(opt)}
                    disabled={Boolean(laserHitWord) || isEliminated}
                    className={`min-h-[72px] sm:min-h-[84px] px-2 sm:px-3 py-2 rounded-2xl border-4 border-b-[6px] font-black text-base sm:text-2xl flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 shadow-lg transition-colors ${
                      isHit
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isEliminated
                          ? 'bg-slate-200/75 text-slate-500 border-slate-400 line-through opacity-50 cursor-not-allowed'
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
          <section
            className={`flex-1 min-h-0 overflow-hidden bg-[#FFFDF5] border-4 border-[#C68B59] rounded-[22px] sm:rounded-[26px] p-2.5 sm:p-3.5 shadow-xl flex flex-col justify-between gap-2 ${
              combo >= 2 ? 'combo-aura' : ''
            }`}
          >
            <div className="flex-1 min-h-0 bg-gradient-to-b from-[#FEF3C7] to-[#FDE68A]/70 border-2 border-[#F59E0B] rounded-2xl p-2.5 sm:p-4 flex flex-col items-center justify-center gap-2 sm:gap-3 text-center overflow-hidden">
              <div className="flex flex-wrap items-center justify-center gap-1.5 shrink-0">
                <div className="inline-flex items-center gap-1.5 bg-[#92400E] text-[#FEF9C3] rounded-xl px-2.5 py-1 text-[11px] sm:text-xs font-black">
                  <Magnet className="w-3.5 h-3.5" />
                  <span>
                    {isBiIndependentRound
                      ? 'دور ۲ (مستقل): خودت ریشه‌ی کلمه را از معما پیدا کن!'
                      : 'دور ۱ (آموزشی): «بی» یعنی ندارد! معما رو بخوان و وصل کن'}
                  </span>
                </div>
                {combo >= 2 && (
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-black text-[#78350F] bg-[#FFD13B] border-2 border-[#B45309] px-2 py-0.5 rounded-xl shadow-xs">
                    🔥 {toPersianNumber(combo)} پیاپی!
                  </span>
                )}
              </div>

              <div className="bg-[#FFFDF5] border-3 border-[#C68B59] rounded-2xl px-3.5 sm:px-5 py-2 sm:py-2.5 max-w-xl w-full shadow-sm shrink-0">
                <p className="reading-text text-sm sm:text-2xl text-[#1E293B] leading-snug">
                  {isBiIndependentRound && !slinkySnapped && hintLevel < 3 ? (
                    currentBi.riddle
                  ) : (
                    <HighlightedText
                      text={currentBi.riddle}
                      highlightWords={[currentBi.root, 'ندارد']}
                    />
                  )}
                </p>
              </div>

              {hintLevel >= 1 && !slinkySnapped && (
                <div className="inline-flex items-center gap-1.5 bg-[#FFFDF5] border-2 border-[#F59E0B] rounded-xl px-2.5 py-1 text-[11px] sm:text-xs font-extrabold text-[#78350F] shrink-0">
                  <Lightbulb className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                  <span>توی معما ببین چه چیزی را «ندارد» — همان را به «بی» بچسبان!</span>
                </div>
              )}

              {/* Slinky + Animated Metallic Spring Magnet Assembly */}
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 my-auto">
                <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <SlinkyCharacter mood={mood} size={74} stretchSpring={slinkySnapped} />
                  <span className="text-[11px] font-black text-[#92400E]">اسلینکی</span>
                </div>

                {slinkySnapped ? (
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.68, scaleX: 1.35 }}
                    animate={{ scale: 1, scaleX: 1 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 14 }}
                    className="relative bg-[#7AC943] border-4 border-[#3F7D18] text-white rounded-2xl px-5 py-2.5 text-2xl sm:text-4xl font-black shadow-lg flex items-center gap-2"
                  >
                    {/* Magnetic Shockwave Ring */}
                    {!shouldReduceMotion && (
                      <motion.span
                        initial={{ scale: 0.85, opacity: 0.9 }}
                        animate={{ scale: 1.55, opacity: 0 }}
                        transition={{ duration: 0.55, ease: 'easeOut' }}
                        className="pointer-events-none absolute inset-0 rounded-2xl border-4 border-[#FFD13B]"
                        aria-hidden="true"
                      />
                    )}
                    <SparklePop active={slinkySnapped} />
                    <CheckCircle2 className="w-6 h-6 sm:w-7 sm:h-7" />
                    <span>{currentBi.combined}</span>
                  </motion.div>
                ) : (
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="min-h-[48px] sm:min-h-[54px] px-3.5 sm:px-4 rounded-2xl bg-[#E8453C] text-white border-b-4 border-[#991B1B] font-black text-xl sm:text-3xl flex items-center gap-1.5 shadow-md">
                      <Magnet className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span>بی</span>
                    </div>

                    <motion.svg
                      width="48"
                      height="24"
                      viewBox="0 0 44 24"
                      fill="none"
                      aria-hidden="true"
                      animate={shouldReduceMotion ? undefined : { scaleX: [0.92, 1.12, 0.92] }}
                      transition={
                        shouldReduceMotion
                          ? undefined
                          : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                      }
                      className="shrink-0 text-[#92400E]"
                    >
                      <path
                        d="M2 12 C6 2, 10 2, 12 12 C14 22, 18 22, 20 12 C22 2, 26 2, 28 12 C30 22, 34 22, 36 12 C38 6, 40 6, 42 12"
                        stroke="currentColor"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                    </motion.svg>

                    <div className="min-h-[48px] sm:min-h-[54px] min-w-[76px] px-3.5 rounded-2xl bg-white border-3 border-dashed border-[#C68B59] font-black text-2xl text-slate-400 flex items-center justify-center shadow-inner">
                      ؟
                    </div>
                  </div>
                )}
              </div>

              {/* Read-Aloud & Next Bar after Slinky Snap */}
              {slinkySnapped && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#FFFDF5] border-3 border-[#7AC943] rounded-2xl px-3 py-2 w-full max-w-xl flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md shrink-0"
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        soundEngine.speakPersian(
                          `${currentBi.combined}. یعنی ${currentBi.meaning}`,
                          { character: 'slinky' },
                        )
                      }
                      className="toy-btn min-h-[38px] px-3 rounded-xl bg-[#4AA9E6] text-[#0F172A] border-b-3 border-[#1D6DA4] font-black text-xs flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>بشنو</span>
                    </button>
                    <span className="text-xs sm:text-base font-black text-[#1E293B]">
                      حالا بلند بخون: «{currentBi.combined}»!
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAdvanceBi}
                    className="toy-btn btn-sheen min-h-[40px] sm:min-h-[44px] px-4 rounded-xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <span>بعدی</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              {biRootOptions.map((rootOpt) => {
                const isHintTarget = showFlashlight && rootOpt === currentBi.root;
                const isEliminated = eliminatedBi === rootOpt && !slinkySnapped;
                const isRight = slinkySnapped && rootOpt === currentBi.root;
                return (
                  <motion.button
                    key={rootOpt}
                    type="button"
                    whileHover={slinkySnapped || isEliminated ? undefined : { y: -3, scale: 1.03 }}
                    whileTap={slinkySnapped || isEliminated ? undefined : { y: 2, scale: 0.96 }}
                    animate={
                      shakingOpt === rootOpt && !shouldReduceMotion
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.28 }}
                    onClick={() => handlePickBiRoot(rootOpt)}
                    disabled={slinkySnapped || isEliminated}
                    className={`min-h-[58px] sm:min-h-[70px] px-2 sm:px-4 py-2 rounded-2xl border-4 border-b-[6px] font-black text-lg sm:text-3xl flex items-center justify-center shadow-md transition-colors ${
                      isRight
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isEliminated
                          ? 'bg-slate-100 text-slate-400 border-slate-300 line-through opacity-55 cursor-not-allowed'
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
        unlockedPrizeLabel="موشک باز لایت‌یر"
        unlockedPrizeEmoji="🚀"
        onReplay={resetStation}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
