import { existsSync, readFileSync, realpathSync, symlinkSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';

export interface AgentLink {
  readonly name: string;
  readonly target: string;
}

export interface AgentInstall {
  readonly readOnly: readonly string[];
  readonly links: readonly AgentLink[];
}

const NODE_MODULES = `${sep}node_modules${sep}`;

const resolveOn = ({ bin, entries }: { bin: string; entries: readonly string[] }) => {
  const found = entries.map((entry) => join(entry, bin)).find((path) => existsSync(path));
  return found === undefined ? null : realpathSync(found);
};

// A package's dependencies sit beside it in the node_modules folder, so that folder is its install.
const installFolder = (real: string) => {
  const at = real.lastIndexOf(NODE_MODULES);
  return at === -1 ? dirname(real) : real.slice(0, at + NODE_MODULES.length - 1);
};

// The interpreter a `#!/usr/bin/env <name>` script names, such as node. Null for any other first line.
const interpreterOf = (real: string) => {
  try {
    const first = readFileSync(real, 'utf8').slice(0, 256).split('\n')[0] ?? '';
    return /^#!\s*\/usr\/bin\/env\s+(\S+)\s*$/.exec(first)?.[1] ?? null;
  } catch {
    return null;
  }
};

const installOf = ({
  bin,
  entries,
  refusal,
}: {
  bin: string;
  entries: readonly string[];
  refusal: (path: string) => string | null;
}): AgentInstall => {
  const real = resolveOn({ bin, entries });
  if (real === null) {
    return { readOnly: [], links: [] };
  }
  const folder = installFolder(real);
  return refusal(folder) === null
    ? { readOnly: [folder], links: [{ name: bin, target: real }] }
    : { readOnly: [], links: [] };
};

// The agent's binary, its install folder and the interpreter it needs, each reachable from the sandbox PATH
// even when it lives under the home, where the PATH folder itself can't be mounted.
export const agentInstall = ({
  agentBin,
  entries,
  refusal,
}: {
  agentBin: string;
  entries: readonly string[];
  refusal: (path: string) => string | null;
}): AgentInstall => {
  const agent = installOf({ bin: agentBin, entries, refusal });
  const real = agent.links[0]?.target;
  const interpreter = real === undefined ? null : interpreterOf(real);
  const needed = interpreter === null ? agent : installOf({ bin: interpreter, entries, refusal });
  return interpreter === null
    ? agent
    : {
        readOnly: [...agent.readOnly, ...needed.readOnly],
        links: [...agent.links, ...needed.links],
      };
};

// Puts each link in the run's own bin, which the sandbox puts first on PATH.
export const linkInto = ({ bin, links }: { bin: string; links: readonly AgentLink[] }) => {
  links.forEach(({ name, target }) => {
    symlinkSync(target, join(bin, name));
  });
};
