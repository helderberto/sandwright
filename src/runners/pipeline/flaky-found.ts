import type { FlakyTest } from '#/shared';

export const noCommands = { failure: null, flaky: [] } as const;

export const flakyOf = (flaky: readonly FlakyTest[]) => (flaky.length === 0 ? {} : { flaky });

export const withFlaky = ({
  seen,
  found,
}: {
  seen: readonly FlakyTest[];
  found: readonly FlakyTest[];
}) => [...seen, ...found.filter((test) => !seen.some(({ file }) => file === test.file))];
