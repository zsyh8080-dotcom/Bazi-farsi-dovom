import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { Star, Home, RotateCcw } from 'lucide-react';
import { CharacterAvatar, CharacterId } from '../characters/ToyCharacters';
import { formatChildName } from '../../game/rules';
import { useGameStore } from '../../store/gameStore';
import { ConfettiBurst } from './ConfettiBurst';

interface StageCompleteModalProps {
  open: boolean;
  character: CharacterId;
  stationTitle: string;
  stars: 1 | 2 | 3;
  coinsEarned?: number;
  unlockedPrizeLabel: string;
  unlockedPrizeEmoji: string;
  onReplay: () => void;
  onGoHome: () => void;
}

export function StageCompleteModal({
  open,
  character,
  stationTitle,
  stars,
  unlockedPrizeLabel,
  unlockedPrizeEmoji,
  onReplay,
  onGoHome,
}: StageCompleteModalProps) {
  const { childName } = useGameStore();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onGoHome();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onGoHome]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-900/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`پایان ${stationTitle}`}
    >
      <ConfettiBurst active={open} />
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 24 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        className="w-full max-w-lg bg-[#FFFDF5] border-4 border-[#FFD13B] rounded-3xl p-6 text-center shadow-2xl"
      >
        <div className="flex justify-center mb-3">
          <CharacterAvatar character={character} mood="happy" size={108} />
        </div>

        <h2 className="font-display text-2xl sm:text-3xl text-[#1E293B] mb-1">
          آفرین {formatChildName(childName)}ِ اتاق اندی!
        </h2>
        <p className="text-base font-bold text-slate-600 mb-5">{stationTitle} با موفّقیت کامل شد</p>

        {/* 1 to 3 Stars */}
        <div className="flex items-center justify-center gap-3 mb-5" aria-label={`${stars} ستاره از ۳ ستاره`}>
          {[1, 2, 3].map((idx) => (
            <motion.div
              key={idx}
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: idx * 0.16, type: 'spring', stiffness: 300, damping: 14 }}
            >
              <Star
                className={`w-12 h-12 ${
                  idx <= stars
                    ? 'text-[#F59E0B] fill-[#FFD13B] drop-shadow-sm'
                    : 'text-slate-300 fill-slate-100'
                }`}
              />
            </motion.div>
          ))}
        </div>

        {/* Medal Badge */}
        <div className="bg-[#ECFCCB] border-2 border-[#7AC943] rounded-2xl p-3.5 mb-6 flex items-center justify-center gap-3">
          <span className="text-3xl" aria-hidden="true">{unlockedPrizeEmoji}</span>
          <div className="text-right">
            <span className="text-xs font-bold text-[#3F6212] block">مدال ایستگاه</span>
            <span className="text-base font-black text-[#3F6212]">{unlockedPrizeLabel}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onGoHome}
            aria-label="بازگشت به خانه"
            className="toy-btn flex-1 min-h-[56px] px-4 rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-base flex items-center justify-center gap-2"
          >
            <Home className="w-5 h-5" />
            <span>خانه</span>
          </button>
          <button
            type="button"
            onClick={onReplay}
            aria-label="دور جدید با کلمات تازه"
            className="toy-btn flex-1 min-h-[56px] px-5 rounded-2xl bg-[#FFD13B] hover:bg-[#F5C21B] text-[#0F172A] border-b-4 border-[#CA8A04] font-black text-base flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            <span>کلمات جدید و بازی دوباره</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
