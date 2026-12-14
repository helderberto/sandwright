import { runRecord } from '#/test-support';
import { reworkEvent } from './rework-event.ts';

const round = ({
  n,
  verdict,
  problems,
}: {
  n: number;
  verdict: 'approve' | 'changes';
  problems: readonly string[];
}) => ({
  round: n,
  at: '2026-12-05T10:00:00.000Z',
  verdict,
  findings: problems.map((problem) => ({ file: 'a.ts', line: 3, problem })),
});

const record = (reviews: ReturnType<typeof round>[]) =>
  runRecord({ prUrl: 'https://github.com/me/app/pull/9', reviews });

describe('reworkEvent', () => {
  it('names the findings an approval came after', () => {
    const event = reworkEvent(
      record([
        round({ n: 1, verdict: 'changes', problems: ['Missing null check'] }),
        round({ n: 2, verdict: 'approve', problems: [] }),
      ]),
    );

    expect(event).toEqual({
      kind: 'rework',
      runId: runRecord().id,
      pr: 'https://github.com/me/app/pull/9',
      excerpt: 'a.ts:3 Missing null check',
    });
  });

  it('finds nothing in a first-round approval', () => {
    expect(reworkEvent(record([round({ n: 1, verdict: 'approve', problems: [] })]))).toBeNull();
  });

  it('finds nothing when no round follows the findings', () => {
    expect(reworkEvent(record([round({ n: 1, verdict: 'changes', problems: ['x'] })]))).toBeNull();
  });

  it('finds nothing without a pull request', () => {
    expect(
      reworkEvent(
        runRecord({
          reviews: [
            round({ n: 1, verdict: 'changes', problems: ['x'] }),
            round({ n: 2, verdict: 'approve', problems: [] }),
          ],
        }),
      ),
    ).toBeNull();
  });
});
