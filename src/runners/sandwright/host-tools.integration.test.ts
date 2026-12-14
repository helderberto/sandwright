import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { hostTools } from './host-tools.ts';

const execable = async ({ path, text }: { path: string; text: string }) => {
  await mkdir(join(path, '..'), { recursive: true });
  await writeFile(path, text);
  await chmod(path, 0o755);
};

describe('hostTools: the agent binary', () => {
  it('links a default install, a symlink into a versions folder, and mounts that folder', async ({
    tempDir,
  }) => {
    vi.stubEnv('HOME', join(tempDir, 'home'));
    const versions = join(tempDir, 'home', '.local', 'share', 'claude', 'versions');
    const bin = join(tempDir, 'home', '.local', 'bin');
    await execable({ path: join(versions, '1.0.0'), text: '#!/bin/sh\n' });
    await mkdir(bin, { recursive: true });
    await symlink(join(versions, '1.0.0'), join(bin, 'claude'));

    const tools = hostTools({ path: bin, agentBins: ['claude'] });

    expect(tools.links).toEqual([{ name: 'claude', target: join(versions, '1.0.0') }]);
    expect(tools.readOnly).toContain(versions);
  });

  it('never mounts the home for an agent that sits directly in it', async ({ tempDir }) => {
    const home = join(tempDir, 'home');
    vi.stubEnv('HOME', home);
    await execable({ path: join(home, 'claude'), text: '#!/bin/sh\n' });

    const tools = hostTools({ path: home, agentBins: ['claude'] });

    expect(tools.readOnly).toEqual([]);
    expect(tools.links).toEqual([]);
  });

  it('mounts the node_modules folder that holds a package with sibling dependencies', async ({
    tempDir,
  }) => {
    vi.stubEnv('HOME', join(tempDir, 'home'));
    const modules = join(tempDir, 'home', 'lib', 'node_modules');
    const pkg = join(modules, '@scope', 'agent');
    await execable({ path: join(pkg, 'dist', 'cli.js'), text: '#!/bin/sh\n' });
    await writeFile(join(pkg, 'package.json'), '{}');
    const bin = join(tempDir, 'home', 'lib', 'bin');
    await mkdir(bin, { recursive: true });
    await symlink(join(pkg, 'dist', 'cli.js'), join(bin, 'agent'));

    const tools = hostTools({ path: bin, agentBins: ['agent'] });

    expect(tools.readOnly).toContain(modules);
  });

  it('links the node an env shebang names when node lives under the home', async ({ tempDir }) => {
    vi.stubEnv('HOME', join(tempDir, 'home'));
    const nodeBin = join(tempDir, 'home', '.nvm', 'v1', 'bin');
    await execable({ path: join(nodeBin, 'node'), text: '' });
    const bin = join(tempDir, 'home', 'agent-bin');
    await execable({ path: join(bin, 'agent'), text: '#!/usr/bin/env node\n' });

    const tools = hostTools({ path: `${bin}:${nodeBin}`, agentBins: ['agent'] });

    expect(tools.links).toContainEqual({ name: 'node', target: join(nodeBin, 'node') });
  });

  it('finds nothing to link when the agent is not on the PATH', async ({ tempDir }) => {
    vi.stubEnv('HOME', join(tempDir, 'home'));

    expect(hostTools({ path: tempDir, agentBins: ['claude'] }).links).toEqual([]);
  });

  it('links every agent the run may escalate to, and the shared node once', async ({ tempDir }) => {
    vi.stubEnv('HOME', join(tempDir, 'home'));
    const nodeBin = join(tempDir, 'home', '.nvm', 'v1', 'bin');
    await execable({ path: join(nodeBin, 'node'), text: '' });
    const bin = join(tempDir, 'home', 'agent-bin');
    await execable({ path: join(bin, 'one'), text: '#!/usr/bin/env node\n' });
    await execable({ path: join(bin, 'two'), text: '#!/usr/bin/env node\n' });

    const tools = hostTools({ path: `${bin}:${nodeBin}`, agentBins: ['one', 'two'] });

    expect(tools.links.map(({ name }) => name).sort()).toEqual(['node', 'one', 'two']);
  });
});
