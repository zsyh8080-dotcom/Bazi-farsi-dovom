import React from 'react';
import { motion } from 'motion/react';

const COLORS = ['#FFD13B', '#E8453C', '#4AA9E6', '#7AC943', '#A855F7', '#F97316'];

const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: ((i * 37) % 92) + 4,
  delay: (i % 7) * 0.08,
  duration: 1.4 + (i % 5) * 0.22,
  color: COLORS[i % COLORS.length],
  rotate: ((i * 53) % 360) - 180,
  size: 10 + (i % 3) * 4,
}));

export function ConfettiBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-hidden="true"
    >
      {PARTICLES.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -30, opacity: 1, rotate: 0, scale: 0.9 }}
          animate={{ y: '100vh', opacity: [1, 1, 0], rotate: p.rotate + 360 }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 0.65,
            backgroundColor: p.color,
            borderRadius: 3,
          }}
        />
      ))}
    </div>
  );
}
