import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  EMPTY_REPORT_FILTERS,
  countActiveReportFilters,
  filterReportAssessments,
  filterReportVendors,
  selectMonthlyActivity,
  validateReportFilters,
} from './report-filters';

const seed = createSeedData();

describe('report filters', () => {
  it('filters vendors by region, criticality and calculated risk', () => {
    const all = filterReportVendors(seed.vendors, EMPTY_REPORT_FILTERS);
    const scoped = filterReportVendors(seed.vendors, {
      ...EMPTY_REPORT_FILTERS,
      region: 'Europe',
      criticality: 'tier-1',
      risk: 'high',
    });

    expect(all).toHaveLength(seed.vendors.length);
    expect(scoped.length).toBeGreaterThan(0);
    expect(
      scoped.every(
        (vendor) =>
          vendor.region === 'Europe' &&
          vendor.criticality === 'tier-1' &&
          vendor.riskTier === 'high',
      ),
    ).toBe(true);
    expect(all[0].riskScore).toBeGreaterThanOrEqual(all.at(-1)!.riskScore);
  });

  it('scopes assessments to vendor ids, outcomes and an inclusive period', () => {
    const vendorIds = new Set(seed.vendors.slice(0, 7).map((vendor) => vendor.id));
    const scoped = filterReportAssessments(seed.assessments, vendorIds, {
      ...EMPTY_REPORT_FILTERS,
      assessmentStatus: 'completed',
      from: '2026-01-01',
      to: '2026-12-31',
    });

    expect(scoped.length).toBeGreaterThan(0);
    expect(
      scoped.every(
        (assessment) =>
          vendorIds.has(assessment.vendorId) &&
          assessment.status === 'completed' &&
          assessment.assessedAt >= '2026-01-01' &&
          assessment.assessedAt <= '2026-12-31',
      ),
    ).toBe(true);
  });

  it('validates real date ranges', () => {
    expect(validateReportFilters(EMPTY_REPORT_FILTERS)).toBeNull();
    expect(
      validateReportFilters({
        ...EMPTY_REPORT_FILTERS,
        from: '2026-02-30',
      }),
    ).toMatch(/valid period start/);
    expect(
      validateReportFilters({
        ...EMPTY_REPORT_FILTERS,
        from: '2026-12-01',
        to: '2026-01-01',
      }),
    ).toMatch(/on or before/);
  });

  it('counts active filters and groups recent monthly activity', () => {
    expect(countActiveReportFilters(EMPTY_REPORT_FILTERS)).toBe(0);
    expect(
      countActiveReportFilters({
        ...EMPTY_REPORT_FILTERS,
        region: 'Europe',
        assessmentStatus: 'follow-up',
        from: '2026-01-01',
      }),
    ).toBe(3);

    const monthly = selectMonthlyActivity(seed.assessments, 4);
    expect(monthly).toHaveLength(4);
    expect(monthly[0].key > monthly[1].key).toBe(true);
    expect(monthly.every((month) => month.count > 0)).toBe(true);
    expect(selectMonthlyActivity([])).toEqual([]);
  });
});
