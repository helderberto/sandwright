import type { RemoteConfig } from '#/shared';
import { fail, ok } from './result.ts';
import type { CheckResult } from './types.ts';

const ID = 'remote';
const LABEL = 'Remote access';

const FIX = 'set remote.allow to the identities that may in, in the machine config';

// Only names and counts, never the audience tag or any token.
export const checkRemote = (remote: RemoteConfig | undefined): CheckResult => {
  if (remote === undefined) {
    return ok({ id: ID, label: LABEL, detail: 'off: only this machine, and paired LAN devices' });
  }
  const cloudflare = remote.provider === 'cloudflare-access' ? remote : null;
  const gaps = [
    ...(remote.allow.length === 0 ? ['remote.allow is empty'] : []),
    ...(remote.allow.some((entry) => !entry.includes('@') || entry.includes('*'))
      ? ['remote.allow has an entry that is not a full identity']
      : []),
    ...(remote.hostname.trim() === '' ? ['remote.hostname is empty'] : []),
    ...(cloudflare?.audience.trim() === ''
      ? ['remote.audience is empty, so any Access token would pass']
      : []),
    ...(cloudflare?.team.trim() === '' ? ['remote.team is empty'] : []),
  ];
  if (gaps.length > 0) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `the dashboard could be reached without an identity: ${gaps.join('; ')}`,
      fix: FIX,
    });
  }
  const count = remote.allow.length;
  return ok({
    id: ID,
    label: LABEL,
    detail: `${remote.provider} at ${remote.hostname}, ${count} identit${count === 1 ? 'y' : 'ies'} allowed, each device pairs`,
  });
};
