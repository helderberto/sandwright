import { useEffect, useState } from 'react';

import { fetchMachine, fetchProjects, NO_MACHINE } from '@/lib/api';
import type { MachinePayload, ReadyIssues } from '@/lib/types';

import { useRailCollapsed } from './use-rail-collapsed';

const CHECK_MS = 30_000;

// The agent cap, the live watches and the ready issues links, asked again every half minute.
const useMachine = (): { machine: MachinePayload; readyIssues: ReadyIssues } => {
  const [machine, setMachine] = useState<MachinePayload>(NO_MACHINE);
  const [readyIssues, setReadyIssues] = useState<ReadyIssues>({});

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      fetchMachine(controller.signal).then(setMachine, () => undefined);
      fetchProjects(controller.signal).then(setReadyIssues, () => undefined);
    };
    load();
    const timer = window.setInterval(load, CHECK_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return { machine, readyIssues };
};

export interface Rail {
  readonly machine: MachinePayload;
  readonly readyIssues: ReadyIssues;
  readonly collapsed: boolean;
  readonly toggle: () => void;
}

// What the projects rail needs beyond the runs: the machine, and whether it is collapsed.
export const useRail = (): Rail => {
  const { machine, readyIssues } = useMachine();
  const [collapsed, toggle] = useRailCollapsed();
  return { machine, readyIssues, collapsed, toggle };
};
