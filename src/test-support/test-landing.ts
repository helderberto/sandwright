import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';

// Where a batch lands its runs, with default labels and settings and no secrets.
export const testLanding = ({
  tools,
  merge,
}: {
  tools: { gh: Exec; git: Exec };
  merge: boolean;
}) => ({
  tools,
  secrets: [],
  labels: DEFAULT_LABEL_NAMES,
  settings: DEFAULT_SETTINGS,
  merge,
});
