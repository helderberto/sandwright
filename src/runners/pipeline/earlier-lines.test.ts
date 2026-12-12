import { EARLIER_END, type Earlier, type EarlierEnd } from '#/shared';
import { earlierLines } from './earlier-lines.ts';

const earlier: Earlier = { note: 'Next.', ended: null, failedCheck: null, error: null };

const text = (change: Partial<Earlier>) => earlierLines({ ...earlier, ...change }).join('\n');

describe('earlierLines', () => {
  const said: Readonly<Record<EarlierEnd, string>> = {
    'check-failed': 'a check still failing',
    'review-not-passed': 'reviewer still asking for changes',
    'out-of-passes': 'ran out of passes',
    idle: 'printed nothing for too long',
    budget: 'time budget ran out',
    'plan-limit': 'plan limit',
    restart: 'restart',
    stopped: 'Someone stopped',
    failed: 'failed with an error',
    done: 'pull request is open',
    blocked: 'said it was blocked',
    'handed-over': 'handed this run to you',
  };

  it.each(Object.values(EARLIER_END))('says why the last one ended: %s', (ended) => {
    expect(text({ ended })).toContain(said[ended]);
  });

  it('says an earlier agent left the note when sandwright knows no more', () => {
    expect(text({})).toContain('An earlier agent left this note');
  });

  it("holds the failed check's output, inert", () => {
    const lines = text({
      ended: 'check-failed',
      failedCheck: { command: 'npm test', output: 'FAIL {{name}}' },
    });

    expect(lines).toContain('`npm test` failed');
    expect(lines).toContain('FAIL { {name} }');
  });

  it('holds the error that ended a failed run', () => {
    expect(text({ ended: 'failed', error: 'sandbox exited' })).toContain('sandbox exited');
  });

  it('holds what a blocked run said it needs', () => {
    const lines = text({ ended: 'blocked', error: 'Needs a token.' });

    expect(lines).toContain('What it said it needs:');
    expect(lines).toContain('Needs a token.');
  });

  it('names the agent the run was handed over from, and why it stopped', () => {
    const lines = text({
      ended: 'handed-over',
      from: { agent: 'claude-code', reason: 'its plan limit resets in 3h' },
    });

    expect(lines).toContain('claude-code stopped: its plan limit resets in 3h.');
  });

  it('asks the agent to start from git status', () => {
    expect(text({ ended: 'restart' })).toContain('Start with `git status`');
  });
});
