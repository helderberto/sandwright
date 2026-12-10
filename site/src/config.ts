export const REPO_URL = 'https://github.com/helderberto/sandwright';
export const CHANGELOG_URL = `${REPO_URL}/blob/main/CHANGELOG.md`;

export const INSTALL_COMMANDS = [
  'git clone https://github.com/helderberto/sandwright.git',
  'cd sandwright && pnpm install --frozen-lockfile && pnpm dashboard:build && npm link',
].join('\n');
