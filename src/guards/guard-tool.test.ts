import { guardTool } from './guard-tool.ts';

describe('guardTool', () => {
  it('checks a Bash command', () => {
    expect(
      guardTool({ tool_name: 'Bash', cwd: '/w', tool_input: { command: 'gh pr list' } }),
    ).toContain('`gh`');
  });

  it.each(['Edit', 'Write', 'MultiEdit'])('checks a %s', (tool) => {
    expect(
      guardTool({
        tool_name: tool,
        cwd: '/w',
        tool_input: { file_path: '/w/CHANGELOG.md', content: 'x' },
      }),
    ).toContain('CHANGELOG.md');
  });

  it('refuses a shell write to a check file', () => {
    expect(
      guardTool(
        { tool_name: 'Bash', cwd: '/w', tool_input: { command: 'echo {} > vitest.config.ts' } },
        { checkPaths: ['**/vitest.config.*'] },
      ),
    ).toContain('defines the checks');
  });

  it('lets a write that only tightens eslint-suppressions.json through', () => {
    const current = '{"a.ts":{"no-x":{"count":2}}}';
    const input = { file_path: '/w/eslint-suppressions.json', content: '{}' };

    expect(guardTool({ tool_name: 'Write', cwd: '/w', tool_input: input }, { current })).toBeNull();
  });

  it('refuses a shell write to eslint-suppressions.json even when it would only tighten', () => {
    const current = '{"a.ts":{"no-x":{"count":2}}}';
    const command = 'echo {} > eslint-suppressions.json';

    expect(
      guardTool({ tool_name: 'Bash', cwd: '/w', tool_input: { command } }, { current }),
    ).toContain('eslint-suppressions.json');
  });

  it('lets other tools through', () => {
    expect(guardTool({ tool_name: 'Read', cwd: '/w', tool_input: {} })).toBeNull();
  });
});
