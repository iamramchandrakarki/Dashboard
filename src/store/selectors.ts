import {
  REGIONS,
  type AppData,
  type Assessment,
  type Region,
  type Vendor,
} from '@/data/types';
import { compareAssessmentsNewest } from '@/lib/assessments';
import { localIsoDate } from '@/lib/dates';
import { calculateRiskScore, getRiskTier, type RiskTier } from '@/lib/risk';

export type VendorWithRisk = Vendor & { riskScore: number; riskTier: RiskTier };

export function withRisk(vendor: Vendor): VendorWithRisk {
  const riskScore = calculateRiskScore(vendor);
  return { ...vendor, riskScore, riskTier: getRiskTier(riskScore) };
}

export function selectVendorsByRisk(
  vendors: readonly Vendor[],
): VendorWithRisk[] {
  return vendors
    .map(withRisk)
    .sort((a, b) => b.riskScore - a.riskScore || a.name.localeCompare(b.name));
}

export function selectLatestAssessments(
  assessments: readonly Assessment[],
  limit = 8,
): Assessment[] {
  return [...assessments].sort(compareAssessmentsNewest).slice(0, limit);
}

export type AssessmentWithVendor = Assessment & { vendorName: string };

export function selectAssessmentsWithVendors(
  data: AppData,
  limit?: number,
): AssessmentWithVendor[] {
  const names = new Map(data.vendors.map((vendor) => [vendor.id, vendor.name]));
  const rows = [...data.assessments]
    .sort(compareAssessmentsNewest)
    .map((assessment) => ({
      ...assessment,
      vendorName: names.get(assessment.vendorId) ?? 'Unknown vendor',
    }));

  return typeof limit === 'number' ? rows.slice(0, limit) : rows;
}

export function selectVendorAssessments(
  assessments: readonly Assessment[],
  vendorId: string,
): Assessment[] {
  return assessments
    .filter((assessment) => assessment.vendorId === vendorId)
    .sort(compareAssessmentsNewest);
}

export function selectScheduledAssessments(
  assessments: readonly Assessment[],
  vendorId: string,
): Assessment[] {
  return selectVendorAssessments(assessments, vendorId)
    .filter((assessment) => assessment.status === 'scheduled')
    .sort((a, b) => a.assessedAt.localeCompare(b.assessedAt));
}

export function selectMonitoredVendors(vendors: readonly Vendor[]): Vendor[] {
  return vendors.filter((vendor) => vendor.status !== 'inactive');
}

export type RegionRisk = Record<RiskTier, number> & {
  region: Region;
  total: number;
  elevated: number;
};

export function selectRegionalRisk(vendors: readonly Vendor[]): RegionRisk[] {
  return REGIONS.map((region) => {
    const regionalVendors = vendors.filter(
      (vendor) => vendor.region === region,
    );
    const counts = selectRiskCounts(regionalVendors);

    return {
      region,
      ...counts,
      total: regionalVendors.length,
      elevated: counts.high + counts.critical,
    };
  });
}

export type CapacityUsage = {
  monitoredCount: number;
  used: number;
  available: number;
  utilization: number;
  overCapacity: boolean;
};

export function selectCapacityUsage(
  vendors: readonly Vendor[],
  capacity: number,
): CapacityUsage {
  const monitoredCount = selectMonitoredVendors(vendors).length;
  const safeCapacity = Math.max(0, capacity);
  const used = Math.min(monitoredCount, safeCapacity);

  return {
    monitoredCount,
    used,
    available: Math.max(safeCapacity - used, 0),
    utilization:
      safeCapacity === 0
        ? 0
        : Math.min(100, Math.round((monitoredCount / safeCapacity) * 100)),
    overCapacity: monitoredCount > safeCapacity,
  };
}

export function selectOverdueAssessments(
  assessments: readonly Assessment[],
  today = new Date(),
): Assessment[] {
  const todayIso = localIsoDate(today);

  return assessments.filter(
    (assessment) =>
      assessment.status === 'scheduled' && assessment.assessedAt < todayIso,
  );
}

export type AssessmentQueueItem = AssessmentWithVendor & {
  queueReason: 'overdue' | 'follow-up';
};

export function selectAssessmentQueue(
  data: AppData,
  today = new Date(),
  limit = 5,
): AssessmentQueueItem[] {
  const todayIso = localIsoDate(today);
  const names = new Map(data.vendors.map((vendor) => [vendor.id, vendor.name]));
  const toItem = (
    assessment: Assessment,
    queueReason: AssessmentQueueItem['queueReason'],
  ): AssessmentQueueItem => ({
    ...assessment,
    vendorName: names.get(assessment.vendorId) ?? 'Unknown vendor',
    queueReason,
  });
  const byDate = (a: Assessment, b: Assessment) =>
    a.assessedAt.localeCompare(b.assessedAt) || a.id.localeCompare(b.id);
  const overdue = data.assessments
    .filter(
      (assessment) =>
        assessment.status === 'scheduled' && assessment.assessedAt < todayIso,
    )
    .sort(byDate)
    .map((assessment) => toItem(assessment, 'overdue'));
  const followUps = data.assessments
    .filter((assessment) => assessment.status === 'follow-up')
    .sort(byDate)
    .map((assessment) => toItem(assessment, 'follow-up'));

  return [...overdue, ...followUps].slice(0, limit);
}

export function selectRiskCounts(
  vendors: readonly Vendor[],
): Record<RiskTier, number> {
  const counts: Record<RiskTier, number> = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };

  for (const vendor of vendors) {
    counts[getRiskTier(calculateRiskScore(vendor))] += 1;
  }

  return counts;
}
