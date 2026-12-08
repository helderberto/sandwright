import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { ACTION_KEYS } from './action-keys.ts';
import { activeBindings, KEY_MAP } from './key-map.ts';
import { promptLine } from './prompt-line.ts';
import type { KeyBinding, ViewState } from './types.ts';

const keysText = (bindings: readonly KeyBinding[]): string =>
  bindings.map((binding) => `${binding.label} ${binding.help}`).join('  ');

export const footerText = (state: ViewState): string =>
  keysText(activeBindings(state).filter((binding) => !ACTION_KEYS.includes(binding)));

export const actionsText = (state: ViewState): string =>
  keysText(activeBindings(state).filter((binding) => ACTION_KEYS.includes(binding)));

interface FooterProps {
  readonly state: ViewState;
  readonly color: boolean;
}

export const Footer = ({ state, color }: FooterProps) => {
  const prompt = promptLine(state);
  const actions = actionsText(state);
  return h(
    Box,
    { flexDirection: 'column', marginTop: 1 },
    prompt === null
      ? null
      : h(
          Text,
          { key: 'prompt', color: color && prompt.kind === 'error' ? 'red' : undefined },
          prompt.text,
        ),
    actions === ''
      ? null
      : h(Text, { key: 'actions', dimColor: true, wrap: 'truncate-end' }, actions),
    h(Text, { key: 'keys', dimColor: true, wrap: 'truncate-end' }, footerText(state)),
  );
};

const LABEL_WIDTH = 12;

export const helpLines = (): readonly string[] => [
  ...new Set(KEY_MAP.map((binding) => `${binding.label.padEnd(LABEL_WIDTH)}${binding.help}`)),
];

export const Help = () =>
  h(
    Box,
    { flexDirection: 'column', marginTop: 1 },
    h(Text, { bold: true }, 'Keys'),
    ...helpLines().map((text) => h(Text, { key: text }, text)),
  );
