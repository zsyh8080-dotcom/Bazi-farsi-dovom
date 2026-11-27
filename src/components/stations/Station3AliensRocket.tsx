import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Rocket, Sparkles, CheckCircle2, Volume2 } from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { AlienCharacter, BuzzCharacter, CharacterMood } from '../characters/ToyCharacters';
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
  formatSpellingOptionLetter,
  formatSpellingWordParts,
  prioritizeUnseenItems,
  shouldShowFlashlightHint,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type SubMode = 'spelling' | 'tanvin';

const SPELLING_COUNT = 5;
const TANVIN_COUNT = 4;

export function Station3AliensRocket() {
  const {
    addCoins,
    completeStation,
    recordMissedWord,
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
  const [subMode, setSubMode] = useState<SubMode>('spelling');
  const [stepIndex, setStepIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHint, setManualHint] = useState(false);
  const [combo, setCombo] = useState(0);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [clawGrabbing, setClawGrabbing] = useState(false);
  const [germWashed, setGermWashed] = useState(false);
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [shakingOpt, setShakingOpt] = useState<string | null>(null);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [guideMessage, setGuideMessage] = useState(
    'با چنگک آدم‌فضایی‌ها حرف هم‌صدای درست رو شکار کن!',
  );
  const [stageDone, setStageDone] = useState(false);

  const spellingItems = useMemo(
    () =>
      prioritizeUnseenItems(
        curriculum.spellingRepairs,
        initialSeenRef.current,
        SPELLING_COUNT,
        sessionSeed,
      ),
    [sessionSeed],
  );
  const tanvinItems = useMemo(
    () =>
      prioritizeUnseenItems(
        curriculum.tanvinWords,
        initialSeenRef.current,
        TANVIN_COUNT,
        sessionSeed + 131,
      ),
    [sessionSeed],
  );

  const currentSpell = spellingItems[stepIndex];
  const currentTanvin = tanvinItems[stepIndex];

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

  const showHint = manualHint || shouldShowFlashlightHint(wrongOnCurrent);

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['alien', 'buzz']);
  }, []);

  useEffect(() => {
    const key = subMode === 'spelling' ? 'station3_spelling' : 'station3_tanvin';
    const line = soundEngine.playWoodySectionGuide(key);
    setGuideMessage(line);
  }, [subMode]);

  const handleGrabLetter = (letter: string) => {
    if (clawGrabbing || !currentSpell) return;

    if (letter === currentSpell.correctLetter) {
      recordSkillResult('spelling', true);
      markItemsSeen([currentSpell.id]);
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
      setClawGrabbing(true);
      setGermWashed(true);
      setMood('happy');
      soundEngine.playBubblePop();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'alien',
        'correct',
        `اووووو... آفرین ${formatChildName(childName)}! «${currentSpell.correctWord}» با «${formattedCorrect}» نوشته می‌شه!`,
      );
      setGuideMessage(reaction);

      schedule(() => {
        setClawGrabbing(false);
        setGermWashed(false);
        setWrongOnCurrent(0);
        setManualHint(false);
        setMood('idle');
        if (stepIndex + 1 < spellingItems.length) {
          setStepIndex((i) => i + 1);
          setGuideMessage('برچسب بعدی اومد! حرفِ هم‌صدای درست رو شکار کن.');
        } else {
          setSubMode('tanvin');
          setStepIndex(0);
        }
      }, 1500);
    } else {
      recordSkillResult('spelling', false);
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
      const reaction = shouldShowFlashlightHint(nextWrong)
        ? soundEngine.triggerCharacterReaction('alien', 'hint')
        : soundEngine.triggerCharacterReaction('alien', 'wrong');
      setGuideMessage(reaction);
      schedule(() => setShakingOpt(null), 460);
    }
  };

  const isRocketLaunching = Boolean(currentTanvin && launchingId === currentTanvin.id);

  const handleChooseBattery = (choice: string) => {
    if (launchingId || !currentTanvin) return;

    if (choice === currentTanvin.correct) {
      recordSkillResult('tanvin', true);
      markItemsSeen([currentTanvin.id]);
      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      setLaunchingId(currentTanvin.id);
      setMood('happy');
      soundEngine.playRocketLaunch();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'buzz',
        'correct',
        `پرتاب موفّق ${formatChildName(childName)}! «${currentTanvin.correct}» در پایانش تنوین «اً» دارد!`,
      );
      setGuideMessage(reaction);

      schedule(() => {
        setLaunchingId(null);
        setWrongOnCurrent(0);
        setManualHint(false);
        setMood('idle');
        if (stepIndex + 1 < tanvinItems.length) {
          setStepIndex((i) => i + 1);
          setGuideMessage('موشک بعدی آماده است! باتری با املای درست رو انتخاب کن!');
        } else {
          const totalSteps = spellingItems.length + tanvinItems.length;
          const stars = calculateStars(mistakes, totalSteps);
          completeStation('station3', stars, 25);
          soundEngine.playStageFanfare();
          soundEngine.triggerCharacterReaction('alien', 'victory');
          setStageDone(true);
        }
      }, 1450);
    } else {
      recordSkillResult('tanvin', false);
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
      const reaction = shouldShowFlashlightHint(nextWrong)
        ? soundEngine.triggerCharacterReaction('buzz', 'hint')
        : soundEngine.triggerCharacterReaction(
            'buzz',
            'wrong',
            'یادت باشه قهرمان! این کلمه‌ها در پایان به جای «ن»، تنوین «اً» دارند!',
          );
      setGuideMessage(reaction);
      schedule(() => setShakingOpt(null), 460);
    }
  };

  const resetStation = () => {
    clearTimers();
    initialSeenRef.current = useGameStore.getState().seenItemIds;
    setSessionSeed(createRandomSeed());
    setSubMode('spelling');
    setStepIndex(0);
    setMistakes(0);
    setWrongOnCurrent(0);
    setManualHint(false);
    setCombo(0);
    setCoinsEarned(0);
    setClawGrabbing(false);
    setGermWashed(false);
    setLaunchingId(null);
    setStageDone(false);
    setMood('idle');
    setGuideMessage(soundEngine.playWoodySectionGuide('station3_spelling'));
  };

  const totalSteps = spellingItems.length + tanvinItems.length;
  const completedCount = subMode === 'spelling' ? stepIndex : spellingItems.length + stepIndex;

  const maskedSpellingHint = currentSpell
    ? germWashed
      ? currentSpell.hint
      : currentSpell.hint.replaceAll(currentSpell.correctWord, '.....')
    : '';

  const maskedTanvinSentence = currentTanvin
    ? isRocketLaunching
      ? currentTanvin.sentence
      : currentTanvin.sentence.replaceAll(currentTanvin.correct, '..........')
    : '';

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col andy-wallpaper">
      <TopHud title="ایستگاه ۳: چنگک املا و موشک" />

      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-2">
        <StationHeaderBar
          character={subMode === 'spelling' ? 'alien' : 'buzz'}
          mood={mood}
          message={guideMessage}
          currentStep={completedCount}
          totalSteps={totalSteps}
          hintActive={showHint}
          onRequestHint={() => {
            setManualHint(true);
            setMood('hint');
            if (subMode === 'spelling' && currentSpell) {
              recordMissedWord({
                word: currentSpell.correctWord,
                sentence: currentSpell.hint,
              });
            } else if (subMode === 'tanvin' && currentTanvin) {
              recordMissedWord({
                word: currentTanvin.correct,
                sentence: currentTanvin.sentence,
              });
            }
            soundEngine.triggerCharacterReaction(subMode === 'spelling' ? 'alien' : 'buzz', 'hint');
          }}
          onPlayWoodyGuide={() => {
            const key = subMode === 'spelling' ? 'station3_spelling' : 'station3_tanvin';
            setGuideMessage(soundEngine.playWoodySectionGuide(key));
          }}
          onSpeak={() =>
            soundEngine.speakPersian(
              subMode === 'spelling' && currentSpell
                ? `${currentSpell.correctWord}. ${currentSpell.hint}`
                : currentTanvin
                  ? currentTanvin.sentence
                  : guideMessage,
              { character: subMode === 'spelling' ? 'alien' : 'buzz' },
            )
          }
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
                setManualHint(false);
                setClawGrabbing(false);
                setGermWashed(false);
                setLaunchingId(null);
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
                setManualHint(false);
                setClawGrabbing(false);
                setGermWashed(false);
                setLaunchingId(null);
              },
            },
          ]}
        />

        {subMode === 'spelling' && currentSpell && wordParts ? (
          <section className="flex-1 min-h-0 bg-[#0F172A] border-4 border-[#3B82F6] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col justify-between gap-2.5 sm:gap-3.5 overflow-y-auto overflow-x-hidden">
            <div className="flex-1 min-h-0 bg-[#E0F2FE] border-4 border-[#60A5FA] rounded-2xl sm:rounded-3xl p-3 sm:p-4 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-2">
                {/* Prominent Alien Mascot + Combo Streak */}
                <div className="flex items-center gap-2 shrink-0">
                  <AlienCharacter mood={mood} size={94} />
                  {combo >= 2 && (
                    <div className="inline-flex items-center gap-1 text-xs font-black text-[#15803D] bg-[#ECFCCB] border border-[#84CC16] px-2.5 py-1 rounded-xl shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{toPersianNumber(combo)} درست!</span>
                    </div>
                  )}
                </div>

                <motion.div
                  animate={clawGrabbing ? { y: 16 } : { y: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                  className="flex flex-col items-center"
                  aria-hidden="true"
                >
                  <div className="w-2 h-4 bg-slate-600 rounded-full" />
                  <div className="w-11 h-4 bg-[#FFD13B] border-2 border-[#B45309] rounded-t-xl" />
                  <div className="flex items-center gap-3.5 -mt-1">
                    <span className="w-2 h-4 bg-slate-700 rounded-full rotate-25" />
                    <span className="w-2 h-4 bg-slate-700 rounded-full -rotate-25" />
                  </div>
                </motion.div>

                <button
                  type="button"
                  onClick={() =>
                    soundEngine.speakPersian(`${currentSpell.correctWord}. ${currentSpell.hint}`, {
                      character: 'alien',
                      slow: true,
                    })
                  }
                  className="toy-btn min-h-[38px] px-3 rounded-xl bg-[#FFD13B] text-[#1E293B] border-b-[3px] border-[#CA8A04] font-black text-xs flex items-center gap-1 shrink-0"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>بشنو کلمه</span>
                </button>
              </div>

              {/* Word Puzzle Card: Authentic Connected Forms BEFORE + Seamless Real Word AFTER */}
              <div className="my-auto flex flex-col sm:flex-row items-center justify-around gap-3 bg-[#FFFDF5] border-3 border-[#CBD5E1] rounded-2xl px-4 py-3.5 sm:py-4 shadow-inner">
                <div className="text-center flex-1">
                  <AnimatePresence mode="wait">
                    {germWashed ? (
                      <motion.div
                        key="solved-word"
                        initial={{ scale: 0.78, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                        className="relative inline-flex items-center justify-center gap-2.5 bg-[#7AC943] text-white border-4 border-[#3F7D18] rounded-2xl px-6 py-2 shadow-md"
                      >
                        <SparklePop active={germWashed} />
                        <CheckCircle2 className="w-7 h-7 shrink-0" />
                        <span className="text-3xl sm:text-5xl font-black leading-normal">
                          {currentSpell.correctWord}
                        </span>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="puzzle-word"
                        initial={{ opacity: 0.7 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center gap-1 text-3xl sm:text-5xl font-black text-[#1E293B] py-1 leading-normal"
                      >
                        {wordParts.displayBefore && <span>{wordParts.displayBefore}</span>}
                        <span className="inline-flex items-center justify-center min-w-[46px] sm:min-w-[54px] h-12 sm:h-14 px-2 rounded-xl border-3 bg-[#FEF3C7] text-[#E8453C] border-dashed border-[#E8453C]">
                          ؟
                        </span>
                        {wordParts.displayAfter && <span>{wordParts.displayAfter}</span>}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <p className="text-xs sm:text-base font-extrabold text-slate-700 mt-2.5 leading-relaxed">
                    <HighlightedText text={maskedSpellingHint} />
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center min-w-[88px] shrink-0">
                  <AnimatePresence mode="wait">
                    {germWashed ? (
                      <motion.div
                        key="clean"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1.08, opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex flex-col items-center text-[#15803D]"
                      >
                        <span className="text-3xl sm:text-4xl" aria-hidden="true">🫧✨</span>
                        <span className="text-xs font-black mt-1">پاک شد!</span>
                      </motion.div>
                    ) : (
                      <div key="germ" className="flex flex-col items-center">
                        <span className="text-3xl sm:text-4xl" aria-hidden="true">🦠</span>
                        <span className="text-[11px] font-black text-[#E8453C] mt-1">
                          میکروب روی برچسب!
                        </span>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* 3 Positional Letter Options (e.g. هـ / حـ / خـ for هویج, ـثـ / ـسـ / ـصـ for کثیف) */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
              {letterOptions.map((letter) => {
                const isHint = showHint && letter === currentSpell.correctLetter;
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
                    whileHover={clawGrabbing ? undefined : { y: -4, scale: 1.04 }}
                    whileTap={clawGrabbing ? undefined : { y: 3, scale: 0.96 }}
                    animate={shakingOpt === letter ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                    transition={{ duration: 0.32 }}
                    onClick={() => handleGrabLetter(letter)}
                    disabled={clawGrabbing}
                    className={`min-h-[66px] sm:min-h-[78px] rounded-2xl border-4 border-b-[6px] font-black text-3xl sm:text-4xl flex items-center justify-center shadow-lg transition-colors ${
                      isRight
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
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
        ) : currentTanvin ? (
          <section className="flex-1 min-h-0 bg-[#0F172A] border-4 border-[#F59E0B] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col justify-between gap-2.5 sm:gap-3.5 overflow-y-auto overflow-x-hidden">
            <div className="flex-1 min-h-0 bg-[#1E293B] border-2 border-[#475569] rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-3.5">
              {/* Prominent Buzz beside the sentence & rocket */}
              <div className="flex items-center gap-3 w-full sm:w-auto sm:flex-1">
                <BuzzCharacter mood={mood} size={102} laserActive={isRocketLaunching} />
                <div className="flex-1 text-right">
                  <p className="text-base sm:text-2xl font-black text-white leading-relaxed mb-2.5">
                    <HighlightedText
                      text={maskedTanvinSentence}
                      tone="dark"
                      highlightWords={isRocketLaunching ? [currentTanvin.correct] : []}
                    />
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakPersian(currentTanvin.sentence, {
                        character: 'buzz',
                        slow: true,
                      })
                    }
                    className="toy-btn min-h-[40px] px-3.5 rounded-xl bg-[#4AA9E6] text-white border-b-4 border-[#1D6DA4] font-extrabold text-xs sm:text-sm inline-flex items-center gap-2"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>بشنو جمله</span>
                  </button>
                </div>
              </div>

              <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-[#0B1120] border-2 border-[#334155] flex items-center justify-center shrink-0 overflow-hidden">
                <SparklePop active={isRocketLaunching} />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentTanvin.id}
                    initial={{ y: 28, opacity: 0, scale: 0.9 }}
                    animate={
                      isRocketLaunching
                        ? { y: -150, scale: 1.15, opacity: 0 }
                        : { y: 0, scale: 1, opacity: 1 }
                    }
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={
                      isRocketLaunching
                        ? { duration: 0.95, ease: [0.4, 0, 1, 1] }
                        : { type: 'spring', stiffness: 220, damping: 20 }
                    }
                    className="flex flex-col items-center"
                  >
                    <Rocket className="w-11 h-11 sm:w-14 sm:h-14 text-[#E8453C] fill-[#FFD13B] -rotate-45" />
                    {isRocketLaunching && <Sparkles className="w-7 h-7 text-[#FFD13B] mt-1" />}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 shrink-0">
              {tanvinBatteries.map((bat) => {
                const isHint = showHint && bat === currentTanvin.correct;
                const isRight = isRocketLaunching && bat === currentTanvin.correct;
                return (
                  <motion.button
                    key={bat}
                    type="button"
                    whileHover={launchingId ? undefined : { y: -4, scale: 1.03 }}
                    whileTap={launchingId ? undefined : { y: 3, scale: 0.96 }}
                    animate={shakingOpt === bat ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                    transition={{ duration: 0.32 }}
                    onClick={() => handleChooseBattery(bat)}
                    disabled={Boolean(launchingId)}
                    className={`min-h-[70px] sm:min-h-[82px] px-4 py-2.5 rounded-2xl border-4 border-b-[6px] font-black text-2xl sm:text-4xl flex items-center justify-center gap-2 shadow-lg transition-colors ${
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
        unlockedPrizeLabel="آدم‌فضایی چنگک"
        unlockedPrizeEmoji="👽"
        onReplay={resetStation}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
