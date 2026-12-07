import { render, screen } from '@/test-support/render';

import { LogStepsView } from './log-steps-view';

describe('LogStepsView', () => {
  it('shows a short tool call whole, with nothing to open', () => {
    render(
      <LogStepsView
        steps={[
          { kind: 'tool', name: 'Bash', args: 'npm test', summary: 'npm test', folded: false },
        ]}
      />,
    );

    expect(screen.getByText('npm test', { exact: false })).toBeDefined();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    [0, 'Check npm run lint: passed'],
    [null, 'Check npm run lint: running'],
  ])('names a check with exit code %s', (exitCode, text) => {
    render(
      <LogStepsView steps={[{ kind: 'check', command: 'npm run lint', output: '', exitCode }]} />,
    );

    expect(screen.getByText(text)).toBeDefined();
  });

  it('opens and closes a folded call', async () => {
    const step = {
      kind: 'tool',
      name: 'Bash',
      args: 'echo a\necho b',
      summary: 'echo a',
      folded: true,
    } as const;
    const { user } = render(<LogStepsView steps={[step]} />);
    const toggle = screen.getByRole('button', { name: /echo a/ });

    await user.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(/echo b/)).toBeDefined();

    await user.click(toggle);
    expect(screen.queryByText(/echo b/)).toBeNull();
  });
});
