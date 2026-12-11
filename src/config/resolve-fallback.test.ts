import { resolveFallback } from './resolve-fallback.ts';

describe('resolveFallback', () => {
  it('is off without agents', () => {
    expect(resolveFallback({ agent: 'claude-code', chosen: {} })).toBeUndefined();
  });

  it('is off when agents names no other agent', () => {
    expect(
      resolveFallback({ agent: 'claude-code', chosen: { agents: ['claude-code'] } }),
    ).toBeUndefined();
  });

  it('starts with the run agent, waits 30 minutes, and keeps blocked runs by default', () => {
    expect(
      resolveFallback({ agent: 'claude-code', chosen: { agents: ['claude-code', 'codex'] } }),
    ).toEqual({ agents: ['claude-code', 'codex'], afterMs: 30 * 60_000, onBlocked: false });
  });

  it('puts an agent chosen over the chain first, keeping the rest in order', () => {
    expect(
      resolveFallback({
        agent: 'codex',
        chosen: {
          agents: ['claude-code', 'codex'],
          fallbackAfterMs: 60_000,
          fallbackOnBlocked: true,
        },
      }),
    ).toEqual({ agents: ['codex', 'claude-code'], afterMs: 60_000, onBlocked: true });
  });
});
