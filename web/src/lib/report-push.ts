import { CSRF_HEADER } from './post-action';

export type ReportPushState = 'off' | 'on' | 'denied' | 'failed';

interface BrowserSubscription {
  readonly toJSON: () => unknown;
  readonly unsubscribe: () => Promise<boolean>;
}

export interface PushRegistration {
  readonly pushManager: {
    readonly getSubscription: () => Promise<BrowserSubscription | null>;
    readonly subscribe: (options: {
      readonly userVisibleOnly: true;
      readonly applicationServerKey: Uint8Array<ArrayBuffer>;
    }) => Promise<BrowserSubscription>;
  };
}

interface Deps {
  readonly registration: PushRegistration;
  // The page's write token. Null on a page that has none, such as one behind a tunnel.
  readonly token: string | null;
  readonly fetchImpl?: typeof fetch;
}

const toBytes = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) =>
    char.charCodeAt(0),
  );

export const readReportPush = async (registration: PushRegistration): Promise<ReportPushState> =>
  (await registration.pushManager.getSubscription()) === null ? 'off' : 'on';

const post = async ({
  path,
  body,
  token,
  fetchImpl = fetch,
}: {
  path: string;
  body: unknown;
  token: string | null;
  fetchImpl?: typeof fetch;
}) =>
  fetchImpl(path, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token === null ? {} : { [CSRF_HEADER]: token }),
    },
    body: JSON.stringify(body),
  });

// Subscribes this browser to the morning report, and tells the server where to send it.
export const enableReportPush = async ({
  registration,
  token,
  fetchImpl = fetch,
}: Deps): Promise<ReportPushState> => {
  try {
    const { publicKey } = (await (await fetchImpl('/api/push/key')).json()) as {
      readonly publicKey: string;
    };
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: toBytes(publicKey),
    });
    const sent = await post({
      path: '/api/push/subscribe',
      body: subscription.toJSON(),
      token,
      fetchImpl,
    });
    if (!sent.ok) {
      await subscription.unsubscribe();
      return 'failed';
    }
    return 'on';
  } catch (error) {
    return error instanceof DOMException && error.name === 'NotAllowedError' ? 'denied' : 'failed';
  }
};

export const disableReportPush = async ({
  registration,
  token,
  fetchImpl = fetch,
}: Deps): Promise<ReportPushState> => {
  const subscription = await registration.pushManager.getSubscription();
  if (subscription !== null) {
    const { endpoint } = subscription.toJSON() as { readonly endpoint: string };
    await post({ path: '/api/push/unsubscribe', body: { endpoint }, token, fetchImpl }).catch(
      () => undefined,
    );
    await subscription.unsubscribe();
  }
  return 'off';
};
