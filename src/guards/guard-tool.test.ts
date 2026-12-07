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

  it('lets other tools through', () => {
    expect(guardTool({ tool_name: 'Read', cwd: '/w', tool_input: {} })).toBeNull();
  });
});
