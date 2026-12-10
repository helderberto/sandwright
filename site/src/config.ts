export const REPO_URL = 'https://github.com/helderberto/sandwright';
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;

// The domain is the owner's to pick: set SITE_URL at build time to the real one.
export const siteUrl = (): string =>
  (process.env.SITE_URL ?? 'https://sandwright.dev').replace(/\/$/, '');

export const INSTALL_COMMANDS = [
  'git clone https://github.com/helderberto/sandwright.git',
  'cd sandwright && pnpm install --frozen-lockfile && pnpm dashboard:build && npm link',
].join('\n');
