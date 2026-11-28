import React, { useEffect, useState } from 'react';
import { Lock, X, Plus, Trash2, Star, RotateCcw, ShieldCheck, User, BookOpen } from 'lucide-react';
import { SkillKey, useGameStore } from '../store/gameStore';
import {
  generateParentMathChallenge,
  MathChallenge,
  toPersianNumber,
  validateParentMathAnswer,
} from '../game/rules';
import { soundEngine } from '../audio/soundEngine';

const SKILL_LABELS: Array<{ key: SkillKey; label: string }> = [
  { key: 'synonyms', label: 'هم‌معنی‌ها' },
  { key: 'punctuation', label: 'نقطه‌گذاری و لحن' },
  { key: 'antonyms', label: 'متضادها (مخالف)' },
  { key: 'biPrefix', label: 'پیشوند «بی»' },
  { key: 'spelling', label: 'حروف هم‌صدا' },
  { key: 'tanvin', label: 'تنوین «ـاً»' },
  { key: 'dictation', label: 'دیکته‌ی مکعبی' },
  { key: 'comprehension', label: 'داستان و درک مطلب' },
  { key: 'reading', label: 'بلندخوانی (قرائت)' },
];

export function ParentGateModal() {
  const {
    parentPanelOpen,
    setParentPanelOpen,
    childName,
    setChildName,
    stationStars,
    subSectionProgress,
    skillStats,
    savedSentences,
    missedWords,
    customDictationWords,
    addCustomDictationWord,
    removeCustomDictationWord,
    resetAllProgress,
  } = useGameStore();

  const [unlocked, setUnlocked] = useState(false);
  const [challenge, setChallenge] = useState<MathChallenge>(() => generateParentMathChallenge());
  const [mathInput, setMathInput] = useState('');
  const [mathError, setMathError] = useState('');

  const [nameDraft, setNameDraft] = useState(childName);
  const [nameSaved, setNameSaved] = useState(false);

  const [newWord, setNewWord] = useState('');
  const [newSentence, setNewSentence] = useState('');
  const [wordError, setWordError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (parentPanelOpen) {
      setUnlocked(false);
      setChallenge(generateParentMathChallenge());
      setMathInput('');
      setMathError('');
      setConfirmReset(false);
      setNameDraft(childName);
      setNameSaved(false);
    }
  }, [parentPanelOpen, childName]);

  useEffect(() => {
    if (!parentPanelOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setParentPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [parentPanelOpen, setParentPanelOpen]);

  if (!parentPanelOpen) return null;

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateParentMathAnswer(challenge, mathInput)) {
      soundEngine.playComboDing(3);
      setUnlocked(true);
      setMathError('');
    } else {
      soundEngine.playSlinkyBoing();
      setMathError('پاسخ نادرست است. لطفاً حاصل جمع را دوباره وارد کنید.');
    }
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setChildName(nameDraft);
    setNameSaved(true);
    soundEngine.playComboDing(2);
    window.setTimeout(() => setNameSaved(false), 1800);
  };

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (newWord.trim().length < 2) {
      setWordError('لطفاً کلمه‌ای با حداقل ۲ حرف وارد کنید.');
      return;
    }
    addCustomDictationWord(newWord, newSentence);
    soundEngine.playComboDing(2);
    setNewWord('');
    setNewSentence('');
    setWordError('');
  };

  const stationRows = [
    { id: 'station1' as const, label: 'ایستگاه ۱: قطار هم‌معنی‌ها و نقطه‌گذاری' },
    { id: 'station2' as const, label: 'ایستگاه ۲: متضادها و پیشوند «بی»' },
    { id: 'station3' as const, label: 'ایستگاه ۳: املای هم‌صدا و تنوین «ـاً»' },
    { id: 'station4' as const, label: 'ایستگاه ۴: دیکته‌ی چوبی، داستان‌ها و شعر' },
  ];

  const rexSubSections = [
    { key: 'station4:dictation', label: 'دیکته' },
    { key: 'station4:stories', label: 'قصه و درک مطلب' },
    { key: 'station4:radar', label: 'رادار صداها' },
    { key: 'station4:poem', label: 'شعر ستاره' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="بخش والدین"
      onClick={() => setParentPanelOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFFDF5] border-4 border-[#C68B59] rounded-3xl p-5 sm:p-6 shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b-2 border-[#E2D4B7]">
          <div className="flex items-center gap-2.5">
            {unlocked ? (
              <ShieldCheck className="w-6 h-6 text-[#15803D]" />
            ) : (
              <Lock className="w-6 h-6 text-[#C68B59]" />
            )}
            <h2 className="text-xl sm:text-2xl font-black text-[#1E293B]">
              بخش والدین و مربیان
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setParentPanelOpen(false)}
            aria-label="بستن بخش والدین"
            className="w-11 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#1E293B] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!unlocked ? (
          /* Two-digit Math Gate */
          <form onSubmit={handleUnlock} className="py-6 flex flex-col items-center gap-4 text-center">
            <p className="text-base font-bold text-slate-700">
              برای ورود به گزارش پیشرفت و مدیریت دیکته، حاصل این جمع دو رقمی را وارد کنید:
            </p>
            <div
              dir="ltr"
              className="text-3xl sm:text-4xl font-black text-[#1E293B] bg-[#FEF3C7] border-2 border-[#F59E0B] rounded-2xl px-8 py-4 tabular-nums"
            >
              {toPersianNumber(challenge.a)} + {toPersianNumber(challenge.b)} = ?
            </div>

            <div className="w-full max-w-xs flex flex-col gap-2">
              <label htmlFor="parent-math-answer" className="text-sm font-bold text-slate-700">
                پاسخ جمع (اعداد فارسی یا انگلیسی):
              </label>
              <input
                id="parent-math-answer"
                type="text"
                inputMode="numeric"
                value={mathInput}
                onChange={(e) => setMathInput(e.target.value)}
                placeholder="مثلاً ۳۷"
                className="w-full min-h-[54px] px-4 rounded-xl border-2 border-[#CBD5E1] bg-white text-center text-2xl font-black text-[#1E293B]"
                autoFocus
              />
              {mathError && (
                <p className="text-sm font-bold text-[#E8453C]" role="alert">
                  {mathError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="toy-btn min-h-[56px] px-8 rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-base"
            >
              ورود به بخش والدین
            </button>
          </form>
        ) : (
          /* Unlocked Parent Dashboard */
          <div className="py-5 flex flex-col gap-6">
            {/* Child Name Personalization */}
            <section>
              <h3 className="text-lg font-black text-[#1E293B] mb-2 flex items-center gap-2">
                <User className="w-5 h-5 text-[#0369A1]" />
                <span>نام کودک (ذخیره‌شده روی دستگاه)</span>
              </h3>
              <form onSubmit={handleSaveName} className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="مثلاً: آرتین یا سارا"
                  aria-label="نام کوچک کودک"
                  className="flex-1 min-w-[180px] min-h-[46px] px-3.5 rounded-xl border-2 border-[#CBD5E1] bg-white font-bold text-sm text-[#1E293B]"
                />
                <button
                  type="submit"
                  className="toy-btn min-h-[46px] px-5 rounded-xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-sm"
                >
                  {nameSaved ? 'ذخیره شد ✓' : 'ذخیره نام'}
                </button>
              </form>
            </section>

            {/* Station Stars Report + Station 4 Sub-section breakdown */}
            <section className="pt-4 border-t-2 border-dashed border-[#E2D4B7]">
              <h3 className="text-lg font-black text-[#1E293B] mb-3">گزارش پیشرفت ایستگاه‌ها</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {stationRows.map((row) => {
                  const s = stationStars[row.id] ?? 0;
                  return (
                    <div
                      key={row.id}
                      className="bg-white border-2 border-[#E2D4B7] rounded-2xl p-3.5 flex items-center justify-between gap-2"
                    >
                      <span className="text-sm font-extrabold text-[#1E293B]">{row.label}</span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3].map((i) => (
                          <Star
                            key={i}
                            className={`w-5 h-5 ${
                              i <= s
                                ? 'text-[#F59E0B] fill-[#FFD13B]'
                                : 'text-slate-300 fill-slate-100'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-2xl p-3">
                <p className="text-xs font-black text-slate-700 mb-2">
                  وضعیت ۴ زیربخش مستقل ایستگاه ۴ (رکس):
                </p>
                <div className="flex flex-wrap gap-2">
                  {rexSubSections.map((sub) => {
                    const done = Boolean(subSectionProgress[sub.key]);
                    return (
                      <span
                        key={sub.key}
                        className={`px-2.5 py-1 rounded-xl text-xs font-extrabold border ${
                          done
                            ? 'bg-[#ECFCCB] text-[#3F6212] border-[#84CC16]'
                            : 'bg-white text-slate-500 border-slate-200'
                        }`}
                      >
                        {done ? '✓ ' : '○ '}
                        {sub.label}
                      </span>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 3-State Skill-by-Skill Report: First Try / With Hint / Needs Review */}
            <section className="pt-4 border-t-2 border-dashed border-[#E2D4B7]">
              <h3 className="text-lg font-black text-[#1E293B] mb-1">
                گزارش سه‌حالته‌ی مهارت‌های آموزشی
              </h3>
              <p className="text-xs font-bold text-slate-600 mb-3">
                تفکیک «درست در تلاش اول»، «حل با راهنما» و «نیاز به مرور» نشان می‌دهد کودک دقیقاً کجا به تمرین بیشتر نیاز دارد.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SKILL_LABELS.map((item) => {
                  const stat = skillStats[item.key] ?? {
                    correct: 0,
                    attempts: 0,
                    firstTry: 0,
                    withHint: 0,
                    needsReview: 0,
                  };
                  return (
                    <div
                      key={item.key}
                      className="bg-white border-2 border-[#E2D4B7] rounded-2xl p-3 flex flex-col gap-1.5"
                    >
                      <div className="text-xs font-black text-[#1E293B]">{item.label}</div>
                      {stat.attempts === 0 ? (
                        <div className="text-xs font-bold text-slate-400">هنوز تمرین نشده</div>
                      ) : (
                        <div className="flex flex-col gap-1 text-[11px] font-extrabold">
                          <div className="flex items-center justify-between text-[#15803D] bg-[#ECFCCB] rounded-lg px-2 py-0.5">
                            <span>درست در تلاش اول</span>
                            <span className="tabular-nums">{toPersianNumber(stat.firstTry)}</span>
                          </div>
                          <div className="flex items-center justify-between text-[#92400E] bg-[#FEF3C7] rounded-lg px-2 py-0.5">
                            <span>حل با راهنما</span>
                            <span className="tabular-nums">{toPersianNumber(stat.withHint)}</span>
                          </div>
                          <div className="flex items-center justify-between text-[#991B1B] bg-[#FEE2E2] rounded-lg px-2 py-0.5">
                            <span>نیاز به مرور</span>
                            <span className="tabular-nums">{toPersianNumber(stat.needsReview)}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Child's Written Sentences */}
            <section className="pt-4 border-t-2 border-dashed border-[#E2D4B7]">
              <h3 className="text-lg font-black text-[#1E293B] mb-2 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#7AC943]" />
                <span>جمله‌هایی که کودک نوشته است</span>
              </h3>
              {savedSentences.length === 0 ? (
                <p className="text-sm font-bold text-slate-500">
                  هنوز جمله‌ای در بخش جمله‌سازی ایستگاه ۴ ثبت نشده است.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {savedSentences.map((sent, idx) => (
                    <li
                      key={idx}
                      className="bg-[#ECFCCB] border border-[#84CC16] text-[#1E293B] rounded-xl px-3.5 py-2 text-sm font-bold"
                    >
                      «{sent}»
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Missed Spelling Words */}
            <section className="pt-4 border-t-2 border-dashed border-[#E2D4B7]">
              <h3 className="text-lg font-black text-[#1E293B] mb-2">
                کلمات نیازمند تمرین بیشتر (ذخیره‌شده در صندوقچه‌ی جادویی)
              </h3>
              {missedWords.length === 0 ? (
                <p className="text-sm font-bold text-slate-500">
                  در حال حاضر هیچ غلط املایی ثبت نشده است.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {missedWords.map((mw) => (
                    <div
                      key={mw.word}
                      className="bg-[#FEE2E2] border border-[#FCA5A5] text-[#991B1B] rounded-xl px-3.5 py-2 text-sm font-black"
                    >
                      {mw.word} · {toPersianNumber(mw.missCount)} بار خطا
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Custom Dictation Words for School Exam */}
            <section className="pt-4 border-t-2 border-dashed border-[#E2D4B7]">
              <h3 className="text-lg font-black text-[#1E293B] mb-2">
                تمرین خانه: افزودن کلمات دیکته‌ی دلخواه برای آزمون مدرسه
              </h3>
              <p className="text-xs font-bold text-slate-500 mb-3">
                همه‌ی کلمات اضافه‌شده با برچسب «تمرین خانه» به‌صورت خودکار به مکعب‌های چوبی تقسیم شده و بدون محدودیت تعداد، در ابتدای ایستگاه ۴ تمرین داده می‌شوند.
              </p>

              <form onSubmit={handleAddWord} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-3">
                <input
                  type="text"
                  value={newWord}
                  onChange={(e) => setNewWord(e.target.value)}
                  placeholder="کلمه‌ی دیکته (مثلاً: مهربانی)"
                  aria-label="کلمه‌ی دیکته‌ی دلخواه"
                  className="sm:col-span-4 min-h-[48px] px-3.5 rounded-xl border-2 border-[#CBD5E1] bg-white font-bold text-sm text-[#1E293B]"
                />
                <input
                  type="text"
                  value={newSentence}
                  onChange={(e) => setNewSentence(e.target.value)}
                  placeholder="جمله‌ی راهنما (اختیاری)"
                  aria-label="جمله‌ی راهنما"
                  className="sm:col-span-5 min-h-[48px] px-3.5 rounded-xl border-2 border-[#CBD5E1] bg-white font-bold text-sm text-[#1E293B]"
                />
                <button
                  type="submit"
                  className="toy-btn sm:col-span-3 min-h-[48px] px-4 rounded-xl bg-[#7AC943] hover:bg-[#6AB835] text-white border-b-4 border-[#3F7D18] font-black text-sm flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن</span>
                </button>
              </form>

              {wordError && (
                <p className="text-xs font-bold text-[#E8453C] mb-2" role="alert">
                  {wordError}
                </p>
              )}

              {customDictationWords.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {customDictationWords.map((item) => (
                    <li
                      key={item.id}
                      className="bg-white border border-[#E2D4B7] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-black text-base text-[#1E293B]">{item.word}</span>
                        <span className="text-xs font-bold text-slate-500 mr-2">
                          ({item.blocks.join(' + ')})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCustomDictationWord(item.id)}
                        aria-label={`حذف کلمه‌ی ${item.word}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-[#E8453C] hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Danger Zone: Reset Progress */}
            <section className="pt-4 border-t-2 border-dashed border-[#E2D4B7] flex items-center justify-between gap-3">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="text-sm font-bold text-slate-500 hover:text-[#E8453C] flex items-center gap-1.5"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>بازنشانی کل پیشرفت بازی</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-[#E8453C]">مطمئن هستید؟</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllProgress();
                      setConfirmReset(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#E8453C] text-white text-xs font-black"
                  >
                    بله، پاک شود
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-bold"
                  >
                    انصراف
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
