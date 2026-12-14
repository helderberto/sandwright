import { it } from '#/test-support';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runConfig } from './run-config.ts';

const setup = async (dir: string) => {
  const machinePath = join(dir, 'machine.json');
  const repo = join(dir, 'repo');
  await mkdir(join(repo, '.sandwright'), { recursive: true });
  const lines: string[] = [];
  const run = (argv: string[]) => runConfig({ argv, machinePath, repo, out: (l) => lines.push(l) });
  return { machinePath, repo, lines, run };
};

describe('sandwright config', () => {
  it('lists every setting with its value and where it comes from', async ({ tempDir: dir }) => {
    const { machinePath, repo, lines, run } = await setup(dir);
    await writeFile(machinePath, JSON.stringify({ branchPrefix: 'ai/' }));
    await writeFile(
      join(repo, '.sandwright', 'config.json'),
      JSON.stringify({ merge: { method: 'rebase' } }),
    );

    await run(['list']);

    expect(lines).toEqual([
      'branchPrefix            "ai/"                 machine file',
      'pullRequest.labels      []                    default',
      'pullRequest.draft       false                 default',
      'pullRequest.title       "{title} (#{issue})"  default',
      'merge.method            "rebase"              project file',
      'merge.deleteBranch      true                  default',
      'labels.extra            []                    default',
      'network.allow           []                    default',
      'network.mode            "enforce"             default',
      'sandbox.mach.register   []                    default',
      'sandbox.mach.lookup     []                    default',
      'sandbox.iokit           []                    default',
      'preflight.ignoreChecks  []                    default',
      'agent.maxTurns          null                  default',
      'agent.maxBudgetUsd      null                  default',
      'lessons.enabled         false                 default',
      'lessons.file            "AGENTS.md"           default',
      'routes                  []                    default',
      'escalate                []                    default',
      'stacks                  []                    default',
    ]);
  });

  it('gets one setting as JSON, from where it is set', async ({ tempDir: dir }) => {
    const { machinePath, lines, run } = await setup(dir);
    await writeFile(machinePath, JSON.stringify({ pullRequest: { labels: ['bot'] } }));

    await run(['get', 'pullRequest.labels']);
    await run(['get', 'merge.method']);

    expect(lines).toEqual(['["bot"]', '"squash"']);
  });

  it('sets a setting in the machine file, then reads it back', async ({ tempDir: dir }) => {
    const { machinePath, lines, run } = await setup(dir);

    await run(['set', 'branchPrefix', 'bot/']);
    await run(['get', 'branchPrefix']);

    expect(JSON.parse(await readFile(machinePath, 'utf8'))).toEqual({ branchPrefix: 'bot/' });
    expect(lines).toEqual(['branchPrefix = "bot/" (machine file)', '"bot/"']);
  });

  it('sets a setting in the project file with --project', async ({ tempDir: dir }) => {
    const { repo, lines, run } = await setup(dir);

    await run(['set', 'merge.method', 'merge', '--project']);

    const file = join(repo, '.sandwright', 'config.json');
    expect(JSON.parse(await readFile(file, 'utf8'))).toEqual({ merge: { method: 'merge' } });
    expect(lines).toEqual(['merge.method = "merge" (project file)']);
  });

  it('refuses an unknown key and a bad value with the reason', async ({ tempDir: dir }) => {
    const { run } = await setup(dir);

    await expect(run(['set', 'nope', '1'])).rejects.toThrow('Unknown setting "nope"');
    await expect(run(['set', 'merge.method', 'fast'])).rejects.toThrow(
      'merge.method must be one of squash, merge, rebase',
    );
    await expect(run(['get', 'nope'])).rejects.toThrow('Unknown setting "nope"');
  });

  it('refuses a missing or unknown subcommand, with the usage', async ({ tempDir: dir }) => {
    const { run } = await setup(dir);

    await expect(run([])).rejects.toThrow('Usage: sandwright config');
    await expect(run(['wat'])).rejects.toThrow('Usage: sandwright config');
    await expect(run(['set', 'branchPrefix'])).rejects.toThrow('Usage: sandwright config');
  });
});
