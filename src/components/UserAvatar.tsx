import { cn } from '@/lib/utils';
import { initials } from '@/lib/format';

type UserAvatarProps = {
  name: string;
  className?: string;
};

export function UserAvatar({ name, className }: UserAvatarProps) {
  return (
    <span
      aria-hidden='true'
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-[11px] font-semibold text-primary ring-1 ring-primary/15',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
