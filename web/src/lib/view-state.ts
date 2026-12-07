import { isRunTab, type RunTab } from './runs';

export interface ViewState {
  readonly project: string | null;
  readonly tab: RunTab;
  readonly query: string;
  readonly run: string | null;
}

export const DEFAULT_VIEW: ViewState = { project: null, tab: 'all', query: '', run: null };

const nonEmpty = (value: string | null): string | null =>
  value === null || value === '' ? null : value;

export const parseView = (search: string): ViewState => {
  const params = new URLSearchParams(search);
  const tab = params.get('tab') ?? '';
  return {
    project: nonEmpty(params.get('project')),
    tab: isRunTab(tab) ? tab : DEFAULT_VIEW.tab,
    query: params.get('q') ?? DEFAULT_VIEW.query,
    run: nonEmpty(params.get('run')),
  };
};

export const toQuery = (view: ViewState): string => {
  const params = new URLSearchParams(
    [
      ['project', view.project ?? ''],
      ['tab', view.tab === DEFAULT_VIEW.tab ? '' : view.tab],
      ['q', view.query],
      ['run', view.run ?? ''],
    ].filter(([, value]) => value !== ''),
  );
  const query = params.toString();
  return query === '' ? '' : `?${query}`;
};
