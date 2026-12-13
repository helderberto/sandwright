import { groupAttention } from './notify-group';
import type { RunNotification } from './notify';

const notice = (overrides: Partial<RunNotification>): RunNotification => ({
  tag: 'run-a',
  title: 'a failed',
  body: 'Boom',
  runId: 'a',
  attention: true,
  step: 'retry',
  triage: false,
  ...overrides,
});

describe('groupAttention', () => {
  it('keeps one run that needs you as its own notification', () => {
    const one = notice({});

    expect(groupAttention([one])).toEqual([one]);
  });

  it('gives several runs that need you one notification that opens triage mode', () => {
    const finished = notice({ tag: 'run-d', runId: 'd', attention: false, step: null });
    const notices = [
      notice({}),
      notice({ tag: 'run-b', title: 'b failed', runId: 'b' }),
      finished,
      notice({ tag: 'run-c', title: 'c blocked', runId: 'c', step: 'continue' }),
    ];

    expect(groupAttention(notices)).toEqual([
      {
        tag: 'attention',
        title: '3 runs need you',
        body: 'a failed · b failed · c blocked',
        runId: null,
        attention: true,
        step: null,
        triage: true,
      },
      finished,
    ]);
  });
});
