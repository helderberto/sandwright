import { WAIT_REASON, type RunWait } from '#/shared';

const isObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const parseWait = (value: unknown): RunWait | null => {
  if (!isObject(value)) {
    return null;
  }
  const { reason, limit, area, holder, pull } = value;
  if ((reason === WAIT_REASON.parallel || reason === WAIT_REASON.machine) && isNumber(limit)) {
    return { reason, limit };
  }
  if (reason === WAIT_REASON.area && typeof area === 'string' && isNumber(holder)) {
    return { reason, area, holder };
  }
  if (reason === WAIT_REASON.pull && typeof area === 'string' && isNumber(pull)) {
    return { reason, area, pull };
  }
  if (reason === WAIT_REASON.preflight) {
    return { reason };
  }
  return null;
};
