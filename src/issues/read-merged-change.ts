import type { Exec } from '#/exec';
import type { MainChange } from '#/shared';

interface RawChange {
  readonly title: string;
  readonly files: readonly { readonly path: string }[];
}

// What a pull request changed in main: its title and file names.
export const readMergedChange = async ({
  gh,
  url,
}: {
  gh: Exec;
  url: string;
}): Promise<MainChange> => {
  const raw = JSON.parse(await gh(['pr', 'view', url, '--json', 'title,files'])) as RawChange;
  return { pr: url, title: raw.title, files: raw.files.map(({ path }) => path) };
};
