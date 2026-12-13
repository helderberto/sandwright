import { shortRunId } from '#/shared';
import { makeRun } from '#/test-support';

import { buildItems, filterItems } from './palette-items';

const OLD = makeRun({
  id: 'aaa111',
  name: 'old',
  repo: '/w/corpore',
  branch: 'sandwright/old',
  startedAt: '2026-01-01T00:00:00.000Z',
  allowedActions: [],
});
const NEW = makeRun({
  id: 'bbb222',
  name: 'new',
  repo: '/w/sandwright',
  branch: 'sandwright/41-fix',
  startedAt: '2026-02-01T00:00:00.000Z',
  allowedActions: ['retry', 'resolve'],
});

const build = (patch: Partial<Parameters<typeof buildItems>[0]> = {}) =>
  buildItems({ runs: [OLD, NEW], selected: NEW, canWrite: true, ...patch });

const find = (id: string, patch?: Partial<Parameters<typeof buildItems>[0]>) =>
  build(patch).find((item) => item.id === id);

describe('buildItems', () => {
  it('lists runs newest first, then projects, then actions', () => {
    const groups = build().map((item) => item.group);
    expect(groups.indexOf('Projects')).toBeGreaterThan(groups.lastIndexOf('Runs'));
    expect(groups.indexOf('Actions')).toBeGreaterThan(groups.lastIndexOf('Projects'));
    expect(
      build()
        .filter((item) => item.group === 'Runs')
        .map((item) => item.id),
    ).toEqual(['run:bbb222', 'run:aaa111']);
  });

  it('details a run by its project, short id and branch', () => {
    expect(find('run:bbb222')?.detail).toBe(
      `sandwright · ${shortRunId('bbb222')} · sandwright/41-fix`,
    );
  });

  it('enables an action the selected run allows', () => {
    expect(find('act:retry')?.disabled).toBeNull();
  });

  it('disables an action the run does not allow, with the reason', () => {
    expect(find('act:stop')?.disabled).toBe('The selected run does not allow it');
  });

  it('disables run actions with no selected run', () => {
    expect(find('act:retry', { selected: null })?.disabled).toBe('Select a run first');
  });

  it('disables every write where the page cannot write', () => {
    const reason = 'Read-only here: open the dashboard on this machine';
    expect(find('act:retry', { canWrite: false })?.disabled).toBe(reason);
    expect(find('pair', { canWrite: false })?.disabled).toBe(reason);
  });

  it('keeps navigation enabled where the page cannot write', () => {
    expect(find('theme', { canWrite: false })?.disabled).toBeNull();
    expect(find('report', { canWrite: false })?.disabled).toBeNull();
    expect(find('projects', { canWrite: false })?.disabled).toBeNull();
  });
});

describe('filterItems', () => {
  it('finds the projects page', () => {
    expect(filterItems(build(), 'projects page').map((item) => item.id)).toContain('projects');
  });

  it('matches a run by id, branch, title or issue number', () => {
    const items = build();
    const ids = (query: string) => filterItems(items, query).map((item) => item.id);
    expect(ids('bbb')).toEqual(['run:bbb222']);
    expect(ids('41-fix')).toEqual(['run:bbb222']);
    expect(ids('old')).toContain('run:aaa111');
  });

  it('matches projects and actions', () => {
    const ids = filterItems(build(), 'corpore').map((item) => item.id);
    expect(ids).toContain('project:/w/corpore');
    expect(filterItems(build(), 'retry').map((item) => item.id)).toContain('act:retry');
  });

  it('requires every word', () => {
    expect(filterItems(build(), 'bbb zzz')).toEqual([]);
  });

  it('shows everything for an empty query, capping runs', () => {
    const many = Array.from({ length: 30 }, (_, index) => makeRun({ id: `r${index}` }));
    const items = filterItems(buildItems({ runs: many, selected: null, canWrite: true }), '');
    expect(items.filter((item) => item.group === 'Runs')).toHaveLength(8);
  });
});
