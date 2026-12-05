import type { LogPayload, RunRecord, RunsPayload } from './types';

export const RUNS_URL = '/api/runs';
export const EVENTS_URL = '/api/events';
export const LOG_LINES = 400;

const getJson = async <T>(url: string, signal: AbortSignal): Promise<T> => {
  const response = await fetch(url, { signal, headers: { accept: 'application/json' } });
  if (!response.ok) {
    throw new Error(`GET ${url}: ${response.status}`);
  }
  return (await response.json()) as T;
};

export const parseRunsEvent = (data: string): readonly RunRecord[] =>
  (JSON.parse(data) as RunsPayload).runs;

export const fetchRuns = async (signal: AbortSignal): Promise<readonly RunRecord[]> =>
  (await getJson<RunsPayload>(RUNS_URL, signal)).runs;

export const logUrl = (options: { readonly id: string; readonly lines: number }): string =>
  `${RUNS_URL}/${encodeURIComponent(options.id)}/log?lines=${options.lines}`;

export const fetchLog = async (options: {
  readonly id: string;
  readonly signal: AbortSignal;
}): Promise<readonly string[]> =>
  (await getJson<LogPayload>(logUrl({ id: options.id, lines: LOG_LINES }), options.signal)).lines;
