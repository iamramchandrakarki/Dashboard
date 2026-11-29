import {
  ASSESSMENT_STATUSES,
  CRITICALITY_TIERS,
  REGIONS,
  type Assessment,
  type AssessmentStatus,
  type CriticalityTier,
  type Region,
  type Vendor,
} from '@/data/types';
import { isValidIsoDate } from '@/lib/dates';
import { RISK_TIERS, type RiskTier } from '@/lib/risk';
import { withRisk, type VendorWithRisk } from '@/store/selectors';

export type ReportFilters = {
  region: Region | 'all';
  criticality: CriticalityTier | 'all';
  risk: RiskTier | 'all';
  assessmentStatus: AssessmentStatus | 'all';
  from: string;
  to: string;
};

export const EMPTY_REPORT_FILTERS: ReportFilters = {
  region: 'all',
  criticality: 'all',
  risk: 'all',
  assessmentStatus: 'all',
  from: '',
  to: '',
};

function isOneOf<T extends string>(
  options: readonly T[],
  value: string | null,
): value is T {
  return value !== null && (options as readonly string[]).includes(value);
}

export function readReportFilters(
  searchParams: URLSearchParams,
): ReportFilters {
  const regionParam = searchParams.get('region');
  const criticalityParam = searchParams.get('criticality');
  const riskParam = searchParams.get('risk');
  const outcomeParam = searchParams.get('outcome');
  const fromParam = searchParams.get('from') ?? '';
  const toParam = searchParams.get('to') ?? '';

  return {
    region: isOneOf(REGIONS, regionParam) ? regionParam : 'all',
    criticality: isOneOf(CRITICALITY_TIERS, criticalityParam)
      ? criticalityParam
      : 'all',
    risk: isOneOf(RISK_TIERS, riskParam) ? riskParam : 'all',
    assessmentStatus: isOneOf(ASSESSMENT_STATUSES, outcomeParam)
      ? outcomeParam
      : 'all',
    from: isValidIsoDate(fromParam) ? fromParam : '',
    to: isValidIsoDate(toParam) ? toParam : '',
  };
}

const REPORT_FILTER_KEYS = [
  'region',
  'criticality',
  'risk',
  'outcome',
  'from',
  'to',
] as const;

export function writeReportFilters(
  current: URLSearchParams,
  patch: Partial<ReportFilters>,
): URLSearchParams {
  const next = { ...readReportFilters(current), ...patch };
  const params = new URLSearchParams(current);
  for (const key of REPORT_FILTER_KEYS) {
    params.delete(key);
  }

  if (next.region !== 'all') params.set('region', next.region);
  if (next.criticality !== 'all') params.set('criticality', next.criticality);
  if (next.risk !== 'all') params.set('risk', next.risk);
  if (next.assessmentStatus !== 'all')
    params.set('outcome', next.assessmentStatus);
  if (next.from && isValidIsoDate(next.from)) params.set('from', next.from);
  if (next.to && isValidIsoDate(next.to)) params.set('to', next.to);

  return params;
}

export function validateReportFilters(filters: ReportFilters): string | null {
  if (filters.from && !isValidIsoDate(filters.from)) {
    return 'Enter a valid period start date.';
  }
  if (filters.to && !isValidIsoDate(filters.to)) {
    return 'Enter a valid period end date.';
  }
  if (filters.from && filters.to && filters.from > filters.to) {
    return 'The period start date must be on or before the end date.';
  }
  return null;
}

export function countActiveReportFilters(filters: ReportFilters): number {
  return [
    filters.region !== 'all',
    filters.criticality !== 'all',
    filters.risk !== 'all',
    filters.assessmentStatus !== 'all',
    Boolean(filters.from || filters.to),
  ].filter(Boolean).length;
}

export function filterReportVendors(
  vendors: readonly Vendor[],
  filters: ReportFilters,
): VendorWithRisk[] {
  return vendors
    .map(withRisk)
    .filter((vendor) => {
      if (filters.region !== 'all' && vendor.region !== filters.region)
        return false;
      if (
        filters.criticality !== 'all' &&
        vendor.criticality !== filters.criticality
      ) {
        return false;
      }
      return filters.risk === 'all' || vendor.riskTier === filters.risk;
    })
    .sort((a, b) => b.riskScore - a.riskScore || a.name.localeCompare(b.name));
}

export function filterReportAssessments(
  assessments: readonly Assessment[],
  vendorIds: ReadonlySet<string>,
  filters: ReportFilters,
): Assessment[] {
  return assessments.filter((assessment) => {
    if (!vendorIds.has(assessment.vendorId)) return false;
    if (
      filters.assessmentStatus !== 'all' &&
      assessment.status !== filters.assessmentStatus
    ) {
      return false;
    }
    if (filters.from && assessment.assessedAt < filters.from) return false;
    if (filters.to && assessment.assessedAt > filters.to) return false;
    return true;
  });
}

export type MonthlyActivity = {
  key: string;
  label: string;
  count: number;
};

export function selectMonthlyActivity(
  assessments: readonly Assessment[],
  limit = 6,
): MonthlyActivity[] {
  const counts = new Map<string, number>();

  for (const assessment of assessments) {
    const key = assessment.assessedAt.slice(0, 7);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, limit)
    .map(([key, count]) => ({
      key,
      label: new Intl.DateTimeFormat('en', {
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${key}-01T00:00:00Z`)),
      count,
    }));
}
