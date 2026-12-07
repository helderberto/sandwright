import { rm } from 'node:fs/promises';
import { removeTempDir } from './remove-temp-dir.ts';

vi.mock('node:fs/promises', () => ({ rm: vi.fn() }));

const notEmpty = () =>
  Object.assign(new Error('ENOTEMPTY: directory not empty'), { code: 'ENOTEMPTY' });

describe('removeTempDir', () => {
  it('retries while something still writes to the folder', async () => {
    vi.mocked(rm).mockResolvedValue(undefined);

    await removeTempDir({ dir: '/tmp/sandwright-x', testName: 'waits' });

    expect(rm).toHaveBeenCalledWith(
      '/tmp/sandwright-x',
      expect.objectContaining({ recursive: true, force: true, maxRetries: expect.any(Number) }),
    );
  });

  it('names the test that left work running when removal still fails', async () => {
    vi.mocked(rm).mockRejectedValue(notEmpty());

    await expect(removeTempDir({ dir: '/tmp/sandwright-x', testName: 'waits' })).rejects.toThrow(
      '"waits" left work writing to /tmp/sandwright-x. Stop or await every waiter and timer it starts. ENOTEMPTY: directory not empty',
    );
  });
});
