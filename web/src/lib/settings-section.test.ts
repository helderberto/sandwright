import { SETTINGS_SECTIONS, settingsSection } from './settings-section';

describe('settingsSection', () => {
  it('reads the section from the link', () => {
    expect(settingsSection('?section=devices')).toBe('devices');
  });

  it('opens on the first section without one, or with one it does not know', () => {
    expect(settingsSection('')).toBe(SETTINGS_SECTIONS[0].id);
    expect(settingsSection('?section=nope')).toBe(SETTINGS_SECTIONS[0].id);
  });
});
