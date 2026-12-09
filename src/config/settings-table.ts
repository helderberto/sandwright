import { SETTINGS } from './settings-schema.ts';

export const SETTINGS_START = '<!-- settings:start -->';
export const SETTINGS_END = '<!-- settings:end -->';

// The settings table for docs/configuration.md, built from the schema so it can't drift.
export const settingsTable = () =>
  [
    '| Setting | Default | What it changes |',
    '|---|---|---|',
    ...SETTINGS.map(
      ({ key, default: fallback, description }) =>
        `| \`${key}\` | \`${JSON.stringify(fallback)}\` | ${description} |`,
    ),
  ].join('\n');

// Swaps the table between the markers, so a doc keeps its prose around it.
export const withSettingsTable = (doc: string) => {
  const start = doc.indexOf(SETTINGS_START);
  const end = doc.indexOf(SETTINGS_END);
  if (start === -1 || end < start) {
    throw new Error(`The doc needs ${SETTINGS_START} and ${SETTINGS_END} around the table`);
  }
  return `${doc.slice(0, start + SETTINGS_START.length)}\n${settingsTable()}\n${doc.slice(end)}`;
};
