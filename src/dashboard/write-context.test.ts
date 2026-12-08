import type { ActionDeps } from '#/actions';
import { deviceCsrf, type Device } from '#/devices';
import { writeContext } from './write-context.ts';

const csrfToken = ['csrf', 'f'.repeat(24)].join('-');

const device: Device = {
  id: 'a1b2c3d4',
  name: 'iPhone',
  tokenHash: 'f'.repeat(64),
  pairedAt: '2026-12-07T10:00:00.000Z',
  lastSeenAt: '2026-12-07T10:00:00.000Z',
  expiresAt: '2027-01-06T10:00:00.000Z',
};

const deps = {} as ActionDeps;

const sinks = () => ({ deps, record: vi.fn(), now: () => Date.parse('2026-12-08T10:00:00.000Z') });

const route = { action: 'continue', id: 'sandwright-a' } as const;

describe('writeContext', () => {
  it("holds this machine to the loopback guard: a device's origin is refused", () => {
    const context = writeContext(
      {
        headers: { origin: 'http://my-mac.local:4477', 'x-sandwright-csrf': csrfToken },
        route,
        port: 4477,
        csrfToken,
        device: null,
      },
      sinks(),
    );

    expect(context.refusal).toEqual({ status: 403, error: 'Forbidden' });
    expect(context.onDone).toBeUndefined();
  });

  it('records the device once its action goes through', () => {
    const into = sinks();
    const context = writeContext(
      {
        headers: {
          host: 'my-mac.local:4477',
          origin: 'http://my-mac.local:4477',
          'content-type': 'application/json',
          'x-sandwright-csrf': deviceCsrf({ secret: csrfToken, deviceId: device.id }),
        },
        route,
        port: 4477,
        csrfToken,
        device,
      },
      into,
    );

    context.onDone?.();

    expect(context.refusal).toBeNull();
    expect(into.record).toHaveBeenCalledWith({
      runId: 'sandwright-a',
      action: 'continue',
      device: 'iPhone',
      at: '2026-12-08T10:00:00.000Z',
    });
  });

  it('records nothing for a refused device write', () => {
    const context = writeContext(
      { headers: {}, route: { ...route, action: 'discard' }, port: 4477, csrfToken, device },
      sinks(),
    );

    expect(context.refusal).toEqual({ status: 403, error: 'Forbidden' });
    expect(context.onDone).toBeUndefined();
  });
});
