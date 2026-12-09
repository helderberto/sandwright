import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

const legacy = Object.fromEntries(
  Object.entries(runRecord()).filter(
    ([key]) => !['version', 'agent', 'sessionId', 'worktree', 'updatedAt'].includes(key),
  ),
);

describe('parseRunRecord, the run file fields', () => {
  it('keeps the version, agent, session, worktree and update time', () => {
    const record = runRecord({ sessionId: 'abc-123' });
    expect(parseRunRecord(JSON.parse(JSON.stringify(record)))).toEqual(record);
  });

  it('fills what a record written before them lacks', () => {
    expect(parseRunRecord(legacy)).toMatchObject({
      version: 1,
      agent: 'claude-code',
      sessionId: null,
      worktree: '/home/me/app/.sandcastle/worktrees/sandwright-fix-login-20261205-0930',
      updatedAt: '2026-12-05T10:00:00.000Z',
    });
  });

  it('refuses a version it does not know', () => {
    expect(parseRunRecord({ ...runRecord(), version: 2 })).toBeNull();
  });

  it('drops a session id that is not text', () => {
    expect(parseRunRecord({ ...runRecord(), sessionId: 7 })?.sessionId).toBeNull();
  });
});
