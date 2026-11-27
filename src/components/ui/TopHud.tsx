import React from 'react';
import { Home, Lock, Music, Volume2, VolumeX } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';

export function TopHud({ title }: { title?: string }) {
  const {
    screen,
    musicEnabled,
    sfxEnabled,
    voiceEnabled,
    setScreen,
    toggleMusic,
    toggleAllSound,
    setParentPanelOpen,
  } = useGameStore();

  const isInsideActivity = screen !== 'hub' && screen !== 'title';
  const soundOn = sfxEnabled && voiceEnabled;

  return (
    <header className="sticky top-0 z-30 w-full h-12 sm:h-[54px] bg-[#FFFDF5]/95 backdrop-blur-md border-b-[3px] border-[#D4A373] shadow-sm shrink-0">
      <div className="max-w-6xl h-full mx-auto px-2.5 sm:px-4 flex items-center justify-between gap-2">
        {/* RTL Start (Right): Home Icon Button + Title */}
        <div className="flex items-center gap-2 min-w-0">
          {isInsideActivity ? (
            <>
              <button
                type="button"
                onClick={() => {
                  soundEngine.stopActiveClips();
                  soundEngine.playWoodClick();
                  setScreen('hub');
                }}
                aria-label="بازگشت به خانه"
                title="بازگشت به خانه"
                className="toy-btn w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#E8453C] hover:bg-[#D6362E] text-white border-b-[3px] border-[#991B1B] flex items-center justify-center shrink-0 shadow-xs"
              >
                <Home className="w-5 h-5 shrink-0" />
              </button>
              {title && (
                <>
                  <span className="hidden sm:block w-px h-5 bg-[#E2D4B7] shrink-0" aria-hidden="true" />
                  <h1 className="font-black text-xs sm:text-sm lg:text-base text-[#1E293B] leading-tight">
                    {title}
                  </h1>
                </>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/assets/characters/woody.webp"
                alt=""
                aria-hidden="true"
                className="w-8 h-8 rounded-lg object-cover object-top border-2 border-[#D4A373] shrink-0"
              />
              <span className="font-display text-base sm:text-lg text-[#1E293B] truncate">
                شبِ جعبه‌ی اسباب‌بازی
              </span>
            </div>
          )}
        </div>

        {/* RTL End (Left): Audio & Parent Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => toggleMusic()}
            aria-label={musicEnabled ? 'قطع موسیقی پس‌زمینه' : 'وصل موسیقی پس‌زمینه'}
            aria-pressed={musicEnabled}
            title={musicEnabled ? 'موسیقی روشن' : 'موسیقی خاموش'}
            className={`toy-btn w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-b-[3px] flex items-center justify-center transition-colors shrink-0 ${
              musicEnabled
                ? 'bg-[#ECFCCB] text-[#3F6212] border-[#84CC16]'
                : 'bg-slate-100 text-slate-400 border-slate-300'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => toggleAllSound()}
            aria-label={soundOn ? 'قطع کامل صدا و گوینده' : 'وصل صدا و گوینده'}
            aria-pressed={soundOn}
            title={soundOn ? 'صدا و گوینده روشن' : 'صدا و گوینده خاموش'}
            className={`toy-btn w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-b-[3px] flex items-center justify-center transition-colors shrink-0 ${
              soundOn
                ? 'bg-[#E0F2FE] text-[#0369A1] border-[#38BDF8]'
                : 'bg-slate-100 text-slate-400 border-slate-300'
            }`}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playWoodClick();
              setParentPanelOpen(true);
            }}
            aria-label="بخش والدین با قفل محافظ"
            title="بخش والدین"
            className="toy-btn h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-white hover:bg-slate-50 text-[#1E293B] border-2 border-[#CBD5E1] border-b-[3px] flex items-center justify-center gap-1.5 font-extrabold text-xs shrink-0"
          >
            <Lock className="w-4 h-4 text-[#9B6436] shrink-0" />
            <span className="hidden sm:inline">والدین</span>
          </button>
        </div>
      </div>
    </header>
  );
}
