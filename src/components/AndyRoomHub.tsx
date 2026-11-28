import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Star,
  PackageOpen,
  ChevronLeft,
  Trophy,
  PlayCircle,
  Mic,
  Mail,
} from 'lucide-react';
import {
  CharacterGuideBar,
  StationDuoArtwork,
  CharacterMood,
} from './characters/ToyCharacters';
import { TopHud } from './ui/TopHud';
import { ConfettiBurst } from './ui/ConfettiBurst';
import { AmbientSkyRoom } from './ui/AmbientSkyRoom';
import { AppScreen, StationId, useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';
import { formatChildName, toPersianNumber } from '../game/rules';

interface StationCardConfig {
  id: StationId;
  screen: AppScreen;
  title: string;
  shortTitle: string;
  subtitle: string;
  accentBorder: string;
  buttonBg: string;
  buttonBorder: string;
  floatDuration: number;
  floatDelay: number;
  floatRotate: number;
}

const STATIONS: StationCardConfig[] = [
  {
    id: 'station1',
    screen: 'station1',
    title: '۱. قطار وودی و جسی',
    shortTitle: '۱. وودی و جسی',
    subtitle: 'هم‌معنی‌ها + نقطه و پرسش',
    accentBorder: 'border-[#F59E0B]',
    buttonBg: 'bg-[#E8453C] hover:bg-[#D7372E]',
    buttonBorder: 'border-[#991B1B]',
    floatDuration: 3.6,
    floatDelay: 0,
    floatRotate: 0.35,
  },
  {
    id: 'station2',
    screen: 'station2',
    title: '۲. ماموریت باز و اسلینکی',
    shortTitle: '۲. باز و اسلینکی',
    subtitle: 'متضادها + پیشوند «بی»',
    accentBorder: 'border-[#7C3AED]',
    buttonBg: 'bg-[#7C3AED] hover:bg-[#6D28D9]',
    buttonBorder: 'border-[#4C1D95]',
    floatDuration: 4.1,
    floatDelay: 0.55,
    floatRotate: -0.35,
  },
  {
    id: 'station3',
    screen: 'station3',
    title: '۳. چنگک املا و موشک',
    shortTitle: '۳. چنگک و موشک',
    subtitle: 'تعمیر املا + موشک تنوین',
    accentBorder: 'border-[#65A30D]',
    buttonBg: 'bg-[#65A30D] hover:bg-[#4D7C0F]',
    buttonBorder: 'border-[#365314]',
    floatDuration: 3.9,
    floatDelay: 1.05,
    floatRotate: -0.3,
  },
  {
    id: 'station4',
    screen: 'station4',
    title: '۴. دیکته و قصه‌های رکس',
    shortTitle: '۴. دیکته و قصه',
    subtitle: 'دیکته + قصه + صدا + شعر',
    accentBorder: 'border-[#0284C7]',
    buttonBg: 'bg-[#0284C7] hover:bg-[#0369A1]',
    buttonBorder: 'border-[#075985]',
    floatDuration: 4.3,
    floatDelay: 0.3,
    floatRotate: 0.3,
  },
];

export function AndyRoomHub() {
  const {
    setScreen,
    stationStars,
    missedWords,
    childName,
    lastActivity,
    subSectionProgress,
  } = useGameStore();
  const [woodyMood, setWoodyMood] = useState<CharacterMood>('idle');
  const [celebratingChampion, setCelebratingChampion] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const allFourComplete = STATIONS.every((st) => (stationStars[st.id] ?? 0) >= 1);
  const totalStars = STATIONS.reduce((sum, st) => sum + (stationStars[st.id] ?? 0), 0);
  const rexCompletedSubCount = ['dictation', 'stories', 'radar', 'poem'].filter(
    (k) => subSectionProgress[`station4:${k}`],
  ).length;

  useEffect(() => {
    soundEngine.playWoodySectionGuide('hub');
    const unsubscribe = soundEngine.subscribePlayback(({ voicePlaying }) => {
      setWoodyMood(voicePlaying ? 'talking' : 'idle');
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const navigateTo = (screen: AppScreen, subTab?: string) => {
    soundEngine.stopActiveClips();
    soundEngine.playWoodClick();
    setScreen(screen, subTab);
  };

  const hasResumeBanner =
    Boolean(lastActivity && lastActivity.screen !== 'hub' && lastActivity.screen !== 'title');

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <ConfettiBurst active={celebratingChampion} />
      <TopHud />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2.5 overflow-hidden">
        {/* Single Compact Host Guide Bar (with inline Resume / Champion button when active) */}
        <CharacterGuideBar
          character="woody"
          mood={woodyMood}
          message={
            allFourComplete
              ? `آفرین ${formatChildName(childName)}! همه‌ی ایستگاه‌ها رو با ${toPersianNumber(totalStars)} ستاره کامل کردی!`
              : 'یکی از ایستگاه‌ها رو انتخاب کن تا بازی رو شروع کنیم!'
          }
          onPlayWoodyGuide={() => {
            soundEngine.playWoodySectionGuide('hub');
          }}
          actionSlot={
            <>
              {hasResumeBanner && lastActivity && (
                <button
                  type="button"
                  onClick={() => navigateTo(lastActivity.screen, lastActivity.subTab)}
                  className="toy-btn min-h-[38px] px-2.5 sm:px-3 rounded-xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-[3px] border-[#1D6DA4] font-black text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap"
                >
                  <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>ادامه‌ی بازی</span>
                </button>
              )}
              {allFourComplete && (
                <button
                  type="button"
                  onClick={() => {
                    setCelebratingChampion(true);
                    soundEngine.playStageFanfare();
                    soundEngine.triggerCharacterReaction(
                      'woody',
                      'victory',
                      `هورا ${formatChildName(childName)}! تو همه‌ی چهار ایستگاه اتاق اندی رو کامل کردی!`,
                    );
                    window.setTimeout(() => setCelebratingChampion(false), 2800);
                  }}
                  className="toy-btn min-h-[38px] px-2.5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#0F172A] border-b-[3px] border-[#92400E] font-black text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap"
                >
                  <Trophy className="w-3.5 h-3.5 shrink-0" />
                  <span>جشن</span>
                </button>
              )}
            </>
          }
        />

        {/* 2x2 Toy Stations Grid filling remaining height with HUGE Full-Bleed Character Showcase Banners */}
        <section
          aria-label="ایستگاه‌های بازی اتاق اندی"
          className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-2 sm:gap-3 p-0.5 sm:p-1"
        >
          {STATIONS.map((st, idx) => {
            const stars = stationStars[st.id] ?? 0;
            return (
              <motion.div
                key={st.id}
                className="h-full min-h-0 will-change-transform"
                animate={
                  shouldReduceMotion
                    ? undefined
                    : {
                        y: [0, -3.5, 0],
                        rotate: [0, st.floatRotate, 0],
                      }
                }
                transition={
                  shouldReduceMotion
                    ? undefined
                    : {
                        duration: st.floatDuration,
                        delay: st.floatDelay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
              >
                <motion.article
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={shouldReduceMotion ? undefined : { y: -4, scale: 1.022 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.985, y: 0 }}
                  transition={{
                    opacity: { duration: 0.28, delay: idx * 0.04 },
                    y: { type: 'spring', stiffness: 320, damping: 22 },
                    scale: { type: 'spring', stiffness: 320, damping: 22 },
                  }}
                  onClick={() => navigateTo(st.screen)}
                  className={`group cursor-pointer h-full min-h-0 bg-[#FFFDF5] border-3 sm:border-4 ${st.accentBorder} rounded-2xl sm:rounded-3xl shadow-md hover:shadow-[0_14px_26px_-8px_rgba(30,41,59,0.28)] flex flex-col overflow-hidden transition-shadow duration-300`}
                >
                  {/* HUGE Full-Bleed Hero Character Banner */}
                  <div className="relative flex-1 min-h-0 w-full overflow-hidden">
                    <StationDuoArtwork
                      stationId={st.id}
                      className="transition-transform duration-500 ease-out group-hover:scale-[1.07]"
                    />

                    {/* Subtle sunlit sheen on hover */}
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                      aria-hidden="true"
                    />

                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/30 to-transparent"
                      aria-hidden="true"
                    />

                    <div
                      className="absolute bottom-1.5 left-1/2 -translate-x-1/2 bg-[#FFFDF5]/95 backdrop-blur-xs border-2 border-[#F59E0B]/80 rounded-full px-2 sm:px-3 py-0.5 shadow-md flex items-center gap-0.5 sm:gap-1 whitespace-nowrap transition-transform duration-300 group-hover:scale-105"
                      aria-label={`${stars} ستاره از ۳ ستاره`}
                    >
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 ${
                            s <= stars
                              ? 'text-[#F59E0B] fill-[#FFD13B] group-hover:scale-110'
                              : 'text-slate-300 fill-slate-100'
                          }`}
                        />
                      ))}
                      {st.id === 'station4' && stars === 0 && rexCompletedSubCount > 0 && (
                        <span className="text-[10px] sm:text-[11px] font-black text-[#0369A1] mr-0.5">
                          ({toPersianNumber(rexCompletedSubCount)}/۴)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Crisp Bottom Strip (Clean Title + Action Only) */}
                  <div className="bg-[#FFFDF5] border-t-2 sm:border-t-3 border-[#E2D4B7] px-2 sm:px-3.5 py-1.5 sm:py-2 flex items-center justify-between gap-1.5 shrink-0">
                    <h2 className="font-display text-xs sm:text-lg text-[#1E293B] leading-tight truncate min-w-0 flex-1 text-right">
                      <span className="sm:hidden">{st.shortTitle}</span>
                      <span className="hidden sm:inline">{st.title}</span>
                    </h2>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateTo(st.screen);
                      }}
                      className={`toy-btn btn-sheen min-h-[34px] sm:min-h-[42px] px-2 sm:px-3.5 rounded-xl ${st.buttonBg} text-white border-b-3 sm:border-b-4 ${st.buttonBorder} font-black text-[11px] sm:text-sm flex items-center justify-center gap-0.5 sm:gap-1 whitespace-nowrap shrink-0`}
                    >
                      <span className="sm:hidden">شروع</span>
                      <span className="hidden sm:inline">شروع بازی</span>
                      <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
                    </button>
                  </div>
                </motion.article>
              </motion.div>
            );
          })}
        </section>

        {/* Single Horizontal Row Grid for Extra Games & Magic Chest (No Subtitles, Zero Scroll!) */}
        <section
          aria-label="بازی‌های ویژه و صندوقچه‌ی تمرین"
          className="shrink-0 grid grid-cols-3 gap-2 sm:gap-3 px-0.5 pb-0.5"
        >
          {/* 1. Rex Reading Studio */}
          <motion.div
            className="min-w-0 will-change-transform"
            animate={shouldReduceMotion ? undefined : { y: [0, -2.5, 0] }}
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 3.8, delay: 0.2, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <motion.button
              type="button"
              onClick={() => navigateTo('rex-studio')}
              whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.03 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className="group w-full toy-btn min-h-[52px] sm:min-h-[60px] px-2 sm:px-3 py-1.5 rounded-2xl bg-[#FFFDF5] hover:bg-[#E0F2FE] border-2 sm:border-3 border-[#0284C7] border-b-4 flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#E0F2FE] border-2 border-[#0284C7] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-[#0369A1]" />
              </div>
              <span className="font-display text-[11px] sm:text-sm text-[#1E293B] leading-tight truncate">
                صداخانه‌ی رکس
              </span>
            </motion.button>
          </motion.div>

          {/* 2. Sentence Postman */}
          <motion.div
            className="min-w-0 will-change-transform"
            animate={shouldReduceMotion ? undefined : { y: [0, -2.5, 0] }}
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 4.2, delay: 0.75, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <motion.button
              type="button"
              onClick={() => navigateTo('sentence-postman')}
              whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.03 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className="group w-full toy-btn min-h-[52px] sm:min-h-[60px] px-2 sm:px-3 py-1.5 rounded-2xl bg-[#FFFDF5] hover:bg-[#ECFCCB] border-2 sm:border-3 border-[#7AC943] border-b-4 flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#ECFCCB] border-2 border-[#7AC943] flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                <Mail className="w-4 h-4 sm:w-5 sm:h-5 text-[#3F7D18]" />
              </div>
              <span className="font-display text-[11px] sm:text-sm text-[#1E293B] leading-tight truncate">
                پستچی جمله‌ها
              </span>
            </motion.button>
          </motion.div>

          {/* 3. Magic Practice Chest */}
          <motion.div
            className="min-w-0 will-change-transform"
            animate={shouldReduceMotion ? undefined : { y: [0, -2.5, 0] }}
            transition={
              shouldReduceMotion
                ? undefined
                : { duration: 3.9, delay: 1.25, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <motion.button
              type="button"
              onClick={() => navigateTo('magic-chest')}
              whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.03 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className={`group w-full toy-btn min-h-[52px] sm:min-h-[60px] px-2 sm:px-3 py-1.5 rounded-2xl border-2 sm:border-3 border-b-4 flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm hover:shadow-md transition-shadow ${
                missedWords.length > 0
                  ? 'bg-[#FEF3C7] hover:bg-[#FDE68A] border-[#D97706]'
                  : 'bg-[#FFFDF5] hover:bg-[#FDE8D0] border-[#C68B59]'
              }`}
            >
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#FDE8D0] border-2 border-[#C68B59] flex items-center justify-center shrink-0 text-sm sm:text-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                {missedWords.length > 0 ? '🧰' : <PackageOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#9A5B25]" />}
              </div>
              <span className="font-display text-[11px] sm:text-sm text-[#1E293B] leading-tight truncate">
                <span className="sm:hidden">صندوقچه</span>
                <span className="hidden sm:inline">صندوقچه‌ی تمرین</span>
                {missedWords.length > 0 ? ` (${toPersianNumber(missedWords.length)})` : ''}
              </span>
            </motion.button>
          </motion.div>
        </section>
      </main>

      <div className="w-full h-2.5 sm:h-3 wood-floor border-t-3 sm:border-t-4 border-[#9B6436] shrink-0" aria-hidden="true" />
    </div>
  );
}
