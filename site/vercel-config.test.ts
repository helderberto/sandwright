import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { THEME_SCRIPT } from '@/theme/theme-script';

interface Header {
  readonly key: string;
  readonly value: string;
}
interface Rule {
  readonly source: string;
  readonly headers: readonly Header[];
}

const config = JSON.parse(readFileSync(join(import.meta.dirname, '../vercel.json'), 'utf8')) as {
  readonly headers: readonly Rule[];
  readonly outputDirectory: string;
  readonly ignoreCommand?: string;
  readonly git?: { readonly deploymentEnabled?: Readonly<Record<string, boolean>> };
};
const csp =
  config.headers.flatMap(({ headers }) => headers).find((h) => h.key === 'Content-Security-Policy')
    ?.value ?? '';

describe('vercel.json', () => {
  it('allows the pre-paint theme script by hash, never unsafe-inline', () => {
    const hash = createHash('sha256').update(THEME_SCRIPT).digest('base64');
    expect(csp).toContain(`'sha256-${hash}'`);
    expect(csp.match(/script-src[^;]*/)?.[0]).not.toContain('unsafe-inline');
  });

  it('forbids framing', () => {
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('serves the build output', () => {
    expect(config.outputDirectory).toBe('site/dist');
  });

  it('diffs from the last successful deploy, falling back to the previous commit', () => {
    expect(config.ignoreCommand).toBe(
      'git diff --quiet ${VERCEL_GIT_PREVIOUS_SHA:-HEAD^} HEAD -- site docs vercel.json',
    );
  });

  it('never deploys agent and work branches', () => {
    expect(config.git?.deploymentEnabled).toEqual({
      'sandwright/**': false,
      'build/**': false,
      'worktree-*': false,
    });
  });
});
