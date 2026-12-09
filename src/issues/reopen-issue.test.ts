import type { Exec } from '#/exec';
import { reopenIssue } from './reopen-issue.ts';

const run = (output = 'FAIL src/a.test.ts') => ({
  issue: { number: 7, title: 'Sort' },
  failure: { command: 'npm test', output },
  revert: 'https://github.com/me/app/pull/9',
  secrets: [] as readonly string[],
});

describe('reopenIssue', () => {
  it('reopens the issue with the failure and the revert as its note', async () => {
    const gh = vi.fn<Exec>(async () => '');

    await reopenIssue({ gh, run: run() });

    const [args] = gh.mock.calls[0] ?? [];
    expect(args?.slice(0, 3)).toEqual(['issue', 'reopen', '7']);
    const note = args?.at(-1) ?? '';
    expect(note).toContain('npm test');
    expect(note).toContain('FAIL src/a.test.ts');
    expect(note).toContain('https://github.com/me/app/pull/9');
  });

  it('keeps only the end of a long output, masked', async () => {
    const gh = vi.fn<Exec>(async () => '');
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const output = [...Array.from({ length: 200 }, (_, i) => `line ${i}`), token].join('\n');

    await reopenIssue({ gh, run: run(output) });

    const note = gh.mock.calls[0]?.[0].at(-1) ?? '';
    expect(note).toContain('line 199');
    expect(note).not.toContain('line 0\n');
    expect(note).not.toContain(token);
  });
});
