import { disableReportPush, enableReportPush, readReportPush } from './report-push';

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  toJSON: () => ({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    keys: { p256dh: 'k', auth: 'a' },
  }),
  unsubscribe: vi.fn(async () => true),
};

const registration = (existing: typeof subscription | null = null) => ({
  pushManager: {
    getSubscription: vi.fn(async () => existing),
    subscribe: vi.fn(async () => subscription),
  },
});

const server = (status = 200) =>
  vi.fn<typeof fetch>(async (url) =>
    String(url) === '/api/push/key'
      ? Response.json({ publicKey: Buffer.from([4, 1, 2, 3]).toString('base64url') })
      : new Response('{}', { status }),
  );

describe('report push', () => {
  it('reads whether this browser is subscribed', async () => {
    expect(await readReportPush(registration())).toBe('off');
    expect(await readReportPush(registration(subscription))).toBe('on');
  });

  it('subscribes with the key the server gives, then hands the subscription over', async () => {
    const reg = registration();
    const fetchImpl = server();

    const state = await enableReportPush({ registration: reg, token: 'page-token', fetchImpl });

    expect(state).toBe('on');
    expect(reg.pushManager.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: new Uint8Array([4, 1, 2, 3]),
    });
    const [, init] = fetchImpl.mock.calls[1] as unknown as [string, RequestInit];
    expect(fetchImpl.mock.calls[1]?.[0]).toBe('/api/push/subscribe');
    expect(init.headers).toMatchObject({ 'x-sandwright-csrf': 'page-token' });
    expect(JSON.parse(init.body as string)).toEqual(subscription.toJSON());
  });

  it('undoes the browser subscription when the server refuses it', async () => {
    const state = await enableReportPush({
      registration: registration(),
      token: null,
      fetchImpl: server(403),
    });

    expect(state).toBe('failed');
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });

  it('reads a refused permission as denied', async () => {
    const reg = registration();
    reg.pushManager.subscribe.mockRejectedValue(new DOMException('no', 'NotAllowedError'));

    expect(await enableReportPush({ registration: reg, token: null, fetchImpl: server() })).toBe(
      'denied',
    );
  });

  it('tells the server before it drops the subscription', async () => {
    const fetchImpl = server();

    expect(
      await disableReportPush({ registration: registration(subscription), token: 't', fetchImpl }),
    ).toBe('off');

    expect(fetchImpl.mock.calls[0]?.[0]).toBe('/api/push/unsubscribe');
    expect(subscription.unsubscribe).toHaveBeenCalled();
  });
});
