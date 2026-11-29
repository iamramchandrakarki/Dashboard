import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  latestEffectiveAssessment,
  synchronizeVendorRatings,
} from './assessments';

describe('assessment rating synchronisation', () => {
  it('keeps each seeded vendor aligned with its latest completed review', () => {
    const data = createSeedData();

    for (const vendor of data.vendors) {
      const latest = latestEffectiveAssessment(data.assessments, vendor.id);
      if (latest) expect(vendor.rating).toBe(latest.rating);
    }
  });

  it('ignores scheduled reviews and applies the newest effective rating', () => {
    const data = createSeedData();
    const vendor = data.vendors[0];
    const latest = latestEffectiveAssessment(data.assessments, vendor.id);
    const assessments = [
      ...data.assessments,
      {
        ...data.assessments[0],
        id: 'asm-latest',
        vendorId: vendor.id,
        assessedAt: '2027-01-01',
        createdAt: '2027-01-01',
        rating: 42,
        status: 'completed' as const,
      },
      {
        ...data.assessments[0],
        id: 'asm-future-scheduled',
        vendorId: vendor.id,
        assessedAt: '2027-02-01',
        createdAt: '2027-02-01',
        rating: 1,
        status: 'scheduled' as const,
      },
    ];

    expect(latest?.id).not.toBe('asm-latest');
    const next = synchronizeVendorRatings(
      data.vendors,
      assessments,
      new Set([vendor.id]),
    );
    expect(next.find((item) => item.id === vendor.id)?.rating).toBe(42);
    expect(next.filter((item) => item.id !== vendor.id)).toEqual(
      data.vendors.filter((item) => item.id !== vendor.id),
    );
  });

  it('falls back to the next effective review and leaves other vendors alone', () => {
    const data = createSeedData();
    const vendor = data.vendors[1];
    const latest = latestEffectiveAssessment(data.assessments, vendor.id);
    expect(latest).toBeDefined();
    const remaining = data.assessments.filter(
      (assessment) => assessment.id !== latest?.id,
    );
    const next = synchronizeVendorRatings(
      data.vendors,
      remaining,
      new Set([vendor.id]),
    );
    const fallback = latestEffectiveAssessment(remaining, vendor.id);

    expect(next.find((item) => item.id === vendor.id)?.rating).toBe(
      fallback?.rating,
    );
  });

  it('retains the current rating when no effective reviews remain', () => {
    const data = createSeedData();
    const vendor = data.vendors[0];
    const remaining = data.assessments.filter(
      (assessment) =>
        assessment.vendorId !== vendor.id || assessment.status === 'scheduled',
    );
    const next = synchronizeVendorRatings(
      data.vendors,
      remaining,
      new Set([vendor.id]),
    );

    expect(latestEffectiveAssessment(remaining, vendor.id)).toBeUndefined();
    expect(next.find((item) => item.id === vendor.id)?.rating).toBe(
      vendor.rating,
    );
  });
});
