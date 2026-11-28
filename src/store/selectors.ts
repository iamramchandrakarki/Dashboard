import type { AppData, Assessment, Vendor } from '@/data/types';
import { calculateRiskScore, getRiskTier, type RiskTier } from '@/lib/risk';

export type VendorWithRisk = Vendor & { riskScore: number; riskTier: RiskTier };

export function withRisk(vendor: Vendor): VendorWithRisk {
  const riskScore = calculateRiskScore(vendor);
  return { ...vendor, riskScore, riskTier: getRiskTier(riskScore) };
}

export function selectVendorsByRisk(vendors: readonly Vendor[]): VendorWithRisk[] {
  return vendors
    .map(withRisk)
    .sort((a, b) => b.riskScore - a.riskScore || a.name.localeCompare(b.name));
}

export function selectLatestAssessments(
  assessments: readonly Assessment[],
  limit = 8,
): Assessment[] {
  return [...assessments]
    .sort((a, b) => b.assessedAt.localeCompare(a.assessedAt) || b.id.localeCompare(a.id))
    .slice(0, limit);
}

export type AssessmentWithVendor = Assessment & { vendorName: string };

export function selectAssessmentsWithVendors(
  data: AppData,
  limit?: number,
): AssessmentWithVendor[] {
  const names = new Map(data.vendors.map((vendor) => [vendor.id, vendor.name]));
  const rows = [...data.assessments]
    .sort((a, b) => b.assessedAt.localeCompare(a.assessedAt) || b.id.localeCompare(a.id))
    .map((assessment) => ({
      ...assessment,
      vendorName: names.get(assessment.vendorId) ?? 'Unknown vendor',
    }));

  return typeof limit === 'number' ? rows.slice(0, limit) : rows;
}

export function selectRiskCounts(vendors: readonly Vendor[]): Record<RiskTier, number> {
  const counts: Record<RiskTier, number> = { low: 0, medium: 0, high: 0, critical: 0 };

  for (const vendor of vendors) {
    counts[getRiskTier(calculateRiskScore(vendor))] += 1;
  }

  return counts;
}
