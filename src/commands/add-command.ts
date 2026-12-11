import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadMachineConfig } from '#/config';
import { createExec } from '#/exec';
import { formatQueue, type IssueQueue } from '#/queue';
import { addTarget } from './add-target.ts';
import { MACHINE_PATHS } from './constants.ts';
import { firstTask } from './first-task.ts';
import { initRepo } from './init-command.ts';
import { listedProjects } from './machine-projects.ts';
import { parseAddArgs } from './parse-add-args.ts';
import { nextIssues } from './runs-command.ts';

const isWatched = async (repo: string) =>
  listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile)).some(
    (project) => project.repo === repo,
  );

// sandwright add: clone when given a remote, set the repo up, then name its first task.
export const addCommand = async (argv: string[]) => {
  const args = parseAddArgs(argv);
  const target = addTarget({ target: args.target, cwd: process.cwd() });
  if (target.kind === 'clone' && !existsSync(target.repo)) {
    if (args.dryRun) {
      console.log(`Would clone ${target.url} into ${target.repo}, then set it up.`);
      return 0;
    }
    console.log(`Cloning ${target.url} into ${target.repo}`);
    await createExec({ bin: 'gh', cwd: process.cwd() })(['repo', 'clone', target.url, target.repo]);
  }
  if (!existsSync(join(target.repo, '.git'))) {
    console.error(`${target.repo} is not a git repo.`);
    return 1;
  }
  await initRepo({ repo: target.repo, args });
  if (args.dryRun) {
    return 0;
  }
  const queue: IssueQueue = JSON.parse(await nextIssues({ json: true, repo: target.repo }));
  console.log(['', ...formatQueue(queue)].join('\n'));
  console.log(
    firstTask({
      ready: queue.ready.length,
      watched: await isWatched(target.repo),
      repo: target.repo,
    }),
  );
  return 0;
};
