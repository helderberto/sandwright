import { access, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shotPlan } from './shot-plan.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DOCS = ['README.md', 'docs/dashboard.md'];
const SCREENSHOT = /(?:src|srcset)="([^"]*assets\/screenshots\/[^"]+)"/g;

const references = async () =>
  (
    await Promise.all(
      DOCS.map(async (doc) =>
        [...(await readFile(join(ROOT, doc), 'utf8')).matchAll(SCREENSHOT)].map(([, path]) =>
          join(ROOT, dirname(doc), path ?? ''),
        ),
      ),
    )
  ).flat();

describe('docs screenshots', () => {
  it('resolves every screenshot the README and dashboard doc reference', async () => {
    const paths = await references();
    expect(paths).not.toHaveLength(0);
    await Promise.all(paths.map((path) => expect(access(path)).resolves.toBeUndefined()));
  });

  it('shows every shot the script takes', async () => {
    const shown = new Set((await references()).map((path) => path.split('/').at(-1)));
    expect(shotPlan().filter(({ file }) => !shown.has(file))).toEqual([]);
  });
});
