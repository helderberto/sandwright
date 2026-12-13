import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { closeHealthIssue, raiseHealthIssue } from './health-issue.ts';

const REPORT = { title: 'Factory health: app', body: 'It stopped.' };

const ghFor = ({ open }: { open: readonly number[] }) =>
  vi.fn<Exec>(async (args) => {
    if (args[0] === 'issue' && args[1] === 'list') {
      return JSON.stringify(open.map((number) => ({ number })));
    }
    return args[0] === 'issue' ? 'https://github.com/me/app/issues/9\n' : '';
  });

const calls = (gh: ReturnType<typeof ghFor>) => gh.mock.calls.map(([args]) => args);

describe('raiseHealthIssue', () => {
  it('makes and uses the label the repo maps for health', async () => {
    const gh = ghFor({ open: [] });

    const number = await raiseHealthIssue({
      gh,
      report: REPORT,
      labels: { ...DEFAULT_LABEL_NAMES, health: 'ops' },
    });

    expect(number).toBe(9);
    expect(calls(gh)[0]?.slice(0, 4)).toEqual(['label', 'create', 'ops', '--force']);
    expect(calls(gh).find((args) => args[0] === 'issue' && args[1] === 'create')).toEqual(
      expect.arrayContaining(['--label', 'ops', '--title', REPORT.title, '--body', REPORT.body]),
    );
  });

  it('comments on the open health issue instead of opening another', async () => {
    const gh = ghFor({ open: [41] });

    const number = await raiseHealthIssue({ gh, report: REPORT, labels: DEFAULT_LABEL_NAMES });

    expect(number).toBe(41);
    expect(calls(gh).some((args) => args[0] === 'issue' && args[1] === 'create')).toBe(false);
    expect(calls(gh)).toContainEqual(['issue', 'comment', '41', '--body', REPORT.body]);
    expect(calls(gh).find((args) => args[1] === 'list')).toEqual(
      expect.arrayContaining(['--label', 'factory-health', '--state', 'open']),
    );
  });
});

describe('closeHealthIssue', () => {
  it('closes the issue with the reason as its comment', async () => {
    const gh = ghFor({ open: [] });

    await closeHealthIssue({ gh, number: 41, reason: 'Cleared.' });

    expect(calls(gh)).toEqual([['issue', 'close', '41', '--comment', 'Cleared.']]);
  });
});
