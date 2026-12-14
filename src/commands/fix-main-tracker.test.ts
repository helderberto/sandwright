import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { PreflightResult } from './preflight.ts';
import { trackPreflight } from './fix-main-tracker.ts';

const failure = { command: 'pnpm test', output: 'FAIL' };
const red: PreflightResult = { passed: false, failure, logPath: 'log' };

const setup = () => {
  const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async (args) =>
    args[1] === 'list' ? '[]' : 'https://github.com/o/r/issues/9',
  );
  const git = vi.fn(async () => 'abcdef1234\n');
  return { gh, deps: { tools: { gh, git }, labels: DEFAULT_LABEL_NAMES, secrets: {} } };
};

const verbs = (gh: ReturnType<typeof setup>['gh']) => gh.mock.calls.map(([args]) => args[1]);

describe('trackPreflight', () => {
  it('opens a fix-main issue when the base branch fails', async () => {
    const { gh, deps } = setup();

    const tracked = trackPreflight({ preflight: async () => red, ...deps });

    await expect(tracked?.()).resolves.toBe(red);
    expect(verbs(gh)).toEqual(['list', 'create']);
    expect(gh.mock.calls[1]?.[0]).toContain('Main is red: pnpm test fails at abcdef1');
  });

  it('closes it when the base branch passes', async () => {
    const { gh, deps } = setup();
    gh.mockResolvedValueOnce(JSON.stringify([{ number: 3, body: '<!-- sandwright:fix-main -->' }]));

    await trackPreflight({ preflight: async () => ({ passed: true }), ...deps })?.();

    expect(verbs(gh)).toEqual(['list', 'close']);
  });

  it('leaves it alone when the preflight was stopped', async () => {
    const { gh, deps } = setup();

    await trackPreflight({
      preflight: async () => ({ passed: false, aborted: true }),
      ...deps,
    })?.();

    expect(gh).not.toHaveBeenCalled();
  });

  it('still returns the result when the issue cannot be opened', async () => {
    const { deps } = setup();
    const offline = vi.fn(async () => {
      throw new Error('offline');
    });

    const tracked = trackPreflight({
      preflight: async () => red,
      ...deps,
      tools: { ...deps.tools, gh: offline },
    });

    await expect(tracked?.()).resolves.toBe(red);
  });

  it('has nothing to track without a preflight', () => {
    expect(trackPreflight({ preflight: null, ...setup().deps })).toBeNull();
  });
});
