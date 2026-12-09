import { parseRunArgs } from './parse-run-args.ts';

describe('parseRunArgs, --agent', () => {
  it('reads the agent to use', () => {
    expect(parseRunArgs({ argv: ['--agent', 'codex'], cwd: '/w' }).overrides).toEqual({
      agent: 'codex',
    });
  });

  it('rejects an agent it does not support, listing the ones it does', () => {
    expect(() => parseRunArgs({ argv: ['--agent', 'gemini'], cwd: '/w' })).toThrow(
      '--agent must be one of claude-code, codex',
    );
  });
});
