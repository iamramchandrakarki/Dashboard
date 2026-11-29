import { describe, expect, it } from 'vitest';
import {
  averageRating,
  calculateRiskScore,
  countByRiskTier,
  getRiskTier,
} from './risk';

describe('risk scoring', () => {
  it('combines rating, criticality and sensitive data weights', () => {
    expect(
      calculateRiskScore({ rating: 70, criticality: 'tier-1', dataAccess: 'sensitive' }),
    ).toBe(45);
    expect(
      calculateRiskScore({ rating: 70, criticality: 'tier-3', dataAccess: 'none' }),
    ).toBe(30);
  });

  it('clamps the score between 0 and 100', () => {
    expect(
      calculateRiskScore({ rating: 0, criticality: 'tier-1', dataAccess: 'sensitive' }),
    ).toBe(100);
    expect(
      calculateRiskScore({ rating: 100, criticality: 'tier-3', dataAccess: 'none' }),
    ).toBe(0);
  });

  it('uses the documented tier boundaries', () => {
    expect(getRiskTier(24)).toBe('low');
    expect(getRiskTier(25)).toBe('medium');
    expect(getRiskTier(49)).toBe('medium');
    expect(getRiskTier(50)).toBe('high');
    expect(getRiskTier(74)).toBe('high');
    expect(getRiskTier(75)).toBe('critical');
  });

  it('counts vendors by tier and averages ratings', () => {
    const counts = countByRiskTier([
      { rating: 90, criticality: 'tier-3', dataAccess: 'none' },
      { rating: 70, criticality: 'tier-1', dataAccess: 'sensitive' },
      { rating: 40, criticality: 'tier-1', dataAccess: 'sensitive' },
    ]);

    expect(counts).toEqual({ low: 1, medium: 1, high: 0, critical: 1 });
    expect(averageRating([{ rating: 80 }, { rating: 90 }])).toBe(85);
    expect(averageRating([])).toBe(0);
  });
});
