import { renderHook } from '@testing-library/react';

import type { RunRecord } from '@/lib/types';
import { makeRun } from '@/test-support/make-run';

import { useRunAnnouncements } from './use-run-announcements';

const running = makeRun({ id: 'r1', name: 'a.md', status: 'running', finishedAt: null });
const done = makeRun({ id: 'r1', name: 'a.md', status: 'done' });

const renderAnnouncements = (runs: readonly RunRecord[] | null) => {
  const announce = vi.fn();
  const view = renderHook(
    (props: { readonly runs: readonly RunRecord[] | null }) => {
      useRunAnnouncements({ runs: props.runs, announce });
    },
    { initialProps: { runs } },
  );
  return { announce, ...view };
};

describe('useRunAnnouncements', () => {
  it('says nothing for the runs already there on load', () => {
    const { announce } = renderAnnouncements([done]);

    expect(announce).not.toHaveBeenCalled();
  });

  it('speaks a run that finished, once', () => {
    const { announce, rerender } = renderAnnouncements([running]);

    rerender({ runs: [done] });
    rerender({ runs: [{ ...done }] });

    expect(announce).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledWith(expect.stringContaining('a.md finished'));
  });
});
