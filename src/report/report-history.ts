import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { REPORTS_KEPT } from './constants.ts';
import type { Report, StoredReport } from './types.ts';

const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value);

const isReport = (value: unknown): value is Report => {
  const fields = value as Partial<Record<keyof Report, unknown>> | null;
  return (
    typeof value === 'object' &&
    fields !== null &&
    isList(fields.needsYou) &&
    isList(fields.merged) &&
    isList(fields.reverted) &&
    isList(fields.flaky) &&
    typeof fields.firstTry === 'object' &&
    (fields.costUsd === null || typeof fields.costUsd === 'number')
  );
};

const isStored = (value: unknown): value is StoredReport => {
  const entry = value as { at?: unknown; report?: unknown } | null;
  return typeof entry?.at === 'string' && isReport(entry.report);
};

// Newest first. A missing or unreadable file means no report went out yet.
export const readReports = async (file: string): Promise<readonly StoredReport[]> => {
  try {
    const value = JSON.parse(await readFile(file, 'utf8')) as { reports?: unknown } | null;
    return isList(value?.reports) ? value.reports.filter(isStored) : [];
  } catch {
    return [];
  }
};

// Kept on the machine so no channel's failure loses the report: the dashboard reads it from here.
export const saveReport = async ({
  file,
  entry,
  keep = REPORTS_KEPT,
}: {
  file: string;
  entry: StoredReport;
  keep?: number;
}) => {
  const reports = [entry, ...(await readReports(file))].slice(0, keep);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify({ reports })}\n`);
};
