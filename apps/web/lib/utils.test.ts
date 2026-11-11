import { describe, expect, it } from 'vitest';
import { clamp, cn, roleArticle } from './utils';

describe('clamp', () => {
  it('clamps below min and above max', () => {
    expect(clamp(-5)).toBe(0);
    expect(clamp(142)).toBe(100);
    expect(clamp(42)).toBe(42);
  });

  it('treats NaN as min', () => {
    expect(clamp(Number.NaN)).toBe(0);
  });
});

describe('cn', () => {
  it('merges conflicting tailwind classes', () => {
    expect(cn('px-2 px-4')).toBe('px-4');
  });
});

describe('roleArticle', () => {
  it('uses "an" before vowel-initial roles and "a" otherwise', () => {
    expect(roleArticle('AI Engineer')).toBe('an');
    expect(roleArticle('Engineer')).toBe('an');
    // Letter heuristic: "ML" starts with a consonant letter.
    expect(roleArticle('  ML Engineer ')).toBe('a');
    expect(roleArticle('FULL STACK DEVELOPER')).toBe('a');
    expect(roleArticle('Backend Engineer')).toBe('a');
  });

  it('falls back to "a" for empty input', () => {
    expect(roleArticle('')).toBe('a');
  });
});
