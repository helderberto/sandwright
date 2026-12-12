import { renderHook } from '@testing-library/react';

import { navigate } from './use-page';
import { STEP_MESSAGE, TRIAGE_URL } from '@/sw/notification-click';

import { useNotificationSteps, useTriageLink } from './use-notification-actions';

const QUICK = { hidden: new Set<string>(), failures: new Map(), stalled: new Set<string>() };

const stubWorker = () => {
  const worker = new EventTarget();
  Object.defineProperty(navigator, 'serviceWorker', { value: worker, configurable: true });
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });
  return (data: unknown) => worker.dispatchEvent(new MessageEvent('message', { data }));
};

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('useNotificationSteps', () => {
  it('takes the step a notification action sent through the worker', () => {
    const post = stubWorker();
    const quick = { ...QUICK, act: vi.fn(async () => undefined) };
    renderHook(() => {
      useNotificationSteps(quick);
    });

    post({ type: STEP_MESSAGE, step: 'retry', runId: 'a' });
    post({ type: 'other' });

    expect(quick.act).toHaveBeenCalledExactlyOnceWith({ action: 'retry', id: 'a' });
  });

  it('opens the run where the page cannot write', () => {
    const post = stubWorker();
    renderHook(() => {
      useNotificationSteps(null);
    });

    post({ type: STEP_MESSAGE, step: 'continue', runId: 'a' });

    expect(window.location.pathname).toBe('/runs/a');
  });
});

describe('useTriageLink', () => {
  it('opens triage mode for the grouped notification link, once', () => {
    window.history.replaceState(null, '', TRIAGE_URL);
    const onTriage = vi.fn();
    renderHook(() => {
      useTriageLink(onTriage);
    });

    expect(onTriage).toHaveBeenCalledOnce();
    expect(window.location.search).toBe('?tab=attention');
  });

  it('opens triage mode when the page navigates to the link', () => {
    const onTriage = vi.fn();
    renderHook(() => {
      useTriageLink(onTriage);
    });

    navigate('/?run=a');
    expect(onTriage).not.toHaveBeenCalled();
    navigate(TRIAGE_URL);

    expect(onTriage).toHaveBeenCalledOnce();
  });
});
