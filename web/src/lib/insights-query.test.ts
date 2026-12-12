import { insightsUrl, parseInsightsQuery } from './insights-query';

describe('parseInsightsQuery', () => {
  it('reads the project, the number and its agent and model', () => {
    expect(parseInsightsQuery('?project=%2Frepo&show=rework&agent=codex&model=m1')).toEqual({
      project: '/repo',
      show: 'rework',
      agent: 'codex',
      model: 'm1',
    });
  });

  it('ignores an unknown number', () => {
    expect(parseInsightsQuery('?show=nope')).toEqual({
      project: null,
      show: null,
      agent: null,
      model: null,
    });
  });
});

describe('insightsUrl', () => {
  it('writes only what is set', () => {
    expect(insightsUrl({ project: '/repo', show: 'merged', agent: null, model: null })).toBe(
      '/insights?project=%2Frepo&show=merged',
    );
  });

  it('round-trips', () => {
    const query = { project: null, show: 'cost', agent: 'a', model: 'm' } as const;

    expect(parseInsightsQuery(insightsUrl(query).slice('/insights'.length))).toEqual(query);
  });
});
