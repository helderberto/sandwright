import { runRecord } from '#/test-support';
import { restartEarlier } from './restart-earlier.ts';

const stale = { pull: 21, base: 'main', reason: 'conflicts in a.ts', issues: [11] };

describe('restartEarlier', () => {
  it("carries the old run's note and points at its kept branch", () => {
    const record = runRecord({
      branch: 'sandwright/11-a',
      handoff: { note: 'Sorted by name.', failedCheck: null },
    });

    const earlier = restartEarlier({ record, stale });

    expect(earlier.note).toContain('Sorted by name.');
    expect(earlier.note).toContain('#21');
    expect(earlier.note).toContain('conflicts in a.ts');
    expect(earlier.note).toContain('git diff main...sandwright/11-a');
  });

  it('still points at the branch when no record is known', () => {
    expect(restartEarlier({ record: null, stale }).note).toContain('#21');
  });
});
