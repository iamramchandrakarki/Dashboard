import {
  ASSESSMENT_STATUSES,
  type Assessment,
  type AssessmentStatus,
  type Vendor,
} from '@/data/types';

export type AssessmentFormValues = {
  vendorId: string;
  assessedAt: string;
  assessor: string;
  rating: string;
  findings: string;
  status: AssessmentStatus | '';
};

export type AssessmentDraft = {
  vendorId: string;
  assessedAt: string;
  assessor: string;
  rating: number;
  findings: string;
  status: AssessmentStatus;
};

export type AssessmentFormErrors = Partial<
  Record<keyof AssessmentFormValues, string>
>;

export type AssessmentValidation =
  | { ok: true; draft: AssessmentDraft }
  | { ok: false; errors: AssessmentFormErrors };

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function collapseWhitespace(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function emptyAssessmentFormValues(
  vendorId = '',
  assessedAt = new Date().toISOString().slice(0, 10),
  status: AssessmentStatus = 'completed',
): AssessmentFormValues {
  return {
    vendorId,
    assessedAt,
    assessor: '',
    rating: '',
    findings: '',
    status,
  };
}

export function toAssessmentFormValues(
  assessment: Assessment,
): AssessmentFormValues {
  return {
    vendorId: assessment.vendorId,
    assessedAt: assessment.assessedAt,
    assessor: assessment.assessor,
    rating: String(assessment.rating),
    findings: assessment.findings,
    status: assessment.status,
  };
}

export function validateAssessmentForm(
  values: AssessmentFormValues,
  vendors: readonly Vendor[],
  today = new Date().toISOString().slice(0, 10),
): AssessmentValidation {
  const errors: AssessmentFormErrors = {};
  const vendorId = values.vendorId;
  const assessedAt = values.assessedAt.trim();
  const assessor = collapseWhitespace(values.assessor);
  const findings = values.findings.trim();
  const rating = Number(values.rating);
  const status = ASSESSMENT_STATUSES.find((item) => item === values.status);

  if (!vendors.some((vendor) => vendor.id === vendorId)) {
    errors.vendorId = 'Select an existing vendor.';
  }

  if (!isValidDate(assessedAt) || assessedAt < '2000-01-01' || assessedAt > '2100-12-31') {
    errors.assessedAt = 'Enter a valid review date between 2000 and 2100.';
  } else if (status !== 'scheduled' && assessedAt > today) {
    errors.assessedAt = 'Completed and follow-up reviews cannot be dated in the future.';
  }

  if (assessor.length < 2 || assessor.length > 80) {
    errors.assessor = 'Enter an assessor name between 2 and 80 characters.';
  }

  if (!status) {
    errors.status = 'Select a review status.';
  }

  if (values.rating.trim().length === 0 || !Number.isInteger(rating) || rating < 0 || rating > 100) {
    errors.rating = 'Enter a whole number from 0 to 100.';
  }

  if (findings.length < 5 || findings.length > 1000) {
    errors.findings = 'Enter findings between 5 and 1000 characters.';
  }

  if (Object.keys(errors).length > 0 || !status) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    draft: { vendorId, assessedAt, assessor, rating, findings, status },
  };
}
