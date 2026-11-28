import { describe, expect, it } from 'vitest';
import { isValidIsoDate, localIsoDate } from './dates';

describe('date helpers', () => {
  it('validates real calendar dates in ISO form', () => {
    expect(isValidIsoDate('2026-11-28')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-13-01')).toBe(false);
    expect(isValidIsoDate('2026-1-01')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('formats the local calendar day without a UTC rollover', () => {
    const date = new Date(2026, 11, 31, 23, 30);
    expect(localIsoDate(date)).toBe('2026-12-31');
    expect(localIsoDate(new Date(2026, 0, 1, 0, 15))).toBe('2026-01-01');
  });
});
