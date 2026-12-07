import { lineageEnv, lineageFromEnv } from './lineage.ts';

describe('lineageEnv', () => {
  it('names the kind and the run it comes from', () => {
    expect(lineageEnv({ kind: 'retry', runId: 'sandwright-a-20261205-0930' })).toEqual({
      SANDWRIGHT_LINEAGE: 'retry:sandwright-a-20261205-0930',
    });
  });
});

describe('lineageFromEnv', () => {
  it('reads what lineageEnv wrote', () => {
    const lineage = { kind: 'continue', runId: 'sandwright-a-20261205-0930' } as const;

    expect(lineageFromEnv(lineageEnv(lineage))).toEqual(lineage);
  });

  it.each([
    ['unset', {}],
    ['an unknown kind', { SANDWRIGHT_LINEAGE: 'fork:sandwright-a' }],
    ['an unsafe id', { SANDWRIGHT_LINEAGE: 'retry:../etc' }],
  ])('is null when %s', (_, env) => {
    expect(lineageFromEnv(env)).toBeNull();
  });
});
