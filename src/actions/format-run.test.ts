import { shortRunId } from '#/shared';
import { runRecord } from '#/test-support';
import { formatRun, overlapRows } from './format-run.ts';

const record = runRecord({ status: 'done', commits: 2, error: null });

describe('overlapRows', () => {
  it('names each overlap, one row a line', () => {
    expect(overlapRows(['src/b.ts also changed by #13'])).toEqual([
      'Overlap  src/b.ts also changed by #13',
    ]);
  });
});

describe('formatRun', () => {
  it('shows the chains its stuck run stops', () => {
    const lines = formatRun(record, ['#12 waits on #9, stuck: conflicts with main']);

    expect(lines).toContain('Stops    #12 waits on #9, stuck: conflicts with main');
  });

  it("names the run's id, status, task, branch and commits", () => {
    expect(formatRun(record)).toEqual([
      `ID       ${shortRunId(record.id)}  ${record.id}`,
      'Status   done',
      'Task     fix-login',
      `Branch   ${record.branch}`,
      'Commits  2',
    ]);
  });

  it('lists each refused host with the line to add to network.allow', () => {
    const lines = formatRun({
      ...record,
      blockedHosts: ['registry.example.com', 'cdn.example.org'],
    });

    expect(lines).toContain(
      'Allow registry.example.com? Add "registry.example.com" to network.allow',
    );
    expect(lines).toContain('Allow cdn.example.org? Add "cdn.example.org" to network.allow');
    expect(formatRun(record).join('\n')).not.toContain('network.allow');
  });

  it('adds its pull request and its error when it has them', () => {
    const lines = formatRun({
      ...record,
      prUrl: 'https://github.com/me/app/pull/9',
      error: 'Not published: it proposes a change to a guarded path',
    });

    expect(lines).toContain('PR       https://github.com/me/app/pull/9');
    expect(lines).toContain('Error    Not published: it proposes a change to a guarded path');
  });

  it("adds the run's estimated cost, summed over its passes", () => {
    const pass = {
      number: 1,
      reason: 'first',
      prompt: 'Fix it.',
      startedAt: '2026-12-05T09:30:02.000Z',
      endedAt: null,
      ended: null,
      contextSize: null,
    } as const;
    const lines = formatRun({
      ...record,
      passes: [
        { ...pass, costUsd: 0.5 },
        { ...pass, number: 2, costUsd: 0.25 },
      ],
    });

    expect(lines).toContain('Cost     $0.75, estimated, at list price');
  });

  it("names a blocked run's error as what it needs", () => {
    const lines = formatRun({ ...record, status: 'blocked', error: 'Needs a token.' });

    expect(lines).toContain('Blocked  Needs a token.');
  });

  it('ends with the proposal for a person to apply, as written', () => {
    const lines = formatRun({ ...record, proposal: 'In `ci.yml`, set:\n  timeout-minutes: 30' });

    expect(lines.slice(-4)).toEqual([
      '',
      'Proposal, for you to apply to the branch:',
      'In `ci.yml`, set:',
      '  timeout-minutes: 30',
    ]);
  });

  it("shows the latest handoff note as the agent's, masked", () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const lines = formatRun({
      ...record,
      handoff: { note: `## Next\n\nRotate ${token}`, failedCheck: null },
    });

    expect(lines.slice(-5)).toEqual([
      '',
      'Handoff note, written by the agent, not checked:',
      '## Next',
      '',
      'Rotate ***',
    ]);
  });

  it('shows the note before the proposal', () => {
    const lines = formatRun({
      ...record,
      handoff: { note: 'Next.', failedCheck: null },
      proposal: 'Set it.',
    });

    expect(lines.indexOf('Next.')).toBeLessThan(lines.indexOf('Set it.'));
  });

  it('lists the files the run changed, with their counts, the total and the diff link', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const lines = formatRun({
      ...record,
      prUrl: 'https://github.com/me/app/pull/9',
      diff: {
        files: [
          { path: 'src/login.ts', added: 12, removed: 3 },
          { path: `docs/${token}.md`, added: 1, removed: 0 },
        ],
        added: 13,
        removed: 3,
        compareUrl: null,
      },
    });

    expect(lines).toContain('Diff     https://github.com/me/app/pull/9/files');
    expect(lines.slice(-4)).toEqual([
      '',
      'Files changed, 2: +13 -3',
      '  +12 -3  src/login.ts',
      '  +1 -0  docs/***.md',
    ]);
  });

  it('shows no files section for a run without a diff', () => {
    expect(formatRun({ ...record, diff: null })).toHaveLength(5);
  });

  it('shows no note section for a run without one', () => {
    expect(formatRun({ ...record, handoff: { note: '', failedCheck: null } })).toHaveLength(5);
  });
});
