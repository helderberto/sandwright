import { Text } from 'ink';
import { createElement as h } from 'react';

import { needsAttention } from '#/run-view';
import type { ViewState } from './types.ts';

const needYou = (count: number) => `${count} ${count === 1 ? 'needs' : 'need'} you`;

export const headerText = (state: Pick<ViewState, 'runs' | 'maxAgents'>): string => {
  const running = state.runs.filter((run) => run.status === 'running').length;
  const cap = state.maxAgents === null ? '' : `/${state.maxAgents}`;
  const attention = state.runs.filter(needsAttention).length;
  return [
    'sandwright status',
    `${running}${cap} agents running`,
    attention > 0 ? needYou(attention) : '',
  ]
    .filter((part) => part !== '')
    .join(' · ');
};

export const Header = ({ state }: { readonly state: ViewState }) =>
  h(Text, { bold: true, wrap: 'truncate-end' }, headerText(state));
