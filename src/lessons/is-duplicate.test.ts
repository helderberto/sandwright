import { isDuplicate } from './is-duplicate.ts';

const text = '# AGENTS.md\n\n- Run `pnpm test` before you finish.\n- No mutation: no `let`.\n';

describe('isDuplicate', () => {
  it('spots a rule an existing line already holds', () => {
    expect(isDuplicate({ rule: 'Run pnpm test before you finish', text })).toBe(true);
  });

  it('spots the same rule in other case and punctuation', () => {
    expect(isDuplicate({ rule: 'NO MUTATION - no let!', text })).toBe(true);
  });

  it('spots a rule that holds an existing line', () => {
    expect(isDuplicate({ rule: 'No mutation: no let, and no push on arrays.', text })).toBe(true);
  });

  it('keeps a new rule', () => {
    expect(isDuplicate({ rule: 'Mock the clock with fake timers.', text })).toBe(false);
  });

  it('ignores short lines such as headings', () => {
    expect(isDuplicate({ rule: 'Docs', text: '# Docs\n' })).toBe(false);
  });
});
