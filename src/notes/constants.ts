export const NOTES_MODE = { issueAndPr: 'issue-and-pr', prOnly: 'pr-only', off: 'off' } as const;

export const NOTES_MODES = Object.values(NOTES_MODE);

export const WITHHELD = '(withheld: looked like a secret)';

// The most characters one section of a note may hold on GitHub.
export const SECTION_LIMIT = 1500;

export const TRIMMED = '… (trimmed)';

// Hidden markers find sandwright's own comment or section again, to edit it in place.
export const runMarker = (runId: string) => `<!-- sandwright:run:${runId} -->`;
export const evidenceMarker = (runId: string) => `<!-- sandwright:evidence:${runId} -->`;
export const NOTES_START = '<!-- sandwright:notes -->';
export const NOTES_END = '<!-- /sandwright:notes -->';
export const blockedMarker = (runId: string) => `<!-- sandwright:blocked:${runId} -->`;
export const BLOCKED_MARKER_PATTERN = /<!-- sandwright:blocked:(\S+) -->/;
// Wraps the plan inside a blocked comment, so the approved text is read back from it.
export const PLAN_START = '<!-- sandwright:plan -->';
export const PLAN_END = '<!-- /sandwright:plan -->';
export const PLAN_PATTERN = /<!-- sandwright:plan -->\n([\s\S]*?)\n<!-- \/sandwright:plan -->/;
// Each comment sandwright posts holds one of its markers: none of them is a reply.
export const OWN_MARKER = '<!-- sandwright:';
