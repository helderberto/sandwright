import { basename } from 'node:path';
import type { Exec } from '#/exec';
import { ensureLabel, type LabelNames } from '#/labels';
import type { Sighting } from './types.ts';

const evidence = ({ runId, branch, how }: Sighting) => `- \`${runId}\` on \`${branch}\`: ${how}`;

// The one issue for a flaky test file, labelled as flaky. Returns its number.
export const openFlakyIssue = async ({
  gh,
  file,
  sightings,
  repo,
  labels,
}: {
  gh: Exec;
  file: string;
  sightings: readonly Sighting[];
  repo: string;
  labels: LabelNames;
}): Promise<number> => {
  const label = await ensureLabel({ gh, names: labels, role: 'flaky' });
  const output = await gh([
    'issue',
    'create',
    '--title',
    `Flaky test: ${file}`,
    '--label',
    label,
    '--body',
    [
      `\`${file}\` failed a check in ${sightings.length} sandwright runs of ${basename(repo)} on code the run didn't touch.`,
      'Each time it passed when rerun alone, or failed the same way on the base commit, so the run went on.',
      '',
      'Sightings:',
      ...sightings.map(evidence),
      '',
      'Later sightings are added here as comments.',
    ].join('\n'),
  ]);
  const number = /\/issues\/(\d+)/.exec(output)?.[1];
  if (number === undefined) {
    throw new Error(`gh issue create gave no issue number: ${output.trim()}`);
  }
  return Number(number);
};

export const commentFlakySighting = ({
  gh,
  issue,
  sighting,
}: {
  gh: Exec;
  issue: number;
  sighting: Sighting;
}) => gh(['issue', 'comment', String(issue), '--body', `Seen again:\n${evidence(sighting)}`]);
