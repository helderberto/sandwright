import { checkPolicy } from './check-policy.ts';

const check = (text: string | null) =>
  checkPolicy({ repo: '/home/me/app', readText: async () => text });

describe('checkPolicy', () => {
  it('is ok with no policy file, saying nothing changes', async () => {
    expect(await check(null)).toMatchObject({ id: 'policy', status: 'ok' });
  });

  it('is ok for a valid file, counting its review paths', async () => {
    const result = await check('{"paths":{"src/auth/**":"review","docs/**":"auto"}}');

    expect(result).toMatchObject({ status: 'ok' });
    expect(result.detail).toContain('1 review path');
  });

  it('fails on text that is not JSON', async () => {
    expect(await check('paths: {')).toMatchObject({ status: 'fail' });
  });

  it('fails on an unknown tier, saying every path is review until fixed', async () => {
    const result = await check('{"paths":{"src/**":"yolo"}}');

    expect(result).toMatchObject({ status: 'fail' });
    expect(result.detail).toContain('src/**');
    expect(result.fix).toContain('.sandwright/policy.json');
  });

  it('reads the file from the repo', async () => {
    const readText = vi.fn(async () => null);

    await checkPolicy({ repo: '/home/me/app', readText });

    expect(readText).toHaveBeenCalledWith('/home/me/app/.sandwright/policy.json');
  });
});
