import { runRecord } from '#/test-support';
import { formatStatus } from './format-status.ts';

const now = new Date('2026-12-05T12:00:00.000Z');

const done = runRecord({
  id: 'sandwright-fix-login-20261205-0930',
  batchId: '20261205-0930',
  status: 'done',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: '2026-12-05T09:30:00.000Z',
  finishedAt: '2026-12-05T10:05:00.000Z',
  commits: 3,
});

const failed = runRecord({
  id: 'sandwright-42-sort-20261205-1130',
  batchId: '20261205-1130',
  name: '42-sort',
  branch: 'sandwright/42-sort-20261205-1130',
  issue: { number: 42, title: 'Sort' },
  status: 'failed',
  queuedAt: '2026-12-05T11:30:00.000Z',
  startedAt: '2026-12-05T11:30:00.000Z',
  finishedAt: '2026-12-05T11:31:30.000Z',
  commits: null,
});

const running = runRecord({
  id: 'sandwright-docs-20261205-1130',
  batchId: '20261205-1130',
  name: 'docs',
  repo: '/home/me/site',
  branch: 'sandwright/docs-20261205-1130',
  status: 'running',
  queuedAt: '2026-12-05T11:20:00.000Z',
  startedAt: '2026-12-05T10:00:00.000Z',
  finishedAt: null,
  commits: null,
});

const plain = { now, width: Infinity, color: false };

describe('formatStatus', () => {
  it('groups runs by batch, newest batch first, newest run first, with every column', () => {
    expect(formatStatus({ ...plain, records: [done, running, failed] })).toEqual([
      '  STATUS   TASK       REPO  BRANCH                              TIME   COMMITS',
      'Batch 20261205-1130',
      '! failed   #42        app   sandwright/42-sort-20261205-1130    1m     -',
      '  running  docs       site  sandwright/docs-20261205-1130       2h00m  -',
      '',
      'Batch 20261205-0930',
      '  done     fix-login  app   sandwright/fix-login-20261205-0930  35m    3',
    ]);
  });

  it('shows the phase of a running run', () => {
    const [, , line] = formatStatus({ ...plain, records: [{ ...running, phase: 'working' }] });

    expect(line).toMatch(/^ {2}running \(working\) {2}docs/);
  });

  it('shows no time for a run still queued', () => {
    const queued = runRecord({ status: 'queued', startedAt: null, finishedAt: null });
    const [, , line] = formatStatus({ ...plain, records: [queued] });

    expect(line).toMatch(/ {2}-\s+2$/);
  });

  it('drops branch, then repo, then commits to fit a narrow terminal, never wrapping', () => {
    const records = [done, running, failed];

    expect(formatStatus({ ...plain, records, width: 50 })[0]).toBe(
      '  STATUS   TASK       REPO  TIME   COMMITS',
    );
    expect(formatStatus({ ...plain, records, width: 30 })[0]).toBe('  STATUS   TASK       TIME');
    expect(formatStatus({ ...plain, records, width: 12 }).every((line) => line.length <= 12)).toBe(
      true,
    );
  });

  it('colours needs-attention runs, and marks them with a symbol either way', () => {
    const [, , coloured] = formatStatus({ ...plain, records: [failed], color: true });
    const [, , bare] = formatStatus({ ...plain, records: [failed] });

    expect(coloured).toBe(`\u001B[31m${bare}\u001B[39m`);
    expect(bare?.startsWith('! failed')).toBe(true);
  });

  it.each(['incomplete', 'interrupted', 'stopped'] as const)('marks a %s run', (status) => {
    const [, , line] = formatStatus({ ...plain, records: [runRecord({ status })] });

    expect(line?.startsWith(`! ${status}`)).toBe(true);
  });

  it('leaves a resolved run, or one a later run replaced, unmarked', () => {
    const resolved = runRecord({
      id: 'r',
      status: 'failed',
      resolvedAt: '2026-12-05T11:00:00.000Z',
    });
    const replaced = runRecord({ id: 'a', status: 'failed', queuedAt: '2026-12-05T09:00:00.000Z' });
    const later = runRecord({ id: 'b', status: 'done', queuedAt: '2026-12-05T10:00:00.000Z' });

    const lines = formatStatus({ ...plain, records: [resolved, replaced, later] });

    expect(lines.filter((line) => line.startsWith('!'))).toEqual([]);
  });

  it('writes no escape codes without colour', () => {
    const lines = formatStatus({ ...plain, records: [done, running, failed] });

    expect(lines.join('\n')).not.toContain('\u001B');
  });

  it('says when there are no runs', () => {
    expect(formatStatus({ ...plain, records: [] })).toEqual([
      'No runs in the last seven days. Start one with sandwright run.',
    ]);
  });
});
