import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Volume2 } from 'lucide-react';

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
  const shouldReduceMotion = useReducedMotion();

  const moodRing = laserActive
    ? 'ring-4 ring-[#7AC943] border-[#3F7D18] shadow-[0_0_18px_rgba(122,201,67,0.55)]'
    : mood === 'happy'
      ? 'ring-4 ring-[#FFD13B] border-[#F59E0B] shadow-[0_0_18px_rgba(255,209,59,0.55)]'
      : mood === 'talking'
        ? 'ring-4 ring-[#4AA9E6] border-[#2B7FBE] shadow-[0_0_16px_rgba(74,169,230,0.55)]'
        : mood === 'hint'
          ? 'ring-4 ring-[#F59E0B] border-[#B45309] shadow-[0_0_16px_rgba(245,158,11,0.5)]'
          : 'border-[#F59E0B]/90 ring-2 ring-white/80 shadow-lg';

  const portraitAnimate = shouldReduceMotion
    ? { y: 0, scale: 1 }
    : stretchSpring
      ? { scaleX: [1, 1.14, 0.96, 1.06], scaleY: [1, 0.92, 1.04, 0.96] }
      : mood === 'happy'
        ? { y: [0, -7, 0, -4, 0], scale: [1, 1.08, 0.98, 1.05, 1], rotate: [0, -3, 3, 0] }
        : mood === 'talking'
          ? {
              y: [0, -2.5, 0],
              scaleX: [1, 1.04, 0.98, 1],
              scaleY: [1, 0.97, 1.03, 1],
              rotate: [0, -1.6, 1.6, 0],
            }
          : mood === 'hint'
            ? { rotate: [0, -3, 3, 0], scale: 1.03 }
            : { y: 0, scale: 1, scaleX: 1, scaleY: 1, rotate: 0 };

  const portraitTransition = shouldReduceMotion
    ? { duration: 0.1 }
    : stretchSpring
      ? { duration: 0.48, ease: 'easeInOut' as const }
      : mood === 'talking'
        ? { duration: 0.72, repeat: Infinity, ease: 'easeInOut' as const }
        : mood === 'happy'
          ? { duration: 0.65, ease: 'easeOut' as const }
          : mood === 'hint'
            ? { duration: 0.42, ease: 'easeInOut' as const }
            : { type: 'spring' as const, stiffness: 280, damping: 18 };

  return (
    <motion.div
      animate={portraitAnimate}
      transition={portraitTransition}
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

      {/* Animated live speech wave badge when character is actively talking */}
      {mood === 'talking' && !shouldReduceMotion && (
        <div
          className="pointer-events-none absolute bottom-1 left-1 px-1.5 py-0.5 rounded-full bg-[#0284C7]/90 border border-white/80 flex items-end gap-[2px] h-4 shadow-sm"
          aria-hidden="true"
        >
          {[0, 0.15, 0.3].map((delay, i) => (
            <motion.span
              key={i}
              animate={{ scaleY: [0.35, 1, 0.45] }}
              transition={{ duration: 0.5, delay, repeat: Infinity, ease: 'easeInOut' }}
              className="w-[2.5px] h-2.5 bg-[#FEF08A] rounded-full origin-bottom"
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}

/**
 * Full-bleed authentic Toy Story character cover artwork for the 4 Hub station cards.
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
      <div className={`relative w-full h-full grid grid-cols-2 overflow-hidden bg-[#EDE9FE] ${className}`}>
        <div className="relative h-full overflow-hidden border-l-2 border-white/70">
          <img
            src="/assets/characters/buzz.webp"
            alt="باز لایت‌یر"
            loading="eager"
            className="block w-full h-full object-cover object-top select-none pointer-events-none"
          />
        </div>
        <div className="relative h-full overflow-hidden">
          <img
            src="/assets/characters/slinky.webp"
            alt="اسلینکی داگ"
            loading="eager"
            className="block w-full h-full object-cover object-[50%_38%] select-none pointer-events-none"
          />
        </div>
      </div>
    );
  }

  if (stationId === 'station3') {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#ECFCCB] ${className}`}>
        <img
          src="/assets/characters/alien.webp"
          alt="آدم‌فضایی‌های سبز"
          loading="eager"
          className="block w-full h-full object-cover object-center select-none pointer-events-none"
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
        className="block w-full h-full object-cover object-[50%_20%] select-none pointer-events-none"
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
  const handlePrimaryVoice = () => {
    if (onPlayWoodyGuide) {
      onPlayWoodyGuide();
    } else if (onSpeak) {
      onSpeak();
    }
  };

  return (
    <div className="relative z-20 shrink-0">
      <div className="flex items-center justify-between gap-2 bg-[#FFFDF5]/95 border-2 border-[#E2D4B7] rounded-2xl px-2.5 sm:px-3 py-1.5 shadow-xs">
        <button
          type="button"
          onClick={handlePrimaryVoice}
          aria-label={`شنیدن صدای ${CHARACTER_NAMES[character]}`}
          className="shrink-0 focus:outline-none hover:scale-105 transition-transform"
        >
          <CharacterAvatar character={character} mood={mood} size={40} />
        </button>

        <p className="flex-1 min-w-0 text-right text-xs sm:text-sm font-extrabold text-[#1E293B] leading-snug line-clamp-2 sm:line-clamp-1">
          {message}
        </p>

        <div className="flex items-center gap-1.5 shrink-0">
          {actionSlot}
          {(onPlayWoodyGuide || onSpeak) && (
            <button
              type="button"
              onClick={handlePrimaryVoice}
              aria-label="شنیدن راهنمای صوتی"
              className="toy-btn min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-[#FFD13B] hover:bg-[#F5C21B] text-[#0F172A] border-b-[3px] border-[#CA8A04] font-black text-xs flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Volume2 className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">گوش کن</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
