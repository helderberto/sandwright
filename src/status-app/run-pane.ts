import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { nextStep, runTitle, type RunRecord } from '#/run-view';
import { explainError, shortRunId, statusLabel } from '#/shared';
import { STATUS_GLYPHS } from './glyphs.ts';
import { LogPane } from './log-pane.ts';
import { stripControl } from './strip-control.ts';
import type { RunLog } from './types.ts';

const line = (text: string) => h(Text, { key: text, wrap: 'truncate-end' }, text);

const reasonLines = (run: RunRecord): readonly string[] => {
  const cause =
    run.error === null
      ? null
      : explainError({ error: run.error, budget: run.batch?.budget, prUrl: run.prUrl });
  const step = nextStep(run);
  const reason =
    cause === null
      ? []
      : [
          `Reason: ${stripControl(cause.title)}`,
          ...(cause.explanation === null ? [] : [cause.explanation]),
        ];
  const next = step?.hint ?? cause?.action;
  return [
    ...reason,
    ...(next === undefined ? [] : [`Next: ${next}`]),
    ...(step?.commands ?? []).map((command) => `  ${command}`),
  ];
};

const findingLines = (run: RunRecord): readonly string[] => {
  const findings = run.reviews.at(-1)?.findings ?? [];
  return findings.length === 0
    ? []
    : [
        `Findings, review round ${run.reviews.length}`,
        ...findings.map(({ file, line: at, problem }) =>
          stripControl(`  ${file}${at === null ? '' : `:${at}`} ${problem}`),
        ),
      ];
};

interface RunPaneProps {
  readonly run: RunRecord;
  readonly color: boolean;
  readonly log: RunLog | null;
  readonly follow: boolean;
  readonly logTop: number;
}

// The selected run: what it is, why it stopped, what to do, what the reviewer found, and its log.
export const RunPane = ({ run, color, log, follow, logTop }: RunPaneProps) => {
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
    ...[...reasonLines(run), ...findingLines(run)].map(line),
    h(LogPane, { rows: log?.runId === run.id ? log.rows : [], follow, logTop }),
  );
};
