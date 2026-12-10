import { basename } from 'node:path';
import type { Stack } from '#/shared';

const markerRegExp = (marker: string) =>
  new RegExp(
    `^${marker
      .split('*')
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('[^/]*')}$`,
  );

// The stacks whose marker file the repo holds, at any depth, in table order.
export const matchStacks = ({
  stacks,
  files,
}: {
  stacks: readonly Stack[];
  files: readonly string[];
}): readonly Stack[] => {
  const names = files.map((file) => basename(file));
  return stacks.filter(({ markers }) =>
    markers.some((marker) => {
      const pattern = markerRegExp(marker);
      return names.some((name) => pattern.test(name));
    }),
  );
};
