import { runRecord } from '#/test-support';
import { blockedComment } from './blocked-comment.ts';
import { blockedMarker } from './constants.ts';

describe('blockedComment', () => {
  const record = runRecord({ status: 'blocked', error: 'Which `color` should it use?' });

  it("holds the marker, the agent's reason and how to answer", () => {
    const body = blockedComment({ record, secrets: [] });

    expect(body).toContain(blockedMarker(record.id));
    expect(body).toContain('Which ʼcolorʼ should it use?');
    expect(body).toContain('Reply on this issue');
  });

  it('withholds a reason line that looks like a secret', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');

    const body = blockedComment({ record: { ...record, error: token }, secrets: [] });

    expect(body).not.toContain(token);
  });
});
