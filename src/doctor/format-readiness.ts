import { styleText } from 'node:util';
import { COLORS, SYMBOLS } from './constants.ts';
import type { Readiness } from './types.ts';

export const formatReadiness = ({ readiness, color }: { readiness: Readiness; color: boolean }) => {
  const symbol = (ok: boolean) => {
    const status = ok ? 'ok' : 'fail';
    return color
      ? styleText(COLORS[status], SYMBOLS[status], { validateStream: false })
      : SYMBOLS[status];
  };
  const failing = readiness.checks.filter(({ ok }) => !ok).length;
  const summary = readiness.ok
    ? 'Ready.'
    : `Not ready: ${failing} check${failing === 1 ? '' : 's'} failing.`;
  return [
    ...readiness.checks.map(({ name, ok, reason }) => `${symbol(ok)} ${name}: ${reason}`),
    '',
    summary,
  ].join('\n');
};
