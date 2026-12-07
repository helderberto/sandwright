import { showNotification } from './show-notification';

const notification = {
  title: 'login.md needs you',
  body: 'Failed: Boom',
  tag: 'run-a',
  runId: 'a',
  attention: true,
};

describe('showNotification', () => {
  it('shows a page notification that opens the run on click', () => {
    const shown = vi.fn();
    const listeners = new Map<string, () => void>();
    vi.stubGlobal(
      'Notification',
      class {
        constructor(title: string) {
          shown(title);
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
    const onOpen = vi.fn();

    showNotification({ notification, onOpen });
    listeners.get('click')?.();

    expect(shown).toHaveBeenCalledWith('login.md needs you');
    expect(onOpen).toHaveBeenCalledWith('a');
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
    const worker = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', {
      serviceWorker: { ready: Promise.resolve({ showNotification: worker }) },
    });

    showNotification({ notification, onOpen: vi.fn() });
    await vi.waitFor(() => {
      expect(worker).toHaveBeenCalled();
    });

    expect(worker).toHaveBeenCalledWith('login.md needs you', {
      body: 'Failed: Boom',
      tag: 'run-a',
      icon: expect.any(String),
      data: { url: '/?run=a' },
    });
  });
});
