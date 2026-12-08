import type { RunRecord } from './types.ts';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const pad = (value: number): string => String(value).padStart(2, '0');

export const formatDuration = (ms: number): string => {
  const total = Math.max(0, ms);
  if (total >= DAY) {
    return `${Math.floor(total / DAY)}d ${Math.floor((total % DAY) / HOUR)}h`;
  }
  if (total >= HOUR) {
    return `${Math.floor(total / HOUR)}h ${pad(Math.floor((total % HOUR) / MINUTE))}m`;
  }
  if (total >= MINUTE) {
    return `${Math.floor(total / MINUTE)}m ${pad(Math.floor((total % MINUTE) / SECOND))}s`;
  }
  return `${Math.floor(total / SECOND)}s`;
};

export const runDuration = (run: RunRecord, now: number): number | null => {
  if (run.startedAt === null) {
    return null;
  }
  const end = run.finishedAt === null ? now : Date.parse(run.finishedAt);
  return end - Date.parse(run.startedAt);
};

export const formatRelative = (iso: string, now: number): string => {
  const elapsed = now - Date.parse(iso);
  if (elapsed < MINUTE) {
    return 'just now';
  }
  if (elapsed < HOUR) {
    return `${Math.floor(elapsed / MINUTE)}m ago`;
  }
  if (elapsed < DAY) {
    return `${Math.floor(elapsed / HOUR)}h ago`;
  }
  return `${Math.floor(elapsed / DAY)}d ago`;
};

export const errorExcerpt = (error: string, max = 140): string => {
  const line = error
    .split('\n')
    .map((part) => part.trim())
    .find((part) => part !== '');
  const text = line ?? '';
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};
