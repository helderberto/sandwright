export const SETTINGS_SECTIONS = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'devices', label: 'Devices' },
  { id: 'about', label: 'About' },
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]['id'];

const isSection = (value: string | null): value is SettingsSection =>
  SETTINGS_SECTIONS.some(({ id }) => id === value);

// The section a settings link names, as ?section=devices; the first when it names none it knows.
export const settingsSection = (search: string): SettingsSection => {
  const value = new URLSearchParams(search).get('section');
  return isSection(value) ? value : SETTINGS_SECTIONS[0].id;
};
