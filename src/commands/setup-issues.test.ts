import { cloneBase, unlabelledIssues } from './setup-issues.ts';

describe('unlabelledIssues', () => {
  it('keeps the open issues nobody has labelled, oldest first, ten at most', () => {
    const issues = Array.from({ length: 12 }, (_, i) => ({
      number: 20 - i,
      title: `Issue ${20 - i}`,
      url: `https://github.com/acme/shop/issues/${20 - i}`,
      labels: i === 0 ? [{ name: 'agent-ready' }] : [],
    }));

    const result = unlabelledIssues(JSON.stringify(issues));

    expect(result.map(({ number }) => number)).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
    expect(result[0]).toEqual({
      number: 9,
      title: 'Issue 9',
      url: 'https://github.com/acme/shop/issues/9',
    });
  });
});

describe('cloneBase', () => {
  it('clones beside the projects already watched', () => {
    expect(cloneBase({ repos: ['/work/site', '/other/api'], home: '/home/me' })).toBe('/work');
  });

  it('clones into home with no project yet', () => {
    expect(cloneBase({ repos: [], home: '/home/me' })).toBe('/home/me');
  });
});
