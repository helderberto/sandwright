import { delimiter } from 'node:path';
import { FIXED_PATH } from './constants.ts';

// The host env never enters: only the spec's own vars, a platform's quirks and three fixed ones.
export const sandboxEnv = ({
  env,
  box,
  pathDirs,
  platform = {},
}: {
  env: Readonly<Record<string, string>>;
  box: { readonly home: string; readonly tmp: string; readonly bin: string };
  pathDirs: readonly string[];
  platform?: Readonly<Record<string, string>>;
}): Readonly<Record<string, string>> => ({
  ...platform,
  ...env,
  HOME: box.home,
  TMPDIR: box.tmp,
  PATH: [box.bin, ...pathDirs, ...FIXED_PATH].join(delimiter),
});
