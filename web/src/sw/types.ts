// The web tsconfig loads the DOM lib, not WebWorker, so the worker names the parts it uses.
export interface ExtendableEvent extends Event {
  readonly waitUntil: (promise: Promise<unknown>) => void;
}

export interface FetchEvent extends ExtendableEvent {
  readonly request: Request;
  readonly respondWith: (response: Promise<Response>) => void;
}

export interface NotificationEvent extends ExtendableEvent {
  readonly notification: Notification;
  // The action button tapped, or empty for the notification itself.
  readonly action: string;
}

export interface PushEvent extends ExtendableEvent {
  readonly data: { readonly text: () => string } | null;
}

export interface WindowClient {
  readonly url: string;
  readonly focus: () => Promise<WindowClient>;
  readonly navigate: (url: string) => Promise<WindowClient | null>;
  readonly postMessage: (message: unknown) => void;
}

export interface WorkerScope {
  readonly location: Location;
  readonly caches: CacheStorage;
  readonly clients: {
    readonly claim: () => Promise<void>;
    readonly matchAll: (options: { readonly type: 'window' }) => Promise<readonly WindowClient[]>;
    readonly openWindow: (url: string) => Promise<WindowClient | null>;
  };
  readonly registration: {
    readonly showNotification: (
      title: string,
      options: {
        readonly body: string;
        readonly tag: string;
        readonly data: { readonly url: string };
      },
    ) => Promise<void>;
  };
  readonly skipWaiting: () => Promise<void>;
  readonly addEventListener: {
    (type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void;
    (type: 'fetch', listener: (event: FetchEvent) => void): void;
    (type: 'notificationclick', listener: (event: NotificationEvent) => void): void;
    (type: 'push', listener: (event: PushEvent) => void): void;
  };
}
