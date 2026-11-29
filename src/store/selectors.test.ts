import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  selectAssessmentQueue,
  selectCapacityUsage,
  selectMonitoredVendors,
  selectOverdueAssessments,
  selectRegionalRisk,
} from './selectors';

describe('overview selectors', () => {
  const seed = createSeedData();

  it('groups every vendor by region and risk tier', () => {
    const regions = selectRegionalRisk(seed.vendors);

    expect(regions).toHaveLength(4);
    expect(regions.reduce((total, region) => total + region.total, 0)).toBe(
      seed.vendors.length,
    );

    for (const region of regions) {
      expect(region.total).toBe(
        region.low + region.medium + region.high + region.critical,
      );
      expect(region.elevated).toBe(region.high + region.critical);
    }
  });

  it('returns zeroed regional rows for an empty portfolio', () => {
    const regions = selectRegionalRisk([]);

    expect(regions).toHaveLength(4);
    expect(
      regions.every((region) => region.total === 0 && region.elevated === 0),
    ).toBe(true);
  });

  it('excludes inactive vendors from monitoring capacity', () => {
    const monitored = selectMonitoredVendors(seed.vendors);
    const usage = selectCapacityUsage(seed.vendors, 30);

    expect(monitored).toHaveLength(23);
    expect(usage).toMatchObject({
      monitoredCount: 23,
      used: 23,
      available: 7,
      utilization: 77,
      overCapacity: false,
    });
  });

  it('clamps capacity usage when the portfolio exceeds the limit', () => {
    expect(selectCapacityUsage(seed.vendors, 10)).toMatchObject({
      monitoredCount: 23,
      used: 10,
      available: 0,
      utilization: 100,
      overCapacity: true,
    });

    expect(selectCapacityUsage(seed.vendors, 0)).toMatchObject({
      used: 0,
      available: 0,
      utilization: 0,
      overCapacity: true,
    });
  });

  it('builds an actionable queue with overdue reviews before follow-ups', () => {
    const queue = selectAssessmentQueue(
      seed,
      new Date('2026-11-28T12:00:00Z'),
      5,
    );

    expect(queue).toHaveLength(5);
    expect(queue.filter((item) => item.queueReason === 'overdue')).toHaveLength(4);
    expect(queue[0]).toMatchObject({
      id: 'asm-001',
      vendorName: 'Aster Cloud',
      queueReason: 'overdue',
    });
    expect(queue[4]).toMatchObject({
      id: 'asm-008',
      queueReason: 'follow-up',
    });
  });

  it('uses the local calendar day for overdue reviews', () => {
    const endOfLocalDay = new Date(2026, 10, 28, 23, 30);
    expect(
      selectOverdueAssessments(seed.assessments, endOfLocalDay),
    ).toHaveLength(4);
    expect(
      selectAssessmentQueue(seed, endOfLocalDay, 5).filter(
        (item) => item.queueReason === 'overdue',
      ),
    ).toHaveLength(4);
  });

  it('counts only scheduled assessments whose date has passed', () => {
    const overdue = selectOverdueAssessments(
      seed.assessments,
      new Date('2026-11-28T12:00:00Z'),
    );
    const beforeSchedule = selectOverdueAssessments(
      seed.assessments,
      new Date('2026-01-01T12:00:00Z'),
    );

    expect(overdue).toHaveLength(4);
    expect(
      overdue.every((assessment) => assessment.status === 'scheduled'),
    ).toBe(true);
    expect(beforeSchedule).toHaveLength(0);
  });
});
