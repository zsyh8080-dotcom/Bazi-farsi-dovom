import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, CheckCircle2, Sparkles, Home, Trash2 } from 'lucide-react';
import { TopHud } from './ui/TopHud';
import { SparklePop } from './ui/SparklePop';
import { CharacterGuideBar, CharacterMood, WoodyCharacter } from './characters/ToyCharacters';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import {
  checkDictationAssembly,
  createRandomSeed,
  formatChildName,
  shuffleArray,
  toPersianNumber,
} from '../game/rules';

export function MagicPracticeChest() {
  const { missedWords, markMissedWordMastered, childName, setScreen } = useGameStore();
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const [sessionSeed] = useState<number>(() => createRandomSeed());
  const [selectedBlockIds, setSelectedBlockIds] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [wrongShake, setWrongShake] = useState(false);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [message, setMessage] = useState(
    'کلمه‌هایی که قبلاً سخت بودند رو دوباره بساز تا کامل یادشون بگیری!',
  );

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['woody']);
    const line = soundEngine.playWoodySectionGuide('magic_chest');
    setMessage(line);
  }, []);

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
    if (!activeWord || solved || wrongShake) return;
    soundEngine.playWoodClick();
    if (selectedBlockIds.includes(id)) {
      setSelectedBlockIds((prev) => prev.filter((item) => item !== id));
      return;
    }

    const next = [...selectedBlockIds, id];
    setSelectedBlockIds(next);

    if (next.length === activeWord.blocks.length) {
      const texts = next.map((bid) => pool.find((p) => p.id === bid)?.text ?? '');
      if (checkDictationAssembly(texts, activeWord.word)) {
        setSolved(true);
        setMood('happy');
        soundEngine.playComboDing(4);
        const line = soundEngine.triggerCharacterReaction(
          'woody',
          'correct',
          `آفرین ${formatChildName(childName)}! «${activeWord.word}» رو عالی یاد گرفتی!`,
        );
        setMessage(line);

        schedule(() => {
          markMissedWordMastered(activeWord.word);
          setSelectedBlockIds([]);
          setSolved(false);
          setMood('idle');
        }, 1450);
      } else {
        setMood('hint');
        setWrongShake(true);
        soundEngine.playSlinkyBoing();
        setMessage(
          soundEngine.triggerCharacterReaction(
            'woody',
            'wrong',
            'اشکالی نداره قهرمان! دوباره صدای کلمه رو بشنو و مکعب‌ها رو بچین.',
          ),
        );
        schedule(() => {
          setSelectedBlockIds([]);
          setWrongShake(false);
        }, 700);
      }
    }
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col andy-wallpaper">
      <TopHud title="صندوقچه‌ی تمرین جادویی" />

      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-2">
        <CharacterGuideBar
          character="woody"
          mood={mood}
          message={message}
          onPlayWoodyGuide={() => setMessage(soundEngine.playWoodySectionGuide('magic_chest'))}
        />

        {!activeWord ? (
          <section className="flex-1 bg-[#FFFDF5] border-4 border-[#7AC943] rounded-[28px] p-6 text-center shadow-xl flex flex-col items-center justify-center gap-4">
            <span className="text-6xl" aria-hidden="true">🏆</span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B]">
              صندوقچه‌ی تمرین خالی و تمیز است!
            </h2>
            <p className="text-sm sm:text-base font-bold text-slate-600 max-w-md leading-relaxed">
              عالی کار کردی {formatChildName(childName)}! اگر در بازی‌های املا یا دیکته کلمه‌ای اشتباه شود، خودکار اینجا می‌آید تا تمرینش کنی.
            </p>
            <button
              type="button"
              onClick={() => setScreen('hub')}
              aria-label="بازگشت به خانه"
              className="toy-btn min-h-[56px] px-7 rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-white border-b-4 border-[#1D6DA4] font-black text-lg flex items-center gap-2"
            >
              <Home className="w-5 h-5" />
              <span>خانه</span>
            </button>
          </section>
        ) : (
          <section className="flex-1 min-h-0 bg-[#FFFDF5] border-4 border-[#C68B59] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col lg:grid lg:grid-cols-12 gap-3 items-stretch overflow-y-auto overflow-x-hidden">
            <div className="lg:col-span-5 bg-[#FEF3C7] border-2 border-[#F59E0B] rounded-2xl p-3 sm:p-4 text-center flex flex-col justify-between gap-2.5 shrink-0">
              <div className="flex items-center justify-between text-xs font-black">
                <span className="text-[#92400E]">
                  باقی‌مانده: {toPersianNumber(missedWords.length)}
                </span>
                <span className="text-[#15803D] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  تمرین طلایی
                </span>
              </div>

              <div className="my-auto flex flex-col items-center gap-2.5">
                <WoodyCharacter mood={mood} size={92} />
                <button
                  type="button"
                  onClick={() =>
                    soundEngine.speakPersian(`${activeWord.word}. ${activeWord.sentence}`, {
                      character: 'woody',
                      slow: true,
                    })
                  }
                  className="toy-btn min-h-[48px] sm:min-h-[54px] px-5 rounded-2xl bg-[#E8453C] text-white border-b-4 border-[#991B1B] font-black text-base sm:text-lg flex items-center gap-2"
                >
                  <Volume2 className="w-5 h-5" />
                  <span>بشنو و بساز</span>
                </button>
                <p className="text-xs sm:text-base font-extrabold text-[#1E293B] bg-[#FFFDF5] rounded-2xl p-2.5 sm:p-3 w-full">
                  {solved
                    ? activeWord.sentence
                    : activeWord.sentence.replaceAll(activeWord.word, '..........')}
                </p>
              </div>
            </div>

            <div className="flex-1 lg:col-span-7 flex flex-col justify-between gap-3 min-h-0">
              <div className="flex flex-col gap-1.5 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#784421]">سینی مکعب‌ها:</span>
                  {selectedBlockIds.length > 0 && !solved && (
                    <button
                      type="button"
                      onClick={() => setSelectedBlockIds([])}
                      className="text-xs font-bold text-[#E8453C] flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>پاک کردن</span>
                    </button>
                  )}
                </div>
                <motion.div
                  animate={wrongShake ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                  transition={{ duration: 0.35 }}
                  className="min-h-[60px] sm:min-h-[72px] bg-[#FDE8D0] border-2 border-dashed border-[#C68B59] rounded-2xl p-2 flex flex-wrap items-center justify-center gap-2"
                >
                  {solved ? (
                    <motion.div
                      initial={{ scale: 0.78, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="relative bg-[#7AC943] text-white border-3 border-[#3F7D18] rounded-xl px-5 py-1.5 flex items-center gap-2"
                    >
                      <SparklePop active={solved} />
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <span className="text-2xl sm:text-4xl font-black leading-normal">
                        {activeWord.word}
                      </span>
                    </motion.div>
                  ) : selectedBlockIds.length === 0 ? (
                    <span className="text-xs sm:text-sm font-bold text-[#92400E]/70">
                      مکعب‌های درست را به ترتیب انتخاب کن...
                    </span>
                  ) : (
                    selectedBlockIds.map((id) => {
                      const b = pool.find((p) => p.id === id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleToggle(id)}
                          className="min-w-[54px] sm:min-w-[64px] min-h-[46px] sm:min-h-[54px] px-3 rounded-xl border-3 font-black text-2xl sm:text-3xl flex items-center justify-center gap-1 bg-[#FFD13B] text-[#1E293B] border-[#B45309]"
                        >
                          <span>{b?.text}</span>
                        </button>
                      );
                    })
                  )}
                </motion.div>
              </div>

              <div className="flex-1 min-h-0 flex flex-wrap items-center justify-center content-center gap-2.5 bg-[#FFF8EB] border-2 border-[#E2D4B7] rounded-2xl p-3">
                {pool.map((b) => {
                  const chosen = selectedBlockIds.includes(b.id);
                  return (
                    <motion.button
                      key={b.id}
                      type="button"
                      whileTap={chosen || solved ? undefined : { y: 3, scale: 0.94 }}
                      disabled={chosen || solved}
                      onClick={() => handleToggle(b.id)}
                      className={`min-w-[60px] sm:min-w-[74px] min-h-[54px] sm:min-h-[68px] px-3.5 rounded-2xl border-4 border-b-[6px] font-black text-2xl sm:text-3xl transition-colors ${
                        chosen
                          ? 'bg-slate-200 text-slate-400 border-slate-300 opacity-50'
                          : 'bg-[#FDE68A] hover:bg-[#FFD13B] text-[#1E293B] border-[#C68B59]'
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
