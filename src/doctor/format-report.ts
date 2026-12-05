import { styleText } from 'node:util';
import { CHECK_STATUS, COLORS, SYMBOLS } from './constants.ts';
import type { CheckResult, CheckStatus } from './types.ts';

const FIX_INDENT = '    ';

const countOf = ({ results, status }: { results: readonly CheckResult[]; status: CheckStatus }) =>
  results.filter((result) => result.status === status).length;

const plural = ({ count, word }: { count: number; word: string }) =>
  `${count} ${word}${count === 1 ? '' : 's'}`;

const summaryOf = (results: readonly CheckResult[]) => {
  const failures = countOf({ results, status: CHECK_STATUS.fail });
  const warnings = countOf({ results, status: CHECK_STATUS.warn });
  if (failures > 0) {
    return `${plural({ count: failures, word: 'problem' })} to fix before sandwright run.`;
  }
  if (warnings > 0) {
    return `Ready for sandwright run, with ${plural({ count: warnings, word: 'warning' })}.`;
  }
  return 'Ready for sandwright run.';
};

// Plain symbols, colored only when the caller says the terminal shows color.
export const formatReport = ({
  results,
  color,
}: {
  results: readonly CheckResult[];
  color: boolean;
}) => {
  const symbol = (status: CheckStatus) =>
    color ? styleText(COLORS[status], SYMBOLS[status], { validateStream: false }) : SYMBOLS[status];
  const lines = results.flatMap(({ status, label, detail, fix }) => [
    `${symbol(status)} ${detail === '' ? label : `${label}: ${detail}`}`,
    ...(fix === null ? [] : [`${FIX_INDENT}Fix: ${fix}`]),
  ]);
  return [...lines, '', summaryOf(results)].join('\n');
};

export const formatJson = (results: readonly CheckResult[]) =>
  JSON.stringify(
    { ok: results.every(({ status }) => status !== CHECK_STATUS.fail), checks: results },
    null,
    2,
  );
