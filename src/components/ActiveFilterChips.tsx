import { XIcon } from 'lucide-react';

export type FilterChip = {
  id: string;
  label: string;
  value: string;
  onRemove: () => void;
};

export function ActiveFilterChips({ chips }: { chips: readonly FilterChip[] }) {
  if (chips.length === 0) return null;

  return (
    <div
      className='vrc-fade-in flex flex-wrap items-center gap-1.5'
      aria-label='Active filters'
    >
      {chips.map((chip) => (
        <button
          key={chip.id}
          type='button'
          onClick={chip.onRemove}
          aria-label={`Remove ${chip.label} filter: ${chip.value}`}
          className='inline-flex items-center gap-1 rounded-[5px] border border-primary/25 bg-primary/[0.07] px-2 py-0.5 text-[11px] text-foreground transition-colors duration-150 hover:border-primary/40 hover:bg-primary/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        >
          <span className='text-muted-foreground'>{chip.label}:</span>
          <span className='max-w-[140px] truncate font-medium'>
            {chip.value}
          </span>
          <XIcon
            aria-hidden='true'
            className='size-3 text-muted-foreground'
          />
        </button>
      ))}
    </div>
  );
}
