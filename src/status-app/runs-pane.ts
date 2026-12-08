import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { runTitle, tabCounts, type RunRecord } from '#/run-view';
import { shortRunId, statusLabel } from '#/shared';
import { RUN_ROWS, STATUS_TABS, TAB_LABELS } from './constants.ts';
import { STATUS_GLYPHS } from './glyphs.ts';
import { projectRuns, visibleRuns } from './select.ts';
import { stripControl } from './strip-control.ts';
import type { ViewState } from './types.ts';

export const tabsText = (state: ViewState): string => {
  const counts = tabCounts(projectRuns(state));
  return STATUS_TABS.map((tab, i) => {
    const text = `${i + 1} ${TAB_LABELS[tab]} ${counts[tab]}`;
    return tab === state.tab ? `[${text}]` : ` ${text} `;
  }).join(' ');
};

// The rows around the selected run, so it stays in view.
export const rowWindow = ({
  runs,
  runId,
}: {
  readonly runs: readonly RunRecord[];
  readonly runId: string | null;
}): readonly RunRecord[] => {
  const index = Math.max(
    0,
    runs.findIndex((run) => run.id === runId),
  );
  const start = Math.max(0, Math.min(index - Math.floor(RUN_ROWS / 2), runs.length - RUN_ROWS));
  return runs.slice(start, start + RUN_ROWS);
};

const RunRow = ({
  run,
  selected,
  color,
}: {
  run: RunRecord;
  selected: boolean;
  color: boolean;
}) => {
  const glyph = STATUS_GLYPHS[run.status];
  return h(
    Text,
    { wrap: 'truncate-end', inverse: selected },
    `${selected ? '›' : ' '} `,
    h(Text, color ? { color: glyph.color } : {}, glyph.mark),
    ` ${shortRunId(run.id)}  ${stripControl(runTitle(run))}  ${statusLabel(run)}`,
  );
};

interface RunsProps {
  readonly state: ViewState;
  readonly color: boolean;
  readonly focused: boolean;
}

export const RunsPane = ({ state, color, focused }: RunsProps) => {
  const runs = visibleRuns(state);
  return h(
    Box,
    { flexDirection: 'column', flexGrow: 1 },
    h(Text, { bold: focused, underline: focused, wrap: 'truncate-end' }, tabsText(state)),
    ...(runs.length === 0
      ? [h(Text, { key: 'none', dimColor: true }, 'No runs here.')]
      : rowWindow({ runs, runId: state.runId }).map((run) =>
          h(RunRow, { key: run.id, run, selected: run.id === state.runId, color }),
        )),
  );
};
