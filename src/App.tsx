import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useGameStore } from './store/gameStore';
import { soundEngine } from './audio/soundEngine';
import { TitleScreen } from './components/TitleScreen';
import { AndyRoomHub } from './components/AndyRoomHub';
import { Station1Train } from './components/stations/Station1Train';
import { Station2BuzzSlinky } from './components/stations/Station2BuzzSlinky';
import { Station3AliensRocket } from './components/stations/Station3AliensRocket';
import { Station4RexCorner } from './components/stations/Station4RexCorner';
import { MagicPracticeChest } from './components/MagicPracticeChest';
import { ParentGateModal } from './components/ParentGateModal';

export default function App() {
  const { screen, setScreen, musicEnabled, sfxEnabled, voiceEnabled } = useGameStore();

  // Support ?autostart=1 to jump straight into Andy's Room Hub
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && screen === 'title') {
      setScreen('hub');
    }
  }, []);

  // Sync body state attribute for testability & accessibility
  useEffect(() => {
    document.body.dataset.state = screen === 'title' ? 'title' : 'playing';
  }, [screen]);

  // Keep sound engine synced with user audio preferences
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
    }
  };

  return (
    <div dir="rtl" className="min-h-screen w-full font-sans text-[#1E293B]">
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderScreen()}
        </motion.div>
      </AnimatePresence>

      <ParentGateModal />
    </div>
  );
}
