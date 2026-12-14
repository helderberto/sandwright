import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import type { Exec } from '#/exec';
import { buildJob } from '#/job';
import { findEvents, learnFromRuns, lessonLedger, proposeLesson, writeInside } from '#/lessons';
import { createJobAsker } from '#/runners';
import { errorMessage, type RunPlan, type SetupPaths } from '#/shared';
import { actionDeps } from './action-deps.ts';
import { MACHINE_PATHS } from './constants.ts';

// The agent only reads: it needs no setup, checks or copied files.
const lessonsJob = ({ plan, paths, stamp }: { plan: RunPlan; paths: SetupPaths; stamp: string }) =>
  buildJob({
    plan: { ...plan, setup: [], checks: [], copyToWorktree: [] },
    brief: 'lessons',
    stamp,
    paths,
  });

// One pass that learns from the repo's finished runs. Absent when the project left it off.
// It warns of its own failures, never rejecting.
export const learnLessons = (input: Parameters<typeof learnPass>[0]) =>
  input.plan.settings.lessons.enabled
    ? () =>
        learnPass(input)().catch((error: unknown) => {
          console.warn(`Couldn't learn from runs: ${errorMessage(error)}`);
        })
    : undefined;

const learnPass =
  ({
    plan,
    paths,
    secrets,
    tools,
    stamp,
    signal,
  }: {
    plan: RunPlan;
    paths: SetupPaths;
    secrets: Readonly<Record<string, string>>;
    tools: { gh: Exec; git: Exec };
    stamp: string;
    signal: AbortSignal;
  }) =>
  async () => {
    const { gh, git } = tools;
    const job = lessonsJob({ plan, paths, stamp });
    const asker = createJobAsker(secrets);
    const ask = async (prompt: string) => {
      try {
        return await asker({ job, prompt }, signal);
      } finally {
        await git(['branch', '-D', job.branch]).catch(() => '');
      }
    };
    const ledger = lessonLedger(MACHINE_PATHS.lessonsDir);
    await learnFromRuns({
      records: plan.settings.lessons.enabled ? await actionDeps().readRecords() : [],
      repo: plan.repo,
      enabled: plan.settings.lessons.enabled,
      now: new Date(),
      tools: {
        events: (record) => findEvents({ record, gh }),
        closed: async ({ prUrl }) =>
          prUrl !== null &&
          (await gh(['pr', 'view', prUrl, '--json', 'state', '--jq', '.state'])).trim() !== 'OPEN',
        propose: async (event) => {
          const base = (
            await gh([
              'repo',
              'view',
              '--json',
              'defaultBranchRef',
              '--jq',
              '.defaultBranchRef.name',
            ])
          ).trim();
          const workDir = join(await mkdtemp(join(tmpdir(), 'sandwright-lessons-')), 'worktree');
          return proposeLesson({
            event,
            file: plan.settings.lessons.file,
            tools: {
              git,
              gh,
              ask,
              write: (path, text) =>
                writeInside({ root: workDir, file: relative(workDir, path), text }),
              secrets: Object.values(secrets),
              workDir,
              base,
            },
          });
        },
        ...ledger,
        log: console.log,
        warn: console.warn,
      },
    });
  };
