import { DEFAULT_LABEL_NAMES, DESCRIPTION_LIMIT, LABEL_ROLES, LABEL_SPECS } from './constants.ts';

describe('LABEL_SPECS', () => {
  it.each(LABEL_SPECS.map((spec) => [spec.role, spec.description] as const))(
    'describes %s in plain words within the GitHub limit',
    (_role, description) => {
      expect(description.length).toBeGreaterThan(10);
      expect(description.length).toBeLessThanOrEqual(DESCRIPTION_LIMIT);
    },
  );

  it('has one entry per role, each with a default name', () => {
    expect(new Set(LABEL_ROLES).size).toBe(LABEL_ROLES.length);
    expect(Object.keys(DEFAULT_LABEL_NAMES).toSorted()).toEqual([...LABEL_ROLES].toSorted());
  });

  it('names the chore label, which marks the pull requests of scheduled briefs', () => {
    expect(DEFAULT_LABEL_NAMES.chore).toBe('chore');
    expect(LABEL_SPECS.some(({ role }) => role === 'chore')).toBe(true);
  });
});
