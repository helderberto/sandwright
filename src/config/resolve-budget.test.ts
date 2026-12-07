import { resolveBudget } from './resolve-budget.ts';

const HOUR = 60 * 60 * 1000;

const input = ({
  flag,
  project,
  machine,
}: {
  flag?: number | null;
  project?: number | null;
  machine?: number | null;
}) => ({
  cli: { overrides: flag === undefined ? {} : { budgetMs: flag } },
  machine: { defaults: machine === undefined ? {} : { budgetMs: machine } },
  project: { defaults: project === undefined ? {} : { budgetMs: project } },
});

describe('resolveBudget', () => {
  it('has no budget when nothing sets one', () => {
    expect(resolveBudget(input({}))).toBeNull();
  });

  it('takes the flag over the configs', () => {
    expect(resolveBudget(input({ flag: HOUR, project: 2 * HOUR, machine: 3 * HOUR }))).toEqual({
      ms: HOUR,
      source: 'flag',
    });
  });

  it('takes the project config over the machine config', () => {
    expect(resolveBudget(input({ project: 2 * HOUR, machine: 3 * HOUR }))).toEqual({
      ms: 2 * HOUR,
      source: 'project',
    });
  });

  it('falls back to the machine config', () => {
    expect(resolveBudget(input({ machine: 3 * HOUR }))).toEqual({
      ms: 3 * HOUR,
      source: 'machine',
    });
  });

  it('has none when --budget none overrides a config', () => {
    expect(resolveBudget(input({ flag: null, machine: 3 * HOUR }))).toBeNull();
  });
});
