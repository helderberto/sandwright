import { DEFAULT_LABEL_NAMES } from './constants.ts';
import { planLabels } from './plan-labels.ts';

const HITL_ARGS = [
  'hitl',
  '--color',
  'fbca04',
  '--description',
  "Needs a person: a decision or a check an agent can't make",
];

describe('planLabels', () => {
  it('creates a label the repo lacks, with its colour and description', () => {
    const plan = planLabels({ names: DEFAULT_LABEL_NAMES, existing: [] });

    expect(plan).toContainEqual({
      kind: 'create',
      name: 'hitl',
      args: ['label', 'create', ...HITL_ARGS],
    });
  });

  it('edits the colour and description of a label the repo has', () => {
    const plan = planLabels({ names: DEFAULT_LABEL_NAMES, existing: ['hitl'] });

    expect(plan).toContainEqual({
      kind: 'edit',
      name: 'hitl',
      args: ['label', 'edit', ...HITL_ARGS],
    });
  });

  it('uses the mapped name for a role', () => {
    const plan = planLabels({ names: { ...DEFAULT_LABEL_NAMES, ready: 'ai' }, existing: ['ai'] });
    const names = plan.map(({ name }) => name);

    expect(names).toContain('ai');
    expect(names).not.toContain('agent-ready');
  });

  it('makes no label from the area prefix, and never deletes', () => {
    const plan = planLabels({ names: DEFAULT_LABEL_NAMES, existing: ['legacy'] });

    expect(plan.map(({ name }) => name)).not.toContain('area:');
    expect(plan.every(({ args }) => args[1] === 'create' || args[1] === 'edit')).toBe(true);
    expect(plan).toHaveLength(8);
  });
});
