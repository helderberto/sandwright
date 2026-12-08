import type { RunOrigin } from '#/shared';

import { isRunOrigin } from './origins';
import { isRunTab, type RunTab } from '#/run-view';
import { isSummaryWindow, type SummaryWindow } from './summary-window';

export interface ViewState {
  readonly project: string | null;
  readonly tab: RunTab;
  readonly query: string;
  readonly run: string | null;
  // Null when the URL has none: the stored choice applies then.
  readonly window: SummaryWindow | null;
  readonly origin: RunOrigin | null;
}

export const DEFAULT_VIEW: ViewState = {
  project: null,
  tab: 'all',
  query: '',
  run: null,
  window: null,
  origin: null,
};

const nonEmpty = (value: string | null): string | null =>
  value === null || value === '' ? null : value;

export const parseView = (search: string): ViewState => {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') ?? '';
  const span = params.get('window') ?? '';
  const origin = params.get('origin') ?? '';
  return {
    project: nonEmpty(params.get('project')),
    tab: isRunTab(tab) ? tab : DEFAULT_VIEW.tab,
    query: params.get('q') ?? DEFAULT_VIEW.query,
    run: nonEmpty(params.get('run')),
    window: isSummaryWindow(span) ? span : null,
    origin: isRunOrigin(origin) ? origin : null,
  };
};

export const toQuery = (view: ViewState): string => {
  const params = new URLSearchParams(
    [
      ['project', view.project ?? ''],
      ['tab', view.tab === DEFAULT_VIEW.tab ? '' : view.tab],
      ['q', view.query],
      ['run', view.run ?? ''],
      ['window', view.window ?? ''],
      ['origin', view.origin ?? ''],
    ].filter(([, value]) => value !== ''),
  );
  const query = params.toString();
  return query === '' ? '' : `?${query}`;
};
