// grove themes the dashboard already ships by hand, as paired palettes of their own.
export const BUILT_IN = [
  'nord',
  'catppuccin-latte',
  'catppuccin-mocha',
  'solarized-dark',
  'solarized-light',
  'gruvbox-dark',
  'gruvbox-light',
  'rose-pine',
  'rose-pine-dawn',
  'tokyo-night',
  'tokyo-night-day',
  'dracula',
] as const;

export interface Pair {
  readonly id: string;
  readonly name: string;
  readonly light: string;
  readonly dark: string;
}

// grove themes that are the light and dark halves of one family follow the mode together.
export const PAIRS: readonly Pair[] = [
  { id: 'flexoki', name: 'Flexoki', light: 'flexoki-light', dark: 'flexoki-dark' },
  { id: 'github', name: 'GitHub', light: 'github-light', dark: 'github-dark' },
  { id: 'iceberg', name: 'Iceberg', light: 'iceberg-light', dark: 'iceberg-dark' },
  { id: 'kanagawa', name: 'Kanagawa', light: 'kanagawa-lotus', dark: 'kanagawa' },
  { id: 'night-owl', name: 'Night Owl', light: 'light-owl', dark: 'night-owl' },
  { id: 'nightfox', name: 'Nightfox', light: 'dayfox', dark: 'nightfox' },
  { id: 'one', name: 'One', light: 'one-light', dark: 'one-dark' },
];

// Names that title-casing the file name would get wrong.
export const NAMES: Readonly<Record<string, string>> = {
  'github-dark-dimmed': 'GitHub Dark Dimmed',
  'synthwave-84': "Synthwave '84",
  'catppuccin-frappe': 'Catppuccin Frappé',
  'everforest-dark': 'Everforest',
  'gruvbox-material-dark': 'Gruvbox Material',
  cobalt2: 'Cobalt2',
};
