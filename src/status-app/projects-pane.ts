import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { needsAttention, projectsFrom } from '#/run-view';
import { projectList } from './select.ts';
import { stripControl } from './strip-control.ts';
import type { ViewState } from './types.ts';

interface ProjectRow {
  readonly repo: string | null;
  readonly label: string;
  readonly attention: number;
}

// All projects first, then each in the rail's order, with how many runs need you.
export const projectRows = (state: Pick<ViewState, 'runs' | 'now'>): readonly ProjectRow[] => {
  const activity = projectsFrom({ runs: state.runs, now: state.now });
  return projectList(state).map((repo) => {
    const project = activity.find((each) => each.repo === repo);
    return {
      repo,
      label: project?.label ?? 'All projects',
      attention: project?.attention ?? state.runs.filter(needsAttention).length,
    };
  });
};

const rowText = ({ row, chosen }: { row: ProjectRow; chosen: boolean }) =>
  `${chosen ? '›' : ' '} ${stripControl(row.label)}${row.attention > 0 ? ` ! ${row.attention}` : ''}`;

interface ProjectsProps {
  readonly state: ViewState;
  readonly title: string;
  readonly focused: boolean;
}

export const ProjectsPane = ({ state, title, focused }: ProjectsProps) =>
  h(
    Box,
    { flexDirection: 'column', width: 28, marginRight: 2 },
    h(Text, { bold: focused, underline: focused }, title),
    ...projectRows(state).map((row) =>
      h(
        Text,
        {
          key: row.repo ?? '',
          wrap: 'truncate-end',
          inverse: focused && row.repo === state.project,
        },
        rowText({ row, chosen: row.repo === state.project }),
      ),
    ),
  );
