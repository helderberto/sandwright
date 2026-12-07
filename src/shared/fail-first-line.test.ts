import { failFirstLine } from './fail-first-line.ts';

describe('failFirstLine', () => {
  it('says yes, with how many failed, when a new test failed on the default branch', () => {
    expect(failFirstLine({ failed: 3, total: 4 })).toBe(
      'New tests fail without the change: yes (3 of 4 failed on the default branch)',
    );
  });

  it('says no when every new test passed there', () => {
    expect(failFirstLine({ failed: 0, total: 2 })).toBe(
      'New tests fail without the change: no (0 of 2 failed on the default branch)',
    );
  });
});
