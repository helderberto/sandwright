import { limitsSpecs } from './limits-specs.ts';
import type { DoctorDeps, DoctorFacts } from './types.ts';

const input = (sandbox: 'sandwright' | 'bwrap') => ({
  sandbox,
  deps: { exec: vi.fn() } as unknown as DoctorDeps,
  facts: { platform: 'darwin', uid: 501 } as unknown as DoctorFacts,
});

describe('limitsSpecs', () => {
  it('adds the limits check for the sandwright sandbox only', () => {
    expect(limitsSpecs(input('sandwright')).map(({ id }) => id)).toEqual(['limits']);
    expect(limitsSpecs(input('bwrap'))).toEqual([]);
  });

  it('runs the check as optional, so a stuck one warns', async () => {
    const [spec] = limitsSpecs(input('sandwright'));

    expect(spec?.optional).toBe(true);
    expect(await spec?.run()).toMatchObject({ id: 'limits', status: 'ok' });
  });
});
