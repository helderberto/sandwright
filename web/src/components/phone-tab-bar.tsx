import { PHONE_TABS, TAP, type PhoneTab } from '@/lib/phone';
import { cn } from '@/lib/utils';

interface PhoneTabBarProps {
  readonly tab: PhoneTab;
  readonly counts: Readonly<Record<PhoneTab, number>>;
  readonly onTab: (tab: PhoneTab) => void;
}

// The phone's views, at the bottom where a thumb reaches.
export const PhoneTabBar = ({ tab, counts, onTab }: PhoneTabBarProps) => (
  <nav
    aria-label="Views"
    className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t bg-surface pb-[env(safe-area-inset-bottom)]"
  >
    {PHONE_TABS.map(({ tab: each, label }) => (
      <button
        key={each}
        type="button"
        aria-current={each === tab ? 'page' : undefined}
        className={cn(
          TAP,
          'flex h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring',
          each === tab && 'text-primary',
        )}
        onClick={() => {
          onTab(each);
        }}
      >
        <span>{label}</span> <span className="text-xs tabular-nums">{counts[each]}</span>
      </button>
    ))}
  </nav>
);
