import { useLayoutEffect, useRef } from 'react';

import { Icon, type IconName } from '@/components/icon';
import { highlightTop, revealScrollTop } from '@/lib/palette-highlight';
import type { PaletteCommand, PaletteGroup, PaletteItem } from '@/lib/palette-items';

const GROUPS: readonly PaletteGroup[] = ['Runs', 'Projects', 'Actions'];

const STAGGER_MS = 24;
const STAGGER_ROWS = 10;

const ICONS: Readonly<Record<PaletteCommand['kind'], IconName>> = {
  run: 'running',
  project: 'worktree',
  act: 'agent',
  theme: 'agent',
  pair: 'phone',
  report: 'report',
  projects: 'worktree',
};

export const optionId = (item: PaletteItem): string => `palette-option-${item.id}`;

export const LISTBOX_ID = 'palette-results';

// Slides the highlight to the active row and keeps that row in view.
const useHighlight = (activeId: string | undefined) => {
  const listRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = activeId === undefined ? null : document.getElementById(activeId);
    if (listRef.current === null || highlightRef.current === null) {
      return;
    }
    if (row === null) {
      highlightRef.current.style.height = '0px';
      return;
    }
    const list = listRef.current;
    const top = highlightTop({
      rowTop: row.getBoundingClientRect().top,
      listTop: list.getBoundingClientRect().top,
      scrollTop: list.scrollTop,
    });
    highlightRef.current.style.transform = `translateY(${top}px)`;
    highlightRef.current.style.height = `${row.offsetHeight}px`;
    list.scrollTop = revealScrollTop({ top, height: row.offsetHeight }, list);
  }, [activeId]);
  return { listRef, highlightRef };
};

interface PaletteResultsProps {
  readonly items: readonly PaletteItem[];
  readonly active: number;
  readonly onActive: (index: number) => void;
  readonly onPick: (item: PaletteItem) => void;
}

export const PaletteResults = ({ items, active, onActive, onPick }: PaletteResultsProps) => {
  const current = items[active];
  const { listRef, highlightRef } = useHighlight(
    current === undefined ? undefined : optionId(current),
  );
  return (
    <div
      ref={listRef}
      id={LISTBOX_ID}
      role="listbox"
      aria-label="Results"
      className="relative max-h-[min(24rem,60dvh)] overflow-y-auto p-2"
    >
      <div
        ref={highlightRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 top-0 rounded-md bg-accent transition-[transform,height] duration-150 ease-out-expo motion-reduce:transition-none"
      />
      {items.length === 0 ? (
        <p className="relative px-3 py-6 text-center text-sm text-muted-foreground">No results</p>
      ) : null}
      {GROUPS.map((group) => {
        const rows = items.flatMap((item, index) =>
          item.group === group ? [{ item, index }] : [],
        );
        return rows.length === 0 ? null : (
          <div
            key={group}
            role="group"
            aria-labelledby={`palette-group-${group}`}
            className="relative"
          >
            <div
              id={`palette-group-${group}`}
              className="px-3 pt-2 pb-1 font-mono text-[0.6875rem] tracking-wider text-muted-foreground uppercase"
            >
              {group}
            </div>
            {rows.map(({ item, index }) => (
              <div
                key={item.id}
                id={optionId(item)}
                role="option"
                tabIndex={-1}
                aria-selected={index === active}
                aria-disabled={item.disabled === null ? undefined : true}
                onMouseMove={() => {
                  onActive(index);
                }}
                onClick={() => {
                  onPick(item);
                }}
                style={{ animationDelay: `${Math.min(index, STAGGER_ROWS) * STAGGER_MS}ms` }}
                className={`palette-row relative flex items-center gap-3 rounded-md px-3 py-2 text-sm ${item.disabled === null ? 'cursor-pointer' : 'cursor-not-allowed text-muted-foreground'}`}
              >
                <Icon name={ICONS[item.command.kind]} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                <span className="max-w-[50%] truncate text-xs text-muted-foreground">
                  {item.disabled ?? item.detail}
                </span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
};
