import { LINT_HOOK_COMMAND, lintHookSettings } from './lint-hook.ts';

describe('lintHookSettings', () => {
  it('lints each edited file after Edit, Write and MultiEdit when a check lints', () => {
    expect(lintHookSettings(['npm run lint', 'npm test'])).toEqual({
      hooks: {
        PostToolUse: [
          {
            matcher: 'Edit|Write|MultiEdit',
            hooks: [{ type: 'command', command: LINT_HOOK_COMMAND }],
          },
        ],
      },
    });
  });

  it('adds no hook when no check lints', () => {
    expect(lintHookSettings(['npm run typecheck', 'npm test'])).toEqual({});
  });
});
