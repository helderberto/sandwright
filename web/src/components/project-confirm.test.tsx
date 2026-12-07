// @vitest-environment jsdom
import { render, screen } from '@/test-support/testing-library';

import { ProjectConfirm, type ConfirmRequest } from './project-confirm';

const request = (onConfirm: () => Promise<unknown>): ConfirmRequest => ({
  question: 'Stop batch b1?',
  detail: 'Its 2 live runs stop.',
  label: 'Stop batch',
  onConfirm,
});

describe('ProjectConfirm', () => {
  it('shows nothing without a request', () => {
    render(<ProjectConfirm request={null} onClose={vi.fn()} />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks, with what it touches', () => {
    render(<ProjectConfirm request={request(vi.fn())} onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Stop batch b1?' })).toHaveTextContent(
      'Its 2 live runs stop.',
    );
  });

  it('acts, then closes, once confirmed', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    const { user } = render(<ProjectConfirm request={request(onConfirm)} onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'Stop batch' }));

    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes without acting on Escape', async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const { user } = render(<ProjectConfirm request={request(onConfirm)} onClose={onClose} />);

    await user.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
