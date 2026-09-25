'use client';

import { motion, useReducedMotion } from 'motion/react';
import { clamp, cn } from '@/lib/utils';

export function Progress({
  value,
  className,
  ariaLabel = 'Progress',
}: {
  value: number;
  className?: string;
  ariaLabel?: string;
}) {
  const reduce = useReducedMotion();
  const pct = clamp(value);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={ariaLabel}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', className)}
    >
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-[#6D5DFB] to-[#42D9FF]"
        initial={false}
        animate={{ width: `${pct}%` }}
        transition={reduce ? { duration: 0 } : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function ProgressRing({
  value,
  size = 56,
  stroke = 6,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const pct = clamp(value);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" role="img" aria-label={label ?? `${Math.round(pct)} percent complete`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#dt-ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={reduce ? { duration: 0 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
        <defs>
          <linearGradient id="dt-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6D5DFB" />
            <stop offset="100%" stopColor="#42D9FF" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-[12px] font-semibold text-[#F2F4F8]">{Math.round(pct)}%</span>
    </div>
  );
}
