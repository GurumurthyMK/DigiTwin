import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Returns true when the user prefers reduced motion. Safe for SSR. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Clamps a number to [min, max]. Used by Progress / ProgressRing. */
export function clamp(value: number, min = 0, max = 100): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Indefinite article for a role/title ("an AI Engineer", "a Full Stack
 * Developer"). Vowel-letter heuristic — good enough for display copy, and
 * roles are user-typed so no fixed list can cover them.
 */
export function roleArticle(role: string): 'a' | 'an' {
  const first = role.trim().charAt(0).toLowerCase();
  return ['a', 'e', 'i', 'o', 'u'].includes(first) ? 'an' : 'a';
}
