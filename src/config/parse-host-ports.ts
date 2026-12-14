import { BRIDGE_PORT } from '#/sandbox';
import { MACHINE_FILE, PROJECT_FILE } from './constants.ts';
import { asRecord, rejectUnknownKeys, requireList } from './parse-fields.ts';

const parsePortList = ({ file, value }: { file: string; value: unknown }): readonly number[] => {
  return requireList({ file, path: 'sandbox.hostPorts', value: value ?? [] }).map((port, i) => {
    if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65_535) {
      throw new Error(
        `${file}: sandbox.hostPorts[${i}] must be a port from 1 to 65535, got ${JSON.stringify(port)}`,
      );
    }
    if (port === BRIDGE_PORT) {
      throw new Error(
        `${file}: sandbox.hostPorts[${i}]: ${port} is the sandbox's proxy bridge port`,
      );
    }
    return port;
  });
};

export const parseHostPorts = (value: unknown): readonly number[] => {
  const raw = asRecord({ file: PROJECT_FILE, path: 'sandbox', value });
  rejectUnknownKeys({ file: PROJECT_FILE, raw, allowed: ['hostPorts', 'vm', 'mach', 'iokit'] });
  return parsePortList({ file: PROJECT_FILE, value: raw.hostPorts });
};

const parseVm = ({
  file,
  value,
  always,
}: {
  file: string;
  value: unknown;
  always: boolean;
}): boolean | 'always' => {
  if (typeof value === 'boolean') {
    return value;
  }
  if (always && value === 'always') {
    return 'always';
  }
  throw new Error(
    `${file}: sandbox.vm must be ${always ? 'true, false or "always"' : 'true or false'}, got ${JSON.stringify(value)}`,
  );
};

// A project asks for VM mode. The machine file decides whether it gets it.
export const parseProjectVm = (value: unknown): boolean | undefined => {
  const raw = asRecord({ file: PROJECT_FILE, path: 'sandbox', value });
  const vm =
    raw.vm === undefined
      ? undefined
      : parseVm({ file: PROJECT_FILE, value: raw.vm, always: false });
  return vm === 'always' ? undefined : vm;
};

// The machine file's sandbox is a name, or an object with the name and the ports projects may open.
export const parseMachineSandbox = (value: unknown) => {
  const raw = asRecord({ file: MACHINE_FILE, path: 'sandbox', value });
  rejectUnknownKeys({
    file: MACHINE_FILE,
    raw,
    allowed: ['kind', 'hostPorts', 'vm', 'mach', 'iokit'],
  });
  return {
    kind: raw.kind,
    hostPorts:
      raw.hostPorts === undefined
        ? undefined
        : parsePortList({ file: MACHINE_FILE, value: raw.hostPorts }),
    vm:
      raw.vm === undefined
        ? undefined
        : parseVm({ file: MACHINE_FILE, value: raw.vm, always: true }),
  };
};
