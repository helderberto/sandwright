import type { Exec } from '#/exec';
import { holdPull } from './hold-pull.ts';

const PR = 'https://github.com/me/app/pull/9';

describe('holdPull', () => {
  it('makes the pull request a draft, then comments the checklist', async () => {
    const gh = vi.fn<Exec>(async () => '');

    await holdPull({ gh, run: { pr: PR, criteria: ['Try it on a Mac'], secrets: [] } });

    expect(gh.mock.calls.map(([args]) => args.slice(0, 2))).toEqual([
      ['pr', 'ready'],
      ['pr', 'comment'],
    ]);
    expect(gh.mock.calls[0]?.[0]).toEqual(['pr', 'ready', PR, '--undo']);
    expect(gh.mock.calls[1]?.[0].at(-1)).toContain('- [ ] Try it on a Mac');
  });
});
