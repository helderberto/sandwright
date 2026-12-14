import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Exec } from '#/exec';
import { buildJob } from '#/job';
import { findEvents, learnFromRuns, lessonLedger, proposeLesson } from '#/lessons';
import { createJobAsker } from '#/runners';
import type { RunPlan, SetupPaths } from '#/shared';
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

// Each check of a watch, learns from the repo's finished runs when the project turned it on.
export const learnLessons =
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
            tools: { git, gh, ask, write: (path, text) => writeFile(path, text), workDir, base },
          });
        },
        ...ledger,
        log: console.log,
        warn: console.warn,
      },
    });
  };
