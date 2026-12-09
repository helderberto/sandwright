import { COMMENT_MARKER } from './constants.ts';
import { planAction } from './plan-action.ts';

const trusted = ['Owner', 'helper'];

describe('planAction', () => {
  it.each(['owner', 'helper'])('labels agent-ready an issue by %s, a trusted author', (author) => {
    expect(
      planAction({ author, trusted, decision: { verdict: 'agent-ready', reason: 'Clear' } }),
    ).toEqual({ label: 'agent-ready', comment: null });
  });

  it("only comments on anyone else's issue, suggesting the label with the reason", () => {
    const action = planAction({
      author: 'stranger',
      trusted,
      decision: { verdict: 'agent-ready', reason: 'Clear criteria' },
    });

    expect(action.label).toBeNull();
    expect(action.comment).toContain('suggests `agent-ready`');
    expect(action.comment).toContain('Clear criteria');
  });

  it('labels hitl for a trusted author, saying what a person must do', () => {
    const action = planAction({
      author: 'owner',
      trusted,
      decision: { verdict: 'hitl', reason: 'Create the Stripe account' },
    });

    expect(action.label).toBe('hitl');
    expect(action.comment).toContain('A person must do part of this: Create the Stripe account');
  });

  it("only suggests hitl on anyone else's issue", () => {
    const action = planAction({
      author: 'stranger',
      trusted,
      decision: { verdict: 'hitl', reason: 'Rotate the key' },
    });

    expect(action.label).toBeNull();
    expect(action.comment).toContain('suggests `hitl`');
  });

  it.each(['owner', 'stranger'])('comments what is missing on an unclear issue by %s', (author) => {
    const action = planAction({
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
      author: 'stranger',
      trusted,
      decision: { verdict: 'unclear', reason: `ask @someone ${'x'.repeat(2000)}` },
    });

    expect(comment?.startsWith(COMMENT_MARKER)).toBe(true);
    expect(comment).not.toContain('@someone');
    expect(comment?.length).toBeLessThan(1500);
  });
});
