const KINDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// The package names a package.json depends on, or none when it isn't readable.
export const packageDependencies = (json: string): readonly string[] => {
  try {
    const parsed: unknown = JSON.parse(json);
    return isRecord(parsed)
      ? KINDS.flatMap((kind) => {
          const group = parsed[kind];
          return isRecord(group) ? Object.keys(group) : [];
        })
      : [];
  } catch {
    return [];
  }
};
