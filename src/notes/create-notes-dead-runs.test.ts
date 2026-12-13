import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { runMarker } from './constants.ts';
import { createNotes } from './create-notes.ts';
import { runningComment } from './running-comment.ts';

const running = runRecord({
  status: 'running',
  issue: { number: 7, title: 'Fix login' },
  issueUrl: 'https://github.com/o/r/issues/7',
  phase: 'working',
});

const setup = ({ gh, records }: { gh: Exec; records: readonly RunRecord[] }) => {
  const warn = vi.fn();
  const notes = createNotes({
    mode: 'issue-and-pr',
    tools: { gh, git: vi.fn<Exec>(async () => '') },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    warn,
    records: async () => records,
  });
  return { warn, saved: notes.track({ save: async () => {}, pullOf: () => null }) };
};

const posts = (gh: ReturnType<typeof vi.fn<Exec>>) =>
  gh.mock.calls.filter(([args]) => args.includes('.id') && !args.includes('--paginate'));
const edits = (gh: ReturnType<typeof vi.fn<Exec>>) =>
  gh.mock.calls.filter(([args]) => args.includes('PATCH'));

describe('createNotes: runs that died', () => {
  const earlier = { ...running, id: 'earlier', status: 'interrupted' } as const;
  const stale = `${JSON.stringify({ id: 41, body: runningComment({ record: { ...earlier, status: 'running' }, merged: false }) })}\n`;
  const withEarlier = () =>
    vi.fn<Exec>(async (args) => {
      if (args.includes('--paginate')) {
        return args.join(' ').includes(runMarker('earlier')) ? stale : '';
      }
      return args.includes('.id') ? '42\n' : '';
    });

  it("closes out an earlier run's comment when a new run of the issue starts", async () => {
    const gh = withEarlier();
    const { saved } = setup({ gh, records: [earlier, running] });

    await saved(running);

    expect(edits(gh)).toHaveLength(1);
    expect(edits(gh)[0]?.[0].at(-2)).toContain('Ended: interrupted.');
  });

  it('does so once per issue, not on every save', async () => {
    const gh = withEarlier();
    const { saved } = setup({ gh, records: [earlier, running] });

    await saved(running);
    await saved({ ...running, phase: 'checking' });

    expect(edits(gh).filter(([args]) => args.at(-2)?.includes('Ended'))).toHaveLength(1);
  });

  it('only warns when it cannot close one out', async () => {
    const gh = vi.fn<Exec>(async (args) => {
      if (args.includes('--paginate') && args.join(' ').includes(runMarker('earlier'))) {
        throw new Error('rate limited');
      }
      return args.includes('.id') ? '42\n' : '';
    });
    const { saved, warn } = setup({ gh, records: [earlier, running] });

    await saved(running);

    expect(warn).toHaveBeenCalledWith('notes: rate limited');
    expect(posts(gh)).toHaveLength(1);
  });
});
