import { describe, expect, it } from 'vitest';
import { clamp, cn } from './utils';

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
