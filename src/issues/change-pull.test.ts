import { closePull, readyPull } from './change-pull.ts';

const url = 'https://github.com/me/app/pull/9';

describe('readyPull', () => {
  it('takes the pull request out of draft', async () => {
    const gh = vi.fn(async () => '');

    await readyPull({ gh, url });

    expect(gh).toHaveBeenCalledWith(['pr', 'ready', url]);
  });
});

describe('closePull', () => {
  it('closes the pull request and keeps its branch', async () => {
    const gh = vi.fn(async () => '');

    await closePull({ gh, url });

    expect(gh).toHaveBeenCalledWith(['pr', 'close', url]);
  });
});
