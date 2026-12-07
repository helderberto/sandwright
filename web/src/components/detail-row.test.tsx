import { render, screen } from '@/test-support/render';

import { Path, Row } from './detail-row';

describe('Row', () => {
  it('pairs a term with its value', () => {
    render(
      <dl>
        <Row term="Model">claude-opus-5-5</Row>
      </dl>,
    );

    expect(screen.getByRole('term').textContent).toBe('Model');
    expect(screen.getByRole('definition').textContent).toBe('claude-opus-5-5');
  });
});

describe('Path', () => {
  it('copies the path', async () => {
    const { user } = render(<Path value="/a/b" copy="Copy path" />);

    await user.click(screen.getByRole('button', { name: 'Copy path' }));

    await expect(navigator.clipboard.readText()).resolves.toBe('/a/b');
  });
});
