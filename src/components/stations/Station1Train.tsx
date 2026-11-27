import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Sparkles, Volume2 } from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { CharacterMood, JessieCharacter, WoodyCharacter } from '../characters/ToyCharacters';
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
  PERSIAN_QUESTION_WORDS,
  prioritizeUnseenItems,
  shouldShowFlashlightHint,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type SubMode = 'synonyms' | 'punctuation';

const SYNONYM_ROUND_SIZE = 5;
const PUNCTUATION_ROUND_SIZE = 6;

export function Station1Train() {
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
  const [subMode, setSubMode] = useState<SubMode>('synonyms');
  const [stepIndex, setStepIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHint, setManualHint] = useState(false);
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

  const synonymItems = useMemo(
    () =>
      prioritizeUnseenItems(
        curriculum.synonyms,
        initialSeenRef.current,
        SYNONYM_ROUND_SIZE,
        sessionSeed,
      ),
    [sessionSeed],
  );
  const punctuationItems = useMemo(() => {
    const round1 = prioritizeUnseenItems(
      curriculum.punctuation.filter((p) => !p.isListeningRound),
      initialSeenRef.current,
      4,
      sessionSeed + 101,
    );
    const round2 = prioritizeUnseenItems(
      curriculum.punctuation.filter((p) => p.isListeningRound),
      initialSeenRef.current,
      2,
      sessionSeed + 211,
    );
    return [...round1, ...round2].slice(0, PUNCTUATION_ROUND_SIZE);
  }, [sessionSeed]);

  const currentSyn = synonymItems[stepIndex];
  const currentPunc = punctuationItems[stepIndex];

  const synonymOptions = useMemo(() => {
    if (!currentSyn) return [];
    return shuffleArray(
      [currentSyn.correctSynonym, ...currentSyn.distractors],
      sessionSeed + stepIndex * 13 + 11,
    );
  }, [currentSyn, sessionSeed, stepIndex]);

  const showHint = manualHint || shouldShowFlashlightHint(wrongOnCurrent);
  const isDeparting = Boolean(currentSyn && departingId === currentSyn.id);
  const isLocked = Boolean(coupledWord || departingId || switchChoice);

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['woody', 'jessie']);
  }, []);

  useEffect(() => {
    const key = subMode === 'synonyms' ? 'station1_synonyms' : 'station1_punctuation';
    const line = soundEngine.playWoodySectionGuide(key);
    setGuideMessage(line);
  }, [subMode]);

  useEffect(() => {
    if (subMode === 'punctuation' && currentPunc) {
      soundEngine.preloadVoice(`${currentPunc.sentenceBody}${currentPunc.mark}`, {
        character: 'jessie',
        slow: Boolean(currentPunc.isListeningRound),
      });
    }
  }, [subMode, currentPunc]);

  const playPunctuationSentence = (item: typeof currentPunc) => {
    if (!item) return;
    setMood('talking');
    const textWithMark = `${item.sentenceBody}${item.mark}`;
    soundEngine.speakPersian(textWithMark, {
      character: 'jessie',
      slow: Boolean(item.isListeningRound),
    });
    schedule(() => setMood('idle'), 2000);
  };

  const handleSelectSynonym = (word: string) => {
    if (isLocked || !currentSyn) return;

    if (word === currentSyn.correctSynonym) {
      recordSkillResult('synonyms', true);
      markItemsSeen([currentSyn.id]);
      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      const solvedId = currentSyn.id;
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      setCoupledWord(word);
      setMood('happy');
      soundEngine.playTrainClank();
      soundEngine.playComboDing(nextCombo);
      const reaction = soundEngine.triggerCharacterReaction(
        'woody',
        'correct',
        `آفرین ${formatChildName(childName)}! «${currentSyn.promptWord}» هم‌معنیِ «${currentSyn.correctSynonym}» است!`,
      );
      setGuideMessage(reaction);

      schedule(() => {
        setDepartingId(solvedId);
      }, 380);

      schedule(() => {
        setCoupledWord(null);
        setDepartingId(null);
        setWrongOnCurrent(0);
        setManualHint(false);
        setMood('idle');
        if (stepIndex + 1 < synonymItems.length) {
          setStepIndex((i) => i + 1);
          setGuideMessage('واگن بعدی رسید! هم‌معنیِ درستش رو انتخاب کن.');
        } else {
          setSubMode('punctuation');
          setStepIndex(0);
        }
      }, 1350);
    } else {
      recordSkillResult('synonyms', false);
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      setShakingOption(word);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const reaction = shouldShowFlashlightHint(nextWrong)
        ? soundEngine.triggerCharacterReaction(
            'woody',
            'hint',
            `راهنما روی هم‌معنیِ «${currentSyn.promptWord}» روشن شد!`,
          )
        : soundEngine.triggerCharacterReaction(
            'woody',
            'wrong',
            `اشکالی نداره ${formatChildName(childName)}، یه بار دیگه دقّت کن!`,
          );
      setGuideMessage(reaction);
      schedule(() => setShakingOption(null), 460);
    }
  };

  const handleSelectPunctuation = (mark: '.' | '؟') => {
    if (isLocked || !currentPunc) return;

    if (mark === currentPunc.mark) {
      recordSkillResult('punctuation', true);
      markItemsSeen([currentPunc.id]);
      const nextCombo = combo + 1;
      const reward = calculateCoinsForStep(nextCombo);
      setCombo(nextCombo);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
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

      schedule(() => {
        setSwitchChoice(null);
        setWrongOnCurrent(0);
        setManualHint(false);
        setMood('idle');
        if (stepIndex + 1 < punctuationItems.length) {
          const nextItem = punctuationItems[stepIndex + 1];
          setStepIndex((i) => i + 1);
          if (nextItem?.isListeningRound) {
            setGuideMessage('دور شنیداری! دکمه‌ی «گوش دادن به لحن جمله» رو بزن و دروازه رو انتخاب کن!');
          } else {
            setGuideMessage('جمله‌ی بعدی رسید! نقطه (.) یا علامت پرسش (؟)؟');
          }
        } else {
          const totalSteps = synonymItems.length + punctuationItems.length;
          const earnedStars = calculateStars(mistakes, totalSteps);
          completeStation('station1', earnedStars, 25);
          soundEngine.playStageFanfare();
          soundEngine.triggerCharacterReaction('woody', 'victory');
          setStageDone(true);
        }
      }, 1450);
    } else {
      recordSkillResult('punctuation', false);
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      setCombo(0);
      setShakingMark(mark);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      const reaction = shouldShowFlashlightHint(nextWrong)
        ? soundEngine.triggerCharacterReaction('jessie', 'hint')
        : soundEngine.triggerCharacterReaction(
            'jessie',
            'wrong',
            'ببین جمله سؤال می‌پرسه یا خبر می‌ده! به کلمه‌های رنگی دقّت کن!',
          );
      setGuideMessage(reaction);
      schedule(() => setShakingMark(null), 460);
    }
  };

  const resetStation = () => {
    clearTimers();
    initialSeenRef.current = useGameStore.getState().seenItemIds;
    setSessionSeed(createRandomSeed());
    setSubMode('synonyms');
    setStepIndex(0);
    setMistakes(0);
    setWrongOnCurrent(0);
    setManualHint(false);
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

  const totalSteps = synonymItems.length + punctuationItems.length;
  const completedCount = subMode === 'synonyms' ? stepIndex : synonymItems.length + stepIndex;

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col andy-wallpaper">
      <TopHud title="ایستگاه ۱: قطار وودی و جسی" />

      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-2">
        <StationHeaderBar
          character={subMode === 'synonyms' ? 'woody' : 'jessie'}
          mood={mood}
          message={guideMessage}
          currentStep={completedCount}
          totalSteps={totalSteps}
          hintActive={showHint}
          onRequestHint={() => {
            setManualHint(true);
            setMood('hint');
            soundEngine.triggerCharacterReaction(subMode === 'synonyms' ? 'woody' : 'jessie', 'hint');
          }}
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
                setWrongOnCurrent(0);
                setManualHint(false);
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
                setWrongOnCurrent(0);
                setManualHint(false);
                setCoupledWord(null);
                setDepartingId(null);
                setSwitchChoice(null);
              },
            },
          ]}
        />

        {/* Single-Frame Game Stage */}
        <section className="flex-1 min-h-0 rug-surface border-4 border-[#1F633C] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col justify-between gap-2.5 sm:gap-3.5 overflow-y-auto overflow-x-hidden">
          {subMode === 'synonyms' && currentSyn ? (
            <>
              {/* Smooth Forward-Only Train Track Showcase with Prominent Woody */}
              <div className="flex-1 min-h-0 bg-[#1E5631]/45 border-2 border-white/20 rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between relative overflow-hidden">
                {/* Top Strip: Prominent Sheriff Woody + Equal-Meaning Hint */}
                <div className="flex items-center justify-between gap-2 relative z-20">
                  <div className="flex items-center gap-2.5">
                    <WoodyCharacter mood={mood} size={92} />
                    <div className="bg-[#FFFDF5]/95 border-2 border-[#FFD13B] rounded-xl px-2.5 py-1.5 shadow-sm">
                      <span className="text-xs sm:text-sm font-black text-[#1E293B] block">
                        کلانتر وودی: هم‌معنی یعنی مساوی (=)!
                      </span>
                    </div>
                  </div>
                  {combo >= 2 && (
                    <div className="inline-flex items-center gap-1 text-xs font-black text-[#FFD13B] bg-[#1E5631]/90 border border-[#FFD13B]/40 px-2.5 py-1 rounded-xl shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{toPersianNumber(combo)} درست!</span>
                    </div>
                  )}
                </div>

                {/* Track Showcase in LTR: Station on Left <- Locomotive (front) = Synonym Wagon (back) */}
                <div
                  dir="ltr"
                  className="relative flex items-center justify-between gap-3 py-4 px-1 sm:px-3 overflow-hidden my-auto"
                >
                  {/* Wooden Railroad Track */}
                  <div
                    className="absolute inset-x-0 bottom-2 h-3 border-y-2 border-[#C68B59] bg-[#784421]/80 rounded-full"
                    aria-hidden="true"
                  />

                  {/* Shoebox Station Tunnel on Left (Destination) */}
                  <div
                    dir="rtl"
                    className="hidden sm:flex relative z-20 flex-col items-center justify-center bg-[#C68B59] border-4 border-[#8A5629] rounded-2xl px-4 py-3 text-[#FFFDF5] shadow-md shrink-0"
                  >
                    <span className="text-2xl leading-none" aria-hidden="true">📦</span>
                    <span className="text-xs font-black mt-1">ایستگاه قطار</span>
                  </div>

                  {/* Animated Train Assembly: Enters from Right -> Wagon Couples -> Drives Smoothly Left into Station */}
                  <div className="flex-1 min-w-0 w-full flex items-center justify-center sm:justify-end sm:pr-5 overflow-visible scale-[0.88] sm:scale-100 origin-center">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentSyn.id}
                        initial={{ x: 260, opacity: 0 }}
                        animate={
                          isDeparting
                            ? { x: -520, opacity: 0 }
                            : { x: 0, opacity: 1 }
                        }
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        transition={
                          isDeparting
                            ? { duration: 0.85, ease: [0.32, 0, 0.2, 1] }
                            : { type: 'spring', stiffness: 170, damping: 21 }
                        }
                        className="relative z-10 flex items-end gap-1.5 sm:gap-2"
                      >
                        {/* Red Locomotive on LEFT (Leading Front toward Station) */}
                        <div className="relative flex flex-col items-center">
                          <div
                            dir="rtl"
                            className="relative bg-[#E8453C] border-4 border-[#991B1B] rounded-2xl px-4 sm:px-7 py-2.5 sm:py-4 text-white shadow-lg flex items-center justify-center min-w-[116px] sm:min-w-[184px] min-h-[72px] sm:min-h-[92px]"
                          >
                            {/* Front Headlight on Left Nose */}
                            <span
                              className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-3 h-6 bg-[#FFD13B] border border-[#92400E] rounded-l-md"
                              aria-hidden="true"
                            />
                            {/* Chimney on Front Top-Left */}
                            <span
                              className="absolute -top-4 left-3.5 w-4.5 h-4 bg-[#991B1B] rounded-t-md"
                              aria-hidden="true"
                            />
                            {isDeparting && (
                              <motion.span
                                initial={{ opacity: 0.95, y: 0, scale: 0.5 }}
                                animate={{ opacity: 0, y: -32, scale: 1.5 }}
                                transition={{ duration: 0.65 }}
                                className="absolute -top-8 left-1 text-2xl pointer-events-none"
                                aria-hidden="true"
                              >
                                ☁️
                              </motion.span>
                            )}
                            <span className="text-3xl sm:text-5xl font-black tracking-tight leading-none drop-shadow-xs">
                              {currentSyn.promptWord}
                            </span>
                          </div>
                          {/* Spinning Wheels with Visible Spokes */}
                          <div className="flex items-center justify-around w-full px-3 -mt-2">
                            {[0, 1].map((w) => (
                              <motion.span
                                key={w}
                                animate={isDeparting ? { rotate: -540 } : { rotate: 0 }}
                                transition={{ duration: 0.85, ease: 'linear' }}
                                className="w-5 h-5 rounded-full bg-[#1E293B] border-2 border-[#FFD13B] flex items-center justify-center"
                              >
                                <span className="w-3 h-0.5 bg-[#FFD13B] rounded-full" />
                              </motion.span>
                            ))}
                          </div>
                        </div>

                        {/* Equal Sign (=) Coupler between Locomotive & Synonym Wagon */}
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

                        {/* Trailing Synonym Wagon Slot on RIGHT */}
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
                                initial={{ x: 28, scale: 0.82, opacity: 0 }}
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
                              <span className="text-sm sm:text-base font-extrabold text-slate-500">
                                هم‌معنی؟
                              </span>
                            )}
                          </div>
                          {/* Wagon Wheels with Visible Spokes */}
                          <div className="flex items-center justify-around w-full px-3 -mt-2">
                            {[0, 1].map((w) => (
                              <motion.span
                                key={w}
                                animate={isDeparting ? { rotate: -540 } : { rotate: 0 }}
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
              </div>

              {/* 3 Big Answer Wagons (Zero-Delay Instant Tap on Mobile & Desktop!) */}
              <div className="bg-[#FFFDF5] rounded-2xl p-2.5 sm:p-3.5 border-2 border-[#E2D4B7] shrink-0">
                <p className="text-center text-sm sm:text-lg font-extrabold text-slate-700 mb-2.5 flex flex-wrap items-center justify-center gap-1.5 leading-snug">
                  <span>هم‌معنیِ</span>
                  <span className="inline-block text-2xl sm:text-4xl font-black text-[#D7261E] bg-[#FEE2E2] border-2 border-[#FCA5A5] rounded-xl px-3 py-0.5 shadow-2xs leading-tight">
                    «{currentSyn.promptWord}»
                  </span>
                  <span>کدام است؟ (روی واگن درست بزن)</span>
                </p>

                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {synonymOptions.map((opt) => {
                    const isCorrectHint = showHint && opt === currentSyn.correctSynonym;
                    const isShaking = shakingOption === opt;
                    const isPicked = coupledWord === opt;
                    return (
                      <motion.button
                        key={opt}
                        type="button"
                        whileHover={isLocked ? undefined : { y: -3, scale: 1.03 }}
                        whileTap={isLocked ? undefined : { y: 3, scale: 0.96 }}
                        animate={isShaking ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                        transition={{ duration: 0.25 }}
                        onClick={() => handleSelectSynonym(opt)}
                        disabled={isLocked}
                        className={`touch-manipulation min-h-[60px] sm:min-h-[74px] px-2 sm:px-4 py-2 rounded-2xl border-3 border-b-[6px] font-black text-lg sm:text-3xl flex items-center justify-center gap-1.5 shadow-md transition-colors ${
                          isPicked
                            ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                            : isCorrectHint
                              ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                              : 'bg-[#FFFDF5] hover:bg-[#FEF9C3] text-[#1E293B] border-[#4AA9E6]'
                        }`}
                      >
                        <span aria-hidden="true" className="hidden sm:inline text-xl">🚃</span>
                        <span>{opt}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : currentPunc ? (
            <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 sm:gap-4">
              <div className="flex-1 bg-[#FFFDF5] border-4 border-[#FFD13B] rounded-3xl p-3.5 sm:p-5 text-center shadow-lg flex flex-col items-center justify-center gap-3">
                <div className="flex items-center gap-3">
                  <JessieCharacter mood={mood} size={102} />
                  <span className="text-xs sm:text-base font-black text-[#92400E] bg-[#FEF3C7] border-2 border-[#F59E0B] rounded-xl px-3 py-1.5 shadow-2xs">
                    جسی: آخر این جمله چه علامتی بذاریم؟
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 text-lg sm:text-3xl font-black text-[#1E293B] leading-relaxed">
                  <span>
                    <HighlightedText
                      text={currentPunc.sentenceBody}
                      highlightWords={
                        wrongOnCurrent > 0 || showHint || switchChoice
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

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => playPunctuationSentence(currentPunc)}
                    className="toy-btn min-h-[40px] px-4 rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-white border-b-4 border-[#1D6DA4] font-extrabold text-xs sm:text-sm flex items-center gap-2"
                  >
                    <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>گوش دادن به لحن جمله</span>
                  </button>

                  {currentPunc.isListeningRound && (
                    <span className="text-xs sm:text-sm font-extrabold text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B] rounded-xl px-3 py-1.5">
                      {showHint || switchChoice
                        ? currentPunc.toneClue
                        : 'سوال می‌پرسه یا خبر می‌ده؟'}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 shrink-0">
                <motion.button
                  type="button"
                  whileHover={isLocked ? undefined : { y: -3, scale: 1.02 }}
                  whileTap={isLocked ? undefined : { y: 2, scale: 0.96 }}
                  animate={shakingMark === '.' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.32 }}
                  onClick={() => handleSelectPunctuation('.')}
                  disabled={isLocked}
                  className={`min-h-[76px] sm:min-h-[88px] p-3 sm:p-4 rounded-2xl bg-[#FFFDF5] hover:bg-[#E0F2FE] border-4 border-[#4AA9E6] border-b-[7px] flex items-center justify-center gap-3 shadow-lg ${
                    showHint && currentPunc.mark === '.' ? 'flashlight-hint bg-[#FEF9C3]' : ''
                  }`}
                >
                  <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#4AA9E6] text-white text-4xl sm:text-5xl font-black flex items-center justify-center pb-2.5 shrink-0">
                    .
                  </span>
                  <div className="text-right">
                    <div className="text-base sm:text-xl font-black text-[#1E293B]">نقطه (.)</div>
                    <div className="text-[11px] sm:text-sm font-bold text-slate-600">جمله‌ی خبری</div>
                  </div>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={isLocked ? undefined : { y: -3, scale: 1.02 }}
                  whileTap={isLocked ? undefined : { y: 2, scale: 0.96 }}
                  animate={shakingMark === '؟' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.32 }}
                  onClick={() => handleSelectPunctuation('؟')}
                  disabled={isLocked}
                  className={`min-h-[76px] sm:min-h-[88px] p-3 sm:p-4 rounded-2xl bg-[#FFFDF5] hover:bg-[#FEF3C7] border-4 border-[#F59E0B] border-b-[7px] flex items-center justify-center gap-3 shadow-lg ${
                    showHint && currentPunc.mark === '؟' ? 'flashlight-hint bg-[#FEF9C3]' : ''
                  }`}
                >
                  <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#F59E0B] text-white text-3xl sm:text-4xl font-black flex items-center justify-center shrink-0">
                    ؟
                  </span>
                  <div className="text-right">
                    <div className="text-base sm:text-xl font-black text-[#1E293B]">پرسش (؟)</div>
                    <div className="text-[11px] sm:text-sm font-bold text-slate-600">جمله‌ی سؤالی</div>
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
        unlockedPrizeLabel="کلاه وودی و قطار کلمات"
        unlockedPrizeEmoji="🚂"
        onReplay={resetStation}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
