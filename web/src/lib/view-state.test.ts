import { DEFAULT_VIEW, parseView, toQuery, type ViewState } from './view-state';

const FULL: ViewState = {
  project: '/Users/me/code/my repo',
  tab: 'attention',
  query: 'login & co',
  run: 'run-1',
  window: '7d',
  origin: 'retry',
};

describe('parseView', () => {
  it('reads defaults from an empty query', () => {
    expect(parseView('')).toEqual(DEFAULT_VIEW);
  });

  it('reads project, tab, search and open run', () => {
    expect(parseView('?project=%2Fcode%2Fweb&tab=running&q=login&run=r1')).toEqual({
      project: '/code/web',
      tab: 'running',
      query: 'login',
      run: 'r1',
      window: null,
      origin: null,
    });
  });

  it('reads the summary window', () => {
    expect(parseView('?window=1h').window).toBe('1h');
    expect(parseView('?window=1y').window).toBeNull();
  });

  it('reads the origin', () => {
    expect(parseView('?origin=watch').origin).toBe('watch');
  });

  it('falls back to defaults on bad values', () => {
    expect(parseView('?project=&tab=nope&q=&run=&origin=cron')).toEqual(DEFAULT_VIEW);
  });

  it('ignores other parameters', () => {
    expect(parseView('?token=abc')).toEqual(DEFAULT_VIEW);
  });
});

describe('toQuery', () => {
  it('is empty for the default view', () => {
    expect(toQuery(DEFAULT_VIEW)).toBe('');
  });

  it('writes only what differs from the default', () => {
    expect(toQuery({ ...DEFAULT_VIEW, project: '/code/web' })).toBe('?project=%2Fcode%2Fweb');
  });

  it('writes the summary window once picked', () => {
    expect(toQuery({ ...DEFAULT_VIEW, window: '24h' })).toBe('?window=24h');
  });

  it('round trips with parseView', () => {
    expect(parseView(toQuery(FULL))).toEqual(FULL);
  });
});
