import type { CriticalityTier, Vendor } from '@/data/types';

export const RISK_TIERS = ['low', 'medium', 'high', 'critical'] as const;
export type RiskTier = (typeof RISK_TIERS)[number];

export const RISK_TIER_LABELS: Record<RiskTier, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
};

export const CRITICALITY_WEIGHTS: Record<CriticalityTier, number> = {
  'tier-1': 10,
  'tier-2': 5,
  'tier-3': 0,
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export type RiskInput = Pick<Vendor, 'rating' | 'criticality' | 'dataAccess'>;

export function calculateRiskScore(vendor: RiskInput): number {
  const base = 100 - clamp(vendor.rating, 0, 100);
  const criticalityWeight = CRITICALITY_WEIGHTS[vendor.criticality];
  const dataWeight = vendor.dataAccess === 'sensitive' ? 5 : 0;

  return Math.round(clamp(base + criticalityWeight + dataWeight, 0, 100));
}

export function getRiskTier(score: number): RiskTier {
  if (score <= 24) return 'low';
  if (score <= 49) return 'medium';
  if (score <= 74) return 'high';
  return 'critical';
}

export function getVendorRisk(vendor: RiskInput): { score: number; tier: RiskTier } {
  const score = calculateRiskScore(vendor);
  return { score, tier: getRiskTier(score) };
}

export function countByRiskTier(vendors: readonly RiskInput[]): Record<RiskTier, number> {
  const counts: Record<RiskTier, number> = { low: 0, medium: 0, high: 0, critical: 0 };

  for (const vendor of vendors) {
    counts[getRiskTier(calculateRiskScore(vendor))] += 1;
  }

  return counts;
}

export function averageRating(vendors: readonly Pick<Vendor, 'rating'>[]): number {
  if (vendors.length === 0) return 0;
  return vendors.reduce((total, vendor) => total + vendor.rating, 0) / vendors.length;
}
