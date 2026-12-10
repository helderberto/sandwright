import { DEFAULT_LABEL_NAMES } from '#/labels';
import { COMMENT_MARKER } from './constants.ts';
import { planAction } from './plan-action.ts';

const trusted = ['Owner', 'helper'];

describe('planAction', () => {
  it.each(['owner', 'helper'])('labels agent-ready an issue by %s, a trusted author', (author) => {
    expect(
      planAction({
        labels: DEFAULT_LABEL_NAMES,
        author,
        trusted,
        decision: { verdict: 'ready', reason: 'Clear' },
      }),
    ).toEqual({ label: 'agent-ready', comment: null });
  });

  it("only comments on anyone else's issue, suggesting the label with the reason", () => {
    const action = planAction({
      labels: DEFAULT_LABEL_NAMES,
      author: 'stranger',
      trusted,
      decision: { verdict: 'ready', reason: 'Clear criteria' },
    });

    expect(action.label).toBeNull();
    expect(action.comment).toContain('suggests `agent-ready`');
    expect(action.comment).toContain('Clear criteria');
  });

  it('labels hitl for a trusted author, saying what a person must do', () => {
    const action = planAction({
      labels: DEFAULT_LABEL_NAMES,
      author: 'owner',
      trusted,
      decision: { verdict: 'human', reason: 'Create the Stripe account' },
    });

    expect(action.label).toBe('hitl');
    expect(action.comment).toContain('A person must do part of this: Create the Stripe account');
  });

  it("only suggests hitl on anyone else's issue", () => {
    const action = planAction({
      labels: DEFAULT_LABEL_NAMES,
      author: 'stranger',
      trusted,
      decision: { verdict: 'human', reason: 'Rotate the key' },
    });

    expect(action.label).toBeNull();
    expect(action.comment).toContain('suggests `hitl`');
  });

  it.each(['owner', 'stranger'])('comments what is missing on an unclear issue by %s', (author) => {
    const action = planAction({
      labels: DEFAULT_LABEL_NAMES,
      author,
      trusted,
      decision: { verdict: 'unclear', reason: 'acceptance criteria' },
    });

    expect(action.label).toBeNull();
    expect(action.comment).toContain('Questions before an agent can take this issue');
    expect(action.comment).toContain('acceptance criteria');
    expect(action.comment).not.toContain('agent-ready');
  });

  it.each(['owner', 'stranger'])(
    'proposes criteria from the answers on an issue by %s, without labelling',
    (author) => {
      const action = planAction({
        labels: DEFAULT_LABEL_NAMES,
        author,
        trusted,
        decision: {
          verdict: 'unclear',
          reason: 'Answered',
          criteria: ['Sorts ascending', 'Has a test'],
        },
      });

      expect(action.label).toBeNull();
      expect(action.comment).toContain('Proposed acceptance criteria');
      expect(action.comment).toContain('- [ ] Sorts ascending\n- [ ] Has a test');
      expect(action.comment).toContain('`agent-ready`');
    },
  );

  it("marks its comments, and keeps the agent's reason from mentioning anyone", () => {
    const { comment } = planAction({
      labels: DEFAULT_LABEL_NAMES,
      author: 'stranger',
      trusted,
      decision: { verdict: 'unclear', reason: `ask @someone ${'x'.repeat(2000)}` },
    });

    expect(comment?.startsWith(COMMENT_MARKER)).toBe(true);
    expect(comment).not.toContain('@someone');
    expect(comment?.length).toBeLessThan(1500);
  });
});

describe('planAction with mapped label names', () => {
  const labels = { ...DEFAULT_LABEL_NAMES, ready: 'ai', human: 'needs-person' };

  it.each([
    ['ready', 'ai'],
    ['human', 'needs-person'],
  ] as const)('labels a %s verdict with the mapped name', (verdict, label) => {
    const action = planAction({
      author: 'owner',
      trusted: ['owner'],
      decision: { verdict, reason: 'Clear' },
      labels,
    });

    expect(action.label).toBe(label);
  });

  it('suggests the mapped name to anyone else', () => {
    const action = planAction({
      author: 'stranger',
      trusted: ['owner'],
      decision: { verdict: 'ready', reason: 'Clear' },
      labels,
    });

    expect(action.comment).toContain('suggests `ai`');
  });
});
