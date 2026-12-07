import type { BudgetSource, RunBudget } from '#/shared';

const BUDGET_SOURCES: readonly unknown[] = ['flag', 'project', 'machine'] satisfies BudgetSource[];

const isBudgetSource = (value: unknown): value is BudgetSource => BUDGET_SOURCES.includes(value);

export const parseBudget = (value: unknown): RunBudget | null =>
  typeof value === 'object' &&
  value !== null &&
  'ms' in value &&
  typeof value.ms === 'number' &&
  Number.isFinite(value.ms) &&
  'source' in value &&
  isBudgetSource(value.source)
    ? { ms: value.ms, source: value.source }
    : null;
