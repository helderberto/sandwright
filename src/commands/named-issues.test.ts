import { namedIssues } from './named-issues.ts';

const fakeGh = (blockers: Record<number, readonly { number: number; state: string }[]>) =>
  vi.fn(async (args: readonly string[]) =>
    JSON.stringify({
      number: Number(args[2]),
      title: 'Title',
      body: 'Body',
      url: 'https://github.com/me/app/issues/1',
      labels: [],
      blockedBy: { nodes: blockers[Number(args[2])] ?? [] },
      parent: null,
    }),
  );

describe('namedIssues', () => {
  it('skips a named issue with an open blocker, with a line saying why', async () => {
    const gh = fakeGh({ 126: [{ number: 73, state: 'OPEN' }] });

    await expect(
      namedIssues({ gh, cli: { issues: [126, 128], ignoreBlockers: false } }),
    ).resolves.toEqual({
      numbers: [128],
      skipped: ['skipped #126: blocked by #73 (open)'],
    });
  });

  it('runs a named issue whose blockers are closed, without the agent-ready label', async () => {
    const gh = fakeGh({ 126: [{ number: 73, state: 'CLOSED' }] });

    await expect(
      namedIssues({ gh, cli: { issues: [126], ignoreBlockers: false } }),
    ).resolves.toEqual({
      numbers: [126],
      skipped: [],
    });
  });

  it('runs a blocked issue with ignoreBlockers, without asking GitHub', async () => {
    const gh = fakeGh({ 126: [{ number: 73, state: 'OPEN' }] });

    await expect(
      namedIssues({ gh, cli: { issues: [126], ignoreBlockers: true } }),
    ).resolves.toEqual({
      numbers: [126],
      skipped: [],
    });
    expect(gh).not.toHaveBeenCalled();
  });

  it('leaves the ready-issue list and briefs to their own checks', async () => {
    const gh = fakeGh({});

    await expect(namedIssues({ gh, cli: { issues: [], ignoreBlockers: false } })).resolves.toEqual({
      numbers: [],
      skipped: [],
    });
    await expect(
      namedIssues({ gh, cli: { issues: null, ignoreBlockers: false } }),
    ).resolves.toEqual({
      numbers: null,
      skipped: [],
    });
    expect(gh).not.toHaveBeenCalled();
  });

  it('fails, naming each blocker, when every named issue is blocked', async () => {
    const gh = fakeGh({
      126: [{ number: 73, state: 'OPEN' }],
      128: [
        { number: 73, state: 'OPEN' },
        { number: 74, state: 'OPEN' },
      ],
    });

    await expect(
      namedIssues({ gh, cli: { issues: [126, 128], ignoreBlockers: false } }),
    ).rejects.toThrow(
      [
        'Every issue named is blocked, so nothing ran:',
        'skipped #126: blocked by #73 (open)',
        'skipped #128: blocked by #73 (open), #74 (open)',
        'Pass --ignore-blockers to run them anyway.',
      ].join('\n'),
    );
  });
});
