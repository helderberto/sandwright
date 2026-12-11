import { notificationClick, parseStepMessage, STEP_MESSAGE } from './notification-click';

const data = { url: '/?run=a', runId: 'a', step: 'retry' };

describe('notificationClick', () => {
  it('sends the recommended step to the dashboard, which opens the run without one', () => {
    expect(notificationClick({ action: 'retry', data })).toEqual({
      kind: 'step',
      message: { type: STEP_MESSAGE, step: 'retry', runId: 'a' },
      url: '/?run=a',
    });
  });

  it.each([
    ['Open', 'open', data],
    ['the notification itself', '', data],
    ['a step the notification did not offer', 'continue', data],
    ['a step without a run', 'retry', { url: '/?run=a', step: 'retry' }],
  ])('opens the target for %s', (_label, action, given) => {
    expect(notificationClick({ action, data: given })).toEqual({ kind: 'open', url: '/?run=a' });
  });
});

describe('parseStepMessage', () => {
  it('reads a step the worker sent', () => {
    const message = { type: STEP_MESSAGE, step: 'continue', runId: 'a' };

    expect(parseStepMessage(message)).toEqual(message);
  });

  it.each([
    null,
    'retry',
    { type: 'other', step: 'retry', runId: 'a' },
    { type: STEP_MESSAGE, step: 'discard', runId: 'a' },
    { type: STEP_MESSAGE, step: 'retry', runId: 3 },
  ])('ignores anything else: %j', (message) => {
    expect(parseStepMessage(message)).toBeNull();
  });
});
