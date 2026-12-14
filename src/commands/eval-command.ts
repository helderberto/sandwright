import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expandRunId } from '#/actions';
import {
  formatResult,
  freezeCase,
  lastResult,
  parseEvalArgs,
  readCases,
  replayCase,
  runEval,
  saveCase,
  saveResult,
  type ReplayDeps,
} from '#/evals';
import { createExec } from '#/exec';
import { readRunRecords } from '#/run-state';
import { actionDeps } from './action-deps.ts';
import { MACHINE_PATHS } from './constants.ts';
import { packageVersion } from './package-version.ts';

const CLI = new URL('../cli.ts', import.meta.url).pathname;

const replayDeps = (repo: string): ReplayDeps => {
  const git = createExec({ bin: 'git', cwd: repo });
  return {
    addWorktree: async ({ sha, name }) => {
      const path = join(await realpath(await mkdtemp(join(tmpdir(), 'sandwright-eval-'))), name);
      await git(['worktree', 'add', '--detach', path, sha]);
      return path;
    },
    removeWorktree: async (path) => {
      await git(['worktree', 'remove', '--force', path]);
      await rm(join(path, '..'), { recursive: true, force: true });
    },
    writeBrief: async ({ name, text }) => {
      const path = join(await mkdtemp(join(tmpdir(), 'sandwright-eval-brief-')), `${name}.md`);
      await writeFile(path, text);
      return path;
    },
    // A failed run exits non-zero. Its record says how it went, so the exit code is not read.
    runBrief: async ({ worktree, brief }) => {
      await createExec({ bin: process.execPath, cwd: worktree })([
        CLI,
        'run',
        brief,
        '--repo',
        worktree,
        '--no-merge',
        '--no-keep-awake',
      ]).catch(() => '');
    },
    readRecord: async (worktree) =>
      (await readRunRecords({ dir: MACHINE_PATHS.runsDir })).find(
        (record) => record.repo === worktree,
      ) ?? null,
  };
};

const add = async ({ runId, repo }: { runId: string; repo: string }) => {
  const found = await expandRunId(runId, actionDeps());
  const record = found.ok ? await actionDeps().readRecord(found.runId) : null;
  if (!found.ok || record === null) {
    console.error(found.ok ? `No run ${runId}.` : found.reason);
    return 1;
  }
  const body =
    record.issue === null
      ? ''
      : await createExec({ bin: 'gh', cwd: record.repo })([
          'issue',
          'view',
          String(record.issue.number),
          '--json',
          'body',
          '--jq',
          '.body',
        ]);
  const frozen = freezeCase({ record, body: body.trim() });
  if (!frozen.ok) {
    console.error(frozen.reason);
    return 1;
  }
  await saveCase({ repo, frozen: frozen.case });
  console.log(`Froze issue #${frozen.case.issue.number} from run ${record.id} into the eval set.`);
  return 0;
};

export const evalCommand = async (argv: string[]) => {
  const args = parseEvalArgs({ argv, cwd: process.cwd() });
  if (args.action === 'add') {
    return add(args);
  }
  const cases = await readCases(args.repo);
  if (cases.length === 0) {
    console.error('The eval set is empty. Freeze a finished run: sandwright eval add <run-id>');
    return 1;
  }
  const baseline = await lastResult(args.repo);
  const deps = replayDeps(args.repo);
  const current = await runEval({
    cases,
    options: args.options,
    version: await packageVersion(),
    replay: ({ case: frozen, trial }) => replayCase({ case: frozen, trial, deps }),
  });
  await saveResult({ repo: args.repo, result: current });
  console.log(formatResult({ current, baseline }).join('\n'));
  return 0;
};
