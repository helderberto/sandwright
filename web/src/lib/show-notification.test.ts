import { TRIAGE_URL } from '@/sw/notification-click';

import type { RunNotification } from './notify';
import { showNotification } from './show-notification';

const notification: RunNotification = {
  title: 'login.md needs you',
  body: 'Failed: Boom',
  tag: 'run-a',
  runId: 'a',
  attention: true,
  step: 'retry',
  triage: false,
};

const grouped: RunNotification = {
  title: '3 runs need you',
  body: 'a · b · c',
  tag: 'attention',
  runId: null,
  attention: true,
  step: null,
  triage: true,
};

const stubPageNotification = (maxActions?: number) => {
  const shown = vi.fn();
  const listeners = new Map<string, () => void>();
  vi.stubGlobal(
    'Notification',
    class {
      static maxActions = maxActions;
      constructor(title: string, options: unknown) {
        shown(title, options);
      }
      addEventListener(type: string, listener: () => void) {
        listeners.set(type, listener);
      }
      close() {
        return undefined;
      }
    },
  );
  vi.stubGlobal('window', { focus: vi.fn() });
  return { shown, click: () => listeners.get('click')?.() };
};

const stubWorker = () => {
  const worker = vi.fn(async () => undefined);
  const ready = Promise.resolve({ showNotification: worker });
  vi.stubGlobal('navigator', { serviceWorker: { ready } });
  return Object.assign(worker, { ready });
};

describe('showNotification', () => {
  it('shows a page notification that opens the run on click', () => {
    const page = stubPageNotification();
    const onOpen = vi.fn();

    showNotification({ notification, onOpen });
    page.click();

    expect(page.shown).toHaveBeenCalledWith('login.md needs you', expect.anything());
    expect(onOpen).toHaveBeenCalledWith('/?run=a');
  });

  it('shows a plain notification where actions are not supported', () => {
    const page = stubPageNotification();
    const worker = stubWorker();

    showNotification({ notification, onOpen: vi.fn() });

    expect(page.shown).toHaveBeenCalledWith('login.md needs you', {
      body: 'Failed: Boom',
      tag: 'run-a',
      icon: expect.any(String),
    });
    expect(worker).not.toHaveBeenCalled();
  });

  it('opens triage mode from a plain grouped notification', () => {
    const page = stubPageNotification();
    const onOpen = vi.fn();

    showNotification({ notification: grouped, onOpen });
    page.click();

    expect(onOpen).toHaveBeenCalledWith(TRIAGE_URL);
  });

  it('carries the recommended step and Open where actions are supported', async () => {
    const page = stubPageNotification(2);
    const worker = stubWorker();

    showNotification({ notification, onOpen: vi.fn() });
    await worker.ready;

    expect(page.shown).not.toHaveBeenCalled();
    expect(worker).toHaveBeenCalledWith('login.md needs you', {
      body: 'Failed: Boom',
      tag: 'run-a',
      icon: expect.any(String),
      data: { url: '/?run=a', runId: 'a', step: 'retry' },
      actions: [
        { action: 'retry', title: 'Retry' },
        { action: 'open', title: 'Open' },
      ],
    });
  });

  it('gives a grouped notification one action that opens triage mode', async () => {
    stubPageNotification(2);
    const worker = stubWorker();

    showNotification({ notification: grouped, onOpen: vi.fn() });
    await worker.ready;

    expect(worker).toHaveBeenCalledWith(
      '3 runs need you',
      expect.objectContaining({
        data: { url: TRIAGE_URL, runId: null, step: null },
        actions: [{ action: 'open', title: 'Triage' }],
      }),
    );
  });

  it('falls back to the service worker where the page cannot show one, as in an installed app', async () => {
    vi.stubGlobal(
      'Notification',
      class {
        constructor() {
          throw new TypeError('Illegal constructor');
        }
        close() {
          return undefined;
        }
      },
    );
    const worker = stubWorker();

    showNotification({ notification, onOpen: vi.fn() });
    await worker.ready;

    expect(worker).toHaveBeenCalledWith('login.md needs you', {
      body: 'Failed: Boom',
      tag: 'run-a',
      icon: expect.any(String),
      data: { url: '/?run=a', runId: 'a', step: 'retry' },
    });
  });
});
