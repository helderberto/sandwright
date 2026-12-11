import { readdir, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RunRecord } from '#/shared';
import { it } from '#/test-support';
import {
  pruneRunRecords,
  readRunRecord,
  readRunRecords,
  removeRunRecord,
  runsSignature,
  writeRunRecord,
} from './run-store.ts';

const record = (overrides: Partial<RunRecord> = {}): RunRecord => ({
  version: 1,
  id: 'sandwright-fix-login-20261205-0930',
  sessionId: null,
  worktree: '/home/me/app/.sandcastle/worktrees/x',
  updatedAt: '2026-12-05T10:00:00.000Z',
  batchId: '20261205-0930',
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-20261205-0930',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: null,
  status: 'running',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: '2026-12-05T09:30:01.000Z',
  finishedAt: null,
  commits: null,
  error: null,
  prUrl: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
  pid: process.pid,
  issueUrl: null,
  base: null,
  batch: null,
  lineage: null,
  resume: null,
  origin: null,
  usage: null,
  resolvedAt: null,
  resolvedReason: null,
  resumesAt: null,
  currentPass: null,
  passes: [],
  phase: null,
  phaseSince: null,
  phaseDetail: null,
  timeline: [],
  lastActivityAt: null,
  activity: null,
  waitingFor: null,
  reviews: [],
  reviewAgent: null,
  reviewModel: null,
  proposal: null,
  needsYou: [],
  blockedHosts: [],
  mainCheck: null,
  failFirst: null,
  handoff: null,
  note: null,
  diff: null,
  revert: null,
  switches: [],
  ...overrides,
});

describe('run store', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-12-05T10:00:00.000Z'));
  });

  it('writes a record and reads it back, creating the folder', async ({ tempDir }) => {
    const dir = join(tempDir, 'runs');
    await writeRunRecord({ dir, record: record() });

    expect(await readRunRecords({ dir })).toEqual([record()]);
    expect(await readdir(dir)).toEqual(['sandwright-fix-login-20261205-0930.json']);
  });

  it('replaces a record when its status changes', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record() });
    await writeRunRecord({ dir: tempDir, record: record({ status: 'done', commits: 2 }) });

    expect(await readRunRecords({ dir: tempDir })).toEqual([
      record({ status: 'done', commits: 2 }),
    ]);
  });

  it('reads nothing from a folder that does not exist yet', async ({ tempDir }) => {
    expect(await readRunRecords({ dir: join(tempDir, 'missing') })).toEqual([]);
  });

  it('skips unreadable and invalid files, newest first', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record({ id: 'old', queuedAt: '2026-12-01' }) });
    await writeRunRecord({ dir: tempDir, record: record({ id: 'new', queuedAt: '2026-12-05' }) });
    await writeFile(join(tempDir, 'broken.json'), '{"id":');
    await writeFile(join(tempDir, 'other.json'), '{"id":"other"}');
    await writeFile(join(tempDir, 'notes.txt'), 'not a record');

    const records = await readRunRecords({ dir: tempDir });

    expect(records.map(({ id }) => id)).toEqual(['new', 'old']);
  });

  it('reports a record whose process is gone as interrupted', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record() });

    const [read] = await readRunRecords({ dir: tempDir, isAlive: () => false });

    expect(read?.status).toBe('interrupted');
  });

  it('reads one record by id, fresh, with its liveness', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record() });

    expect(await readRunRecord({ dir: tempDir, id: record().id })).toEqual(record());
    expect(
      (await readRunRecord({ dir: tempDir, id: record().id, isAlive: () => false }))?.status,
    ).toBe('interrupted');
  });

  it('reads no record for an unknown or unsafe id', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record() });

    expect(await readRunRecord({ dir: tempDir, id: 'missing' })).toBeNull();
    expect(await readRunRecord({ dir: tempDir, id: '../runs/x' })).toBeNull();
  });

  it('removes a record, and ignores one already gone', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record() });

    await removeRunRecord({ dir: tempDir, id: record().id });
    await removeRunRecord({ dir: tempDir, id: record().id });

    expect(await readdir(tempDir)).toEqual([]);
  });

  it('refuses to remove a record by an unsafe id', async ({ tempDir }) => {
    await expect(removeRunRecord({ dir: tempDir, id: '../x' })).rejects.toThrow('Invalid run id');
  });

  it('prunes records older than the limit', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record({ id: 'old' }) });
    await writeRunRecord({ dir: tempDir, record: record({ id: 'new' }) });
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    await utimes(join(tempDir, 'old.json'), eightDaysAgo, eightDaysAgo);

    expect(await pruneRunRecords({ dir: tempDir })).toEqual(['old.json']);
    expect(await readdir(tempDir)).toEqual(['new.json']);
  });

  it('changes its signature when a record changes', async ({ tempDir }) => {
    await writeRunRecord({ dir: tempDir, record: record() });
    const before = await runsSignature(tempDir);
    await writeRunRecord({ dir: tempDir, record: record({ status: 'done', commits: 12 }) });

    expect(await runsSignature(tempDir)).not.toBe(before);
    expect(await runsSignature(tempDir)).toBe(await runsSignature(tempDir));
  });
});
