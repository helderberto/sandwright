import { DEFAULT_LABEL_NAMES } from '#/labels';
import { fetchQueue } from './github-issues.ts';

const raw = ({ number, labels }: { number: number; labels: readonly string[] }) => ({
  number,
  title: 'Title',
  body: 'Body',
  url: `https://github.com/me/app/issues/${number}`,
  labels: ['agent-ready', ...labels].map((name) => ({ name })),
  blockedBy: { nodes: [] },
  parent: null,
});

describe('fetchQueue, with a blocked run', () => {
  it('leaves out an issue whose run waits on a reply, labelled sandwright-blocked', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 1, labels: [] }),
        raw({ number: 2, labels: ['sandwright-blocked'] }),
      ]),
    );

    const queue = await fetchQueue({ gh, labels: DEFAULT_LABEL_NAMES });

    expect(queue.ready).toMatchObject([{ number: 1 }]);
    expect(queue.blocked).toEqual([]);
  });
});
