import { HANDOFF_NOTE } from '#/shared';

// Run in the sandbox once the run is done, before it merges. Commits only the removal, and skips
// the hooks: the agent's own staged changes and the project's hooks are not sandwright's to touch.
export const DROP_NOTE_COMMAND = [
  `if git ls-files --error-unmatch -- '${HANDOFF_NOTE}' >/dev/null 2>&1; then`,
  `git rm -q -f -- '${HANDOFF_NOTE}' &&`,
  `git commit -q --no-verify -m 'chore: drop the handoff note' -- '${HANDOFF_NOTE}';`,
  'fi',
].join(' ');
