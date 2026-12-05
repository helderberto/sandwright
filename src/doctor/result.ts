import { CHECK_STATUS } from './constants.ts';
import type { CheckResult } from './types.ts';

interface ResultInput {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

export const ok = ({ id, label, detail }: ResultInput): CheckResult => ({
  id,
  label,
  status: CHECK_STATUS.ok,
  detail,
  fix: null,
});

export const warn = ({ fix, ...input }: ResultInput & { fix: string }): CheckResult => ({
  ...input,
  status: CHECK_STATUS.warn,
  fix,
});

export const fail = ({ fix, ...input }: ResultInput & { fix: string }): CheckResult => ({
  ...input,
  status: CHECK_STATUS.fail,
  fix,
});
