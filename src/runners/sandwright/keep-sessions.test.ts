import type { Agent } from '#/agents';
import { keepSessions } from './keep-sessions.ts';

const job = { repo: '/home/me/app', branch: 'sandwright/fix-login' };

const agentKeeping = (keep: Agent['keepSession']) => ({ keepSession: keep }) as Agent;

describe('keepSessions', () => {
  it('keeps each iteration that has a session', async () => {
    const keep = vi.fn<Agent['keepSession']>(async () => {});

    await keepSessions({
      result: { iterations: [{ sessionId: 'aaaaaaaa-1' }, {}, { sessionId: 'bbbbbbbb-2' }] },
      agent: agentKeeping(keep),
      job,
      from: '/private',
      log: async () => {},
    });

    expect(keep.mock.calls.map(([input]) => input.sessionId)).toEqual(['aaaaaaaa-1', 'bbbbbbbb-2']);
    expect(keep.mock.calls[0]?.[0]).toMatchObject({
      worktree: '/home/me/app/.sandcastle/worktrees/sandwright-fix-login',
      from: '/private',
    });
  });

  it('logs a failure instead of throwing it', async () => {
    const log = vi.fn(async () => {});

    await keepSessions({
      result: { iterations: [{ sessionId: 'aaaaaaaa-1' }] },
      agent: agentKeeping(async () => {
        throw new Error('disk full');
      }),
      job,
      from: '/private',
      log,
    });

    expect(log).toHaveBeenCalledWith(
      expect.stringContaining('could not keep session aaaaaaaa-1: disk full'),
    );
  });

  it.each(['../../../.ssh/authorized_keys', 'a/b', 'short', `${'a'.repeat(65)}`, 'abc def ghi'])(
    'refuses the session id %s the agent made up',
    async (sessionId) => {
      const keep = vi.fn<Agent['keepSession']>(async () => {});
      const log = vi.fn(async () => {});

      await keepSessions({
        result: { iterations: [{ sessionId }] },
        agent: agentKeeping(keep),
        job,
        from: '/private',
        log,
      });

      expect(keep).not.toHaveBeenCalled();
      expect(log).toHaveBeenCalledWith(expect.stringContaining('not a session id'));
    },
  );
});
