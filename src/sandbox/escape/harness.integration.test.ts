import { readdir } from 'node:fs/promises';
import { it } from './harness.ts';

describe('escape harness', () => {
  it('mounts a login folder staged as a real run stages it', async ({ bed }) => {
    expect(await readdir(bed.loginHome)).toEqual([]);
  });
});
