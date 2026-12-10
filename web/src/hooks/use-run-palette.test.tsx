import { act, renderHook } from '@testing-library/react';

import { makeRun } from '#/test-support';
import type { ActOnRun } from '@/lib/run-actions';

import { useRunPalette } from './use-run-palette';

const RUN = makeRun({ id: 'r1', allowedActions: ['retry', 'resolve'] });

const setup = (patch: { readonly onAct?: ActOnRun | null } = {}) => {
  const controls = {
    runs: [RUN],
    cursor: RUN,
    onAct: vi.fn(() => Promise.resolve({ ok: true as const, message: 'ok' })),
    onResolve: vi.fn(() => Promise.resolve()),
    preference: 'system' as const,
    setPreference: vi.fn(),
    openRun: vi.fn(),
    setProject: vi.fn(),
    setTab: vi.fn(),
    ...patch,
  };
  const view = renderHook(() => useRunPalette(controls));
  return { ...view, controls };
};

describe('useRunPalette', () => {
  it('posts the selected run through the same action as the buttons', () => {
    const { result, controls } = setup();
    act(() => {
      result.current.onRun({ kind: 'act', action: 'retry' });
    });
    expect(controls.onAct).toHaveBeenCalledWith({ action: 'retry', id: 'r1', body: {} });
  });

  it('resolves with no reason', () => {
    const { result, controls } = setup();
    act(() => {
      result.current.onRun({ kind: 'act', action: 'resolve' });
    });
    expect(controls.onResolve).toHaveBeenCalledWith(['r1'], null);
  });

  it('shows actions disabled where the page cannot write', () => {
    const { result } = setup({ onAct: null });
    const retry = result.current.items.find((item) => item.id === 'act:retry');
    expect(retry?.disabled).toMatch(/Read-only/);
  });

  it('opens a run and switches project and theme', () => {
    const { result, controls } = setup();
    act(() => {
      result.current.onRun({ kind: 'run', id: 'r1' });
      result.current.onRun({ kind: 'project', repo: '/w/x' });
      result.current.onRun({ kind: 'theme' });
    });
    expect(controls.openRun).toHaveBeenCalledWith('r1');
    expect(controls.setProject).toHaveBeenCalledWith('/w/x');
    expect(controls.setPreference).toHaveBeenCalledWith('light');
  });

  it('goes to the runs and needs attention tabs with G R and G A', () => {
    const { controls } = setup();
    const press = (key: string) => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    };
    press('g');
    press('a');
    expect(controls.setTab).toHaveBeenLastCalledWith('attention');
    press('g');
    press('r');
    expect(controls.setTab).toHaveBeenLastCalledWith('all');
  });

  it('focuses the projects rail with G P', () => {
    setup();
    const rail = document.createElement('nav');
    rail.setAttribute('aria-label', 'Projects');
    const link = document.createElement('button');
    rail.append(link);
    document.body.append(rail);
    onTestFinished(() => {
      rail.remove();
    });
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }));
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true }));
    expect(link).toHaveFocus();
  });
});
