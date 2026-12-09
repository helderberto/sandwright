import { EventEmitter } from 'node:events';
import { keepingAwake, startKeepAwake } from './keep-awake.ts';
import type { InhibitorProcess, SpawnInhibitor } from './types.ts';

const COMMAND = { bin: 'caffeinate', args: ['-i', '-w', '42'] };

const fakeChild = () => Object.assign(new EventEmitter(), { kill: vi.fn(() => true) });

const fakeSpawn = (child: InhibitorProcess) => vi.fn<SpawnInhibitor>(() => child);

describe('startKeepAwake', () => {
  it('starts the inhibitor, and kills it on stop', () => {
    const child = fakeChild();
    const spawn = fakeSpawn(child);
    const warn = vi.fn();

    const awake = startKeepAwake({ command: COMMAND, spawn, started: vi.fn(), warn });
    awake.stop();

    expect(spawn).toHaveBeenCalledWith(COMMAND);
    expect(child.kill).toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('says so once the inhibitor has started', () => {
    const child = fakeChild();
    const started = vi.fn();
    startKeepAwake({ command: COMMAND, spawn: fakeSpawn(child), started, warn: vi.fn() });

    expect(started).not.toHaveBeenCalled();
    child.emit('spawn');
    expect(started).toHaveBeenCalledTimes(1);
  });

  it('warns once when the binary is missing', () => {
    const child = fakeChild();
    const warn = vi.fn();
    startKeepAwake({ command: COMMAND, spawn: fakeSpawn(child), started: vi.fn(), warn });

    child.emit('error', Object.assign(new Error('spawn caffeinate ENOENT'), { code: 'ENOENT' }));
    child.emit('exit', -2);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledWith("Couldn't keep the machine awake: caffeinate not found");
  });

  it('warns when the inhibitor quits on its own', () => {
    const child = fakeChild();
    const warn = vi.fn();
    startKeepAwake({ command: COMMAND, spawn: fakeSpawn(child), started: vi.fn(), warn });

    child.emit('exit', 1);

    expect(warn).toHaveBeenCalledWith(
      "Couldn't keep the machine awake: caffeinate exited with code 1",
    );
  });

  it('stays quiet when a signal ends it, such as Ctrl-C, or after stop', () => {
    const child = fakeChild();
    const warn = vi.fn();
    const awake = startKeepAwake({
      command: COMMAND,
      spawn: fakeSpawn(child),
      started: vi.fn(),
      warn,
    });

    child.emit('exit', null);
    awake.stop();
    child.emit('exit', 0);
    child.emit('error', new Error('late'));

    expect(warn).not.toHaveBeenCalled();
  });

  it('warns when spawn throws', () => {
    const warn = vi.fn();
    startKeepAwake({
      command: COMMAND,
      spawn: () => {
        throw new Error('EAGAIN');
      },
      started: vi.fn(),
      warn,
    });

    expect(warn).toHaveBeenCalledWith("Couldn't keep the machine awake: EAGAIN");
  });
});

describe('keepingAwake', () => {
  const options = (spawn: SpawnInhibitor) => ({
    enabled: true,
    platform: 'darwin' as const,
    headless: false,
    pid: 42,
    spawn,
    log: vi.fn(),
    warn: vi.fn(),
  });

  it('keeps the machine awake while the task runs, then lets it sleep', async () => {
    const child = fakeChild();
    const input = options(fakeSpawn(child));

    const result = await keepingAwake(input, async () => {
      child.emit('spawn');
      expect(child.kill).not.toHaveBeenCalled();
      return 'done';
    });

    expect(result).toBe('done');
    expect(input.log).toHaveBeenCalledWith(
      'Keeping the machine awake until the batch ends (caffeinate)',
    );
    expect(child.kill).toHaveBeenCalled();
  });

  it('holds nothing on a headless host, which has no sleep to prevent', async () => {
    const spawn = fakeSpawn(fakeChild());

    const result = await keepingAwake({ ...options(spawn), headless: true }, async () => 'done');

    expect(result).toBe('done');
    expect(spawn).not.toHaveBeenCalled();
  });

  it('lets it sleep when the task fails too', async () => {
    const child = fakeChild();

    await expect(
      keepingAwake(options(fakeSpawn(child)), async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    expect(child.kill).toHaveBeenCalled();
  });

  it('stops it if the process exits mid-task, and forgets that hook afterwards', async () => {
    const child = fakeChild();
    const before = process.listenerCount('exit');

    await keepingAwake(options(fakeSpawn(child)), async () => {
      expect(process.listenerCount('exit')).toBe(before + 1);
    });

    expect(process.listenerCount('exit')).toBe(before);
  });

  it('starts nothing when turned off, or on a platform with no inhibitor', async () => {
    const spawn = fakeSpawn(fakeChild());

    await keepingAwake({ ...options(spawn), enabled: false }, async () => {});
    await keepingAwake({ ...options(spawn), platform: 'win32' }, async () => {});

    expect(spawn).not.toHaveBeenCalled();
  });
});
