const LINT_CHECK = /\blint\b/;

// Claude Code sends the edited file as JSON on stdin. Exit 2 shows stderr to the agent.
// ESLint exits 1 on errors; it skips ignored files and exits 2 only when it crashes.
export const LINT_HOOK_COMMAND = [
  'cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0',
  'eslint=node_modules/.bin/eslint',
  '[ -x "$eslint" ] || exit 0',
  `file=$(node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).tool_input.file_path')`,
  'out=$("$eslint" --fix --no-warn-ignored "$file" 2>&1)',
  '[ $? -eq 1 ] || exit 0',
  `printf '%s\\n' "$out" >&2`,
  'exit 2',
].join('\n');

// Lints each file the agent edits, so errors surface at once instead of at the checks.
export const lintHookSettings = (checks: readonly string[]) => {
  if (!checks.some((check) => LINT_CHECK.test(check))) {
    return {};
  }
  return {
    hooks: {
      PostToolUse: [
        {
          matcher: 'Edit|Write|MultiEdit',
          hooks: [{ type: 'command' as const, command: LINT_HOOK_COMMAND }],
        },
      ],
    },
  };
};
