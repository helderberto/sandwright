import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { loadMachineConfig, loadProjectConfig } from '#/config';
import type { ProjectSetup } from '#/dashboard';
import { createExec } from '#/exec';
import type { IssueQueue } from '#/queue';
import { addTarget } from './add-target.ts';
import { MACHINE_PATHS } from './constants.ts';
import { machineDoctor } from './doctor-command.ts';
import { listedProjects } from './machine-projects.ts';
import { nextIssues } from './runs-command.ts';
import { cloneBase, unlabelledIssues } from './setup-issues.ts';

const OUTPUT_BUFFER = 8 * 1024 * 1024;

// The CLI this dashboard runs from, so the page does what the same command would.
const runCli = async ({ args, cwd }: { args: readonly string[]; cwd: string }) => {
  const cli = [...process.execArgv, process.argv[1] ?? '', ...args];
  return promisify(execFile)(process.execPath, cli, { cwd, maxBuffer: OUTPUT_BUFFER }).then(
    ({ stdout, stderr }) => ({ ok: true, output: `${stdout}${stderr}` }),
    (error: { stdout?: string; stderr?: string }) => ({
      ok: false,
      output: `${error.stdout ?? ''}${error.stderr ?? ''}`,
    }),
  );
};

const watchedRepos = async () =>
  listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile)).map(({ repo }) => repo);

const status: ProjectSetup['status'] = async (repo) => {
  const gh = createExec({ bin: 'gh', cwd: repo });
  const [results, queue, open, repos] = await Promise.all([
    machineDoctor({ repo, cwd: repo }),
    nextIssues({ json: true, repo }).then((json) => JSON.parse(json) as IssueQueue),
    gh(['issue', 'list', '--state', 'open', '--limit', '100', '--json', 'number,title,url,labels']),
    watchedRepos(),
  ]);
  return {
    repo,
    watched: repos.includes(repo),
    checks: results.map(({ label, status: state, detail, fix }) => ({
      label,
      status: state,
      detail,
      fix,
    })),
    ready: queue.ready.map(({ number, title, url }) => ({ number, title, url })),
    unlabelled: unlabelledIssues(open),
  };
};

export const dashboardSetup: ProjectSetup = {
  add: async ({ target, dryRun }) => {
    const cwd = cloneBase({ repos: await watchedRepos(), home: MACHINE_PATHS.home });
    const result = await runCli({ args: ['add', target, dryRun ? '--dry-run' : '--yes'], cwd });
    return { ...result, repo: addTarget({ target, cwd }).repo };
  },
  status,
  label: async ({ repo, number }) => {
    const { labels } = await loadProjectConfig(repo);
    await createExec({ bin: 'gh', cwd: repo })([
      'issue',
      'edit',
      String(number),
      '--add-label',
      labels.ready,
    ]);
  },
  triage: (repo) => runCli({ args: ['triage', '--repo', repo], cwd: repo }),
};
