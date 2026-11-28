import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Assessment } from '@/data/types';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/store/app-context';

type DeleteAssessmentDialogProps = {
  assessment: Assessment;
  vendorName: string;
  onClose: () => void;
  onDeleted: (message: string) => void;
};

export function DeleteAssessmentDialog({
  assessment,
  vendorName,
  onClose,
  onDeleted,
}: DeleteAssessmentDialogProps) {
  const { dispatch } = useAppStore();

  const handleDelete = () => {
    dispatch({ type: 'assessment/delete', assessmentId: assessment.id });
    onDeleted(
      `Assessment for ${vendorName} from ${formatDate(assessment.assessedAt)} was deleted.`,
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
          <DialogTitle>Delete assessment?</DialogTitle>
          <DialogDescription>
            This removes the {formatDate(assessment.assessedAt)} review for
            {' '}{vendorName}. If it is the latest review, the vendor rating falls
            back to the next completed assessment. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type='button' variant='outline' autoFocus onClick={onClose}>
            Cancel
          </Button>
          <Button type='button' variant='destructive' onClick={handleDelete}>
            Delete assessment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
