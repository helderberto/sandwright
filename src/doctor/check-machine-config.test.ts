import { checkMachineConfig, checkSkills, loadMachine } from './check-machine-config.ts';

const PATH = '/home/me/.config/sandwright/config.json';
const HOME = '/home/me';

describe('loadMachine', () => {
  it('returns the config, and whether the file exists', async () => {
    await expect(
      loadMachine({
        path: PATH,
        exists: async () => true,
        loadMachineConfig: async () => ({ skillsDir: '~/skills', defaults: {} }),
      }),
    ).resolves.toEqual({
      found: true,
      config: { skillsDir: '~/skills', defaults: {} },
      error: null,
    });
  });

  it('returns the error a broken file gives', async () => {
    await expect(
      loadMachine({
        path: PATH,
        exists: async () => true,
        loadMachineConfig: () => Promise.reject(new Error('config.json: unknown key "x"')),
      }),
    ).resolves.toEqual({ found: true, config: null, error: 'config.json: unknown key "x"' });
  });
});

describe('checkMachineConfig', () => {
  it('passes a valid file', () => {
    expect(
      checkMachineConfig({
        load: { found: true, config: { defaults: {} }, error: null },
        path: PATH,
        home: HOME,
      }),
    ).toMatchObject({ status: 'ok', detail: '~/.config/sandwright/config.json is valid' });
  });

  it('shows the machine-wide agent cap when one is set', () => {
    expect(
      checkMachineConfig({
        load: { found: true, config: { maxAgents: 3, defaults: {} }, error: null },
        path: PATH,
        home: HOME,
      }),
    ).toMatchObject({
      status: 'ok',
      detail: '~/.config/sandwright/config.json is valid, at most 3 agents at once',
    });
  });

  it('passes without a file, since it is optional', () => {
    expect(
      checkMachineConfig({
        load: { found: false, config: { defaults: {} }, error: null },
        path: PATH,
        home: HOME,
      }),
    ).toMatchObject({ status: 'ok', detail: expect.stringContaining('optional') });
  });

  it('fails a file that does not parse', () => {
    expect(
      checkMachineConfig({
        load: { found: true, config: null, error: 'config.json: unknown key "x"' },
        path: PATH,
        home: HOME,
      }),
    ).toMatchObject({ status: 'fail', detail: 'config.json: unknown key "x"' });
  });
});

describe('checkSkills', () => {
  it('passes without a skills folder, since it is optional', async () => {
    await expect(
      checkSkills({
        config: { defaults: {} },
        path: PATH,
        home: HOME,
        isDirectory: async () => false,
      }),
    ).resolves.toMatchObject({ status: 'ok', detail: 'no skills folder set (optional)' });
  });

  it('passes a skills folder that exists, expanding ~', async () => {
    const isDirectory = vi.fn(async () => true);

    await expect(
      checkSkills({
        config: { skillsDir: '~/agent-skills', defaults: {} },
        path: PATH,
        home: HOME,
        isDirectory,
      }),
    ).resolves.toMatchObject({ status: 'ok', detail: '~/agent-skills' });
    expect(isDirectory).toHaveBeenCalledWith('/home/me/agent-skills');
  });

  it('fails a skills folder that is missing', async () => {
    await expect(
      checkSkills({
        config: { skillsDir: '~/agent-skills', defaults: {} },
        path: PATH,
        home: HOME,
        isDirectory: async () => false,
      }),
    ).resolves.toMatchObject({
      status: 'fail',
      detail: 'skillsDir ~/agent-skills is not a folder',
    });
  });
});
