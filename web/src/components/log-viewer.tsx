import { useEffect, useMemo, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import type { RunLog } from '@/hooks/use-run-log';
import { logSteps } from '#/run-view';
import { worktreePath } from '#/run-view';
import { isActive } from '#/run-view';
import { filterByLevel, type LevelFilter } from '@/lib/log-level';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { LogStepsView } from './log-steps-view';
import { LogTools } from './log-tools';

const NEAR_BOTTOM_PX = 24;

interface LogViewerProps {
  readonly run: RunRecord;
  readonly log: RunLog;
  readonly follow: boolean;
  readonly onFollowChange: (follow: boolean) => void;
}

export const LogViewer = ({ run, log, follow, onFollowChange }: LogViewerProps) => {
  const live = run.status === 'running';
  const finished = !isActive(run.status);
  const { lines, failed } = log;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [raw, setRaw] = useState(false);
  const [wrap, setWrap] = useState(false);
  const [level, setLevel] = useState<LevelFilter>('all');
  const worktree = worktreePath(run);
  const shown = useMemo(
    () => (lines === null ? null : filterByLevel({ lines, level })),
    [lines, level],
  );
  const steps = useMemo(
    () => (shown === null ? [] : logSteps({ lines: shown, worktree })),
    [shown, worktree],
  );
  const scrollToEnd = () => {
    const element = scrollerRef.current;
    if (element !== null) {
      element.scrollTo({ top: element.scrollHeight });
    }
  };

  useEffect(() => {
    if (follow) {
      scrollToEnd();
    }
  }, [follow, shown, raw]);

  return (
    <section aria-label="Log" className="flex min-h-80 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pb-2">
        <h3 className="text-sm font-semibold">
          Log
          {lines === null || lines.length === 0 ? null : (
            <span className="ml-2 text-xs font-normal text-muted-foreground tabular-nums">
              last {lines.length} lines
            </span>
          )}
        </h3>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs aria-pressed:bg-accent"
            aria-pressed={raw}
            title={raw ? 'Show the readable log' : 'Show the log as written'}
            onClick={() => {
              setRaw(!raw);
            }}
          >
            Raw
          </Button>
          {finished ? null : (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Follow
              <Switch
                checked={follow}
                onCheckedChange={onFollowChange}
                aria-label="Follow the log"
                aria-keyshortcuts="f"
              />
            </label>
          )}
        </div>
      </div>
      <div className="pb-2">
        <LogTools
          level={level}
          onLevelChange={setLevel}
          wrap={wrap}
          onWrapChange={setWrap}
          text={(shown ?? []).join('\n')}
          onLatest={() => {
            scrollToEnd();
            onFollowChange(true);
          }}
        />
      </div>
      <div
        ref={scrollerRef}
        tabIndex={0}
        role="log"
        aria-live={live && follow ? 'polite' : 'off'}
        className={cn(
          'min-h-0 flex-1 overflow-auto rounded-lg bg-[#1e1a17] p-3 font-mono text-[0.75rem] leading-[1.6] text-[#e9e1d6] dark:bg-[#14110f]',
          wrap ? 'wrap-lines' : '[&_*]:break-normal [&_*]:whitespace-pre!',
        )}
        onScroll={(event) => {
          const element = event.currentTarget;
          const atBottom =
            element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_BOTTOM_PX;
          if (atBottom !== follow) {
            onFollowChange(atBottom);
          }
        }}
      >
        {lines === null && !failed ? (
          <div className="space-y-2">
            <Skeleton className="h-3 w-3/4 bg-white/10" />
            <Skeleton className="h-3 w-1/2 bg-white/10" />
            <Skeleton className="h-3 w-2/3 bg-white/10" />
          </div>
        ) : null}
        {failed && lines === null ? (
          <p className="text-[#f28b7f]">Couldn’t load the log. Retrying while the run is open.</p>
        ) : null}
        {lines !== null && lines.length === 0 ? (
          <p className="text-[#b3a797]">
            {finished ? 'No log: the run failed before its agent started.' : 'Nothing logged yet.'}
          </p>
        ) : null}
        {lines !== null && raw ? (
          <pre className="break-words whitespace-pre-wrap">{(shown ?? []).join('\n')}</pre>
        ) : null}
        {lines !== null && !raw ? <LogStepsView steps={steps} /> : null}
      </div>
    </section>
  );
};
