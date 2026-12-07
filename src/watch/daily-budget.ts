import type { Usage } from './types.ts';

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const usedOn = ({ usage, day }: { usage: readonly Usage[]; day: string }) =>
  usage.filter((entry) => entry.day === day).reduce((sum, { ms }) => sum + ms, 0);

export const msUntilNextDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime() - date.getTime();
