import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, Volume2 } from 'lucide-react';

export type CharacterId = 'woody' | 'buzz' | 'jessie' | 'alien' | 'slinky' | 'rex' | 'hamm';
export type CharacterMood = 'idle' | 'talking' | 'happy' | 'hint';

const CHARACTER_IMAGES: Record<CharacterId, string> = {
  woody: '/assets/characters/woody.webp',
  buzz: '/assets/characters/buzz.webp',
  jessie: '/assets/characters/jessie.webp',
  alien: '/assets/characters/alien.webp',
  slinky: '/assets/characters/slinky.webp',
  rex: '/assets/characters/rex.webp',
  hamm: '/assets/characters/hamm.webp',
};

/**
 * Every portrait fills 100% of its rounded frame edge-to-edge (object-cover)
 * with tailored focal alignment so faces stay centered and zero borders bleed out.
 */
const CHARACTER_IMG_FIT: Record<CharacterId, string> = {
  woody: 'object-cover object-top',
  buzz: 'object-cover object-top',
  jessie: 'object-cover object-[50%_14%]',
  alien: 'object-cover object-center',
  slinky: 'object-cover object-[50%_38%]',
  rex: 'object-cover object-[50%_18%]',
  hamm: 'object-cover object-center',
};

const CHARACTER_NAMES: Record<CharacterId, string> = {
  woody: 'کلانتر وودی',
  buzz: 'باز لایت‌یر',
  jessie: 'جسی',
  alien: 'آدم‌فضایی سبز',
  slinky: 'اسلینکی داگ',
  rex: 'رکس دایناسور',
  hamm: 'قلک هام',
};

const CHARACTER_FALLBACK_EMOJI: Record<CharacterId, string> = {
  woody: '🤠',
  buzz: '👨‍🚀',
  jessie: '🤠',
  alien: '👽',
  slinky: '🐶',
  rex: '🦖',
  hamm: '🐷',
};

interface CharacterProps {
  mood?: CharacterMood;
  size?: number;
  stretchSpring?: boolean;
  laserActive?: boolean;
  className?: string;
}

function ToyPortrait({
  character,
  mood = 'idle',
  size = 88,
  stretchSpring = false,
  laserActive = false,
  className = '',
}: CharacterProps & { character: CharacterId }) {
  const [imgFailed, setImgFailed] = useState(false);

  const moodRing = laserActive
    ? 'ring-4 ring-[#7AC943] border-[#3F7D18] shadow-[0_0_18px_rgba(122,201,67,0.55)]'
    : mood === 'happy'
      ? 'ring-4 ring-[#FFD13B] border-[#F59E0B] shadow-[0_0_18px_rgba(255,209,59,0.55)]'
      : mood === 'talking'
        ? 'ring-4 ring-[#4AA9E6] border-[#2B7FBE] shadow-[0_0_16px_rgba(74,169,230,0.5)]'
        : mood === 'hint'
          ? 'ring-4 ring-[#F59E0B] border-[#B45309] shadow-[0_0_16px_rgba(245,158,11,0.5)]'
          : 'border-[#F59E0B]/90 ring-2 ring-white/80 shadow-lg';

  return (
    <motion.div
      animate={
        stretchSpring
          ? { scaleX: 1.08, scaleY: 0.95 }
          : mood === 'happy'
            ? { y: -4, scale: 1.05 }
            : mood === 'talking'
              ? { scale: 1.03 }
              : { y: 0, scale: 1, scaleX: 1, scaleY: 1 }
      }
      transition={{ type: 'spring', stiffness: 280, damping: 18 }}
      style={{ width: size, height: size }}
      className={`relative rounded-2xl overflow-hidden border-[3.5px] bg-[#E0F2FE] shrink-0 ${moodRing} ${className}`}
    >
      {imgFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#E0F2FE] text-center p-1">
          <span className="text-2xl leading-none" aria-hidden="true">
            {CHARACTER_FALLBACK_EMOJI[character]}
          </span>
          <span className="text-[10px] font-black text-[#1E293B] mt-1">
            {CHARACTER_NAMES[character]}
          </span>
        </div>
      ) : (
        <img
          src={CHARACTER_IMAGES[character]}
          alt={CHARACTER_NAMES[character]}
          referrerPolicy="no-referrer"
          loading="eager"
          onError={() => setImgFailed(true)}
          className={`block w-full h-full select-none pointer-events-none ${CHARACTER_IMG_FIT[character]}`}
        />
      )}
    </motion.div>
  );
}

/**
 * Full-bleed Hub Station Artwork showing official duo/character images cleanly filling the entire frame.
 */
export function StationDuoArtwork({
  stationId,
  className = '',
}: {
  stationId: 'station1' | 'station2' | 'station3' | 'station4';
  className?: string;
}) {
  if (stationId === 'station1') {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#FEF3C7] ${className}`}>
        <img
          src="/assets/characters/woody-jessie.webp"
          alt="کلانتر وودی و جسی"
          loading="eager"
          className="block w-full h-full object-cover object-[50%_20%] select-none pointer-events-none"
        />
      </div>
    );
  }

  if (stationId === 'station2') {
    return (
      <div className={`relative w-full h-full overflow-hidden grid grid-cols-2 bg-[#EDE9FE] ${className}`}>
        <img
          src="/assets/characters/buzz.webp"
          alt="باز لایت‌یر"
          loading="eager"
          className="block w-full h-full object-cover object-[50%_15%] select-none pointer-events-none border-l-2 border-white/80"
        />
        <img
          src="/assets/characters/slinky.webp"
          alt="اسلینکی داگ"
          loading="eager"
          className="block w-full h-full object-cover object-[50%_30%] select-none pointer-events-none"
        />
      </div>
    );
  }

  if (stationId === 'station3') {
    return (
      <div className={`relative w-full h-full overflow-hidden grid grid-cols-2 bg-[#ECFCCB] ${className}`}>
        <img
          src="/assets/characters/alien.webp"
          alt="آدم‌فضایی‌ها"
          loading="eager"
          className="block w-full h-full object-cover object-[50%_25%] select-none pointer-events-none border-l-2 border-white/80"
        />
        <img
          src="/assets/characters/buzz.webp"
          alt="باز لایت‌یر"
          loading="eager"
          className="block w-full h-full object-cover object-[50%_15%] select-none pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#E0F2FE] ${className}`}>
      <img
        src="/assets/characters/rex.webp"
        alt="رکس دایناسور"
        loading="eager"
        className="block w-full h-full object-cover object-[50%_16%] select-none pointer-events-none"
      />
    </div>
  );
}

export function WoodyCharacter(props: CharacterProps) {
  return <ToyPortrait character="woody" {...props} />;
}

export function BuzzCharacter(props: CharacterProps) {
  return <ToyPortrait character="buzz" {...props} />;
}

export function JessieCharacter(props: CharacterProps) {
  return <ToyPortrait character="jessie" {...props} />;
}

export function AlienCharacter(props: CharacterProps) {
  return <ToyPortrait character="alien" {...props} />;
}

export function SlinkyCharacter(props: CharacterProps) {
  return <ToyPortrait character="slinky" {...props} />;
}

export function RexCharacter(props: CharacterProps) {
  return <ToyPortrait character="rex" {...props} />;
}

export function HammCharacter(props: CharacterProps) {
  return <ToyPortrait character="hamm" {...props} />;
}

export function CharacterAvatar({
  character,
  mood = 'idle',
  size = 56,
  stretchSpring,
  laserActive,
}: {
  character: CharacterId;
  mood?: CharacterMood;
  size?: number;
  stretchSpring?: boolean;
  laserActive?: boolean;
}) {
  return (
    <ToyPortrait
      character={character}
      mood={mood}
      size={size}
      stretchSpring={stretchSpring}
      laserActive={laserActive}
    />
  );
}

/**
 * Compact, single-row Character Guide Bar with an expandable slide-down drawer (کشویی)
 * so full guidance text is always readable on any screen without pushing the game canvas down.
 */
export function CharacterGuideBar({
  character,
  mood = 'idle',
  message,
  onSpeak,
  onPlayWoodyGuide,
  actionSlot,
}: {
  character: CharacterId;
  mood?: CharacterMood;
  message: string;
  onSpeak?: () => void;
  onPlayWoodyGuide?: () => void;
  actionSlot?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  const handlePrimaryVoice = () => {
    if (onPlayWoodyGuide) {
      onPlayWoodyGuide();
    } else if (onSpeak) {
      onSpeak();
    }
  };

  return (
    <div className="relative z-20 shrink-0">
      <div className="flex items-center justify-between gap-2 bg-[#FFFDF5] border-2 border-[#E2D4B7] rounded-2xl px-2.5 sm:px-3 py-1.5 shadow-sm">
        <button
          type="button"
          onClick={onSpeak ?? onPlayWoodyGuide}
          aria-label={`شنیدن صدای ${CHARACTER_NAMES[character]}`}
          className="shrink-0 focus:outline-none hover:scale-105 transition-transform"
        >
          <CharacterAvatar character={character} mood={mood} size={50} />
        </button>

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? 'بستن متن راهنمای منو' : 'باز کردن متن راهنمای منو'}
          className="flex-1 min-w-0 text-right flex items-center justify-between gap-2 py-1 px-2 rounded-xl hover:bg-[#FAF3E0]/80 transition-colors"
        >
          <span className="text-xs sm:text-sm font-black text-[#1E293B] flex items-center gap-1.5">
            <span className="text-[#2B7FBE]">{CHARACTER_NAMES[character]}</span>
            <span className="text-slate-400">·</span>
            <span>راهنمای منو</span>
          </span>
          <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-black text-[#92400E] bg-[#FEF3C7] border border-[#F59E0B]/40 rounded-lg px-2 py-0.5">
            <span>{open ? 'ببند' : 'مشاهده متن'}</span>
            {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {actionSlot}
          {(onPlayWoodyGuide || onSpeak) && (
            <button
              type="button"
              onClick={handlePrimaryVoice}
              aria-label="شنیدن راهنمای صوتی وودی"
              className="toy-btn min-h-[34px] px-2.5 sm:px-3 rounded-xl bg-[#FFD13B] hover:bg-[#F5C21B] text-[#1E293B] border-b-[3px] border-[#CA8A04] font-black text-xs flex items-center gap-1 whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">راهنمای وودی</span>
              <span className="sm:hidden">صدا</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Slide-Down Drawer (کشویی) showing full menu guide text */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scaleY: 0.94 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -6, scaleY: 0.94 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute top-full inset-x-0 mt-1.5 z-30 origin-top bg-[#FFFDF5] border-2 border-[#D4A373] rounded-2xl p-3.5 shadow-xl"
          >
            <div className="flex items-start gap-2.5">
              <CharacterAvatar character={character} mood={mood} size={64} />
              <div className="flex-1 text-right">
                <span className="text-xs font-black text-[#2B7FBE] block mb-1">
                  {CHARACTER_NAMES[character]}
                </span>
                <p className="text-sm sm:text-base font-bold text-[#1E293B] leading-relaxed">
                  {message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-2.5 pt-2 border-t border-[#EFE5D1]">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="min-h-[32px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
              >
                بستن
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
