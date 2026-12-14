import { isAbsolute, normalize } from 'node:path';
import { anchorsOf } from './anchors.ts';
import {
  BASE_RULES,
  ENGINE_SOCKETS,
  IOKIT_CLASS,
  MACH_NAME,
  MACH_SERVICES,
  SYSCTLS,
  SYSCTL_PREFIXES,
  SYSTEM_READS,
} from './seatbelt-constants.ts';
import type { NetworkRule, Profile, ProfileSpec } from './seatbelt-types.ts';

interface Named {
  readonly key: string;
  readonly value: string;
}

const named = ({ prefix, values }: { prefix: string; values: readonly string[] }): Named[] =>
  values.map((value, index) => ({ key: `${prefix}${index}`, value }));

const param = (item: Named) => `(param "${item.key}")`;

const each = ({ values, wrap }: { values: readonly string[]; wrap: (value: string) => string }) =>
  values.map(wrap).join(' ');

const loopbackRule = (port: number) => {
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error(`${port} is not a port`);
  }
  return `(allow network-outbound (remote ip "localhost:${port}"))`;
};

const networkRules = ({
  network,
  hostPorts,
}: {
  network: NetworkRule;
  hostPorts: readonly number[];
}): readonly string[] => [network.port, ...hostPorts].map(loopbackRule);

// A relative path or a `..` would match somewhere else than the caller meant: the paths must be real.
const checkedPath = (path: string) => {
  if (!isAbsolute(path) || path !== normalize(path)) {
    throw new Error(`"${path}" is not a normalized absolute path`);
  }
  if (path === '/') {
    throw new Error('"/" would open the whole disk');
  }
  return path;
};

const checkedMach = (name: string) => {
  if (!MACH_NAME.test(name)) {
    throw new Error(`"${name}" is not a Mach service name`);
  }
  return name;
};

const checkedIokit = (name: string) => {
  if (!IOKIT_CLASS.test(name)) {
    throw new Error(`"${name}" is not an IOKit class name`);
  }
  return name;
};

const machMatcher = (name: string) => (name.endsWith('*') ? 'global-name-prefix' : 'global-name');

const machRule = ({ operation, item, name }: { operation: string; item: Named; name: string }) =>
  `(allow ${operation} (${machMatcher(name)} ${param(item)}))`;

// A name ending in `*` matches a prefix: the star stays out of the parameter.
const machNamed = ({ prefix, values }: { prefix: string; values: readonly string[] }) =>
  named({ prefix, values: values.map(checkedMach).map((name) => name.replace(/\*$/, '')) });

// The profile as a pure function of plain data. Paths ride in as parameters, so no folder name
// can add a rule. Denies come last: a later allow can't reopen them.
export const buildProfile = (spec: ProfileSpec): Profile => {
  const reads = named({ prefix: 'R', values: spec.readOnly.map(checkedPath) });
  const writes = named({ prefix: 'W', values: spec.writable.map(checkedPath) });
  const files = named({ prefix: 'F', values: spec.writableFiles.map(checkedPath) });
  const locks = named({ prefix: 'L', values: files.map(({ value }) => `${value}.lock`) });
  const protectedPaths = named({ prefix: 'P', values: spec.protectedPaths.map(checkedPath) });
  const anchors = named({
    prefix: 'A',
    values: anchorsOf({ roots: spec.writable, protectedPaths: spec.protectedPaths }),
  });
  const masks = named({ prefix: 'G', values: spec.masked.map(checkedPath) });
  const mach = machNamed({ prefix: 'M', values: spec.machServices });
  const registered = machNamed({ prefix: 'N', values: spec.machRegister });
  const iokit = named({ prefix: 'K', values: spec.iokitClasses.map(checkedIokit) });
  const text = [
    '(version 1)',
    '(deny default)',
    BASE_RULES,
    `(allow file-read* ${each({ values: SYSTEM_READS, wrap: (path) => `(subpath "${path}")` })})`,
    ...[...reads, ...writes].map((item) => `(allow file-read* (subpath ${param(item)}))`),
    ...writes.map((item) => `(allow file-write* (subpath ${param(item)}))`),
    ...files.map(
      (item, index) =>
        `(allow file-write* (literal ${param(item)}) (literal ${param(locks[index] ?? item)}))`,
    ),
    `(allow sysctl-read ${each({ values: SYSCTLS, wrap: (name) => `(sysctl-name "${name}")` })} ${each({ values: SYSCTL_PREFIXES, wrap: (prefix) => `(sysctl-name-prefix "${prefix}")` })})`,
    `(allow mach-lookup ${each({ values: MACH_SERVICES, wrap: (name) => `(global-name "${name}")` })})`,
    ...mach.map((item, index) =>
      machRule({ operation: 'mach-lookup', item, name: spec.machServices[index] ?? '' }),
    ),
    ...registered.map((item, index) =>
      machRule({ operation: 'mach-register', item, name: spec.machRegister[index] ?? '' }),
    ),
    ...iokit.map((item) => `(allow iokit-open (iokit-user-client-class ${param(item)}))`),
    ...networkRules(spec),
    '(allow network-bind (local udp "localhost:*"))',
    ...protectedPaths.map((item) => `(deny file-write* (subpath ${param(item)}))`),
    ...masks.map((item) => `(deny file-read* (subpath ${param(item)}))`),
    ...anchors.map((item) => `(deny file-write-unlink (literal ${param(item)}))`),
    `(deny network-outbound (remote unix-socket (path-regex ${each({ values: ENGINE_SOCKETS, wrap: (pattern) => `#"${pattern}"` })})))`,
    '(deny mach-lookup (xpc-service-name-prefix ""))',
    '(deny system-fcntl (fcntl-command 80) (fcntl-command 110))',
  ].join('\n');
  return {
    text,
    params: Object.fromEntries(
      [
        ...reads,
        ...writes,
        ...files,
        ...locks,
        ...protectedPaths,
        ...masks,
        ...anchors,
        ...mach,
        ...registered,
        ...iokit,
      ].map((item) => [item.key, item.value]),
    ),
  };
};
