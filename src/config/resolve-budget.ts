import type { BudgetSource, RunBudget, RunDefaults } from '#/shared';

interface WithDefaults {
  readonly defaults: Partial<RunDefaults>;
}

// The batch's budget, and the first of flag, project and machine config that set it.
export const resolveBudget = ({
  cli,
  project,
  machine,
}: {
  cli: { readonly overrides: Partial<RunDefaults> };
  project: WithDefaults;
  machine: WithDefaults;
}): RunBudget | null => {
  const layers: readonly (readonly [BudgetSource, Partial<RunDefaults>])[] = [
    ['flag', cli.overrides],
    ['project', project.defaults],
    ['machine', machine.defaults],
  ];
  const found = layers.find(([, defaults]) => defaults.budgetMs !== undefined);
  const ms = found?.[1].budgetMs;
  return found === undefined || ms === undefined || ms === null ? null : { ms, source: found[0] };
};
