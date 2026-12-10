import { disableConfigHooks } from './disable-config-hooks.ts';
import { ExecError } from './exec-error.ts';

describe('disableConfigHooks', () => {
  it('turns off every hook the config defines, dotted names included', async () => {
    const git = vi.fn(async () => 'hook.a.command\0hook.b.c.command\0');

    expect(await disableConfigHooks(git)).toEqual([
      '-c',
      'hook.a.enabled=false',
      '-c',
      'hook.b.c.enabled=false',
    ]);
    expect(git).toHaveBeenCalledWith([
      'config',
      '--name-only',
      '-z',
      '--get-regexp',
      '^hook\\..*\\.command$',
    ]);
  });

  it('adds nothing when git finds no hook in config', async () => {
    const git = async () => {
      throw new ExecError({ message: 'x', stdout: '', exitCode: 1 });
    };

    expect(await disableConfigHooks(git)).toEqual([]);
  });

  it('passes on any other failure', async () => {
    const git = async () => {
      throw new ExecError({ message: 'x', stdout: '', exitCode: 128 });
    };

    await expect(disableConfigHooks(git)).rejects.toThrow('x');
  });
});
