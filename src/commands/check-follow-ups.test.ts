import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { checkFollowUps } from './check-follow-ups.ts';

describe('checkFollowUps', () => {
  it('looks at the follow-ups on each check, and starts no run', async () => {
    const gh = vi.fn<Exec>(async (args) => (args[0] === 'api' ? 'me' : '[]'));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);

    const started = await checkFollowUps({ gh, labels: DEFAULT_LABEL_NAMES })();

    expect(started).toEqual([]);
    expect(gh.mock.calls.map(([args]) => args[0])).toEqual(['api', 'issue']);
  });
});
