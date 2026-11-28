import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  type Assessment,
  type AssessmentStatus,
} from '@/data/types';
import { createId } from '@/lib/id';
import { useAppStore } from '@/store/app-context';
import {
  emptyAssessmentFormValues,
  toAssessmentFormValues,
  validateAssessmentForm,
  type AssessmentFormErrors,
  type AssessmentFormValues,
} from './assessment-form';

type AssessmentFormDialogProps = {
  assessment?: Assessment;
  defaultVendorId?: string;
  defaultStatus?: AssessmentStatus;
  onClose: () => void;
  onSaved: (message: string) => void;
};

const SELECT_CLASS =
  'border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30';

function errorId(formId: string, field: keyof AssessmentFormValues) {
  return `${formId}-${field}-error`;
}

export function AssessmentFormDialog({
  assessment,
  defaultVendorId,
  defaultStatus = 'completed',
  onClose,
  onSaved,
}: AssessmentFormDialogProps) {
  const { state, dispatch } = useAppStore();
  const formId = useId();
  const [values, setValues] = useState<AssessmentFormValues>(() =>
    assessment
      ? toAssessmentFormValues(assessment)
      : emptyAssessmentFormValues(
          defaultVendorId ?? state.vendors[0]?.id ?? '',
          new Date().toISOString().slice(0, 10),
          defaultStatus,
        ),
  );
  const [errors, setErrors] = useState<AssessmentFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const editing = assessment !== undefined;

  const setValue = (field: keyof AssessmentFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateAssessmentForm(values, state.vendors);

    if (!result.ok) {
      setErrors(result.errors);
      setFormError('Review the highlighted fields before saving.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const nextAssessment: Assessment = {
      ...result.draft,
      id: assessment?.id ?? createId('asm'),
      createdAt: assessment?.createdAt ?? today,
    };

    dispatch({ type: 'assessment/add', assessment: nextAssessment });
    const vendorName =
      state.vendors.find((vendor) => vendor.id === nextAssessment.vendorId)?.name ??
      'Vendor';
    onSaved(
      editing
        ? `Assessment for ${vendorName} updated.`
        : `Assessment for ${vendorName} recorded.`,
    );
    onClose();
  };

  const fieldProps = (field: keyof AssessmentFormValues) => ({
    id: `${formId}-${field}`,
    name: field,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? errorId(formId, field) : undefined,
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {editing ? 'Edit assessment' : 'Record assessment'}
          </DialogTitle>
          <DialogDescription>
            Link a simulated security review to an existing vendor. The latest
            completed or follow-up review sets the vendor rating.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className='space-y-4'>
          {formError && (
            <p
              role='alert'
              className='rounded-md border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-xs text-destructive'
            >
              {formError}
            </p>
          )}

          <div className='grid gap-4 sm:grid-cols-2'>
            <div className='space-y-1.5 sm:col-span-2'>
              <Label htmlFor={`${formId}-vendorId`}>Vendor</Label>
              <select
                {...fieldProps('vendorId')}
                autoFocus
                className={SELECT_CLASS}
                value={values.vendorId}
                onChange={(event) => setValue('vendorId', event.target.value)}
              >
                <option value=''>Select a vendor</option>
                {state.vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.name}
                  </option>
                ))}
              </select>
              {errors.vendorId && (
                <p
                  id={errorId(formId, 'vendorId')}
                  className='text-[11px] text-destructive'
                >
                  {errors.vendorId}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-assessedAt`}>Review date</Label>
              <Input
                {...fieldProps('assessedAt')}
                type='date'
                min='2000-01-01'
                max='2100-12-31'
                value={values.assessedAt}
                onChange={(event) => setValue('assessedAt', event.target.value)}
              />
              {errors.assessedAt && (
                <p
                  id={errorId(formId, 'assessedAt')}
                  className='text-[11px] text-destructive'
                >
                  {errors.assessedAt}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-status`}>Review status</Label>
              <select
                {...fieldProps('status')}
                className={SELECT_CLASS}
                value={values.status}
                onChange={(event) => setValue('status', event.target.value)}
              >
                {ASSESSMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {ASSESSMENT_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              {errors.status && (
                <p
                  id={errorId(formId, 'status')}
                  className='text-[11px] text-destructive'
                >
                  {errors.status}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-assessor`}>Assessor</Label>
              <Input
                {...fieldProps('assessor')}
                value={values.assessor}
                onChange={(event) => setValue('assessor', event.target.value)}
                placeholder='Name of the reviewer'
                maxLength={80}
              />
              {errors.assessor && (
                <p
                  id={errorId(formId, 'assessor')}
                  className='text-[11px] text-destructive'
                >
                  {errors.assessor}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-rating`}>Simulated rating</Label>
              <Input
                {...fieldProps('rating')}
                type='number'
                min={0}
                max={100}
                step={1}
                value={values.rating}
                onChange={(event) => setValue('rating', event.target.value)}
                placeholder='0–100'
              />
              {errors.rating && (
                <p
                  id={errorId(formId, 'rating')}
                  className='text-[11px] text-destructive'
                >
                  {errors.rating}
                </p>
              )}
            </div>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${formId}-findings`}>Findings</Label>
            <Textarea
              {...fieldProps('findings')}
              value={values.findings}
              onChange={(event) => setValue('findings', event.target.value)}
              rows={4}
              maxLength={1000}
              placeholder='Summarize control gaps, evidence reviewed and follow-up actions.'
            />
            {errors.findings && (
              <p
                id={errorId(formId, 'findings')}
                className='text-[11px] text-destructive'
              >
                {errors.findings}
              </p>
            )}
          </div>

          <p className='text-[11px] text-muted-foreground'>
            Scheduled reviews do not change the current vendor rating. Ratings
            are simulated demonstration data.
          </p>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Cancel
            </Button>
            <Button type='submit'>
              {editing ? 'Save assessment' : 'Record assessment'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
