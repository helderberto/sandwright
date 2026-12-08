import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { runTitle, type RunRecord } from '#/run-view';
import { shortRunId, statusLabel } from '#/shared';
import { STATUS_GLYPHS } from './glyphs.ts';
import { stripControl } from './strip-control.ts';

const line = (text: string) => h(Text, { key: text, wrap: 'truncate-end' }, text);

export const RunPane = ({ run, color }: { readonly run: RunRecord; readonly color: boolean }) => {
  const glyph = STATUS_GLYPHS[run.status];
  return h(
    Box,
    { flexDirection: 'column', marginTop: 1 },
    h(Text, { bold: true, wrap: 'truncate-end' }, stripControl(runTitle(run))),
    h(
      Text,
      { wrap: 'truncate-end' },
      h(Text, color ? { color: glyph.color } : {}, glyph.mark),
      ` ${statusLabel(run)} · ${shortRunId(run.id)} · ${stripControl(run.branch)}`,
    ),
    ...(run.error === null ? [] : [line(stripControl(run.error))]),
  );
};
