import { Box, Text } from 'ink';
import { createElement as h } from 'react';

import { activeBindings, KEY_MAP } from './key-map.ts';
import type { ViewState } from './types.ts';

export const footerText = (state: ViewState): string =>
  activeBindings(state)
    .map((binding) => `${binding.label} ${binding.help}`)
    .join('  ');

export const Footer = ({ state }: { readonly state: ViewState }) =>
  h(
    Box,
    { flexDirection: 'column', marginTop: 1 },
    ...(state.overlay === 'search' ? [h(Text, { key: 'query' }, `/${state.query}`)] : []),
    h(Text, { key: 'keys', dimColor: true, wrap: 'truncate-end' }, footerText(state)),
  );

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
