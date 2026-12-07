export const BUMPS = ['major', 'minor', 'patch'] as const;

export const SECTION_BUMPS = {
  Removed: 'major',
  Added: 'minor',
  Changed: 'minor',
  Deprecated: 'minor',
  Fixed: 'patch',
  Security: 'patch',
} as const;

export const MISSING_UNRELEASED =
  'CHANGELOG.md needs a ## [Unreleased] section and an [unreleased]: link';

export const SECTIONS = ['Added', 'Changed', 'Deprecated', 'Removed', 'Fixed', 'Security'] as const;

export const CHANGES_DIR = 'changes';
