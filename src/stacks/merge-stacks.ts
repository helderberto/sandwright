import type { Stack } from '#/shared';

export interface DroppedPath {
  readonly stack: string;
  readonly path: string;
}

const byName = (layers: readonly (readonly Stack[])[]) =>
  layers.reduce<readonly Stack[]>(
    (all, layer) =>
      layer.reduce(
        (merged, stack) =>
          merged.some(({ name }) => name === stack.name)
            ? merged.map((one) => (one.name === stack.name ? stack : one))
            : [...merged, stack],
        all,
      ),
    [],
  );

// The built-in table, then the machine's stacks, then the project's, each replacing one of the
// same name. The machine is the ceiling: a project may only name toolchain paths that the
// built-ins or the machine file already name.
export const mergeStacks = ({
  builtIn,
  machine,
  project,
}: {
  builtIn: readonly Stack[];
  machine: readonly Stack[];
  project: readonly Stack[];
}): { readonly stacks: readonly Stack[]; readonly dropped: readonly DroppedPath[] } => {
  const allowed = new Set([...builtIn, ...machine].flatMap(({ toolchainPaths }) => toolchainPaths));
  const capped = project.map((stack) => ({
    ...stack,
    toolchainPaths: stack.toolchainPaths.filter((path) => allowed.has(path)),
  }));
  return {
    stacks: byName([builtIn, machine, capped]),
    dropped: project.flatMap((stack) =>
      stack.toolchainPaths
        .filter((path) => !allowed.has(path))
        .map((path) => ({ stack: stack.name, path })),
    ),
  };
};
