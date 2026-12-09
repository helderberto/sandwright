import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { ExecError } from '#/exec';
import type { MainCheck } from '#/shared';
import { publishReports } from './publish-reports.ts';

const report = (number: number) => ({
  job: {
    brief: '/p.md',
    branch: `sandwright/${number}-s1`,
    issue: { number, title: 'T' },
    pull: null,
  },
  outcome: { commits: 1, completed: true },
});

const tools = () => ({
  gh: vi.fn(async (args: readonly string[]) =>
    args[1] === 'create' ? `https://github.com/me/app/pull/${args[3]?.length}\n` : '',
  ),
  git: vi.fn(async () => ''),
});

const checker = (answer: MainCheck) =>
  vi.fn<(input: { wasGreen: boolean }) => Promise<MainCheck>>(async () => answer);

const RED: MainCheck = { passed: false, failed: { command: 'npm test', output: 'boom' } };

describe('publishReports, checking main after a merge', () => {
  it('checks main after each merge and records the result on its report', async () => {
    const mainCheck = checker({ passed: true });

    const reports = await publishReports({
      reports: [report(1), report(2)],
      tools: tools(),
      secrets: [],
      merge: true,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      mainCheck,
    });

    expect(reports.map((one) => one.mainCheck)).toEqual([{ passed: true }, { passed: true }]);
    expect(mainCheck).toHaveBeenCalledTimes(2);
    expect(mainCheck.mock.calls.map(([input]) => input.wasGreen)).toEqual([true, true]);
  });

  it('knows main was red when the merge before it left it red', async () => {
    const mainCheck = checker(RED);

    await publishReports({
      reports: [report(1), report(2)],
      tools: tools(),
      secrets: [],
      merge: true,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      mainCheck,
    });

    expect(mainCheck.mock.calls.map(([input]) => input.wasGreen)).toEqual([true, false]);
  });

  it('knows main is green again once a revert merged', async () => {
    const mainCheck = checker({ ...RED, revert: 'https://github.com/me/app/pull/99' });

    await publishReports({
      reports: [report(1), report(2)],
      tools: tools(),
      secrets: [],
      merge: true,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      mainCheck,
    });

    expect(mainCheck.mock.calls.map(([input]) => input.wasGreen)).toEqual([true, true]);
  });

  it('knows main was red before the first merge, so that merge is not blamed', async () => {
    const mainCheck = checker(RED);
    const mainWasGreen = vi.fn(async () => false);

    await publishReports({
      reports: [report(1), report(2)],
      tools: tools(),
      secrets: [],
      merge: true,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      mainCheck,
      mainWasGreen,
    });

    expect(mainWasGreen).toHaveBeenCalledTimes(1);
    expect(mainCheck.mock.calls.map(([input]) => input.wasGreen)).toEqual([false, false]);
  });

  it('checks nothing when the merge did not happen', async () => {
    const git = vi.fn(async (args: readonly string[]) => {
      if (args[0] === 'merge-tree') {
        throw new ExecError({ message: 'conflict', stdout: 'abc\nsrc/a.ts\n', exitCode: 1 });
      }
      return '';
    });
    const mainCheck = checker({ passed: true });

    const [only] = await publishReports({
      reports: [report(1)],
      tools: { ...tools(), git },
      secrets: [],
      merge: true,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      mainCheck,
    });

    expect(only?.mainCheck).toBeUndefined();
    expect(mainCheck).not.toHaveBeenCalled();
  });
});
