import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

const PARTICLES = [
  { emoji: '⭐', x: -58, y: -42, delay: 0 },
  { emoji: '✨', x: 56, y: -44, delay: 0.04 },
  { emoji: '🌟', x: -72, y: 10, delay: 0.06 },
  { emoji: '✨', x: 70, y: 12, delay: 0.08 },
  { emoji: '⭐', x: -34, y: -64, delay: 0.03 },
  { emoji: '🎉', x: 36, y: -62, delay: 0.07 },
  { emoji: '💫', x: 0, y: -72, delay: 0.02 },
];

/**
 * Lightweight, juicy star & sparkle burst played right on top of a solved card
 * so 7–8 year-old kids get immediate joyful visual feedback without blocking clicks.
 */
export function SparklePop({ active }: { active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <div
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-visible"
          aria-hidden="true"
        >
          {PARTICLES.map((p, idx) => (
            <motion.span
              key={idx}
              initial={{ opacity: 0, scale: 0.3, x: 0, y: 0, rotate: -20 }}
              animate={{
                opacity: [0, 1, 1, 0],
                scale: [0.4, 1.25, 1, 0.6],
                x: p.x,
                y: p.y,
                rotate: [0, 25, -15],
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75, delay: p.delay, ease: 'easeOut' }}
              className="absolute text-xl sm:text-2xl drop-shadow-sm select-none"
            >
              {p.emoji}
            </motion.span>
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
