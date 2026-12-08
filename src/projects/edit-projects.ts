import { expandHome } from '#/config';

type Raw = Readonly<Record<string, unknown>>;

interface Edit {
  readonly raw: Raw;
  // An absolute path.
  readonly repo: string;
  readonly home: string;
}

const entries = (raw: Raw): readonly unknown[] =>
  Array.isArray(raw.projects) ? (raw.projects as readonly unknown[]) : [];

const isRepo = ({ entry, repo, home }: { entry: unknown; repo: string; home: string }) =>
  typeof entry === 'object' &&
  entry !== null &&
  'repo' in entry &&
  typeof entry.repo === 'string' &&
  expandHome({ path: entry.repo, home }) === repo;

// The machine config with the repo listed, or the same config when it already is.
export const withProject = ({ raw, repo, home }: Edit): Raw =>
  entries(raw).some((entry) => isRepo({ entry, repo, home }))
    ? raw
    : { ...raw, projects: [...entries(raw), { repo }] };

// The machine config without the repo, or null when it wasn't listed.
export const withoutProject = ({ raw, repo, home }: Edit): Raw | null => {
  const kept = entries(raw).filter((entry) => !isRepo({ entry, repo, home }));
  return kept.length === entries(raw).length ? null : { ...raw, projects: kept };
};
