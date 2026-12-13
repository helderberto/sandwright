import type { Exec } from '#/exec';
import { runRecord } from '#/test-support';
import { runMarker } from './constants.ts';
import { endRunComment, settleEarlierRuns } from './end-run-comment.ts';
import { runningComment } from './running-comment.ts';

const issue = { number: 7, title: 'Fix login' };
const live = runRecord({ id: 'aaaaaa', status: 'running', issue, phase: 'waiting' });
const interrupted = { ...live, status: 'interrupted' } as const;

const found = (body: string) => `${JSON.stringify({ id: 41, body })}\n`;

const github = (stored: string | null) =>
  vi.fn<Exec>(async (args) =>
    args.includes('--paginate') && stored !== null ? found(stored) : '',
  );

const edits = (gh: ReturnType<typeof github>) =>
  gh.mock.calls.filter(([args]) => args.includes('PATCH'));
const editedBody = (gh: ReturnType<typeof github>) => edits(gh)[0]?.[0].at(-2) ?? '';

describe('endRunComment', () => {
  it('edits the run comment to say how it ended', async () => {
    const gh = github(runningComment({ record: live, merged: false }));

    await endRunComment({ gh, record: interrupted });

    expect(edits(gh)).toHaveLength(1);
    expect(editedBody(gh)).toBe(`body=${runningComment({ record: interrupted, merged: false })}`);
  });

  it('is no error when the run has no comment', async () => {
    const gh = github(null);

    await expect(endRunComment({ gh, record: interrupted })).resolves.toBeUndefined();

    expect(edits(gh)).toHaveLength(0);
  });

  it('finds the comment by the run marker, and only one that starts with it', async () => {
    const gh = github(null);

    await endRunComment({ gh, record: interrupted });

    const query = gh.mock.calls[0]?.[0].join(' ') ?? '';
    expect(query).toContain(`startswith("${runMarker(live.id)}")`);
  });

  it('leaves a comment that already says so', async () => {
    const gh = github(runningComment({ record: interrupted, merged: false }));

    await endRunComment({ gh, record: interrupted });

    expect(edits(gh)).toHaveLength(0);
  });

  it('says a discarded run is gone', async () => {
    const gh = github(runningComment({ record: live, merged: false }));

    await endRunComment({ gh, record: interrupted, discarded: true });

    expect(editedBody(gh)).toContain('Discarded: its branch and record are deleted.');
  });
});

describe('settleEarlierRuns', () => {
  it("edits an earlier run's comment whose record reads interrupted", async () => {
    const gh = github(runningComment({ record: live, merged: false }));

    await settleEarlierRuns({
      gh,
      issue: 7,
      current: 'bbbbbb',
      records: [interrupted],
    });

    expect(edits(gh)).toHaveLength(1);
    expect(editedBody(gh)).toContain('Ended: interrupted.');
  });

  it.each([
    ['the current run', { ...interrupted, id: 'bbbbbb' }],
    ['a run of another issue', { ...interrupted, issue: { number: 8, title: 'Other' } }],
    ['a run still running', live],
    ['a run that finished', { ...live, status: 'done' } as const],
  ])('leaves %s alone', async (_what, record) => {
    const gh = github(runningComment({ record: live, merged: false }));

    await settleEarlierRuns({ gh, issue: 7, current: 'bbbbbb', records: [record] });

    expect(gh).not.toHaveBeenCalled();
  });
});
