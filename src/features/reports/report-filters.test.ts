import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  EMPTY_REPORT_FILTERS,
  countActiveReportFilters,
  filterReportAssessments,
  filterReportVendors,
  readReportFilters,
  selectMonthlyActivity,
  validateReportFilters,
  writeReportFilters,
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
    const vendorIds = new Set(
      seed.vendors.slice(0, 7).map((vendor) => vendor.id),
    );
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

  it('reads valid report query parameters and ignores malformed values', () => {
    expect(
      readReportFilters(
        new URLSearchParams(
          'region=Europe&criticality=tier-1&risk=high&outcome=follow-up&from=2026-01-01&to=2026-12-31',
        ),
      ),
    ).toEqual({
      region: 'Europe',
      criticality: 'tier-1',
      risk: 'high',
      assessmentStatus: 'follow-up',
      from: '2026-01-01',
      to: '2026-12-31',
    });

    expect(
      readReportFilters(
        new URLSearchParams(
          'region=Mars&criticality=tier-9&risk=urgent&outcome=unknown&from=2026-02-30&to=soon',
        ),
      ),
    ).toEqual(EMPTY_REPORT_FILTERS);
  });

  it('writes only non-default report filters to the URL', () => {
    expect(
      writeReportFilters(
        new URLSearchParams(),
        EMPTY_REPORT_FILTERS,
      ).toString(),
    ).toBe('');

    const params = writeReportFilters(
      new URLSearchParams('region=North America&risk=low&from=2025-01-01'),
      {
        region: 'Europe',
        criticality: 'tier-1',
        risk: 'high',
        assessmentStatus: 'follow-up',
        from: '2026-01-01',
        to: '2026-12-31',
      },
    );

    expect(params.toString()).toBe(
      'region=Europe&criticality=tier-1&risk=high&outcome=follow-up&from=2026-01-01&to=2026-12-31',
    );
    expect(readReportFilters(params)).toMatchObject({
      region: 'Europe',
      to: '2026-12-31',
    });
  });

  it('preserves reversed date ranges for validation instead of dropping them', () => {
    const params = new URLSearchParams('from=2026-12-01&to=2026-01-01');
    expect(readReportFilters(params)).toMatchObject({
      from: '2026-12-01',
      to: '2026-01-01',
    });
    expect(validateReportFilters(readReportFilters(params))).toMatch(
      /on or before/,
    );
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

  it('preserves unrelated URL parameters across filter updates and reset', () => {
    const updated = writeReportFilters(
      new URLSearchParams('utm=a&utm=b&ref=share&region=Europe'),
      { risk: 'high' },
    );
    expect(updated.getAll('utm')).toEqual(['a', 'b']);
    expect(updated.get('ref')).toBe('share');
    expect(updated.get('region')).toBe('Europe');
    expect(updated.get('risk')).toBe('high');

    const reset = writeReportFilters(updated, EMPTY_REPORT_FILTERS);
    expect(reset.toString()).toBe('utm=a&utm=b&ref=share');
  });
});
