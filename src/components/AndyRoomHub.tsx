import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Star, PackageOpen, ChevronLeft, Trophy } from 'lucide-react';
import {
  CharacterGuideBar,
  StationDuoArtwork,
  CharacterMood,
} from './characters/ToyCharacters';
import { TopHud } from './ui/TopHud';
import { ConfettiBurst } from './ui/ConfettiBurst';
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
  },
];

export function AndyRoomHub() {
  const { setScreen, stationStars, missedWords, childName } = useGameStore();
  const [woodyMood, setWoodyMood] = useState<CharacterMood>('idle');
  const [woodyText, setWoodyText] = useState(
    'یکی از ۴ ایستگاه اتاق اندی رو انتخاب کن تا بازی رو شروع کنیم!',
  );
  const [celebratingChampion, setCelebratingChampion] = useState(false);

  const allFourComplete = STATIONS.every((st) => (stationStars[st.id] ?? 0) >= 1);
  const totalStars = STATIONS.reduce((sum, st) => sum + (stationStars[st.id] ?? 0), 0);

  useEffect(() => {
    const line = soundEngine.playWoodySectionGuide('hub');
    setWoodyText(line);
    const unsubscribe = soundEngine.subscribePlayback(({ voicePlaying }) => {
      setWoodyMood(voicePlaying ? 'talking' : 'idle');
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const openStation = (station: StationCardConfig) => {
    soundEngine.stopActiveClips();
    soundEngine.playWoodClick();
    setScreen(station.screen);
  };

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col andy-wallpaper relative">
      <ConfettiBurst active={celebratingChampion} />
      <TopHud />

      <main className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-2.5 sm:px-4 py-2 sm:py-2.5 flex flex-col gap-2 sm:gap-3 justify-between">
        {/* Compact Host Guide Bar with Slide-Down Full Text */}
        <CharacterGuideBar
          character="woody"
          mood={woodyMood}
          message={woodyText}
          onPlayWoodyGuide={() => {
            const line = soundEngine.playWoodySectionGuide('hub');
            setWoodyText(line);
          }}
        />

        {/* Grand Championship Banner once all 4 stations are completed */}
        {allFourComplete && (
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="shrink-0 bg-gradient-to-l from-[#FEF3C7] via-[#FFFDF5] to-[#ECFCCB] border-3 border-[#F59E0B] rounded-2xl px-3.5 py-2 shadow-md flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Trophy className="w-6 h-6 text-[#D97706] shrink-0" />
              <p className="text-xs sm:text-sm font-black text-[#1E293B] leading-snug">
                آفرین {formatChildName(childName)}! مدال کلانترِ فارسی دوم رو با{' '}
                {toPersianNumber(totalStars)} ستاره گرفتی!
              </p>
            </div>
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
              className="toy-btn min-h-[34px] px-3 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-white border-b-3 border-[#92400E] font-black text-xs whitespace-nowrap shrink-0"
            >
              🎉 جشن قهرمانی
            </button>
          </motion.div>
        )}

        {/* Balanced 2x2 Toy Stations Grid with HUGE Eye-Catching Full-Bleed Character Showcase Banners */}
        <section
          aria-label="ایستگاه‌های بازی اتاق اندی"
          className="flex-1 min-h-0 grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-4"
        >
          {STATIONS.map((st, idx) => {
            const stars = stationStars[st.id] ?? 0;
            return (
              <motion.article
                key={st.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                transition={{ delay: idx * 0.04, type: 'spring', stiffness: 260, damping: 22 }}
                onClick={() => openStation(st)}
                className={`group cursor-pointer bg-[#FFFDF5] border-3 sm:border-4 ${st.accentBorder} rounded-2xl sm:rounded-3xl shadow-lg hover:shadow-xl flex flex-col min-h-0 overflow-hidden transition-shadow`}
              >
                {/* HUGE Full-Bleed Hero Character Banner (~72% of card area!) */}
                <div className="relative flex-1 min-h-[120px] sm:min-h-0 w-full overflow-hidden">
                  <StationDuoArtwork
                    stationId={st.id}
                    className="transition-transform duration-300 group-hover:scale-[1.06]"
                  />

                  {/* Subtle Bottom Vignette so Stars Badge Pops Cleanly */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/30 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Stars Badge centered at the bottom of the cover banner */}
                  <div
                    className="absolute bottom-1.5 left-1/2 -translate-x-1/2 bg-[#FFFDF5]/95 backdrop-blur-xs border-2 border-[#F59E0B]/80 rounded-full px-2.5 py-0.5 shadow-md flex items-center gap-1"
                    aria-label={`${stars} ستاره از ۳ ستاره`}
                  >
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                          s <= stars
                            ? 'text-[#F59E0B] fill-[#FFD13B]'
                            : 'text-slate-300 fill-slate-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Crisp Bottom Strip: Full Visible Title + Subtitle + Big Start Button */}
                <div className="bg-[#FFFDF5] border-t-3 border-[#E2D4B7] px-2 sm:px-3.5 py-1.5 sm:py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2 shrink-0">
                  <div className="min-w-0 flex-1 text-right">
                    <h2 className="font-display text-xs sm:text-xl text-[#1E293B] leading-tight">
                      {st.title}
                    </h2>
                    <p className="text-[10px] sm:text-xs font-bold text-slate-600 mt-0.5 leading-tight">
                      {st.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openStation(st);
                    }}
                    className={`toy-btn w-full sm:w-auto min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-4 rounded-xl ${st.buttonBg} text-white border-b-4 ${st.buttonBorder} font-black text-xs sm:text-sm flex items-center justify-center gap-1 whitespace-nowrap shrink-0`}
                  >
                    <span>شروع بازی</span>
                    <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </section>

        {/* Compact Bottom Dock: Magic Practice Chest */}
        <section aria-label="صندوقچه‌ی تمرین" className="shrink-0">
          <div className="bg-[#FFFDF5] border-3 sm:border-4 border-[#C68B59] rounded-2xl px-3 sm:px-4 py-2 shadow-md flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#FDE8D0] border-2 border-[#C68B59] flex items-center justify-center shrink-0 text-2xl">
                🧰
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-lg text-[#1E293B] leading-snug">
                  صندوقچه‌ی تمرین جادویی
                </h2>
                <p className="text-[11px] sm:text-xs font-bold text-slate-600 leading-snug">
                  {missedWords.length > 0
                    ? `${toPersianNumber(missedWords.length)} کلمه منتظر تمرین دوباره!`
                    : 'کلمه‌های سخت اینجا ذخیره می‌شن'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.stopActiveClips();
                soundEngine.playWoodClick();
                setScreen('magic-chest');
              }}
              className="toy-btn min-h-[38px] sm:min-h-[44px] px-3 sm:px-5 rounded-xl bg-[#C68B59] hover:bg-[#B27745] text-white border-b-4 border-[#8A5629] font-black text-xs sm:text-sm flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PackageOpen className="w-4 h-4" />
              <span>باز کردن</span>
            </button>
          </div>
        </section>
      </main>

      <div className="w-full h-3 sm:h-4 wood-floor border-t-4 border-[#9B6436] shrink-0" aria-hidden="true" />
    </div>
  );
}
