import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { FlakyTest } from '#/shared';
import { SIGHTINGS_FOR_ISSUE } from './constants.ts';
import { readFlaky, writeFlaky } from './flaky-file.ts';
import { commentFlakySighting, openFlakyIssue } from './flaky-issue.ts';
import type { FlakyEntry, FlakyList, Sighting } from './types.ts';

interface Recording {
  readonly dir: string;
  readonly repo: string;
  readonly gh: Exec;
  readonly labels: LabelNames;
  readonly run: {
    readonly id: string;
    readonly branch: string;
    readonly flaky: readonly FlakyTest[];
  };
}

// Null when the run is already counted for the test.
const sighted = ({
  list,
  file,
  sighting,
}: {
  list: FlakyList;
  file: string;
  sighting: Sighting;
}): FlakyEntry | null => {
  const entry = list[file] ?? { sightings: [], issue: null };
  return entry.sightings.some(({ runId }) => runId === sighting.runId)
    ? null
    : { ...entry, sightings: [...entry.sightings, sighting] };
};

// Counts the run's flaky tests in the project's list. The third sighting of a test opens one
// issue with the evidence, and each later one comments on it. The count survives a failed gh call.
export const recordFlaky = async ({ dir, repo, gh, labels, run }: Recording) => {
  const start = await readFlaky({ dir, repo });
  const counted = run.flaky.reduce<FlakyList>((list, { file, how }) => {
    const entry = sighted({ list, file, sighting: { runId: run.id, branch: run.branch, how } });
    return entry === null ? list : { ...list, [file]: entry };
  }, start);
  await writeFlaky({ dir, repo, list: counted });
  const news = run.flaky.filter(({ file }) => counted[file] !== start[file]);
  await news.reduce<Promise<FlakyList>>(async (previous, { file }) => {
    const list = await previous;
    const entry = list[file];
    const latest = entry?.sightings.at(-1);
    if (entry === undefined || latest === undefined) {
      return list;
    }
    if (entry.issue !== null) {
      await commentFlakySighting({ gh, issue: entry.issue, sighting: latest });
      return list;
    }
    if (entry.sightings.length < SIGHTINGS_FOR_ISSUE) {
      return list;
    }
    const issue = await openFlakyIssue({ gh, file, sightings: entry.sightings, repo, labels });
    const opened = { ...list, [file]: { ...entry, issue } };
    await writeFlaky({ dir, repo, list: opened });
    return opened;
  }, Promise.resolve(counted));
};
