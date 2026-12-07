import { bumpOf, bumpVersion } from './bump-version.ts';
import { MISSING_UNRELEASED, SECTIONS } from './constants.ts';
import type { Fragment, Release } from './types.ts';

const UNRELEASED = /## \[Unreleased\]\n([\s\S]*?)(?=\n## \[|\n\[unreleased\]:)/;
const UNRELEASED_LINK = /^\[unreleased\]: (\S+?)\/(?:commits|compare)\/\S+$/m;

interface Entries {
  readonly name: string;
  readonly entries: string;
}

function sectionsOf(body: string): readonly Entries[] {
  return body
    .split(/^### /m)
    .slice(1)
    .map((section) => {
      const [name, ...rest] = section.split('\n');
      return { name: name.trim(), entries: rest.join('\n').trim() };
    });
}

function withFragments({
  body,
  fragments,
}: {
  body: string;
  fragments: readonly Fragment[];
}): readonly Entries[] {
  const sections = sectionsOf(body);
  const names = [...new Set([...SECTIONS, ...sections.map(({ name }) => name)])];
  return names
    .map((name) => ({
      name,
      entries: [
        ...sections.filter((section) => section.name === name).map(({ entries }) => entries),
        ...fragments.filter(({ section }) => section === name).map(({ text }) => text),
      ]
        .filter(Boolean)
        .join('\n'),
    }))
    .filter(({ entries }) => /^- /m.test(entries));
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
  fragments,
  current,
  date,
}: {
  changelog: string;
  fragments: readonly Fragment[];
  current: string;
  date: string;
}): Release | null {
  const unreleased = UNRELEASED.exec(changelog);
  const link = UNRELEASED_LINK.exec(changelog);
  if (!unreleased || !link) {
    throw new Error(MISSING_UNRELEASED);
  }
  const sections = withFragments({ body: unreleased[1], fragments });
  const bump = bumpOf(sections.map(({ name }) => name));
  if (bump === null) {
    return null;
  }
  const version = bumpVersion({ current, bump });
  const body = sections.map(({ name, entries }) => `### ${name}\n\n${entries}`).join('\n\n');
  return {
    version,
    notes: body,
    changelog: changelog
      .replace(unreleased[0], `## [Unreleased]\n\n## [${version}] - ${date}\n\n${body}\n`)
      .replace(link[0], releaseLinks({ repo: link[1], current, next: version })),
  };
}
