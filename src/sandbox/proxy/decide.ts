import { isAllowed } from './host-matches.ts';
import { NETWORK_MODE, type Policy } from './types.ts';

// Observe mode lets every host through. The address check still guards the host's own network.
export const mayReach = ({ policy, host }: { policy: Policy; host: string }) =>
  policy.mode === NETWORK_MODE.observe || isAllowed({ allow: policy.allow, host });
