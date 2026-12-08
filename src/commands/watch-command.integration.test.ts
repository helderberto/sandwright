import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MACHINE_PATHS } from './constants.ts';
import { watchCommand } from './watch-command.ts';

vi.mock('./constants.ts', async (importOriginal) => {
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join: joinPath } = await import('node:path');
  const actual = await importOriginal<typeof import('./constants.ts')>();
  const home = mkdtempSync(joinPath(tmpdir(), 'watch-command-'));
  const state = joinPath(home, '.local', 'state', 'sandwright');
  return {
    ...actual,
    MACHINE_PATHS: {
      ...actual.MACHINE_PATHS,
      home,
      configFile: joinPath(home, '.config', 'sandwright', 'config.json'),
      controlDir: joinPath(state, 'control'),
      batchesDir: joinPath(state, 'batches'),
    },
  };
});

const repo = join(MACHINE_PATHS.home, 'app');
mkdirSync(repo, { recursive: true });

const readProjects = () =>
  (JSON.parse(readFileSync(MACHINE_PATHS.configFile, 'utf8')) as { projects: unknown }).projects;

const logged = (spy: { mock: { calls: unknown[][] } }) => spy.mock.calls.flat().join('\n');

describe('watchCommand', () => {
  it('adds a repo to projects, lists it, then removes it', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    expect(await watchCommand(['add', repo])).toBe(0);
    expect(readProjects()).toEqual([{ repo }]);

    expect(await watchCommand(['--list'])).toBe(0);
    expect(logged(log)).toContain(`not watching  ${repo}`);

    expect(await watchCommand(['rm', repo])).toBe(0);
    expect(readProjects()).toEqual([]);
  });

  it('leaves the list alone when the repo is already watched', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    await watchCommand(['add', repo]);

    expect(await watchCommand(['add', repo])).toBe(0);
    expect(readProjects()).toEqual([{ repo }]);
    await watchCommand(['rm', repo]);
  });

  it('refuses to add a path that does not exist', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await watchCommand(['add', join(MACHINE_PATHS.home, 'gone')])).toBe(1);
    expect(logged(error)).toContain('not found');
  });

  it('refuses to remove a repo that is not listed', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(await watchCommand(['rm', join(MACHINE_PATHS.home, 'other')])).toBe(1);
    expect(logged(error)).toContain("isn't in projects");
  });
});
