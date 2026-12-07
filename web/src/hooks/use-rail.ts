import { useEffect, useState } from 'react';

import { fetchMachine, NO_MACHINE } from '@/lib/api';
import type { MachinePayload } from '@/lib/types';

import { useRailCollapsed } from './use-rail-collapsed';

const CHECK_MS = 30_000;

// The agent cap and the live watches, asked again every half minute.
const useMachine = (): MachinePayload => {
  const [machine, setMachine] = useState<MachinePayload>(NO_MACHINE);

  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      fetchMachine(controller.signal).then(setMachine, () => undefined);
    };
    load();
    const timer = window.setInterval(load, CHECK_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, []);

  return machine;
};

export interface Rail {
  readonly machine: MachinePayload;
  readonly collapsed: boolean;
  readonly toggle: () => void;
}

// What the projects rail needs beyond the runs: the machine, and whether it is collapsed.
export const useRail = (): Rail => {
  const machine = useMachine();
  const [collapsed, toggle] = useRailCollapsed();
  return { machine, collapsed, toggle };
};
