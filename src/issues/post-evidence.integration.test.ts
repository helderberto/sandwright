import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Exec } from '#/exec';
import { it } from '#/test-support';
import { postEvidence } from './post-evidence.ts';

const PR = 'https://github.com/me/app/pull/9';

const answer = (args: readonly string[]) => {
  const key = args.join(' ');
  if (key.startsWith('repo view')) {
    return 'https://github.com/me/app\n';
  }
  if (key.startsWith('pr view')) {
    return 'abc123\n';
  }
  return '';
};

describe('postEvidence', () => {
  it('uploads each image to the evidence branch and comments them on the pull request', async ({
    tempDir,
  }) => {
    const path = join(tempDir, 'home.png');
    await writeFile(path, 'png-bytes');
    const gh = vi.fn<Exec>(async (args) => answer(args));

    const links = await postEvidence({
      gh,
      run: { pr: PR, runId: 'r1', images: [{ name: 'light-360-home.png', path }] },
    });

    const calls = gh.mock.calls.map(([args]) => args);
    const put = calls.find((args) => args.includes('PUT'));
    expect(put).toContain('repos/{owner}/{repo}/contents/9/r1/light-360-home.png');
    expect(put).toContain('branch=sandwright-evidence');
    expect(links).toEqual([
      {
        name: 'light-360-home.png',
        url: 'https://github.com/me/app/blob/sandwright-evidence/9/r1/light-360-home.png?raw=true',
      },
    ]);
    const comment = calls.find((args) => args[0] === 'pr' && args[1] === 'comment');
    expect(comment?.at(-1)).toContain(
      '![light-360-home.png](https://github.com/me/app/blob/sandwright-evidence/9/r1/light-360-home.png?raw=true)',
    );
  });

  it('makes the evidence branch from the pull request head when it does not exist', async ({
    tempDir,
  }) => {
    const path = join(tempDir, 'home.png');
    await writeFile(path, 'x');
    const gh = vi.fn<Exec>(async (args) => {
      if (args.join(' ').includes('git/ref/heads')) {
        throw new Error('Not Found');
      }
      return answer(args);
    });

    await postEvidence({ gh, run: { pr: PR, runId: 'r1', images: [{ name: 'a.png', path }] } });

    const made = gh.mock.calls.map(([args]) => args).find((args) => args.includes('POST'));
    expect(made).toContain('repos/{owner}/{repo}/git/refs');
    expect(made).toContain('sha=abc123');
  });

  it('posts nothing when there are no images', async () => {
    const gh = vi.fn<Exec>(async () => '');

    expect(await postEvidence({ gh, run: { pr: PR, runId: 'r1', images: [] } })).toEqual([]);
    expect(gh).not.toHaveBeenCalled();
  });

  it('leaves out an image GitHub refuses, and comments the rest', async ({ tempDir }) => {
    const good = join(tempDir, 'good.png');
    const bad = join(tempDir, 'bad.png');
    await writeFile(good, 'g');
    await writeFile(bad, 'b');
    const gh = vi.fn<Exec>(async (args) => {
      if (args.some((arg) => arg.endsWith('/bad.png'))) {
        throw new Error('too big');
      }
      return answer(args);
    });

    const links = await postEvidence({
      gh,
      run: {
        pr: PR,
        runId: 'r1',
        images: [
          { name: 'bad.png', path: bad },
          { name: 'good.png', path: good },
        ],
      },
    });

    expect(links.map(({ name }) => name)).toEqual(['good.png']);
  });
});
