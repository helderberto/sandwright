import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { LOG_ROWS } from './constants.ts';

interface LogPaneProps {
  readonly rows: readonly string[];
  readonly follow: boolean;
  readonly logTop: number;
}

// The log rows in view, from logTop.
export const LogPane = ({ rows, follow, logTop }: LogPaneProps) =>
  h(
    Box,
    { flexDirection: 'column', marginTop: 1 },
    h(Text, { bold: true }, follow ? 'Log · following' : 'Log'),
    ...(rows.length === 0
      ? [h(Text, { key: 'none', dimColor: true }, 'No log yet.')]
      : rows
          .slice(logTop, logTop + LOG_ROWS)
          .map((row, i) => h(Text, { key: logTop + i, wrap: 'truncate-end' }, row))),
  );
