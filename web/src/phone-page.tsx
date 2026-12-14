import { ChevronLeftIcon } from 'lucide-react';
import { useState } from 'react';

import { FilterPicker } from '@/components/filter-picker';
import { FollowUps } from '@/components/follow-ups';
import { PhoneHeader } from '@/components/phone-header';
import { PhoneInbox } from '@/components/phone-inbox';
import { PhoneRunList } from '@/components/phone-run-list';
import { PhoneTabBar } from '@/components/phone-tab-bar';
import { PhoneTriage } from '@/components/phone-triage';
import { ProjectSwitcher } from '@/components/project-switcher';
import { SinceYesterday } from '@/components/since-yesterday';
import { RunSheet } from '@/components/run-sheet';
import { PendingContext } from '@/components/pending-context';
import { Toasts } from '@/components/toasts';
import { Button } from '@/components/ui/button';
import { useDrag } from '@/hooks/use-drag';
import { useFollowUps } from '@/hooks/use-follow-ups';
import { useHeldActs } from '@/hooks/use-held-acts';
import { useTriageLink } from '@/hooks/use-notification-actions';
import { useNow } from '@/hooks/use-now';
import { usePageWriters } from '@/hooks/use-page-writers';
import type { Connection } from '@/hooks/use-runs';
import { isPull } from '@/lib/gesture';
import { phoneFilters } from '@/lib/phone-filters';
import { TAP, type PhoneTab } from '@/lib/phone';
import { QUICK_LABELS } from '@/lib/quick-actions';
import { readCsrfToken } from '@/lib/run-actions';
import { readStored, store } from '@/lib/storage';
import { cn } from '@/lib/utils';
import { filterRuns, type FlakySighting } from '#/run-view';
import type { RunRecord } from '@/lib/types';

const reload = () => {
  window.location.reload();
};

const atTop = () => window.scrollY <= 0;

const NO_SIGHTINGS: readonly FlakySighting[] = [];

const PROJECT_KEY = 'sandwright:phone-project';

interface PhonePageProps {
  readonly runs: readonly RunRecord[];
  readonly connection: Connection;
  readonly sightings?: readonly FlakySighting[];
  readonly onRefresh?: () => void;
}

// The dashboard for one thumb: Needs you first, a tab bar at the bottom, pull to refresh.
export const PhonePage = ({
  runs,
  connection,
  sightings = NO_SIGHTINGS,
  onRefresh = reload,
}: PhonePageProps) => {
  const { toaster, pending, onResolve, onAct, quick } = usePageWriters(runs);
  const { followUps } = useFollowUps();
  const held = useHeldActs({ quick, show: toaster.show });
  const [tab, setTab] = useState<PhoneTab>('attention');
  const [openId, setOpenId] = useState<string | null>(null);
  // Null shows the list; otherwise the one-by-one review, from its start run.
  const [review, setReview] = useState<{ readonly start: string | null } | null>(null);
  const [follow, setFollow] = useState(true);
  useTriageLink(() => {
    setTab('attention');
    setReview({ start: null });
  });
  const now = useNow(runs.some((run) => run.status === 'running'));
  const pull = useDrag((delta) => {
    if (isPull({ delta, atTop: atTop() })) {
      onRefresh();
    }
  });
  const [stored, setStored] = useState<string | null>(() => readStored(PROJECT_KEY) || null);
  // A remembered project with no runs left falls back to all of them.
  const repo = runs.some((run) => run.repo === stored) ? stored : null;
  const pickProject = (next: string | null) => {
    setStored(next);
    store({ key: PROJECT_KEY, value: next ?? '' });
  };
  const [status, setStatus] = useState<string | null>(null);
  const filters = phoneFilters({ runs, repo, status });
  const needsYou = filterRuns(runs, { tab: 'attention', query: '' });
  const projects = filters.projects.map((project) => ({
    ...project,
    needsYou: needsYou.filter((run) => run.repo === project.value).length,
  }));
  const waiting = (run: RunRecord) => held.held.has(run.id) || (quick?.hidden.has(run.id) ?? false);
  const lists = {
    attention: filterRuns(filters.runs, { tab: 'attention', query: '' }).filter(
      (run) => !waiting(run),
    ),
    running: filterRuns(filters.runs, { tab: 'running', query: '' }),
    all: filterRuns(filters.runs, { tab: 'all', query: '' }).filter(filters.byStatus),
  };
  const counts = {
    attention: lists.attention.length,
    running: lists.running.length,
    all: lists.all.length,
  };
  return (
    <PendingContext value={pending}>
      <div className="flex min-h-dvh flex-col" {...pull.handlers}>
        <PhoneHeader
          connection={connection}
          pulling={isPull({ delta: pull.delta, atTop: true })}
          title={
            <ProjectSwitcher
              projects={projects}
              value={repo}
              onPick={pickProject}
              token={readCsrfToken()}
            />
          }
        />
        <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-24">
          <div className="flex gap-2 empty:hidden">
            {tab === 'all' ? (
              <FilterPicker
                label="Status"
                all="Any status"
                options={filters.statuses}
                value={status}
                onPick={setStatus}
              />
            ) : null}
          </div>
          {tab === 'attention' ? (
            <>
              <SinceYesterday runs={runs} sightings={sightings} now={now} />
              <FollowUps followUps={followUps} onFail={null} />
              {review === null ? (
                <PhoneInbox
                  runs={lists.attention}
                  canAct={quick !== null}
                  onPick={(start) => {
                    setReview({ start });
                  }}
                  onReview={() => {
                    setReview({ start: null });
                  }}
                  onStepAll={(action, ids) => {
                    ids.forEach((id) => {
                      held.hold({ action, id }, `${QUICK_LABELS[action]} ${ids.length} runs.`);
                    });
                  }}
                />
              ) : (
                <>
                  <Button
                    variant="ghost"
                    className={cn(TAP, 'self-start')}
                    onClick={() => {
                      setReview(null);
                    }}
                  >
                    <ChevronLeftIcon aria-hidden="true" />
                    Back to the list
                  </Button>
                  <PhoneTriage
                    runs={lists.attention}
                    canAct={quick !== null}
                    onStep={held.hold}
                    onOpen={setOpenId}
                    start={review.start}
                  />
                </>
              )}
            </>
          ) : (
            <PhoneRunList
              runs={lists[tab]}
              empty={tab === 'running' ? 'Nothing is running.' : 'No runs yet.'}
              onOpen={setOpenId}
            />
          )}
        </main>
        <PhoneTabBar tab={tab} counts={counts} onTab={setTab} />
        <RunSheet
          run={runs.find((run) => run.id === openId) ?? null}
          runs={runs}
          open={openId !== null}
          now={now}
          follow={follow}
          onFollowChange={setFollow}
          onClose={() => {
            setOpenId(null);
          }}
          onResolve={onResolve}
          onAct={onAct}
          onOpen={setOpenId}
        />
        <Toasts toasts={toaster.toasts} onDismiss={toaster.dismiss} phone />
      </div>
    </PendingContext>
  );
};
