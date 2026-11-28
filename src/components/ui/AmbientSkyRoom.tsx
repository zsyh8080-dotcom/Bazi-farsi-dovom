import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useGameStore } from '../../store/gameStore';

const AMBIENT_STARS = [
  { top: '9%', left: '8%', size: 16, delay: 0 },
  { top: '14%', left: '86%', size: 14, delay: 0.8 },
  { top: '26%', left: '22%', size: 12, delay: 1.5 },
  { top: '22%', left: '72%', size: 15, delay: 0.4 },
  { top: '38%', left: '92%', size: 13, delay: 1.9 },
  { top: '42%', left: '5%', size: 12, delay: 1.1 },
];

/**
 * Living sunlit Andy's bedroom atmosphere:
 * - Soft drifting parallax clouds across the sky wallpaper
 * - Warm sunlit glow + floating twinkling stars that brighten as the child earns stars!
 */
export function AmbientSkyRoom() {
  const shouldReduceMotion = useReducedMotion();
  const stationStars = useGameStore((s) => s.stationStars);
  const totalStars = Object.values(stationStars).reduce((sum, n) => sum + (n || 0), 0);
  const glowRatio = Math.min(1, totalStars / 12);
  const visibleStarsCount = Math.min(AMBIENT_STARS.length, 2 + Math.ceil(totalStars / 2));

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Dynamic warm sunlit / starlight lamp aura that grows brighter with progress */}
      <div
        className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full transition-opacity duration-700"
        style={{
          background:
            'radial-gradient(circle, rgba(254,240,138,0.42) 0%, rgba(254,240,138,0.14) 45%, transparent 72%)',
          opacity: 0.45 + glowRatio * 0.55,
        }}
      />

      {/* Parallax drifting sunlit clouds */}
      {!shouldReduceMotion && (
        <>
          <div className="ambient-cloud-slow absolute top-[6%] -left-24 opacity-45">
            <svg width="160" height="62" viewBox="0 0 160 62" fill="none">
              <path
                d="M28 50h102c12 0 21-8 21-19s-9-19-21-19c-2 0-4 0-6 1C119 5 109 0 97 0 82 0 70 10 67 23c-3-2-7-3-11-3-11 0-20 8-21 19-9 1-16 5-16 11h9z"
                fill="white"
              />
            </svg>
          </div>

          <div className="ambient-cloud-med absolute top-[20%] -left-32 opacity-35">
            <svg width="128" height="50" viewBox="0 0 160 62" fill="none">
              <path
                d="M28 50h102c12 0 21-8 21-19s-9-19-21-19c-2 0-4 0-6 1C119 5 109 0 97 0 82 0 70 10 67 23c-3-2-7-3-11-3-11 0-20 8-21 19-9 1-16 5-16 11h9z"
                fill="white"
              />
            </svg>
          </div>
        </>
      )}

      {/* Subtle twinkling golden room stars unlocked as the child earns stars */}
      {AMBIENT_STARS.slice(0, visibleStarsCount).map((st, idx) => (
        <motion.span
          key={idx}
          style={{ top: st.top, left: st.left, fontSize: st.size }}
          animate={
            shouldReduceMotion
              ? { opacity: 0.6 }
              : {
                  opacity: [0.32, 0.9, 0.32],
                  scale: [0.9, 1.18, 0.9],
                  y: [0, -4, 0],
                }
          }
          transition={
            shouldReduceMotion
              ? undefined
              : {
                  duration: 3.4 + idx * 0.45,
                  delay: st.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
          className="absolute drop-shadow-[0_0_8px_rgba(255,209,59,0.7)]"
        >
          ✦
        </motion.span>
      ))}
    </div>
  );
}
