import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { SHORTCUT_GROUPS } from '@/lib/shortcuts';

import { Kbd } from './kbd';

interface ShortcutsDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

export const ShortcutsDialog = ({ open, onOpenChange }: ShortcutsDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="lg:max-w-2xl">
      <div className="flex flex-col gap-1.5">
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <DialogDescription>They work anywhere but in the search box.</DialogDescription>
      </div>
      <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <h3 className="pb-1.5 text-xs font-semibold text-muted-foreground">{group.title}</h3>
            <dl className="flex flex-col">
              {group.items.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4 border-b border-border/60 py-1.5 last:border-b-0"
                >
                  <dt className="text-sm">{item.label}</dt>
                  <dd className="flex shrink-0 gap-1">
                    {item.keys.map((key) => (
                      <Kbd key={key}>{key}</Kbd>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </DialogContent>
  </Dialog>
);
