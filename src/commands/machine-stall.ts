import { MACHINE_EXHAUSTED, MACHINE_PAUSED } from '#/shared';
import { markMachineExhausted } from './machine-exhausted.ts';

// What the watch does when machine stops won't clear. It raises the pause when doctor fails.
// An issue that used up its retries always goes to a person, paused or not: a run left looking
// like a machine stop is hidden from Needs you and never picked again.
export const machineStall =
  ({
    raise,
    mark,
  }: {
    // Raises the pause for a failing machine. True when the project is paused.
    raise?: () => Promise<boolean>;
    mark: Pick<Parameters<typeof markMachineExhausted>[0], 'records' | 'save' | 'repo'>;
  }) =>
  async ({ issue }: { issue: number | null }) => {
    const paused = (await raise?.()) ?? false;
    if (issue !== null) {
      await markMachineExhausted({
        ...mark,
        issue,
        reason: paused ? MACHINE_PAUSED : MACHINE_EXHAUSTED,
      });
    }
  };
