import {
  SETTINGS_END,
  SETTINGS_START,
  settingsTable,
  withSettingsTable,
} from './settings-table.ts';

describe('settingsTable', () => {
  const lines = settingsTable().split('\n');

  it('has a header, then a row per setting', () => {
    expect(lines[0]).toBe('| Setting | Default | What it changes |');
    expect(lines[1]).toBe('|---|---|---|');
    expect(lines).toHaveLength(2 + 10);
  });

  it('shows each default as JSON, with its description', () => {
    expect(lines).toContain(
      '| `branchPrefix` | `"sandwright/"` | How run branches start, such as `ai/` or `bot/` |',
    );
    expect(lines).toContain(
      '| `merge.deleteBranch` | `true` | Delete the branch after its pull request merges |',
    );
    expect(lines.some((line) => line.startsWith('| `pullRequest.labels` | `[]` |'))).toBe(true);
  });
});

describe('withSettingsTable', () => {
  it('replaces what sits between the markers, and nothing else', () => {
    const doc = `before\n${SETTINGS_START}\nold\n${SETTINGS_END}\nafter\n`;

    expect(withSettingsTable(doc)).toBe(
      `before\n${SETTINGS_START}\n${settingsTable()}\n${SETTINGS_END}\nafter\n`,
    );
  });

  it('is the same on a second pass', () => {
    const once = withSettingsTable(`${SETTINGS_START}\n${SETTINGS_END}`);

    expect(withSettingsTable(once)).toBe(once);
  });

  it('refuses a doc without the markers', () => {
    expect(() => withSettingsTable('no markers')).toThrow(SETTINGS_START);
  });
});
