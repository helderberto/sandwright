import { runRecord } from '#/test-support';
import { isSandwrightPull } from './is-sandwright-pull.ts';

const records = [runRecord({ branch: 'sandwright/11-sort-s1' })];

describe('isSandwrightPull', () => {
  it('is sandwright when the branch is under the prefix and a run made it', () => {
    expect(isSandwrightPull({ branch: 'sandwright/11-sort-s1', records })).toBe(true);
  });

  it("is a person's when no run record holds the branch", () => {
    expect(isSandwrightPull({ branch: 'sandwright/by-hand', records })).toBe(false);
  });

  it("is a person's when the branch is outside the prefix, even with a record", () => {
    expect(
      isSandwrightPull({
        branch: 'feature/sort',
        records: [runRecord({ branch: 'feature/sort' })],
      }),
    ).toBe(false);
  });
});
