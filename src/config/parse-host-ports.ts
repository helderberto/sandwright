import { PROJECT_FILE } from './constants.ts';
import { asRecord, rejectUnknownKeys } from './parse-fields.ts';

export const parseHostPorts = (value: unknown): readonly number[] => {
  const raw = asRecord({ file: PROJECT_FILE, path: 'sandbox', value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: ['hostPorts'] });
  const list = raw.hostPorts ?? [];
  if (!Array.isArray(list)) {
    throw new Error(`${PROJECT_FILE}: sandbox.hostPorts must be a list`);
  }
  return list.map((port, i) => {
    if (!Number.isInteger(port) || port < 1 || port > 65_535) {
      throw new Error(
        `${PROJECT_FILE}: sandbox.hostPorts[${i}] must be a port from 1 to 65535, got ${JSON.stringify(port)}`,
      );
    }
    return port;
  });
};
