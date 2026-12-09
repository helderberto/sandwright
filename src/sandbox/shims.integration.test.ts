import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { writeShims } from './shims.ts';

describe('writeShims', () => {
  it('writes an executable mktemp that works in TMPDIR, which Apple mktemp ignores', ({
    tempDir,
  }) => {
    writeShims(tempDir);
    const shim = join(tempDir, 'mktemp');

    expect(statSync(shim).mode & 0o111).not.toBe(0);
    expect(readFileSync(shim, 'utf8')).toContain('-p "$TMPDIR"');
    const made = execFileSync(shim, [], { env: { TMPDIR: tempDir }, encoding: 'utf8' }).trim();
    expect(made.startsWith(`${tempDir}/`)).toBe(true);
  });

  it('keeps a template the caller names', ({ tempDir }) => {
    writeShims(tempDir);

    const made = execFileSync(join(tempDir, 'mktemp'), ['-d', `${tempDir}/named.XXXXXX`], {
      env: { TMPDIR: '/nowhere' },
      encoding: 'utf8',
    }).trim();

    expect(made.startsWith(`${tempDir}/named.`)).toBe(true);
  });
});
