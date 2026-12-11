import { useState } from 'react';

import { FollowUps } from '@/components/follow-ups';
import { PhoneHeader } from '@/components/phone-header';
import { PhoneRunList } from '@/components/phone-run-list';
import { PhoneTabBar } from '@/components/phone-tab-bar';
import { PhoneTriage } from '@/components/phone-triage';
import { RunSheet } from '@/components/run-sheet';
import { Toasts } from '@/components/toasts';
import { useDrag } from '@/hooks/use-drag';
import { useFollowUps } from '@/hooks/use-follow-ups';
import { useHeldActs } from '@/hooks/use-held-acts';
import { useNow } from '@/hooks/use-now';
import { usePageWriters } from '@/hooks/use-page-writers';
import type { Connection } from '@/hooks/use-runs';
import { isPull } from '@/lib/gesture';
import type { PhoneTab } from '@/lib/phone';
import { filterRuns } from '#/run-view';
import type { RunRecord } from '@/lib/types';

const reload = () => {
  window.location.reload();
};

const atTop = () => window.scrollY <= 0;

// The dashboard for one thumb: Needs you first, a tab bar at the bottom, pull to refresh.
export const PhonePage = ({
  runs,
  connection,
  onRefresh = reload,
}: {
  readonly runs: readonly RunRecord[];
  readonly connection: Connection;
  readonly onRefresh?: () => void;
}) => {
  const { toaster, onResolve, onAct, quick } = usePageWriters(runs);
  const { followUps } = useFollowUps();
  const held = useHeldActs({ quick, show: toaster.show });
  const [tab, setTab] = useState<PhoneTab>('attention');
  const [openId, setOpenId] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);
  const now = useNow(runs.some((run) => run.status === 'running'));
  const pull = useDrag((delta) => {
    if (isPull({ delta, atTop: atTop() })) {
      onRefresh();
    }
  });
  const waiting = (run: RunRecord) => held.held.has(run.id) || (quick?.hidden.has(run.id) ?? false);
  const lists = {
    attention: filterRuns(runs, { tab: 'attention', query: '' }).filter((run) => !waiting(run)),
    running: filterRuns(runs, { tab: 'running', query: '' }),
    all: filterRuns(runs, { tab: 'all', query: '' }),
  };
  const counts = {
    attention: lists.attention.length,
    running: lists.running.length,
    all: lists.all.length,
  };
  return (
    <div className="flex min-h-dvh flex-col" {...pull.handlers}>
      <PhoneHeader connection={connection} pulling={isPull({ delta: pull.delta, atTop: true })} />
      <main className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-24">
        {tab === 'attention' ? (
          <>
            <FollowUps followUps={followUps} onFail={null} />
            <PhoneTriage
              runs={lists.attention}
              canAct={quick !== null}
              onStep={held.hold}
              onOpen={setOpenId}
            />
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
  );
};
