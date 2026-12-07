import { busyIssues } from './busy-issues.ts';

describe('busyIssues', () => {
  it("names the issues of issue runs and of catch-ups' pull requests", () => {
    expect(
      busyIssues([
        { kind: 'issue', number: 3, areas: [] },
        { kind: 'pull', number: 21, head: 'h1', issues: [11, 12] },
      ]),
    ).toEqual([3, 11, 12]);
  });

  it('names none with nothing running', () => {
    expect(busyIssues([])).toEqual([]);
  });
});
