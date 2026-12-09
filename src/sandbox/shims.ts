import { chmodSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Apple's mktemp ignores TMPDIR when it gets no template, so it would write outside the private tmp.
// A template that names a folder keeps its own.
const MKTEMP = `#!/bin/sh
for arg in "$@"; do
  case "$arg" in
    */*) exec /usr/bin/mktemp "$@" ;;
  esac
done
exec /usr/bin/mktemp -p "$TMPDIR" "$@"
`;

// Small wrappers in the run's private bin, first on PATH.
export const writeShims = (bin: string): void => {
  const mktemp = join(bin, 'mktemp');
  writeFileSync(mktemp, MKTEMP);
  chmodSync(mktemp, 0o755);
};
