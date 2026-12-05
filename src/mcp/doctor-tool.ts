import type { CheckResult } from '#/doctor';
import { textResult } from './tool-result.ts';
import type { DoctorInput, ToolHandler } from './types.ts';

const count = (checks: readonly CheckResult[], status: CheckResult['status']) =>
  checks.filter((check) => check.status === status).length;

const plural = (n: number, word: string) => (n === 1 ? `${n} ${word}` : `${n} ${word}s`);

const formatCheck = ({ status, label, detail, fix }: CheckResult) =>
  `${status} ${label}: ${detail}${fix === null ? '' : `. Fix: ${fix}`}`;

export const doctorTool: ToolHandler<DoctorInput> = async ({ input, deps }) => {
  const checks = await deps.doctor(input.repo ?? null);
  const failing = count(checks, 'fail');
  return textResult({
    parts: [
      `Doctor: ${failing} failing, ${plural(count(checks, 'warn'), 'warning')}, ${count(checks, 'ok')} ok.`,
      checks.map(formatCheck).join('\n'),
    ],
    structured: { ok: failing === 0, checks },
  });
};
