import type { Proposal } from './types.ts';

type Raw = Readonly<Record<string, unknown>>;

const list = (value: unknown): readonly string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const record = (value: unknown): Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {};

const FIELDS = ['setup', 'copyToWorktree'] as const;

// The existing values stay; only the proposed entries it lacks are added, and each is listed.
export const mergeConfig = ({ existing, proposal }: { existing: Raw; proposal: Proposal }) => {
  const additions = FIELDS.map((field) => ({
    field,
    added: proposal[field].filter((entry) => !list(existing[field]).includes(entry)),
  })).filter(({ added }) => added.length > 0);
  const checksAdded = existing.checks === undefined ? proposal.checks : [];
  const all = [...additions, { field: 'checks' as const, added: checksAdded }].filter(
    ({ added }) => added.length > 0,
  );
  const next = all.reduce<Raw>(
    (raw, { field, added }) => ({ ...raw, [field]: [...list(raw[field]), ...added] }),
    existing,
  );
  return {
    next: all.length === 0 ? existing : next,
    changes: all.flatMap(({ field, added }) => added.map((entry) => `+ ${field}: ${entry}`)),
  };
};

const known = (current: unknown) => (Array.isArray(current) ? (current as readonly number[]) : []);

const union = ({ current, ports }: { current: unknown; ports: readonly number[] }) => [
  ...known(current),
  ...ports.filter((port) => !known(current).includes(port)),
];

// The project config with the ports in sandbox.hostPorts, or the same config when all are there.
export const withProjectHostPorts = ({ raw, ports }: { raw: Raw; ports: readonly number[] }) => {
  const sandbox = record(raw.sandbox);
  const hostPorts = union({ current: sandbox.hostPorts, ports });
  return hostPorts.length === known(sandbox.hostPorts).length
    ? raw
    : { ...raw, sandbox: { ...sandbox, hostPorts } };
};

// The machine config with the ports allowed; a sandbox kind written as a string keeps its kind.
export const withMachineHostPorts = ({ raw, ports }: { raw: Raw; ports: readonly number[] }) => {
  const sandbox = typeof raw.sandbox === 'string' ? { kind: raw.sandbox } : record(raw.sandbox);
  return {
    ...raw,
    sandbox: { ...sandbox, hostPorts: union({ current: sandbox.hostPorts, ports }) },
  };
};

// Whether the project config already asks for the VM mode.
export const asksForVm = (raw: Raw): boolean => record(raw.sandbox).vm === true;

// The project config with sandbox.vm set, beside the other sandbox keys.
export const withProjectVm = (raw: Raw) => ({
  ...raw,
  sandbox: { ...record(raw.sandbox), vm: true },
});
