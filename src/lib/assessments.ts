import type { Assessment, Vendor } from '@/data/types';

export function compareAssessmentsNewest(
  a: Assessment,
  b: Assessment,
): number {
  return (
    b.assessedAt.localeCompare(a.assessedAt) ||
    b.createdAt.localeCompare(a.createdAt) ||
    b.id.localeCompare(a.id)
  );
}

export function latestEffectiveAssessment(
  assessments: readonly Assessment[],
  vendorId: string,
): Assessment | undefined {
  return assessments
    .filter(
      (assessment) =>
        assessment.vendorId === vendorId && assessment.status !== 'scheduled',
    )
    .sort(compareAssessmentsNewest)[0];
}

export function synchronizeVendorRatings(
  vendors: readonly Vendor[],
  assessments: readonly Assessment[],
  vendorIds: ReadonlySet<string>,
): Vendor[] {
  return vendors.map((vendor) => {
    if (!vendorIds.has(vendor.id)) return vendor;
    const latest = latestEffectiveAssessment(assessments, vendor.id);

    if (!latest || latest.rating === vendor.rating) return vendor;
    return { ...vendor, rating: latest.rating };
  });
}
