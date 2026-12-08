import type { IncomingHttpHeaders } from 'node:http';
import type { ActionDeps } from '#/actions';
import type { Device, DeviceAction } from '#/devices';
import { guardDeviceWrite, isDeviceAction } from './device-guard.ts';
import type { WriteAction } from './route.ts';
import type { WriteContext } from './serve-write.ts';
import { guardWrite } from './write-guard.ts';

export interface WriteRequestInfo {
  readonly headers: IncomingHttpHeaders;
  readonly route: { readonly action: WriteAction; readonly id: string };
  readonly port: number;
  readonly csrfToken: string;
  // The paired device writing, or null for this machine.
  readonly device: Device | null;
}

export interface WriteSinks {
  readonly deps: ActionDeps;
  readonly record: (entry: DeviceAction) => void;
  readonly now: () => number;
}

// The machine's write guard, or a device's, which also records the device on the run.
export const writeContext = (info: WriteRequestInfo, sinks: WriteSinks): WriteContext => {
  const { headers, route, port, csrfToken, device } = info;
  const { deps } = sinks;
  if (device === null) {
    return { refusal: guardWrite({ headers, port, csrfToken, lan: false }), deps };
  }
  const refusal = guardDeviceWrite({ headers, csrfToken, device, action: route.action });
  const { action } = route;
  if (refusal !== null || !isDeviceAction(action)) {
    return { refusal, deps };
  }
  return {
    refusal,
    deps,
    onDone: () => {
      sinks.record({
        runId: route.id,
        action,
        device: device.name,
        at: new Date(sinks.now()).toISOString(),
      });
    },
  };
};
