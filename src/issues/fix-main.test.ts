import { DEFAULT_LABEL_NAMES } from '#/labels';
import { FIX_MAIN_MARKER, closeFixMain, openFixMain } from './fix-main.ts';
import { fetchQueue } from './github-issues.ts';

const failure = { command: 'pnpm test', output: 'FAIL a.test.ts' };
const labels = DEFAULT_LABEL_NAMES;

const ghWith = (open: readonly { number: number; body: string }[]) =>
  vi.fn<(args: readonly string[]) => Promise<string>>(async (args) => {
    if (args[1] === 'list') {
      return JSON.stringify(open);
    }
    return 'https://github.com/o/r/issues/99\n';
  });

const created = (gh: ReturnType<typeof ghWith>) =>
  gh.mock.calls.map(([args]) => args).find((args) => args[1] === 'create');

describe('openFixMain', () => {
  it('opens one high-priority ready issue with the failing output', async () => {
    const gh = ghWith([]);

    await openFixMain({ gh, labels, red: { failure, sha: 'abcdef1234567', secrets: [] } });

    const args = created(gh) ?? [];
    expect(args[args.indexOf('--title') + 1]).toBe('Main is red: pnpm test fails at abcdef1');
    expect(args.filter((_, i) => args[i - 1] === '--label')).toEqual([
      'priority:high',
      'agent-ready',
    ]);
    const body = args[args.indexOf('--body') + 1] ?? '';
    expect(body).toContain(FIX_MAIN_MARKER);
    expect(body).toContain('FAIL a.test.ts');
  });

  it('truncates the output to its last lines and redacts secrets', async () => {
    const gh = ghWith([]);
    const secret = ['tok', 'en', 'x'.repeat(20)].join('_');
    const output = [...Array.from({ length: 100 }, (_, i) => `line ${i}`), secret].join('\n');

    await openFixMain({
      gh,
      labels,
      red: { failure: { command: 'pnpm test', output }, sha: 'abc', secrets: [secret] },
    });

    const body = (created(gh) ?? [])[(created(gh) ?? []).indexOf('--body') + 1] ?? '';
    expect(body).not.toContain(secret);
    expect(body).not.toContain('line 0\n');
    expect(body).toContain('line 99');
  });

  it('opens no second issue while one is open', async () => {
    const gh = ghWith([{ number: 5, body: `${FIX_MAIN_MARKER}\nold` }]);

    await openFixMain({ gh, labels, red: { failure, sha: 'abc', secrets: [] } });

    expect(created(gh)).toBeUndefined();
  });

  it('is picked before other ready issues', async () => {
    const gh = ghWith([]);
    await openFixMain({ gh, labels, red: { failure, sha: 'abc', secrets: [] } });
    const args = created(gh) ?? [];
    const names = args.filter((_, i) => args[i - 1] === '--label');
    const listed = [
      { number: 1, title: 't', body: '', url: 'u', labels: [{ name: 'agent-ready' }] },
      {
        number: 99,
        title: 'Main is red',
        body: '',
        url: 'u',
        labels: names.map((name) => ({ name })),
      },
    ];

    const { ready } = await fetchQueue({ gh: async () => JSON.stringify(listed), labels });

    expect(ready.map(({ number }) => number)).toEqual([99, 1]);
  });
});

describe('closeFixMain', () => {
  it('closes the open fix-main issue with a comment', async () => {
    const gh = ghWith([
      { number: 4, body: 'other' },
      { number: 5, body: FIX_MAIN_MARKER },
    ]);

    await closeFixMain({ gh });

    const closes = gh.mock.calls.map(([args]) => args).filter((args) => args[1] === 'close');
    expect(closes).toHaveLength(1);
    expect(closes[0]?.slice(0, 3)).toEqual(['issue', 'close', '5']);
    expect(closes[0]).toContain('--comment');
  });

  it('does nothing when none is open', async () => {
    const gh = ghWith([{ number: 4, body: 'other' }]);

    await closeFixMain({ gh });

    expect(gh).toHaveBeenCalledTimes(1);
  });
});
