import { closedIssuesOf } from './dashboard-issues.ts';

const A = 'https://github.com/me/a/issues/1';

const setup = () => {
  const gh = vi.fn(() => vi.fn(async () => JSON.stringify([{ url: A }])));
  const clock = { now: 0 };
  const read = closedIssuesOf({ repos: async () => ['/a'], gh, now: () => clock.now });
  return { gh, clock, read };
};

describe('closedIssuesOf', () => {
  it("lists each project's closed issues", async () => {
    const { read } = setup();

    await expect(read()).resolves.toEqual([A]);
  });

  it('asks GitHub again only after two minutes', async () => {
    const { gh, clock, read } = setup();

    await read();
    clock.now = 60_000;
    await read();
    expect(gh).toHaveBeenCalledTimes(1);

    clock.now = 121_000;
    await read();
    expect(gh).toHaveBeenCalledTimes(2);
  });
});
