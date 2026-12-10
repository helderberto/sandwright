import { makeRun } from '#/test-support';

import { attentionLabel } from './attention-label.ts';

describe('attentionLabel', () => {
  it.each([
    ['it changes .github/workflows/ci.yml: review the branch', 'held: .github change'],
    [
      'it adds what looks like a secret to src/a.ts: review the branch',
      'held: looks like a secret',
    ],
    ['it changes vitest.config.ts, which defines the checks', 'held: guarded change'],
    ['it proposes a change to a guarded path', 'held: guarded change'],
    ['push denied', 'held: not published'],
  ])('labels a held run "Not published: %s"', (reason, label) => {
    expect(attentionLabel(makeRun({ status: 'done', error: `Not published: ${reason}` }))).toBe(
      label,
    );
  });

  it('labels a pull request left open by a conflict', () => {
    const run = makeRun({
      status: 'incomplete',
      prUrl: 'https://github.com/me/app/pull/84',
      error: 'Not merged: origin/main moved, and the branch conflicts with it in src/a.ts',
    });

    expect(attentionLabel(run)).toBe('PR open: conflicts');
  });

  it('labels a pull request left open for another reason', () => {
    const run = makeRun({
      status: 'incomplete',
      prUrl: 'https://github.com/me/app/pull/84',
      error: 'Not merged: checks failed',
    });

    expect(attentionLabel(run)).toBe('PR open: not merged');
  });

  it('has none for other runs', () => {
    expect(attentionLabel(makeRun({ status: 'failed', error: 'boom' }))).toBeNull();
    expect(attentionLabel(makeRun({ status: 'done', error: null }))).toBeNull();
  });
});
