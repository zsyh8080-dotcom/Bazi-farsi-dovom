import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Volume2,
  Mic,
  Square,
  Play,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { TopHud } from '../ui/TopHud';
import { CharacterGuideBar, CharacterMood, RexCharacter } from '../characters/ToyCharacters';
import { AmbientSkyRoom } from '../ui/AmbientSkyRoom';
import { emitCoinFly } from '../ui/GameJuiceOverlay';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import { formatChildName, toPersianNumber } from '../../game/rules';

interface ReadingPassage {
  id: string;
  clipPath: string;
  title: string;
  lessonLabel: string;
  chunks: string[];
  soloSentences: [string, string];
}

const READING_PASSAGES: ReadingPassage[] = [
  {
    id: 'read-1',
    clipPath: 'read_1',
    title: 'خرس کوچولو و میکروب‌ها',
    lessonLabel: 'درس ۳ • صفحه ۱۶ و ۱۷',
    chunks: [
      'یک روز صبحِ زود، خرس کوچولو چوبی برداشت',
      'تا با میکروب‌ها بجنگد.',
      'بچّه‌فیل گفت: اگر می‌خواهی با میکروب‌ها بجنگی،',
      'باید اوّل دست‌هایت را خوب بشویی.',
    ],
    soloSentences: [
      'میکروب‌ها در جاهای کثیف زندگی می‌کنند.',
      'پس برای جنگیدن با آن‌ها، بهتر است همیشه خود را پاکیزه نگه داری.',
    ],
  },
  {
    id: 'read-2',
    clipPath: 'read_2',
    title: 'حکایت راه سلامتی',
    lessonLabel: 'درس ۳ • صفحه ۲۱',
    chunks: [
      'روزی پزشکی نزد پیامبر گرامی(ص) رفت و گفت:',
      'مدّتی است که مردم برای درمان، پیش من نمی‌آیند.',
      'پیامبر(ص) فرمودند: به مردم گفته‌ام تا گرسنه نشده‌اند چیزی نخورند',
      'و پیش از سیر شدن، دست از غذا بکشند.',
    ],
    soloSentences: [
      'پزشک با شنیدن این سخن لبخندی زد و گفت:',
      'آری، به راستی که راز تندرستی مردم در همین است.',
    ],
  },
  {
    id: 'read-3',
    clipPath: 'read_3',
    title: 'مدرسه‌ی خرگوش‌ها',
    lessonLabel: 'درس ۴ • صفحه ۲۳ تا ۲۵',
    chunks: [
      'بچّه‌خرگوش‌ها در کلاس، منتظر معلّم بودند.',
      'معلّم با سبدِ هویج وارد کلاس شد و پرسید:',
      'بچّه‌ها فکر می‌کنید چرا خدا به ما گوش داده است؟',
      'دُم‌پنبه‌ای گفت: باید گوش‌هایمان را همیشه تمیز نگه داریم.',
    ],
    soloSentences: [
      'داشتن گوش‌های سالم خیلی مهم است.',
      'ما از صدای پرنده‌ها و سرود خواندن بچّه‌ها لذّت می‌بریم.',
    ],
  },
  {
    id: 'read-4',
    clipPath: 'read_4',
    title: 'تمیز باش و عزیز باش (حنایی)',
    lessonLabel: 'درس ۴ • صفحه ۲۸ تا ۳۰',
    chunks: [
      'حنایی از شست‌وشو بدش می‌آمد و حمّام نمی‌رفت.',
      'پرنده‌های همسایه او را بلند کردند و در گودال آب انداختند.',
      'حنایی خودش را خوب شست و پرهایش تمیز و زیبا شد.',
      'همیشه پاکیزه باش تا پیش همه عزیز باشی.',
    ],
    soloSentences: [
      'خال‌خالی گفت: به‌به حنایی، چقدر زیبا و خوشگل شدی!',
      'حنایی تصمیم گرفت همیشه پاکیزه و تمیز بماند.',
    ],
  },
];

type ReadStep = 1 | 2 | 3;

export function RexReadingStudio() {
  const {
    addCoins,
    completeSubSection,
    recordSkillResult,
    childName,
    setLastActivity,
    setScreen,
  } = useGameStore();
  const shouldReduceMotion = useReducedMotion();

  const timersRef = useRef<number[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      soundEngine.stopActiveClips();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const [passageIdx, setPassageIdx] = useState(0);
  const [step, setStep] = useState<ReadStep>(1);
  const [completedSteps, setCompletedSteps] = useState<{ 1: boolean; 2: boolean; 3: boolean }>({
    1: false,
    2: false,
    3: false,
  });
  const [highlightChunkIdx, setHighlightChunkIdx] = useState<number | null>(null);
  const [togetherChunkIdx, setTogetherChunkIdx] = useState(0);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [message, setMessage] = useState(
    'خوش اومدی به صداخانه‌ی رکس! ۳ چراغ ضبط‌صوت رو با گوش دادن، با هم خواندن و بلندخوانی روشن کن!',
  );

  // Optional on-device recording (never leaves the browser!)
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [passageFinished, setPassageFinished] = useState(false);

  const passage = READING_PASSAGES[passageIdx];

  useEffect(() => {
    setLastActivity({
      screen: 'rex-studio',
      label: 'صداخانه‌ی رکس (تمرین بلندخوانی)',
    });
    soundEngine.preloadStaticVoice(passage.clipPath);
  }, [passage.clipPath, setLastActivity]);

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  const handlePlayModelPassage = () => {
    clearTimers();
    setMood('talking');
    setHighlightChunkIdx(0);
    soundEngine.playStaticVoice(passage.clipPath, passage.chunks.join(' '), {
      character: 'rex',
      onEnded: () => {
        setHighlightChunkIdx(null);
        setMood('happy');
        setCompletedSteps((prev) => ({ ...prev, 1: true }));
        setMessage('چراغ ۱ روشن شد! حالا برو به مرحله‌ی ۲ (با هم بخونیم)!');
      },
    });
    // Sync visual chunk highlights smoothly across the passage
    schedule(() => setHighlightChunkIdx(1), 2800);
    schedule(() => setHighlightChunkIdx(2), 5600);
    schedule(() => setHighlightChunkIdx(3), 8600);
    schedule(() => {
      setHighlightChunkIdx(null);
      setCompletedSteps((prev) => ({ ...prev, 1: true }));
      setMood('happy');
    }, 12500);
  };

  const handleReadTogetherNext = () => {
    soundEngine.playComboDing(2);
    if (togetherChunkIdx + 1 < passage.chunks.length) {
      const nextIdx = togetherChunkIdx + 1;
      setTogetherChunkIdx(nextIdx);
      setMessage('عالی خواندی! حالا تکه‌ی بعدی رو بشنو و بلند تکرار کن.');
    } else {
      setCompletedSteps((prev) => ({ ...prev, 2: true }));
      setMood('happy');
      soundEngine.playComboDing(4);
      setMessage('چراغ ۲ روشن شد! حالا برو به مرحله‌ی ۳ و خودت ۲ جمله رو بلند بخون!');
      setStep(3);
    }
  };

  const handleToggleRecording = async () => {
    setMicNote(null);
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMicNote('میکروفون در این مرورگر در دسترس نیست، اما می‌تونی بدون ضبط هم بلند بخونی و دکمه‌ی سبز رو بزنی!');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
        setRecordedAudioUrl(URL.createObjectURL(blob));
        setMessage('صدایت ضبط شد! دکمه‌ی «شنیدن صدای خودم» رو بزن تا گوش بدی.');
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setMessage('🔴 در حال ضبط روی دستگاه خودت... با صدای رسا بخون و بعد «توقف» رو بزن!');
    } catch {
      setMicNote('اجازه‌ی میکروفون داده نشد؛ اشکالی نداره، با صدای بلند بخون و دکمه‌ی «بلند خواندم» رو بزن!');
    }
  };

  const handlePlaySelfRecording = () => {
    if (!recordedAudioUrl) return;
    const audio = new Audio(recordedAudioUrl);
    audio.play().catch(() => {});
  };

  const handleFinishPassage = () => {
    setCompletedSteps({ 1: true, 2: true, 3: true });
    setPassageFinished(true);
    setMood('happy');
    recordSkillResult('reading', true, 'firstTry');
    completeSubSection('rex-studio');
    addCoins(20);
    emitCoinFly(null, 5);
    soundEngine.playStageFanfare();
    setMessage(
      `هورا ${formatChildName(childName)}! هر ۳ چراغ ضبط‌صوت رکس روشن شد و جایزه‌ی «ضبط‌صوت رکس» توی اتاقت باز شد!`,
    );
  };

  const selectPassage = (idx: number) => {
    clearTimers();
    soundEngine.stopActiveClips();
    soundEngine.playWoodClick();
    setPassageIdx(idx);
    setStep(1);
    setCompletedSteps({ 1: false, 2: false, 3: false });
    setHighlightChunkIdx(null);
    setTogetherChunkIdx(0);
    setPassageFinished(false);
    setMicNote(null);
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
    setMessage(`متن «${READING_PASSAGES[idx].title}» آماده است! از مرحله‌ی ۱ شروع کن.`);
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="صداخانه‌ی رکس • تمرین بلندخوانی" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2.5 overflow-hidden">
        <CharacterGuideBar
          character="rex"
          mood={mood}
          message={message}
          onPlayWoodyGuide={() =>
            soundEngine.playStaticVoice(passage.clipPath, passage.chunks.join(' '), {
              character: 'rex',
            })
          }
        />

        {/* Compact 2×2 / 4-col Passage Selector Tabs */}
        <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#FFFDF5]/95 border-3 border-[#4AA9E6] rounded-2xl p-1.5 sm:p-2 shadow-sm">
          {READING_PASSAGES.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPassage(idx)}
              className={`min-h-[34px] sm:min-h-[40px] px-2 sm:px-3 rounded-xl font-black text-[11px] sm:text-xs truncate transition-colors ${
                passageIdx === idx
                  ? 'bg-[#0284C7] text-white shadow-xs'
                  : 'bg-[#E0F2FE] text-[#0F172A] hover:bg-[#BAE6FD]'
              }`}
            >
              {toPersianNumber(idx + 1)}. {p.title}
            </button>
          ))}
        </div>

        {/* Rex Studio Console with 3 Tape-Recorder Indicator Lamps & Live VU Meter */}
        <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#0284C7] rounded-[22px] sm:rounded-[26px] p-2.5 sm:p-4 shadow-xl flex flex-col gap-2 sm:gap-3">
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 bg-[#E0F2FE] border-2 border-[#7DD3FC] rounded-2xl px-3 py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hidden sm:block shrink-0">
                <RexCharacter mood={mood} size={62} />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] sm:text-xs font-black text-[#0369A1] block">
                  {passage.lessonLabel}
                </span>
                <h2 className="font-display text-sm sm:text-xl text-[#0F172A] truncate">
                  {passage.title}
                </h2>
              </div>
            </div>

            {/* Live Studio VU Meter + 3 Tape-Recorder Lamps */}
            <div className="flex items-center gap-2 bg-[#0F172A] rounded-xl sm:rounded-2xl px-2.5 sm:px-3.5 py-1.5 border-2 border-[#475569] shrink-0">
              {/* Animated Studio Equalizer Bars */}
              <div className="flex items-end gap-0.5 h-5 w-7 justify-center" aria-hidden="true">
                {[0, 1, 2, 3].map((bar) => (
                  <motion.span
                    key={bar}
                    animate={
                      (mood === 'talking' || isRecording) && !shouldReduceMotion
                        ? { height: ['20%', '95%', '35%', '80%', '20%'] }
                        : { height: '24%' }
                    }
                    transition={{
                      duration: 0.55,
                      repeat: mood === 'talking' || isRecording ? Infinity : 0,
                      delay: bar * 0.11,
                    }}
                    className={`w-1 rounded-full ${
                      isRecording ? 'bg-[#EF4444]' : mood === 'talking' ? 'bg-[#38BDF8]' : 'bg-slate-600'
                    }`}
                  />
                ))}
              </div>
              <span className="hidden sm:inline text-xs font-black text-[#E2E8F0]">چراغ‌ها:</span>
              {([1, 2, 3] as const).map((lampNum) => {
                const lit = completedSteps[lampNum];
                return (
                  <motion.span
                    key={lampNum}
                    animate={lit && !shouldReduceMotion ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 font-black text-[11px] sm:text-xs flex items-center justify-center ${
                      lit
                        ? 'bg-[#7AC943] border-[#FEF08A] text-white shadow-[0_0_12px_#7AC943]'
                        : 'bg-slate-700 border-slate-500 text-slate-300'
                    }`}
                  >
                    {toPersianNumber(lampNum)}
                  </motion.span>
                );
              })}
            </div>
          </div>

          {/* 3-Step Switcher */}
          <div className="shrink-0 grid grid-cols-3 gap-1.5 sm:gap-2">
            {(
              [
                { id: 1, label: '۱. برام بخون' },
                { id: 2, label: '۲. با هم بخونیم' },
                { id: 3, label: '۳. خودم می‌خونم' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  clearTimers();
                  soundEngine.playWoodClick();
                  setStep(s.id);
                }}
                className={`min-h-[40px] sm:min-h-[46px] px-2 rounded-xl sm:rounded-2xl border-3 border-b-[4px] font-black text-[11px] sm:text-base flex items-center justify-center gap-1 transition-colors ${
                  step === s.id
                    ? 'bg-[#FFD13B] text-[#0F172A] border-[#B45309]'
                    : completedSteps[s.id]
                      ? 'bg-[#ECFCCB] text-[#14532D] border-[#7AC943]'
                      : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {completedSteps[s.id] && <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#15803D] shrink-0" />}
                <span className="truncate">{s.label}</span>
              </button>
            ))}
          </div>

          {/* STEP 1: Listen & Follow Synchronized Highlight */}
          {step === 1 && (
            <div className="flex-1 min-h-0 bg-[#FFF8EB] border-3 border-[#E2D4B7] rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3 overflow-hidden">
              <div className="shrink-0 flex items-center justify-between gap-2">
                <span className="text-[11px] sm:text-sm font-black text-[#784421]">
                  گام ۱: گوش بده و خطِ رنگی رو دنبال کن:
                </span>
                <button
                  type="button"
                  onClick={handlePlayModelPassage}
                  className="toy-btn btn-sheen min-h-[38px] sm:min-h-[44px] px-3.5 sm:px-5 rounded-xl sm:rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-4 border-[#991B1B] font-black text-xs sm:text-base flex items-center gap-1.5 shrink-0"
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>برام بخون</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 flex flex-col justify-center gap-1.5 sm:gap-2">
                {passage.chunks.map((chunk, idx) => (
                  <p
                    key={idx}
                    className={`reading-text text-sm sm:text-xl leading-relaxed rounded-xl sm:rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 transition-all ${
                      highlightChunkIdx === idx
                        ? 'bg-[#FEF08A] text-[#0F172A] border-2 border-[#F59E0B] shadow-sm scale-[1.01]'
                        : 'notebook-paper text-[#1E293B] border border-[#E2D4B7]'
                    }`}
                  >
                    {chunk}
                  </p>
                ))}
              </div>

              <div className="shrink-0 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setCompletedSteps((prev) => ({ ...prev, 1: true }));
                    setStep(2);
                    setTogetherChunkIdx(0);
                    soundEngine.playWoodClick();
                  }}
                  className="toy-btn btn-sheen min-h-[40px] sm:min-h-[46px] px-4 sm:px-5 rounded-xl sm:rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-xs sm:text-base flex items-center gap-1.5"
                >
                  <span>بریم گام ۲: با هم بخونیم</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Chunk-by-Chunk Echo Reading */}
          {step === 2 && (
            <div className="flex-1 min-h-0 bg-[#FEF9C3]/65 border-3 border-[#F59E0B] rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center gap-3 sm:gap-4 text-center overflow-hidden">
              <span className="text-xs sm:text-sm font-black text-[#92400E] bg-white px-3 py-1 rounded-xl border border-[#F59E0B]">
                تکه‌ی {toPersianNumber(togetherChunkIdx + 1)} از {toPersianNumber(passage.chunks.length)} • بشنو و بلند تکرار کن!
              </span>

              <div className="notebook-paper border-3 border-[#C68B59] rounded-2xl px-4 sm:px-5 py-4 max-w-2xl w-full shadow-sm">
                <p className="reading-text text-lg sm:text-3xl text-[#0F172A]">
                  «{passage.chunks[togetherChunkIdx]}»
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() =>
                    soundEngine.speakPersian(passage.chunks[togetherChunkIdx], {
                      character: 'rex',
                      slow: true,
                    })
                  }
                  className="toy-btn min-h-[46px] px-4 sm:px-5 rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs sm:text-base flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>شنیدن این تکه</span>
                </button>
                <button
                  type="button"
                  onClick={handleReadTogetherNext}
                  className="toy-btn btn-sheen min-h-[46px] px-4 sm:px-5 rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-xs sm:text-base flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>بلند تکرار کردم! بعدی</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Independent Reading + Optional On-Device Voice Recorder */}
          {step === 3 && (
            <div className="flex-1 min-h-0 bg-[#ECFCCB]/75 border-3 border-[#7AC943] rounded-2xl p-3 sm:p-5 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5 text-center overflow-hidden">
              <span className="text-[11px] sm:text-sm font-black text-[#14532D] bg-white px-3 py-1 rounded-xl border border-[#7AC943]">
                گام ۳: این دو جمله را خودت با صدای رسا و زیبا بخون!
              </span>

              <div className="notebook-paper border-3 border-[#7AC943] rounded-2xl px-4 py-3 sm:py-4 max-w-2xl w-full space-y-2 shadow-sm">
                <p className="reading-text text-base sm:text-2xl text-[#0F172A]">
                  {passage.soloSentences[0]}
                </p>
                <p className="reading-text text-base sm:text-2xl text-[#0F172A]">
                  {passage.soloSentences[1]}
                </p>
              </div>

              {/* Optional On-Device Mic Recording Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleRecording}
                  className={`toy-btn min-h-[44px] sm:min-h-[48px] px-3.5 sm:px-4 rounded-2xl border-b-4 font-black text-xs sm:text-sm flex items-center gap-1.5 ${
                    isRecording
                      ? 'bg-[#E8453C] text-white border-[#991B1B] ring-4 ring-[#FCA5A5]'
                      : 'bg-[#FFD13B] text-[#0F172A] border-[#B45309]'
                  }`}
                >
                  {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4 sm:w-5 sm:h-5" />}
                  <span>{isRecording ? 'توقف ضبط' : 'ضبط صدای خودم'}</span>
                </button>

                {recordedAudioUrl && (
                  <button
                    type="button"
                    onClick={handlePlaySelfRecording}
                    className="toy-btn min-h-[44px] sm:min-h-[48px] px-3.5 rounded-2xl bg-[#4AA9E6] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-xs sm:text-sm flex items-center gap-1.5"
                  >
                    <Play className="w-4 h-4" />
                    <span>شنیدن صدام</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleFinishPassage}
                  className="toy-btn btn-sheen min-h-[44px] sm:min-h-[48px] px-4 sm:px-6 rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-xs sm:text-base flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>بلند خواندم! روشن کردن چراغ ۳</span>
                </button>
              </div>

              {micNote && (
                <p className="text-[11px] font-bold text-slate-700 bg-white/90 rounded-xl px-3 py-1">
                  {micNote}
                </p>
              )}

              {passageFinished && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white border-3 border-[#FFD13B] rounded-2xl p-2.5 sm:p-3 w-full max-w-xl flex flex-wrap items-center justify-between gap-2 shadow-md"
                >
                  <span className="text-xs sm:text-sm font-black text-[#14532D]">
                    🎉 آفرین! ۲۰ سکه گرفتی و خواندنت عالی بود!
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => selectPassage((passageIdx + 1) % READING_PASSAGES.length)}
                      className="toy-btn min-h-[38px] px-3.5 rounded-xl bg-[#0284C7] text-white border-b-4 border-[#075985] font-black text-xs"
                    >
                      متن بعدی ←
                    </button>
                    <button
                      type="button"
                      onClick={() => setScreen('hub')}
                      className="toy-btn min-h-[38px] px-3.5 rounded-xl bg-[#FFD13B] text-[#0F172A] border-b-4 border-[#B45309] font-black text-xs"
                    >
                      منو
                    </button>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
