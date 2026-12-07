const FNV_OFFSET = 0x81_1c_9d_c5;
const FNV_PRIME = 0x01_00_01_93;
const LENGTH = 6;
const SPACE = 36 ** LENGTH;

// FNV-1a: pure and synchronous, so the CLI and the dashboard derive the same id.
const fnv1a = (text: string) =>
  [...text].reduce(
    (hash, char) => Math.imul(hash ^ (char.codePointAt(0) ?? 0), FNV_PRIME) >>> 0,
    FNV_OFFSET,
  );

// A run's short id: 6 characters derived from its full id, so it never changes.
export const shortRunId = (id: string): string =>
  (fnv1a(id) % SPACE).toString(36).padStart(LENGTH, '0');
