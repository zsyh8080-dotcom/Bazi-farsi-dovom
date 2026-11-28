import React, { Suspense, lazy, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useGameStore } from './store/gameStore';
import { soundEngine } from './audio/soundEngine';
import { TitleScreen } from './components/TitleScreen';
import { AndyRoomHub } from './components/AndyRoomHub';
import { GameJuiceOverlay } from './components/ui/GameJuiceOverlay';

// Route-level code splitting to dramatically reduce initial JS bundle size
const Station1Train = lazy(() =>
  import('./components/stations/Station1Train').then((m) => ({ default: m.Station1Train })),
);
const Station2BuzzSlinky = lazy(() =>
  import('./components/stations/Station2BuzzSlinky').then((m) => ({
    default: m.Station2BuzzSlinky,
  })),
);
const Station3AliensRocket = lazy(() =>
  import('./components/stations/Station3AliensRocket').then((m) => ({
    default: m.Station3AliensRocket,
  })),
);
const Station4RexCorner = lazy(() =>
  import('./components/stations/Station4RexCorner').then((m) => ({
    default: m.Station4RexCorner,
  })),
);
const MagicPracticeChest = lazy(() =>
  import('./components/MagicPracticeChest').then((m) => ({ default: m.MagicPracticeChest })),
);
const RexReadingStudio = lazy(() =>
  import('./components/games/RexReadingStudio').then((m) => ({ default: m.RexReadingStudio })),
);
const SentencePostman = lazy(() =>
  import('./components/games/SentencePostman').then((m) => ({ default: m.SentencePostman })),
);
const ParentGateModal = lazy(() =>
  import('./components/ParentGateModal').then((m) => ({ default: m.ParentGateModal })),
);

function ScreenLoadingFallback() {
  return (
    <div className="h-[100dvh] w-full overflow-hidden andy-wallpaper flex items-center justify-center p-6">
      <div className="bg-[#FFFDF5] border-4 border-[#FFD13B] rounded-3xl px-6 py-5 shadow-xl text-center">
        <div className="text-4xl mb-2" aria-hidden="true">🚂</div>
        <p className="text-base font-black text-[#1E293B]">در حال آماده‌سازی اتاق بازی...</p>
      </div>
    </div>
  );
}

export default function App() {
  const { screen, setScreen, musicEnabled, sfxEnabled, voiceEnabled, parentPanelOpen } =
    useGameStore();
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && screen === 'title') {
      setScreen('hub');
    }
  }, [screen, setScreen]);

  useEffect(() => {
    document.body.dataset.state = screen === 'title' ? 'title' : 'playing';
  }, [screen]);

  useEffect(() => {
    soundEngine.syncPreferences({ musicEnabled, sfxEnabled, voiceEnabled });
  }, [musicEnabled, sfxEnabled, voiceEnabled]);

  const renderScreen = () => {
    switch (screen) {
      case 'title':
        return <TitleScreen />;
      case 'hub':
        return <AndyRoomHub />;
      case 'station1':
        return <Station1Train />;
      case 'station2':
        return <Station2BuzzSlinky />;
      case 'station3':
        return <Station3AliensRocket />;
      case 'station4':
        return <Station4RexCorner />;
      case 'magic-chest':
        return <MagicPracticeChest />;
      case 'rex-studio':
        return <RexReadingStudio />;
      case 'sentence-postman':
        return <SentencePostman />;
    }
  };

  return (
    <div dir="rtl" className="h-[100dvh] w-full overflow-hidden font-sans text-[#1E293B] relative">
      <GameJuiceOverlay />
      <Suspense fallback={<ScreenLoadingFallback />}>
        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
            transition={{ duration: shouldReduceMotion ? 0.08 : 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="h-[100dvh] w-full overflow-hidden"
          >
            {renderScreen()}
          </motion.div>
        </AnimatePresence>
      </Suspense>

      {parentPanelOpen && (
        <Suspense fallback={null}>
          <ParentGateModal />
        </Suspense>
      )}
    </div>
  );
}
