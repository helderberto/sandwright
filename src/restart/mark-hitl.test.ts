import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import { markHitl } from './mark-hitl.ts';

describe('markHitl', () => {
  it('labels the issue hitl, takes agent-ready off, and gives both reasons', async () => {
    const gh = vi.fn<Exec>(async () => '');

    await markHitl({
      gh,
      issue: 11,
      reasons: ['conflicts in a.ts', 'checks fail'],
      labels: DEFAULT_LABEL_NAMES,
    });

    const calls = gh.mock.calls.map(([args]) => args.join(' '));
    expect(calls).toContain('issue edit 11 --add-label hitl --remove-label agent-ready');
    const comment = calls.find((call) => call.startsWith('issue comment 11'));
    expect(comment).toContain('1. conflicts in a.ts');
    expect(comment).toContain('2. checks fail');
  });
});
