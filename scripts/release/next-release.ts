import { bumpOf, bumpVersion } from './bump-version.ts';
import { MISSING_UNRELEASED } from './constants.ts';
import type { Release } from './types.ts';

const UNRELEASED = /## \[Unreleased\]\n([\s\S]*?)(?=\n## \[|\n\[unreleased\]:)/;
const UNRELEASED_LINK = /^\[unreleased\]: (\S+?)\/(?:commits|compare)\/\S+$/m;

function sectionsWithEntries(body: string): string[] {
  return body
    .split(/^### /m)
    .slice(1)
    .filter((section) => /^- /m.test(section))
    .map((section) => section.split('\n')[0].trim());
}

function releaseLinks({
  repo,
  current,
  next,
}: {
  repo: string;
  current: string;
  next: string;
}): string {
  const link =
    current === '0.0.0'
      ? `${repo}/releases/tag/v${next}`
      : `${repo}/compare/v${current}...v${next}`;
  return `[unreleased]: ${repo}/compare/v${next}...HEAD\n[${next}]: ${link}`;
}

export function nextRelease({
  changelog,
  current,
  date,
}: {
  changelog: string;
  current: string;
  date: string;
}): Release | null {
  const unreleased = UNRELEASED.exec(changelog);
  const link = UNRELEASED_LINK.exec(changelog);
  if (!unreleased || !link) {
    throw new Error(MISSING_UNRELEASED);
  }
  const body = unreleased[1].trim();
  const bump = bumpOf(sectionsWithEntries(body));
  if (bump === null) {
    return null;
  }
  const version = bumpVersion({ current, bump });
  return {
    version,
    notes: body,
    changelog: changelog
      .replace(unreleased[0], `## [Unreleased]\n\n## [${version}] - ${date}\n\n${body}\n`)
      .replace(link[0], releaseLinks({ repo: link[1], current, next: version })),
  };
}
