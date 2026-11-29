import { useId, useState, type FormEvent } from 'react';
import { AlertCircleIcon } from 'lucide-react';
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
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CRITICALITY_LABELS,
  CRITICALITY_TIERS,
  DATA_ACCESS_LABELS,
  DATA_ACCESS_LEVELS,
  REGIONS,
  VENDOR_CATEGORIES,
  VENDOR_STATUSES,
  VENDOR_STATUS_LABELS,
  type Vendor,
} from '@/data/types';
import { localIsoDate } from '@/lib/dates';
import { createId } from '@/lib/id';
import { useAppStore } from '@/store/app-context';
import {
  toVendorFormValues,
  validateVendorForm,
  type VendorFormErrors,
  type VendorFormValues,
} from './vendor-form';

type VendorFormDialogProps = {
  vendor?: Vendor;
  hasAssessments?: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
};

function errorId(formId: string, field: keyof VendorFormValues) {
  return `${formId}-${field}-error`;
}

export function VendorFormDialog({
  vendor,
  hasAssessments = false,
  onClose,
  onSaved,
}: VendorFormDialogProps) {
  const { state, dispatch } = useAppStore();
  const formId = useId();
  const [values, setValues] = useState<VendorFormValues>(() =>
    toVendorFormValues(vendor),
  );
  const [errors, setErrors] = useState<VendorFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const editing = vendor !== undefined;

  const setValue = (field: keyof VendorFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateVendorForm(values, state.vendors, vendor?.id);

    if (!result.ok) {
      setErrors(result.errors);
      setFormError('Review the highlighted fields before saving.');
      return;
    }

    const today = localIsoDate();
    const createdAt = vendor?.createdAt ?? today;
    const updatedAt = createdAt > today ? createdAt : today;
    const nextVendor: Vendor = {
      ...result.draft,
      id: vendor?.id ?? createId('ven'),
      createdAt,
      updatedAt,
    };

    dispatch({ type: 'vendor/upsert', vendor: nextVendor });
    onSaved(editing ? 'Vendor updated.' : 'Vendor created.');
    onClose();
  };

  const fieldProps = (field: keyof VendorFormValues) => ({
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
          <DialogTitle>{editing ? 'Edit vendor' : 'Add vendor'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Update the vendor record. Changes are saved in this browser.'
              : 'Add a vendor to the demonstration portfolio. Ratings are simulated.'}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit} className='space-y-4'>
          {formError && (
            <div
              role='alert'
              className='flex items-center gap-2 rounded-md border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-xs font-medium text-destructive'
            >
              <AlertCircleIcon aria-hidden='true' className='size-3.5 shrink-0' />
              <span>{formError}</span>
            </div>
          )}

          <div className='grid gap-3.5 sm:grid-cols-2'>
            <div className='space-y-1.5 sm:col-span-2'>
              <Label htmlFor={`${formId}-name`}>Vendor name</Label>
              <Input
                {...fieldProps('name')}
                autoFocus
                value={values.name}
                onChange={(event) => setValue('name', event.target.value)}
                placeholder='e.g. Aster Cloud'
              />
              {errors.name && (
                <p
                  id={errorId(formId, 'name')}
                  className='text-[11px] text-destructive'
                >
                  {errors.name}
                </p>
              )}
            </div>

            <div className='space-y-1.5 sm:col-span-2'>
              <Label htmlFor={`${formId}-website`}>Website</Label>
              <Input
                {...fieldProps('website')}
                value={values.website}
                onChange={(event) => setValue('website', event.target.value)}
                placeholder='https://vendor.example'
                inputMode='url'
              />
              {errors.website && (
                <p
                  id={errorId(formId, 'website')}
                  className='text-[11px] text-destructive'
                >
                  {errors.website}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-category`}>Category</Label>
              <Select
                {...fieldProps('category')}
                value={values.category}
                onChange={(event) => setValue('category', event.target.value)}
              >
                <option value=''>Select a category</option>
                {VENDOR_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Select>
              {errors.category && (
                <p
                  id={errorId(formId, 'category')}
                  className='text-[11px] text-destructive'
                >
                  {errors.category}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-region`}>Region</Label>
              <Select
                {...fieldProps('region')}
                value={values.region}
                onChange={(event) => setValue('region', event.target.value)}
              >
                <option value=''>Select a region</option>
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </Select>
              {errors.region && (
                <p
                  id={errorId(formId, 'region')}
                  className='text-[11px] text-destructive'
                >
                  {errors.region}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-criticality`}>Criticality</Label>
              <Select
                {...fieldProps('criticality')}
                value={values.criticality}
                onChange={(event) =>
                  setValue('criticality', event.target.value)
                }
              >
                <option value=''>Select a tier</option>
                {CRITICALITY_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {CRITICALITY_LABELS[tier]}
                  </option>
                ))}
              </Select>
              {errors.criticality && (
                <p
                  id={errorId(formId, 'criticality')}
                  className='text-[11px] text-destructive'
                >
                  {errors.criticality}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-dataAccess`}>Data access</Label>
              <Select
                {...fieldProps('dataAccess')}
                value={values.dataAccess}
                onChange={(event) => setValue('dataAccess', event.target.value)}
              >
                <option value=''>Select access level</option>
                {DATA_ACCESS_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {DATA_ACCESS_LABELS[level]}
                  </option>
                ))}
              </Select>
              {errors.dataAccess && (
                <p
                  id={errorId(formId, 'dataAccess')}
                  className='text-[11px] text-destructive'
                >
                  {errors.dataAccess}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-status`}>Status</Label>
              <Select
                {...fieldProps('status')}
                value={values.status}
                onChange={(event) => setValue('status', event.target.value)}
              >
                {VENDOR_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {VENDOR_STATUS_LABELS[status]}
                  </option>
                ))}
              </Select>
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
                disabled={hasAssessments}
                aria-describedby={
                  hasAssessments
                    ? `${formId}-rating-note`
                    : errors.rating
                      ? errorId(formId, 'rating')
                      : undefined
                }
              />
              {hasAssessments ? (
                <p
                  id={`${formId}-rating-note`}
                  className='text-[11px] leading-4 text-muted-foreground'
                >
                  Set by the latest completed or follow-up assessment. Edit the
                  assessment history to change it.
                </p>
              ) : (
                errors.rating && (
                  <p
                    id={errorId(formId, 'rating')}
                    className='text-[11px] text-destructive'
                  >
                    {errors.rating}
                  </p>
                )
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-contactName`}>Contact name</Label>
              <Input
                {...fieldProps('contactName')}
                value={values.contactName}
                onChange={(event) =>
                  setValue('contactName', event.target.value)
                }
              />
              {errors.contactName && (
                <p
                  id={errorId(formId, 'contactName')}
                  className='text-[11px] text-destructive'
                >
                  {errors.contactName}
                </p>
              )}
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor={`${formId}-contactEmail`}>Contact email</Label>
              <Input
                {...fieldProps('contactEmail')}
                type='email'
                value={values.contactEmail}
                onChange={(event) =>
                  setValue('contactEmail', event.target.value)
                }
              />
              {errors.contactEmail && (
                <p
                  id={errorId(formId, 'contactEmail')}
                  className='text-[11px] text-destructive'
                >
                  {errors.contactEmail}
                </p>
              )}
            </div>
          </div>

          <div className='space-y-1.5'>
            <Label htmlFor={`${formId}-notes`}>Notes</Label>
            <Textarea
              {...fieldProps('notes')}
              value={values.notes}
              onChange={(event) => setValue('notes', event.target.value)}
              rows={3}
              placeholder='Monitoring context, contract scope or review notes.'
            />
            {errors.notes && (
              <p
                id={errorId(formId, 'notes')}
                className='text-[11px] text-destructive'
              >
                {errors.notes}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type='button' variant='outline' onClick={onClose}>
              Cancel
            </Button>
            <Button type='submit'>
              {editing ? 'Save changes' : 'Create vendor'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
