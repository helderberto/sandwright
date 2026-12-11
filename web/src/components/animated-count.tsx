import { cn } from '@/lib/utils';

interface AnimatedCountProps {
  readonly value: number;
  readonly className?: string;
}

// Keyed on the value, so each change remounts the number and plays its entrance again.
export const AnimatedCount = ({ value, className }: AnimatedCountProps) => (
  <span className={cn('inline-block overflow-hidden tabular-nums', className)}>
    <span
      key={value}
      className="inline-block duration-500 ease-out-expo animate-in fade-in-0 slide-in-from-bottom-2"
    >
      {value}
    </span>
  </span>
);
