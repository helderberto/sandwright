import { MACHINE_DOWN_MS } from './constants.ts';

// Says so once the machine has failed its checks for MACHINE_DOWN_MS. Returns when it began failing.
export const trackMachine = async ({
  since,
  checked,
  ok,
  onStall,
}: {
  since: number | null;
  checked: boolean;
  ok: boolean;
  onStall?: (stall: { readonly issue: number | null }) => Promise<void>;
}) => {
  if (!checked) {
    return since;
  }
  const downSince = ok ? null : (since ?? Date.now());
  if (downSince === null || Date.now() - downSince < MACHINE_DOWN_MS) {
    return downSince;
  }
  await onStall?.({ issue: null });
  return null;
};
