import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Mail, Trash2, Volume2, X } from 'lucide-react';
import { TopHud } from '../ui/TopHud';
import { CharacterGuideBar, CharacterMood, WoodyCharacter } from '../characters/ToyCharacters';
import { SparklePop } from '../ui/SparklePop';
import { AmbientSkyRoom } from '../ui/AmbientSkyRoom';
import { emitCoinFly, emitStarFly } from '../ui/GameJuiceOverlay';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import {
  checkSentencePostmanOrder,
  createRandomSeed,
  formatChildName,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

interface PostmanItem {
  id: string;
  level: 1 | 2;
  chunks: string[];
  mark: '.' | '؟';
  fullSentence: string;
}

const POSTMAN_LETTERS: PostmanItem[] = [
  {
    id: 'post-1',
    level: 1,
    chunks: ['خرس کوچولو', 'دست‌هایش را', 'خوب شست'],
    mark: '.',
    fullSentence: 'خرس کوچولو دست‌هایش را خوب شست.',
  },
  {
    id: 'post-2',
    level: 1,
    chunks: ['چرا خدا', 'به ما', 'گوش داده است'],
    mark: '؟',
    fullSentence: 'چرا خدا به ما گوش داده است؟',
  },
  {
    id: 'post-3',
    level: 1,
    chunks: ['معلّم', 'با سبدِ هویج', 'وارد کلاس شد'],
    mark: '.',
    fullSentence: 'معلّم با سبدِ هویج وارد کلاس شد.',
  },
  {
    id: 'post-4',
    level: 2,
    chunks: ['آیا', 'میکروب‌ها', 'موجوداتِ', 'خطرناکی هستند'],
    mark: '؟',
    fullSentence: 'آیا میکروب‌ها موجوداتِ خطرناکی هستند؟',
  },
  {
    id: 'post-5',
    level: 2,
    chunks: ['حنایی', 'در گودالِ آب', 'خودش را', 'تمیز شست'],
    mark: '.',
    fullSentence: 'حنایی در گودالِ آب خودش را تمیز شست.',
  },
  {
    id: 'post-6',
    level: 2,
    chunks: ['اگر گوش', 'نداشتیم', 'چه اتّفاقی', 'می‌افتاد'],
    mark: '؟',
    fullSentence: 'اگر گوش نداشتیم چه اتّفاقی می‌افتاد؟',
  },
];

export function SentencePostman() {
  const {
    addCoins,
    completeSubSection,
    recordSkillResult,
    childName,
    setLastActivity,
    setScreen,
  } = useGameStore();
  const shouldReduceMotion = useReducedMotion();

  const [seed] = useState(() => createRandomSeed());
  const [letterIdx, setLetterIdx] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [sentenceBuilt, setSentenceBuilt] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [wrongShake, setWrongShake] = useState(false);
  const [doneAll, setDoneAll] = useState(false);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [message, setMessage] = useState(
    'تکه‌های جمله رو به ترتیب بچین، بلند بخونش، بعد نامه رو بنداز توی صندوقِ خبر (.) یا پرسش (؟)!',
  );

  const item = POSTMAN_LETTERS[letterIdx];

  const chunkPool = useMemo(() => {
    const raw = item.chunks.map((text, idx) => ({ id: idx, text }));
    return shuffleArray(raw, seed + letterIdx * 23 + 7);
  }, [item, letterIdx, seed]);

  useEffect(() => {
    setLastActivity({
      screen: 'sentence-postman',
      label: 'پستچیِ جمله‌ها',
    });
  }, [setLastActivity]);

  const handleToggleChunk = (id: number) => {
    if (sentenceBuilt) return;
    soundEngine.playWoodClick();
    if (selectedIds.includes(id)) {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setWrongShake(false);
      return;
    }
    const next = [...selectedIds, id];
    setSelectedIds(next);
    setWrongShake(false);

    if (next.length === item.chunks.length) {
      const texts = next.map((cid) => chunkPool.find((c) => c.id === cid)?.text ?? '');
      if (checkSentencePostmanOrder(texts, item.chunks)) {
        setSentenceBuilt(true);
        setMood('happy');
        soundEngine.playComboDing(3);
        setMessage(
          'آفرین! جمله درست ساخته شد! حالا بلند بخونش و بنداز توی صندوقِ «خبر (.)» یا «پرسش (؟)»!',
        );
      } else {
        setWrongShake(true);
        setMood('hint');
        soundEngine.playSlinkyBoing();
        setMessage('ترتیب تکه‌ها هنوز کامل نیست؛ روی تکه‌ی جابه‌جا (×) بزن تا جایش را عوض کنی!');
      }
    }
  };

  const handleDeliverMailbox = (boxMark: '.' | '؟') => {
    if (!sentenceBuilt || delivered) return;
    if (boxMark === item.mark) {
      setDelivered(true);
      setMood('happy');
      addCoins(15);
      emitCoinFly(null, 4);
      recordSkillResult('punctuation', true, 'firstTry');
      soundEngine.playComboDing(5);
      setMessage(
        `نامه به مقصد رسید! «${item.fullSentence}» یک جمله‌ی ${boxMark === '.' ? 'خبری (.)' : 'پرسشی (؟)'} است.`,
      );
    } else {
      recordSkillResult('punctuation', false, 'needsReview');
      setWrongShake(true);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setMessage('ببین جمله سؤال می‌پرسه یا خبر می‌ده؟ صندوق دیگه رو امتحان کن!');
      window.setTimeout(() => setWrongShake(false), 400);
    }
  };

  const handleNextLetter = () => {
    soundEngine.playWoodClick();
    setSelectedIds([]);
    setSentenceBuilt(false);
    setDelivered(false);
    setWrongShake(false);
    setMood('idle');
    if (letterIdx + 1 < POSTMAN_LETTERS.length) {
      setLetterIdx((i) => i + 1);
      setMessage(
        POSTMAN_LETTERS[letterIdx + 1].level === 2
          ? 'سطح ۲! این نامه تکه‌های بیشتری داره؛ با دقّت بچین و نشانه‌اش رو انتخاب کن!'
          : 'نامه‌ی بعدی رسید! تکه‌ها رو به ترتیب بچین.',
      );
    } else {
      completeSubSection('sentence-postman');
      emitStarFly(null, 3);
      setDoneAll(true);
      soundEngine.playStageFanfare();
      setMessage(
        `هورا ${formatChildName(childName)}! همه‌ی نامه‌ها سالم به مقصد رسیدند!`,
      );
    }
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="پستچیِ جمله‌ها" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2.5 flex flex-col gap-2 sm:gap-3 overflow-hidden">
        <CharacterGuideBar
          character="woody"
          mood={mood}
          message={message}
          onPlayWoodyGuide={() =>
            soundEngine.speakPersian(item.fullSentence, {
              character: 'woody',
              clipId: `items/post_${item.id}`,
            })
          }
        />

        {doneAll ? (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#4AA9E6] rounded-[26px] p-5 text-center shadow-xl flex flex-col items-center justify-center gap-4">
            <span className="text-6xl" aria-hidden="true">📮🎉</span>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B]">
              همه‌ی نامه‌های پستچی به مقصد رسید!
            </h2>
            <p className="reading-text text-sm sm:text-base text-slate-700 max-w-md">
              آفرین قهرمان! همه‌ی جمله‌ها رو درست ساختی و به صندوق درست رسوندی!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setScreen('hub')}
                className="toy-btn btn-sheen min-h-[48px] px-6 rounded-2xl bg-[#FFD13B] text-[#0F172A] border-b-4 border-[#B45309] font-black text-base"
              >
                بازگشت به منو
              </button>
              <button
                type="button"
                onClick={() => {
                  setLetterIdx(0);
                  setSelectedIds([]);
                  setSentenceBuilt(false);
                  setDelivered(false);
                  setDoneAll(false);
                }}
                className="toy-btn min-h-[48px] px-6 rounded-2xl bg-[#4AA9E6] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-base"
              >
                بازی دوباره
              </button>
            </div>
          </section>
        ) : (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#4AA9E6] rounded-[24px] sm:rounded-[26px] p-3 sm:p-5 shadow-xl flex flex-col justify-center gap-3 sm:gap-5 relative">
            {/* Header Strip */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 sm:gap-2.5">
                <div className="hidden sm:block shrink-0">
                  <WoodyCharacter mood={mood} size={64} />
                </div>
                <div>
                  <span className="inline-block text-[11px] sm:text-xs font-black bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B] px-2.5 py-0.5 rounded-lg">
                    سطح {toPersianNumber(item.level)} • نامه‌ی {toPersianNumber(letterIdx + 1)} از{' '}
                    {toPersianNumber(POSTMAN_LETTERS.length)}
                  </span>
                  <h2 className="text-xs sm:text-lg font-black text-[#1E293B] mt-0.5">
                    {sentenceBuilt
                      ? 'قدم ۲: جمله رو بلند بخون و بندازش توی صندوق درست!'
                      : 'قدم ۱: تکه‌های نامه رو از راست به چپ کنار هم بچین'}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  soundEngine.speakPersian(item.fullSentence, {
                    character: 'woody',
                    clipId: `items/post_${item.id}`,
                  })
                }
                className="toy-btn btn-sheen min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-[#4AA9E6] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs sm:text-sm flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" />
                <span>بشنو جمله</span>
              </button>
            </div>

            {/* Envelope Sentence Tray — Always Single Horizontal RTL Line */}
            <motion.div
              animate={wrongShake && !shouldReduceMotion ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              className="shrink-0 relative bg-[#FEF9C3] border-4 border-dashed border-[#F59E0B] rounded-2xl p-2.5 sm:p-4 flex flex-col gap-1.5 sm:gap-2"
            >
              <SparklePop active={delivered} />

              {/* Animated Postage Wax Seal Stamp popping when sentence is built */}
              {sentenceBuilt && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { scale: 2.1, rotate: -22, opacity: 0 }}
                  animate={{ scale: 1, rotate: -8, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                  className="pointer-events-none absolute -top-3.5 left-3 z-20 px-2.5 py-1 rounded-xl bg-[#E8453C] text-white border-2 border-[#FEF08A] shadow-md text-[10px] sm:text-xs font-black flex items-center gap-1"
                >
                  <span aria-hidden="true">{delivered ? '✅' : '📮'}</span>
                  <span>{delivered ? 'ارسال شد!' : 'مُهر آماده!'}</span>
                </motion.div>
              )}

              {/* Flying envelope swooping out on delivery */}
              {delivered && !shouldReduceMotion && (
                <motion.span
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }}
                  animate={{ x: -90, y: 55, scale: 0.45, opacity: 0, rotate: -18 }}
                  transition={{ duration: 0.75, ease: 'easeInOut' }}
                  className="pointer-events-none absolute left-1/2 top-1/2 z-30 text-4xl"
                  aria-hidden="true"
                >
                  ✉️
                </motion.span>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-black text-[#92400E] flex items-center gap-1">
                  <Mail className="w-4 h-4" />
                  <span>روی پاکت نامه (از راست به چپ کنار هم):</span>
                </span>
                {selectedIds.length > 0 && !sentenceBuilt && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedIds([]);
                      setWrongShake(false);
                    }}
                    className="min-h-[32px] sm:min-h-[36px] px-2.5 rounded-lg bg-white border border-[#E8453C] text-[11px] sm:text-xs font-black text-[#E8453C] flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>پاک کردن</span>
                  </button>
                )}
              </div>

              <div
                dir="rtl"
                data-testid="envelope-horizontal-line"
                className="w-full min-h-[62px] sm:min-h-[76px] notebook-paper rounded-xl border-2 border-[#E2D4B7] px-2 sm:px-4 py-2 sm:py-3 flex flex-nowrap items-center justify-center gap-1 sm:gap-2 overflow-x-auto"
              >
                {item.chunks.map((_, slotIdx) => {
                  const chosenId = selectedIds[slotIdx];
                  const chunk =
                    chosenId !== undefined
                      ? chunkPool.find((x) => x.id === chosenId)
                      : undefined;

                  if (!chunk) {
                    return (
                      <div
                        key={`slot-${slotIdx}`}
                        className="min-h-[38px] sm:min-h-[46px] min-w-[54px] sm:min-w-[96px] px-1.5 sm:px-3.5 rounded-xl border-2 border-dashed border-[#CBD5E1] bg-white/80 text-slate-400 font-black text-[11px] sm:text-sm flex items-center justify-center whitespace-nowrap shrink-0"
                      >
                        تکه‌ی {toPersianNumber(slotIdx + 1)}
                      </div>
                    );
                  }

                  return (
                    <motion.button
                      key={`filled-${chunk.id}`}
                      type="button"
                      layout={!shouldReduceMotion}
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.85, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      disabled={sentenceBuilt}
                      onClick={() => handleToggleChunk(chunk.id)}
                      className={`relative min-h-[38px] sm:min-h-[46px] px-2 sm:px-3.5 rounded-xl border-2 font-black text-xs sm:text-xl flex items-center gap-1 whitespace-nowrap shrink-0 ${
                        sentenceBuilt
                          ? 'bg-[#DCFCE7] border-[#22C55E] text-[#14532D]'
                          : wrongShake
                            ? 'bg-[#FEE2E2] border-[#E8453C] text-[#991B1B]'
                            : 'bg-[#E0F2FE] border-[#4AA9E6] text-[#0F172A]'
                      }`}
                    >
                      <span>{chunk.text}</span>
                      {!sentenceBuilt && (
                        <span
                          className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-[#1E293B] text-white flex items-center justify-center shrink-0"
                          aria-hidden="true"
                        >
                          <X className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                        </span>
                      )}
                    </motion.button>
                  );
                })}

                <div
                  className={`min-h-[38px] sm:min-h-[46px] w-8 sm:w-11 rounded-xl border-2 font-black text-sm sm:text-2xl flex items-center justify-center shrink-0 transition-colors ${
                    delivered
                      ? 'bg-[#7AC943] border-[#3F7D18] text-white shadow-sm'
                      : sentenceBuilt
                        ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309] animate-pulse'
                        : 'bg-white/80 border-dashed border-[#CBD5E1] text-slate-300'
                  }`}
                  aria-label={delivered ? `نشانه ${item.mark}` : 'جای نشانه‌ی پایان جمله'}
                >
                  {delivered ? item.mark : '؟/.'}
                </div>
              </div>
            </motion.div>

            {/* Step 1 Pool vs Step 2 Mailboxes */}
            {!sentenceBuilt ? (
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 bg-[#E0F2FE]/65 border-2 border-[#7DD3FC] rounded-2xl p-3 sm:p-4">
                {chunkPool.map((c) => {
                  const used = selectedIds.includes(c.id);
                  return (
                    <motion.button
                      key={c.id}
                      type="button"
                      whileHover={used || shouldReduceMotion ? undefined : { y: -3, scale: 1.04 }}
                      whileTap={used ? undefined : { scale: 0.95 }}
                      disabled={used}
                      onClick={() => handleToggleChunk(c.id)}
                      className={`toy-btn min-h-[48px] sm:min-h-[54px] px-3.5 sm:px-4 rounded-2xl border-3 border-b-[6px] font-black text-base sm:text-2xl transition-colors ${
                        used
                          ? 'bg-slate-200 text-slate-400 border-slate-300 opacity-50'
                          : 'bg-white hover:bg-[#FEF3C7] text-[#1E293B] border-[#4AA9E6]'
                      }`}
                    >
                      {c.text}
                    </motion.button>
                  );
                })}
              </div>
            ) : delivered ? (
              <motion.div
                initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-[#ECFCCB] border-3 border-[#7AC943] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0" />
                  <p className="reading-text text-sm sm:text-xl text-[#14532D]">
                    «{item.fullSentence}»
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleNextLetter}
                  className="toy-btn btn-sheen min-h-[44px] sm:min-h-[48px] px-5 sm:px-6 rounded-2xl bg-[#7AC943] text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-1.5 shrink-0"
                >
                  <span>نامه‌ی بعدی</span>
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { y: -4, scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleDeliverMailbox('.')}
                  className="toy-btn min-h-[76px] sm:min-h-[88px] p-3 sm:p-4 rounded-2xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0F172A] border-4 border-[#4AA9E6] border-b-[7px] font-black text-base sm:text-2xl flex flex-col items-center justify-center gap-1 shadow-md"
                >
                  <span className="text-2xl sm:text-3xl" aria-hidden="true">📬</span>
                  <span>صندوق خبر (.)</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { y: -4, scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleDeliverMailbox('؟')}
                  className="toy-btn min-h-[76px] sm:min-h-[88px] p-3 sm:p-4 rounded-2xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#0F172A] border-4 border-[#F59E0B] border-b-[7px] font-black text-base sm:text-2xl flex flex-col items-center justify-center gap-1 shadow-md"
                >
                  <span className="text-2xl sm:text-3xl" aria-hidden="true">📮</span>
                  <span>صندوق پرسش (؟)</span>
                </motion.button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
