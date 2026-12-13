export interface NavLink {
  readonly page: string;
  readonly label: string;
}

export interface NavGroup {
  readonly heading: string;
  readonly links: readonly NavLink[];
}

const GROUPS: readonly { readonly heading: string; readonly pages: readonly string[] }[] = [
  { heading: 'Start', pages: ['getting-started', 'concepts'] },
  {
    heading: 'Use it',
    pages: [
      'tasks',
      'check-and-merge',
      'human-in-the-loop',
      'commands-and-runs',
      'dashboard',
      'mcp',
    ],
  },
  { heading: 'Set up', pages: ['configuration', 'project-setup', 'with-sandcastle'] },
  {
    heading: 'How it works',
    pages: [
      'architecture',
      'architecture-runs',
      'architecture-safety',
      'architecture-people',
      'architecture-extending',
    ],
  },
  { heading: 'Safety and servers', pages: ['sandbox-and-safety', 'sandbox-vm', 'server'] },
];

const REFERENCE_FIRST = ['faq', 'run-file'];

export const buildNav = (pages: readonly NavLink[]): readonly NavGroup[] => {
  const guides = pages.filter(({ page }) => page !== 'index' && !page.startsWith('adr/'));
  const grouped = GROUPS.map(({ heading, pages: order }) => ({
    heading,
    links: order.flatMap((name) => guides.filter(({ page }) => page === name)),
  }));
  const placed = new Set(grouped.flatMap(({ links }) => links.map(({ page }) => page)));
  const rest = guides.filter(({ page }) => !placed.has(page));
  const rank = (page: string): number => {
    const at = REFERENCE_FIRST.indexOf(page);
    return at === -1 ? REFERENCE_FIRST.length : at;
  };
  return [
    ...grouped,
    { heading: 'Reference', links: rest.toSorted((a, b) => rank(a.page) - rank(b.page)) },
    { heading: 'Decisions', links: pages.filter(({ page }) => page.startsWith('adr/')) },
  ].filter(({ links }) => links.length > 0);
};

export const flatten = (nav: readonly NavGroup[]): readonly NavLink[] =>
  nav.flatMap(({ links }) => links);
