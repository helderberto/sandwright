import { dirname, join } from 'node:path';
import { z } from 'zod';
import { DEVICE_ACTIONS, DEVICE_ACTIONS_KEPT } from './constants.ts';
import { readJson, writeJson } from './device-store.ts';
import type { DeviceAction, DeviceFiles } from './types.ts';

const ACTIONS = z.object({
  actions: z.array(
    z.object({
      runId: z.string(),
      action: z.enum(DEVICE_ACTIONS),
      device: z.string(),
      at: z.string(),
    }),
  ),
});

// Beside the devices file. Run records get rewritten by the runs themselves, so it lives apart.
const actionsFile = (files: DeviceFiles) => join(dirname(files.devicesFile), 'device-actions.json');

export const readDeviceActions = (files: DeviceFiles): readonly DeviceAction[] =>
  ACTIONS.safeParse(readJson(actionsFile(files))).data?.actions ?? [];

export const recordDeviceAction = ({ files, entry }: { files: DeviceFiles; entry: DeviceAction }) =>
  writeJson({
    path: actionsFile(files),
    value: { actions: [...readDeviceActions(files), entry].slice(-DEVICE_ACTIONS_KEPT) },
  });
