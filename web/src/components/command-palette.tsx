import { Dialog as DialogPrimitive } from 'radix-ui';
import { useRef, useState, type KeyboardEvent } from 'react';

import { filterItems, type PaletteCommand, type PaletteItem } from '@/lib/palette-items';

import { Kbd } from './kbd';
import { LISTBOX_ID, optionId, PaletteResults } from './palette-results';

interface PaletteProps {
  readonly open: boolean;
  readonly items: readonly PaletteItem[];
  readonly onRun: (command: PaletteCommand) => void;
  readonly onOpenChange: (open: boolean) => void;
}

const wrap = (index: number, size: number): number => (size === 0 ? 0 : (index + size) % size);

const Body = ({ items, onRun, onOpenChange }: Omit<PaletteProps, 'open'>) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const shown = filterItems(items, query);
  const index = Math.min(active, Math.max(shown.length - 1, 0));
  const current = shown[index];

  const pick = (item: PaletteItem | undefined) => {
    if (item === undefined || item.disabled !== null) {
      return;
    }
    onOpenChange(false);
    onRun(item.command);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const moves: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };
    if (Object.hasOwn(moves, event.key)) {
      event.preventDefault();
      setActive(wrap(index + (moves[event.key] ?? 0), shown.length));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      pick(current);
    }
  };

  return (
    <>
      <input
        role="combobox"
        aria-label="Search runs, projects and actions"
        aria-expanded="true"
        aria-controls={LISTBOX_ID}
        aria-autocomplete="list"
        aria-activedescendant={current === undefined ? undefined : optionId(current)}
        autoComplete="off"
        spellCheck={false}
        placeholder="Search runs, projects and actions"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className="h-12 w-full border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground focus-visible:bg-accent/30"
      />
      <PaletteResults items={shown} active={index} onActive={setActive} onPick={pick} />
      <div
        aria-hidden="true"
        className="flex items-center gap-4 border-t px-4 py-2 text-xs text-muted-foreground"
      >
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd>
          run
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>esc</Kbd>
          close
        </span>
      </div>
    </>
  );
};

export const CommandPalette = ({ open, onOpenChange, ...rest }: PaletteProps) => {
  // Radix only returns focus to its own trigger: remember what had focus when it opened.
  const openerRef = useRef<Element | null>(null);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <DialogPrimitive.Content
          aria-label="Command palette"
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            openerRef.current = document.activeElement;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (openerRef.current instanceof HTMLElement && openerRef.current.isConnected) {
              openerRef.current.focus();
            }
          }}
          className="fixed top-[min(8rem,12dvh)] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border bg-background shadow-2xl shadow-black/20 outline-none duration-150 ease-out-expo data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none"
        >
          <DialogPrimitive.Title className="sr-only">Command palette</DialogPrimitive.Title>
          <Body onOpenChange={onOpenChange} {...rest} />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
