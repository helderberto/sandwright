import { DEFAULT_LABEL_NAMES } from '#/labels';
import { planAction } from './plan-action.ts';
import type { Decision } from './types.ts';

const decision: Decision = {
  verdict: 'ready',
  reason: 'Clear',
  personOnly: [
    { criterion: 'Works on macOS', automated: 'A CI job on a macOS runner' },
    { criterion: 'The notification looks right', reason: 'Needs a person to look at it' },
  ],
};

describe('planAction, criteria a sandbox cannot check', () => {
  it('labels it ready and proposes the automated form, marking the rest person-only with a reason', () => {
    const action = planAction({
      author: 'owner',
      trusted: ['owner'],
      decision,
      labels: DEFAULT_LABEL_NAMES,
    });

    expect(action.label).toBe('agent-ready');
    expect(action.comment).toContain('- [ ] Works on macOS: A CI job on a macOS runner');
    expect(action.comment).toContain('Only a person can check');
    expect(action.comment).toContain('The notification looks right: Needs a person to look at it');
  });

  it('keeps the proposal in a suggestion for an untrusted author', () => {
    const action = planAction({
      author: 'stranger',
      trusted: [],
      decision,
      labels: DEFAULT_LABEL_NAMES,
    });

    expect(action.label).toBeNull();
    expect(action.comment).toContain('A CI job on a macOS runner');
  });

  it('stays silent on a ready issue with none', () => {
    expect(
      planAction({
        author: 'owner',
        trusted: ['owner'],
        labels: DEFAULT_LABEL_NAMES,
        decision: { verdict: 'ready', reason: 'x' },
      }).comment,
    ).toBeNull();
  });
});
