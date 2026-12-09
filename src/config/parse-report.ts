import { MACHINE_FILE } from './constants.ts';
import { asRecord, parseBoolean, parseString, rejectUnknownKeys } from './parse-fields.ts';
import type { ReportConfig } from './types.ts';

const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/;

export const parseReport = (value: unknown): ReportConfig => {
  const raw = asRecord({ file: MACHINE_FILE, path: 'report', value });
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: ['at', 'github'] });
  const at = parseString({ file: MACHINE_FILE, path: 'report.at', value: raw.at });
  if (!TIME.test(at)) {
    throw new Error(`${MACHINE_FILE}: report.at must be a time such as "08:00"`);
  }
  return raw.github === undefined
    ? { at }
    : {
        at,
        github: parseBoolean({ file: MACHINE_FILE, path: 'report.github', value: raw.github }),
      };
};
