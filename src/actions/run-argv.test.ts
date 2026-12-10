import { runRecord } from '#/test-support';
import { runArgv } from './run-argv.ts';

describe('runArgv', () => {
  it('runs a brief again with the same repo, model, sandbox and iterations', () => {
    expect(runArgv({ record: runRecord({ sandbox: 'sandwright' }) })).toEqual([
      'run',
      '/home/me/app/.sandwright/briefs/fix-login.md',
      '--repo',
      '/home/me/app',
      '--agent',
      'claude-code',
      '--model',
      'claude-opus-5-5',
      '--sandbox',
      'sandwright',
      '--iterations',
      '10',
    ]);
  });

  it('runs a record from before agents were chosen with Claude Code', () => {
    expect(runArgv({ record: runRecord({ agent: null }) })).toContain('claude-code');
  });

  it('runs a Codex run again with Codex', () => {
    const argv = runArgv({ record: runRecord({ agent: 'codex', model: 'gpt-5.1-codex-max' }) });

    expect(argv.slice(argv.indexOf('--agent'), argv.indexOf('--agent') + 4)).toEqual([
      '--agent',
      'codex',
      '--model',
      'gpt-5.1-codex-max',
    ]);
  });

  it('runs an issue again by its number', () => {
    const record = runRecord({ brief: '', issue: { number: 42, title: 'Sort' } });

    expect(runArgv({ record }).slice(0, 3)).toEqual(['run', '--issues', '42']);
  });

  it('keeps working on a branch, with the iterations given', () => {
    expect(
      runArgv({ record: runRecord(), branch: 'sandwright/a-1', iterations: 5 }).slice(-4),
    ).toEqual(['--iterations', '5', '--branch', 'sandwright/a-1']);
  });
});
