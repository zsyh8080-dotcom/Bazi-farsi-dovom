import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Play, Lock, Volume2, VolumeX } from 'lucide-react';
import { WoodyCharacter, BuzzCharacter, AlienCharacter } from './characters/ToyCharacters';
import { AmbientSkyRoom } from './ui/AmbientSkyRoom';
import { useGameStore } from '../store/gameStore';
import { soundEngine } from '../audio/soundEngine';

export function TitleScreen() {
  const {
    setScreen,
    setParentPanelOpen,
    parentPanelOpen,
    sfxEnabled,
    voiceEnabled,
    toggleAllSound,
  } = useGameStore();
  const [lampNight, setLampNight] = useState(false);
  const startTimerRef = useRef<number | null>(null);
  const soundOn = sfxEnabled && voiceEnabled;
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['woody', 'alien', 'buzz']);
    return () => {
      if (startTimerRef.current !== null) {
        window.clearTimeout(startTimerRef.current);
      }
    };
  }, []);

  const handleStart = useCallback(() => {
    if (lampNight) return;
    setLampNight(true);
    soundEngine.stopActiveClips();
    soundEngine.playStageFanfare();
    document.body.dataset.state = 'playing';
    startTimerRef.current = window.setTimeout(() => {
      setScreen('hub');
    }, 280);
  }, [lampNight, setScreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (parentPanelOpen) return;
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, parentPanelOpen]);

  return (
    <main className="h-[100dvh] w-full andy-wallpaper flex flex-col justify-between overflow-hidden relative">
      <AmbientSkyRoom />

      <div
        className={`pointer-events-none fixed inset-0 z-20 transition-opacity duration-300 ${
          lampNight ? 'bg-indigo-950/45 opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Minimal Top Utility Strip */}
      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 pt-2.5 flex items-center justify-end gap-2 shrink-0">
        <button
          type="button"
          onClick={() => toggleAllSound()}
          aria-label={soundOn ? 'قطع کامل صدا و گوینده' : 'وصل صدا و گوینده'}
          aria-pressed={soundOn}
          className="toy-btn min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[#FFFDF5] text-[#1E293B] border-2 border-[#CBD5E1] border-b-4 flex items-center justify-center gap-1.5 font-bold text-sm shadow-sm"
        >
          {soundOn ? (
            <Volume2 className="w-5 h-5 text-[#2B7FBE]" />
          ) : (
            <VolumeX className="w-5 h-5 text-slate-400" />
          )}
          <span className="hidden sm:inline">{soundOn ? 'صدا روشن' : 'صدا خاموش'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playWoodClick();
            setParentPanelOpen(true);
          }}
          aria-label="بخش والدین"
          className="toy-btn min-w-[44px] min-h-[44px] px-3 rounded-xl bg-[#FFFDF5] text-[#1E293B] border-2 border-[#CBD5E1] border-b-4 flex items-center justify-center gap-1.5 font-bold text-sm shadow-sm"
        >
          <Lock className="w-4 h-4 text-[#C68B59]" />
          <span>والدین</span>
        </button>
      </div>

      {/* Centered Single-Frame Hero Card */}
      <section className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-3 sm:px-4 py-2 max-w-4xl mx-auto w-full">
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { y: -16, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 20 }}
          className="w-full max-w-xl bg-[#FFFDF5]/98 border-4 border-[#C68B59] rounded-[30px] p-4 sm:p-7 shadow-2xl text-center"
        >
          <p className="text-xs sm:text-sm font-extrabold text-[#2B7FBE] mb-1">
            فارسی دوم دبستان · درس سوم و چهارم
          </p>

          <h1 className="font-display text-3xl sm:text-5xl text-[#1E293B] leading-tight mb-3 sm:mb-4">
            شبِ جعبه‌ی اسباب‌بازی
          </h1>

          {/* Equal-sized 3-Column Toy Cast Grid */}
          <div className="grid grid-cols-3 gap-2 sm:gap-5 max-w-md mx-auto my-3 sm:my-4 items-center justify-items-center">
            <motion.button
              type="button"
              animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
              }
              whileHover={shouldReduceMotion ? undefined : { scale: 1.07 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
              onClick={() =>
                soundEngine.triggerCharacterReaction(
                  'woody',
                  'greet',
                  'سلام رفیق! من کلانتر وودی هستم، آماده‌ی بازی هستی؟',
                )
              }
              aria-label="سلام با کلانتر وودی"
              className="focus:outline-none flex flex-col items-center gap-1.5"
            >
              <WoodyCharacter mood="happy" size={92} />
              <span className="text-xs sm:text-sm font-extrabold text-[#1E293B]">کلانتر وودی</span>
            </motion.button>
            <motion.button
              type="button"
              animate={shouldReduceMotion ? undefined : { y: [0, -5, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 3.6, delay: 0.4, repeat: Infinity, ease: 'easeInOut' }
              }
              whileHover={shouldReduceMotion ? undefined : { scale: 1.07 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
              onClick={() =>
                soundEngine.triggerCharacterReaction(
                  'alien',
                  'greet',
                  'اووووو... خوش اومدی به اتاق اندی!',
                )
              }
              aria-label="سلام با آدم‌فضایی"
              className="focus:outline-none flex flex-col items-center gap-1.5"
            >
              <AlienCharacter mood="idle" size={92} />
              <span className="text-xs sm:text-sm font-extrabold text-[#1E293B]">آدم‌فضایی</span>
            </motion.button>
            <motion.button
              type="button"
              animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
              transition={
                shouldReduceMotion
                  ? undefined
                  : { duration: 3.4, delay: 0.8, repeat: Infinity, ease: 'easeInOut' }
              }
              whileHover={shouldReduceMotion ? undefined : { scale: 1.07 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
              onClick={() =>
                soundEngine.triggerCharacterReaction(
                  'buzz',
                  'greet',
                  'به سوی بی‌نهایت و فراتر از آن! بزن بریم!',
                )
              }
              aria-label="سلام با باز لایت‌یر"
              className="focus:outline-none flex flex-col items-center gap-1.5"
            >
              <BuzzCharacter mood="happy" size={92} laserActive />
              <span className="text-xs sm:text-sm font-extrabold text-[#1E293B]">باز لایت‌یر</span>
            </motion.button>
          </div>

          <p className="text-xs sm:text-base font-bold text-slate-600 max-w-md mx-auto mb-4 sm:mb-5 leading-relaxed">
            چراغ اتاق خاموش شد و اسباب‌بازی‌ها بیدار شدند! بیا کلمه‌های درس «خرس کوچولو» و «مدرسه‌ی خرگوش‌ها» رو بازی کنیم.
          </p>

          <div className="flex justify-center">
            <motion.button
              type="button"
              data-start="true"
              whileHover={shouldReduceMotion ? undefined : { scale: 1.04, y: -2 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96, y: 2 }}
              onClick={handleStart}
              className="toy-btn btn-sheen min-h-[58px] sm:min-h-[64px] px-9 sm:px-10 rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-[6px] border-[#991B1B] font-black text-xl sm:text-2xl shadow-xl flex items-center justify-center gap-3"
            >
              <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-white" />
              <span>بیا بازی کنیم!</span>
            </motion.button>
          </div>
        </motion.div>
      </section>

      <div className="relative z-10 w-full h-4 sm:h-5 wood-floor border-t-4 border-[#9B6436] shrink-0" aria-hidden="true" />
    </main>
  );
}
