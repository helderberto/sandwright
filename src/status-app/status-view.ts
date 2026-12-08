import { Box } from 'ink';
import { createElement as h } from 'react';

import { Footer, Help } from './footer.ts';
import { Header } from './header.ts';
import { layoutOf } from './key-map.ts';
import { ProjectsPane } from './projects-pane.ts';
import { RunPane } from './run-pane.ts';
import { RunsPane } from './runs-pane.ts';
import { selectedRun } from './select.ts';
import type { ViewState } from './types.ts';

interface ViewProps {
  readonly state: ViewState;
  readonly color: boolean;
}

const Body = ({ state, color }: ViewProps) => {
  if (state.overlay === 'help') {
    return h(Help);
  }
  if (state.overlay === 'picker') {
    return h(ProjectsPane, { state, title: 'Pick a project', focused: true });
  }
  const run = state.open ? selectedRun(state) : null;
  const wide = layoutOf(state.width) === 'wide';
  return h(
    Box,
    { flexDirection: 'row', marginTop: 1 },
    wide
      ? h(ProjectsPane, { state, title: 'Projects', focused: state.focus === 'projects' })
      : null,
    h(
      Box,
      { flexDirection: 'column', flexGrow: 1 },
      h(RunsPane, { state, color, focused: state.focus === 'runs' }),
      run === null
        ? null
        : h(RunPane, { run, color, log: state.log, follow: state.follow, logTop: state.logTop }),
    ),
  );
};

export const StatusView = ({ state, color }: ViewProps) =>
  h(
    Box,
    { flexDirection: 'column', width: state.width },
    h(Header, { state }),
    h(Body, { state, color }),
    h(Footer, { state, color }),
  );
