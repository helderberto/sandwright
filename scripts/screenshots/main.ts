import { readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DIST_DIR, startDashboard } from '#/dashboard';
import { OUT_DIR } from './constants.ts';
import { fixtureOptions } from './fixture-options.ts';
import { shotPlan } from './shot-plan.ts';
import { takeShots } from './take-shots.ts';
import { writeFixture } from './write-fixture.ts';

const packageVersion = async () =>
  (
    JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')) as {
      version: string;
    }
  ).version;

// A fixed name, as the drawer shows the log's path: a random one would change the image.
const stateDir = join(tmpdir(), 'sandwright-screenshots');
await rm(stateDir, { recursive: true, force: true });
try {
  await writeFixture(stateDir);
  const dashboard = await startDashboard(
    fixtureOptions({ stateDir, distDir: DIST_DIR, version: await packageVersion() }),
  );
  try {
    await takeShots({
      origin: `http://localhost:${dashboard.port}`,
      outDir: OUT_DIR,
      plan: shotPlan(),
    });
  } finally {
    await dashboard.close();
  }
} finally {
  await rm(stateDir, { recursive: true, force: true });
}
