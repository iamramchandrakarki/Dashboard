import { describe, expect, it } from 'vitest';
import { createSeedData } from '@/data/seed';
import {
  emptyAssessmentFormValues,
  toAssessmentFormValues,
  validateAssessmentForm,
  type AssessmentFormValues,
} from './assessment-form';

const data = createSeedData();
const vendor = data.vendors[0];

function values(overrides: Partial<AssessmentFormValues> = {}) {
  return {
    ...emptyAssessmentFormValues(vendor.id, '2026-11-01'),
    ...overrides,
  };
}

describe('assessment form validation', () => {
  it('accepts a complete review and normalizes text', () => {
    const result = validateAssessmentForm(
      values({
        assessor: '  Rowan   Hale  ',
        findings: '  MFA coverage expanded.  ',
        rating: '74',
      }),
      data.vendors,
      '2026-11-28',
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.draft).toMatchObject({
      assessor: 'Rowan Hale',
      findings: 'MFA coverage expanded.',
      rating: 74,
      status: 'completed',
    });
  });

  it('rejects missing vendors, invalid dates and future completed reviews', () => {
    const missingVendor = validateAssessmentForm(
      values({ vendorId: 'ven-missing' }),
      data.vendors,
      '2026-11-28',
    );
    const badDate = validateAssessmentForm(
      values({ assessedAt: '2026-02-30' }),
      data.vendors,
      '2026-11-28',
    );
    const future = validateAssessmentForm(
      values({ assessedAt: '2027-01-01' }),
      data.vendors,
      '2026-11-28',
    );
    const futureScheduled = validateAssessmentForm(
      values({
        assessedAt: '2027-01-01',
        status: 'scheduled',
        assessor: 'Rowan Hale',
        rating: '65',
        findings: 'Scheduled annual review.',
      }),
      data.vendors,
      '2026-11-28',
    );

    expect(missingVendor.ok).toBe(false);
    if (!missingVendor.ok) expect(missingVendor.errors.vendorId).toBeTruthy();
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) expect(badDate.errors.assessedAt).toBeTruthy();
    expect(future.ok).toBe(false);
    if (!future.ok) expect(future.errors.assessedAt).toMatch(/future/i);
    expect(futureScheduled.ok).toBe(true);
  });

  it('rejects out-of-range ratings, short assessors and empty findings', () => {
    const result = validateAssessmentForm(
      values({ rating: '101', assessor: 'R', findings: '   ' }),
      data.vendors,
      '2026-11-28',
    );

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors).sort()).toEqual(
      ['assessor', 'findings', 'rating'].sort(),
    );
  });

  it('converts an assessment into editable values', () => {
    const assessment = data.assessments[0];
    expect(toAssessmentFormValues(assessment)).toMatchObject({
      vendorId: assessment.vendorId,
      assessedAt: assessment.assessedAt,
      assessor: assessment.assessor,
      rating: String(assessment.rating),
      findings: assessment.findings,
      status: assessment.status,
    });
  });
});
