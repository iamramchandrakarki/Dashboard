import { AlertTriangleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { type Vendor } from '@/data/types';
import { useAppStore } from '@/store/app-context';

type DeleteVendorDialogProps = {
  vendor: Vendor;
  onClose: () => void;
  onDeleted: (message: string) => void;
};

export function DeleteVendorDialog({
  vendor,
  onClose,
  onDeleted,
}: DeleteVendorDialogProps) {
  const { state, dispatch } = useAppStore();
  const assessmentCount = state.assessments.filter(
    (assessment) => assessment.vendorId === vendor.id,
  ).length;

  const handleDelete = () => {
    dispatch({ type: 'vendor/delete', vendorId: vendor.id });
    onDeleted(
      assessmentCount === 0
        ? `${vendor.name} was deleted.`
        : `${vendor.name} and ${assessmentCount} linked ${assessmentCount === 1 ? 'assessment were' : 'assessments were'} deleted.`,
    );
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className='max-w-md'>
        <DialogHeader>
          <DialogTitle>Delete vendor?</DialogTitle>
          <DialogDescription>
            This permanently removes{' '}
            <strong className='break-words text-foreground'>
              {vendor.name}
            </strong>{' '}
            from this browser. It cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className='flex items-start gap-2.5 rounded-md border border-destructive/25 bg-destructive/[0.06] p-3 text-xs leading-5 text-muted-foreground'>
          <AlertTriangleIcon
            aria-hidden='true'
            className='mt-0.5 size-4 shrink-0 text-destructive'
          />
          <p>
            {assessmentCount === 0
              ? 'No assessments are linked to this vendor.'
              : `${assessmentCount} linked ${assessmentCount === 1 ? 'assessment will' : 'assessments will'} also be deleted to keep the register consistent.`}
          </p>
        </div>

        <DialogFooter>
          <Button type='button' variant='outline' onClick={onClose} autoFocus>
            Cancel
          </Button>
          <Button type='button' variant='destructive' onClick={handleDelete}>
            Delete vendor
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
