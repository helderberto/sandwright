import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RunRecord } from '#/shared';
import { it } from '#/test-support';
import { readRunRecords } from './run-store.ts';
import { createSaveRecord } from './save-record.ts';

const record = {
  version: 1,
  id: 'sandwright-fix-login-s1',
  sessionId: null,
  worktree: '/home/me/app/.sandcastle/worktrees/sandwright-fix-login-s1',
  updatedAt: '2026-12-05T10:00:00.000Z',
  batchId: 's1',
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-s1',
  brief: '',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: null,
  status: 'done',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: null,
  finishedAt: null,
  commits: 1,
  error: null,
  prUrl: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-s1.log',
  pid: 4242,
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
} as const satisfies RunRecord;

describe('createSaveRecord', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-12-05T10:00:00.000Z'));
  });

  it('writes the record', async ({ tempDir }) => {
    const warn = vi.fn();

    await createSaveRecord({ dir: tempDir, warn })(record);

    expect(await readRunRecords({ dir: tempDir })).toEqual([record]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns and carries on when it cannot write', async ({ tempDir }) => {
    const blocked = join(tempDir, 'a-file');
    await writeFile(blocked, '');
    const warn = vi.fn();

    await expect(createSaveRecord({ dir: blocked, warn })(record)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('could not record sandwright-fix-login-s1'),
    );
  });
});
