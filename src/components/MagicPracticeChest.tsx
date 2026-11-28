import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Volume2, CheckCircle2, Sparkles, Home, Trash2, ArrowLeft, X } from 'lucide-react';
import { TopHud } from './ui/TopHud';
import { SparklePop } from './ui/SparklePop';
import { AmbientSkyRoom } from './ui/AmbientSkyRoom';
import { emitCoinFly } from './ui/GameJuiceOverlay';
import { CharacterGuideBar, CharacterMood, WoodyCharacter } from './characters/ToyCharacters';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import {
  checkDictationAssembly,
  createRandomSeed,
  formatChildName,
  normalizePersianWord,
  shuffleArray,
  toPersianNumber,
} from '../game/rules';

export function MagicPracticeChest() {
  const { missedWords, markMissedWordMastered, childName, setScreen, setLastActivity } =
    useGameStore();
  const shouldReduceMotion = useReducedMotion();
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const [sessionSeed] = useState<number>(() => createRandomSeed());
  const [selectedBlockIds, setSelectedBlockIds] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [wrongState, setWrongState] = useState(false);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [message, setMessage] = useState(
    'کلمه‌هایی که قبلاً سخت بودند رو دوباره بساز تا کامل یادشون بگیری!',
  );

  useEffect(() => {
    setLastActivity({
      screen: 'magic-chest',
      label: 'صندوقچه‌ی تمرین جادویی',
    });
    soundEngine.preloadCharacterReactions(['woody']);
    const line = soundEngine.playWoodySectionGuide('magic_chest');
    setMessage(line);
  }, [setLastActivity]);

  const activeWord = missedWords[0];

  const pool = useMemo(() => {
    if (!activeWord) return [];
    const raw = [...activeWord.blocks, activeWord.distractor].map((text, idx) => ({
      id: idx,
      text,
    }));
    return shuffleArray(raw, sessionSeed + activeWord.word.length * 13 + 19);
  }, [activeWord, sessionSeed]);

  const handleToggle = (id: number) => {
    if (!activeWord || solved) return;
    soundEngine.playWoodClick();
    if (selectedBlockIds.includes(id)) {
      setSelectedBlockIds((prev) => prev.filter((item) => item !== id));
      setWrongState(false);
      return;
    }
    if (selectedBlockIds.length >= activeWord.blocks.length) return;

    const next = [...selectedBlockIds, id];
    setSelectedBlockIds(next);
    setWrongState(false);

    if (next.length === activeWord.blocks.length) {
      const texts = next.map((bid) => pool.find((p) => p.id === bid)?.text ?? '');
      if (checkDictationAssembly(texts, activeWord.word)) {
        setSolved(true);
        setWrongState(false);
        setMood('happy');
        emitCoinFly(null, 5);
        soundEngine.playComboDing(4);
        const line = soundEngine.triggerCharacterReaction(
          'woody',
          'correct',
          `آفرین ${formatChildName(childName)}! «${activeWord.word}» رو عالی یاد گرفتی!`,
        );
        setMessage(line);
      } else {
        setMood('hint');
        setWrongState(true);
        soundEngine.playSlinkyBoing();
        setMessage('روی مکعبِ قرمز (×) بزن تا فقط همان برداشته شود و دوباره امتحان کن!');
      }
    }
  };

  const handleAdvanceWord = () => {
    if (!activeWord) return;
    soundEngine.playWoodClick();
    markMissedWordMastered(activeWord.word);
    setSelectedBlockIds([]);
    setSolved(false);
    setWrongState(false);
    setMood('idle');
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="صندوقچه‌ی تمرین جادویی" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2.5 flex flex-col gap-2 overflow-hidden">
        <CharacterGuideBar
          character="woody"
          mood={mood}
          message={message}
          onPlayWoodyGuide={() => setMessage(soundEngine.playWoodySectionGuide('magic_chest'))}
        />

        {!activeWord ? (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#7AC943] rounded-[26px] p-5 text-center shadow-xl flex flex-col items-center justify-center gap-4">
            <motion.span
              animate={shouldReduceMotion ? undefined : { y: [0, -6, 0], rotate: [-3, 3, -3] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="text-6xl drop-shadow-md"
              aria-hidden="true"
            >
              🏆
            </motion.span>
            <h2 className="text-xl sm:text-3xl font-black text-[#1E293B]">
              صندوقچه‌ی تمرین خالی و تمیز است!
            </h2>
            <p className="reading-text text-sm sm:text-base text-slate-600 max-w-md">
              عالی کار کردی {formatChildName(childName)}! اگر در بازی‌های املا یا دیکته کلمه‌ای اشتباه شود، خودکار اینجا می‌آید تا تمرینش کنی.
            </p>
            <button
              type="button"
              onClick={() => setScreen('hub')}
              aria-label="بازگشت به خانه"
              className="toy-btn btn-sheen min-h-[48px] px-7 rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-base sm:text-lg flex items-center gap-2"
            >
              <Home className="w-5 h-5" />
              <span>خانه</span>
            </button>
          </section>
        ) : (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#C68B59] rounded-[22px] sm:rounded-[28px] p-2.5 sm:p-4 shadow-xl flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch">
            <div className="shrink-0 lg:col-span-5 bg-[#FEF3C7] border-2 border-[#F59E0B] rounded-2xl p-2.5 sm:p-4 text-center flex flex-col justify-between gap-2 sm:gap-3 relative overflow-hidden">
              {/* Golden chest light burst when word is solved */}
              {solved && !shouldReduceMotion && (
                <motion.div
                  initial={{ scale: 0.3, opacity: 0.9 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  transition={{ duration: 0.9 }}
                  className="pointer-events-none absolute inset-0 m-auto w-32 h-32 rounded-full bg-[radial-gradient(circle,rgba(255,209,59,0.85),transparent_70%)]"
                  aria-hidden="true"
                />
              )}

              <div className="flex items-center justify-between text-xs font-black relative z-10">
                <span className="text-[#92400E]">
                  باقی‌مانده: {toPersianNumber(missedWords.length)}
                </span>
                <motion.span
                  animate={solved && !shouldReduceMotion ? { scale: [1, 1.2, 1] } : { scale: 1 }}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-lg ${
                    solved ? 'bg-[#7AC943] text-white' : 'text-[#15803D]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{solved ? 'گنج باز شد! 🧰✨' : 'تمرین طلایی 🧰'}</span>
                </motion.span>
              </div>

              <div className="my-auto flex flex-col items-center gap-2 sm:gap-3 relative z-10">
                <div className="hidden sm:block">
                  <WoodyCharacter mood={mood} size={82} />
                </div>
                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakPersian(activeWord.word, { character: 'woody' })
                    }
                    className="toy-btn btn-sheen min-h-[42px] sm:min-h-[48px] px-2.5 rounded-xl sm:rounded-2xl bg-[#E8453C] text-white border-b-4 border-[#991B1B] font-black text-xs sm:text-sm flex items-center justify-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>فقط کلمه</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakPersian(`${activeWord.word}. ${activeWord.sentence}`, {
                        character: 'woody',
                        slow: true,
                      })
                    }
                    className="toy-btn min-h-[42px] sm:min-h-[48px] px-2.5 rounded-xl sm:rounded-2xl bg-[#7AC943] text-white border-b-4 border-[#3F7D18] font-black text-xs sm:text-sm flex items-center justify-center gap-1.5"
                  >
                    <span aria-hidden="true">🐢</span>
                    <span>آهسته در جمله</span>
                  </button>
                </div>
                <p className="notebook-paper reading-text text-xs sm:text-base text-[#1E293B] border-2 border-[#FDE68A] rounded-xl sm:rounded-2xl p-2 sm:p-3 w-full">
                  {solved
                    ? activeWord.sentence
                    : activeWord.sentence.replaceAll(activeWord.word, '..........')}
                </p>
              </div>
            </div>

            <div className="flex-1 min-h-0 lg:col-span-7 flex flex-col justify-between gap-2 sm:gap-3">
              <div className="shrink-0 flex flex-col gap-1.5 sm:gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] sm:text-sm font-black text-[#784421]">
                    سینی مکعب‌ها (روی مکعب اشتباه بزنی برداشته می‌شه):
                  </span>
                  {selectedBlockIds.length > 0 && !solved && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBlockIds([]);
                        setWrongState(false);
                      }}
                      className="min-h-[32px] sm:min-h-[38px] px-2.5 rounded-xl bg-white border border-[#E8453C] text-[11px] sm:text-xs font-black text-[#E8453C] flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>پاک کردن</span>
                    </button>
                  )}
                </div>
                <motion.div
                  animate={wrongState && !shouldReduceMotion ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.28 }}
                  dir="rtl"
                  className="min-h-[56px] sm:min-h-[68px] bg-[#FDE8D0] border-2 border-dashed border-[#C68B59] rounded-2xl p-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
                >
                  {solved ? (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
                      <motion.div
                        initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 18 }}
                        className="relative bg-[#7AC943] text-white border-3 border-[#3F7D18] rounded-xl px-4 py-1 flex items-center gap-2"
                      >
                        <SparklePop active={solved} />
                        <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                        <span className="text-xl sm:text-3xl font-black leading-normal">
                          {activeWord.word}
                        </span>
                      </motion.div>
                      <button
                        type="button"
                        onClick={handleAdvanceWord}
                        className="toy-btn btn-sheen min-h-[42px] sm:min-h-[46px] px-4 sm:px-5 rounded-xl bg-[#4AA9E6] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs sm:text-sm flex items-center gap-1.5"
                      >
                        <span>کلمه‌ی بعدی</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  ) : selectedBlockIds.length === 0 ? (
                    <span className="text-xs sm:text-sm font-bold text-[#92400E]/75">
                      مکعب‌های درست را به ترتیب انتخاب کن...
                    </span>
                  ) : (
                    selectedBlockIds.map((id, pos) => {
                      const b = pool.find((p) => p.id === id);
                      const isPosWrong =
                        wrongState &&
                        normalizePersianWord(b?.text ?? '') !==
                          normalizePersianWord(activeWord.blocks[pos] ?? '');
                      return (
                        <motion.button
                          key={id}
                          type="button"
                          initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.75, y: 12 }}
                          animate={{ scale: 1, y: 0 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                          onClick={() => handleToggle(id)}
                          aria-label={`حذف مکعب ${b?.text}`}
                          className={`relative min-w-[48px] sm:min-w-[64px] min-h-[44px] sm:min-h-[54px] px-2.5 sm:px-3 rounded-xl border-3 font-black text-xl sm:text-3xl flex items-center justify-center ${
                            isPosWrong
                              ? 'bg-[#E8453C] text-white border-[#991B1B]'
                              : 'wood-block-surface text-[#1E293B] border-[#B45309]'
                          }`}
                        >
                          <span>{b?.text}</span>
                          <span
                            className="absolute -top-2 -left-2 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#1E293B] text-white flex items-center justify-center"
                            aria-hidden="true"
                          >
                            <X className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                          </span>
                        </motion.button>
                      );
                    })
                  )}
                </motion.div>
              </div>

              <div className="flex-1 min-h-0 flex flex-wrap items-center justify-center content-center gap-2 sm:gap-2.5 bg-[#FFF8EB] border-2 border-[#E2D4B7] rounded-2xl p-2.5 sm:p-3">
                {pool.map((b) => {
                  const chosen = selectedBlockIds.includes(b.id);
                  return (
                    <motion.button
                      key={b.id}
                      type="button"
                      whileHover={chosen || solved || shouldReduceMotion ? undefined : { y: -4, scale: 1.05, rotate: -1 }}
                      whileTap={chosen || solved ? undefined : { y: 2, scale: 0.94 }}
                      disabled={chosen || solved}
                      onClick={() => handleToggle(b.id)}
                      className={`min-w-[52px] sm:min-w-[74px] min-h-[48px] sm:min-h-[68px] px-3 sm:px-3.5 rounded-2xl border-4 border-b-[6px] font-black text-xl sm:text-3xl transition-colors shadow-md ${
                        chosen
                          ? 'bg-slate-200 text-slate-400 border-slate-300 opacity-45'
                          : 'wood-block-surface hover:brightness-105 text-[#1E293B] border-[#C68B59]'
                      }`}
                    >
                      {b.text}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
