import { HANDOFF_NOTE } from '#/shared';

// Run in the sandbox once the run is done, before it merges. Commits only the removal, and skips
// the hooks: the agent's own staged changes and the project's hooks are not sandwright's to touch.
// A cherry-pick left in progress is finished first, as the agent staged it: git refuses a partial
// commit during one, and an abort would throw the resolved work away.
export const DROP_NOTE_COMMAND = [
  'if git rev-parse -q --verify CHERRY_PICK_HEAD >/dev/null; then git commit -q --no-verify --no-edit --allow-empty; fi;',
  `if git ls-files --error-unmatch -- '${HANDOFF_NOTE}' >/dev/null 2>&1; then`,
  `git rm -q -f -- '${HANDOFF_NOTE}' &&`,
  `git commit -q --no-verify -m 'chore: drop the handoff note' -- '${HANDOFF_NOTE}';`,
  'fi',
].join(' ');
