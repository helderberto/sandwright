import { delimiter } from 'node:path';
import { FIXED_PATH } from './constants.ts';

// The host env never enters: only the spec's own vars and three fixed ones.
export const sandboxEnv = ({
  env,
  box,
  pathDirs,
}: {
  env: Readonly<Record<string, string>>;
  box: { readonly home: string; readonly tmp: string; readonly bin: string };
  pathDirs: readonly string[];
}): Readonly<Record<string, string>> => ({
  ...env,
  HOME: box.home,
  TMPDIR: box.tmp,
  PATH: [box.bin, ...pathDirs, ...FIXED_PATH].join(delimiter),
});
