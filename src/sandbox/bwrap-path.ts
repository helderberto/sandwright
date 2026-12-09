import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';

export const findOnPath = ({
  bin,
  path,
  exists,
}: {
  bin: string;
  path: string;
  exists: (path: string) => boolean;
}): string =>
  path
    .split(delimiter)
    .map((folder) => join(folder, bin))
    .find(exists) ?? bin;

// The child gets only the sandbox's env, so spawn can't search the host's PATH for it.
export const bwrapPath = (): string =>
  findOnPath({ bin: 'bwrap', path: process.env.PATH ?? '', exists: existsSync });
