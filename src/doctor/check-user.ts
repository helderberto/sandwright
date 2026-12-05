import { fail, ok } from './result.ts';
import type { CheckResult } from './types.ts';

const ID = 'user';
const LABEL = 'User';
const ROOT_UID = 0;

// uid is null on Windows, which has no root user.
export const checkUser = ({ uid }: { uid: number | null }): CheckResult =>
  uid === ROOT_UID
    ? fail({
        id: ID,
        label: LABEL,
        detail:
          'running as root: Claude Code refuses --dangerously-skip-permissions as root, so every run would stop',
        fix: 'run sandwright as a regular user',
      })
    : ok({ id: ID, label: LABEL, detail: 'not root' });
