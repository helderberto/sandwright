import { guardHookPath, guardHooks } from './guard-settings.ts';

describe('guardHooks', () => {
  it('runs the staged guard hook before Bash commands and file writes', () => {
    const command = "node '/h/.sandwright-guard/src/guards/hook.ts'";

    expect(guardHooks('/h')).toEqual({
      PreToolUse: [
        { matcher: 'Bash', hooks: [{ type: 'command', command }] },
        { matcher: 'Edit|Write|MultiEdit', hooks: [{ type: 'command', command }] },
      ],
    });
  });
});

describe('guardHookPath', () => {
  it('finds the hook in the staged Claude home', () => {
    expect(guardHookPath('/h')).toBe('/h/.sandwright-guard/src/guards/hook.ts');
  });
});
