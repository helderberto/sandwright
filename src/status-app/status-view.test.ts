import { createElement as h } from 'react';
import { render } from 'ink-testing-library';

import { makeRun, triaged } from '#/test-support';

import { initialState } from './select.ts';
import { StatusView } from './status-view.ts';
import type { ViewState } from './types.ts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const ESC = '\u001B';

const running = makeRun({
  id: 'sandwright-docs-20260110-1100',
  name: 'docs',
  repo: '/code/app',
  batchId: 'b1',
  status: 'running',
  finishedAt: null,
  queuedAt: '2026-01-10T11:00:00.000Z',
});
const failed = makeRun({
  id: 'sandwright-42-sort-20260110-1000',
  name: '42-sort',
  repo: '/code/api',
  batchId: 'b2',
  issue: { number: 42, title: 'Sort' },
  status: 'failed',
  error: 'Something broke',
  queuedAt: '2026-01-10T10:00:00.000Z',
});

const stateOf = (runs: Parameters<typeof triaged>[0], width = 120): ViewState =>
  initialState({ snapshot: { runs: triaged(runs), maxAgents: 2, now: NOW }, width });

const frame = ({ state, color = false }: { state: ViewState; color?: boolean }) => {
  const { lastFrame, unmount } = render(h(StatusView, { state, color }));
  const text = lastFrame() ?? '';
  unmount();
  return text;
};

describe('StatusView', () => {
  it('shows agents running against the cap, and what needs you', () => {
    expect(frame({ state: stateOf([running, failed]) })).toContain('1/2 agents running');
  });

  it('opens on Needs attention when a run needs you', () => {
    const text = frame({ state: stateOf([running, failed]) });

    expect(text).toContain('[4 Needs attention 1]');
    expect(text).toContain('#42 Sort');
    expect(text).not.toContain('docs');
  });

  it('opens on All when nothing needs you', () => {
    const text = frame({ state: stateOf([running]) });

    expect(text).toContain('[1 All 1]');
    expect(text).toContain('docs');
  });

  it('lists the projects, and keeps the runs and counts to the chosen one', () => {
    const state = { ...stateOf([running, failed]), tab: 'all' as const, project: '/code/app' };
    const text = frame({ state });

    expect(text).toContain('Projects');
    expect(text).toMatch(/All projects/);
    expect(text).toMatch(/› app/);
    expect(text).toContain('[1 All 1]');
    expect(text).toContain('docs');
    expect(text).not.toContain('#42 Sort');
  });

  it('hides the projects pane under 100 columns, and offers p', () => {
    const text = frame({ state: stateOf([running, failed], 80) });

    expect(text).not.toContain('Projects');
    expect(text).toContain('p projects');
    expect(text).toContain('#42 Sort');
  });

  it('shows the project picker in the narrow layout', () => {
    const state = { ...stateOf([running, failed], 80), overlay: 'picker' as const };

    expect(frame({ state })).toMatch(/Pick a project[\s\S]*All projects[\s\S]*api[\s\S]*app/);
  });

  it('tells statuses apart by glyph with colour off', () => {
    const state = { ...stateOf([running, failed]), tab: 'all' as const };
    const text = frame({ state, color: false });

    expect(text).toMatch(/▶ \w{6} +docs/);
    expect(text).toMatch(/✗ \w{6} +#42 Sort/);
    expect(text).not.toContain(ESC);
  });

  it('strips control sequences from agent text', () => {
    const hostile = makeRun({
      ...failed,
      issue: { number: 42, title: `Sort${ESC}[2J${ESC}]0;owned\u0007` },
      error: `broke${ESC}[1;1H\rhere`,
    });
    const state = { ...stateOf([hostile]), open: true };
    const text = frame({ state });

    expect(text).toContain('#42 Sort');
    expect(text).toContain('brokehere');
    expect(text).not.toContain(ESC);
    expect(text).not.toContain('owned');
  });

  it('shows the selected run when opened', () => {
    const text = frame({ state: { ...stateOf([running, failed]), open: true } });

    expect(text).toMatch(/failed[\s\S]*Something broke/);
    expect(text).toContain('sandwright/dark-mode');
  });

  it('lists every key in the help', () => {
    const text = frame({ state: { ...stateOf([running]), overlay: 'help' } });

    expect(text).toMatch(/j\/k +move/);
    expect(text).toMatch(/\/ +search/);
    expect(text).toMatch(/q +quit/);
  });

  it('shows the search as you type it', () => {
    const state = { ...stateOf([running]), overlay: 'search' as const, query: 'doc' };

    expect(frame({ state })).toContain('/doc');
  });

  it('says so when no run matches', () => {
    expect(frame({ state: stateOf([]) })).toContain('No runs here.');
  });
});
