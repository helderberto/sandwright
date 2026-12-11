import { Button } from '@/components/ui/button';
import { TAP } from '@/lib/phone';
import { cn } from '@/lib/utils';

interface Action {
  readonly label: string;
  readonly onClick: () => void;
}

interface SecondaryActionsProps {
  readonly actions: readonly Action[];
}

// One row of equal buttons, however many the run allows.
export const SecondaryActions = ({ actions }: SecondaryActionsProps) => (
  <div className="flex gap-2">
    {actions.map(({ label, onClick }) => (
      <Button key={label} variant="outline" className={cn(TAP, 'flex-1 px-2')} onClick={onClick}>
        {label}
      </Button>
    ))}
  </div>
);
