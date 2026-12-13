import { parseRunArgs } from './parse-run-args.ts';

describe('parseRunArgs, --agent', () => {
  it('reads the agent to use', () => {
    expect(parseRunArgs({ argv: ['--agent', 'codex'], cwd: '/w' }).overrides).toEqual({
      agent: 'codex',
    });
  });

  it('reads opencode as an agent', () => {
    expect(parseRunArgs({ argv: ['--agent', 'opencode'], cwd: '/w' }).overrides).toEqual({
      agent: 'opencode',
    });
  });

  it('rejects an agent it does not support, listing the ones it does', () => {
    expect(() => parseRunArgs({ argv: ['--agent', 'gemini'], cwd: '/w' })).toThrow(
      '--agent must be one of claude-code, codex, opencode',
    );
  });
});

describe('parseRunArgs, --review-agent', () => {
  it('reads the agent that reviews', () => {
    expect(parseRunArgs({ argv: ['--review-agent', 'codex'], cwd: '/w' }).overrides).toEqual({
      reviewAgent: 'codex',
    });
  });

  it('rejects an agent it does not support', () => {
    expect(() => parseRunArgs({ argv: ['--review-agent', 'gemini'], cwd: '/w' })).toThrow(
      '--review-agent must be one of claude-code, codex, opencode',
    );
  });
});
