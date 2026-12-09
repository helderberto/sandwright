import { LINT_HOOK_COMMAND, lintHooks } from './lint-hook.ts';

describe('lintHooks', () => {
  it('lints each edited file after Edit, Write and MultiEdit when a check lints', () => {
    expect(lintHooks(['npm run lint', 'npm test'])).toEqual({
      PostToolUse: [
        {
          matcher: 'Edit|Write|MultiEdit',
          hooks: [{ type: 'command', command: LINT_HOOK_COMMAND }],
        },
      ],
    });
  });

  it('adds no hook when no check lints', () => {
    expect(lintHooks(['npm run typecheck', 'npm test'])).toEqual({});
  });
});
