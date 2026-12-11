import type { SetupStatus } from '@/lib/project-setup';
import { render, screen } from '@/test-support/render';

import { FirstTasks } from './first-tasks';

const issue = (number: number, title: string) => ({
  number,
  title,
  url: `https://github.com/acme/shop/issues/${number}`,
});

const status = (overrides: Partial<SetupStatus>): SetupStatus => ({
  repo: '/work/shop',
  watched: true,
  checks: [],
  ready: [],
  unlabelled: [],
  ...overrides,
});

describe('FirstTasks', () => {
  it('says the watch starts the ready issues on its own', () => {
    render(
      <FirstTasks
        status={status({ ready: [issue(3, 'Fix login')] })}
        onLabel={vi.fn()}
        onTriage={vi.fn()}
      />,
    );

    expect(screen.getByText('The watch starts these on its own.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '#3 Fix login' })).toBeInTheDocument();
  });

  it('hands one issue to an agent with a tap', async () => {
    const onLabel = vi.fn();
    const { user } = render(
      <FirstTasks
        status={status({ unlabelled: [issue(4, 'Add a search box')] })}
        onLabel={onLabel}
        onTriage={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Hand #4 to an agent' }));

    expect(onLabel).toHaveBeenCalledWith(4);
  });

  it('lets an agent sort the open issues', async () => {
    const onTriage = vi.fn();
    const { user } = render(
      <FirstTasks
        status={status({ unlabelled: [issue(4, 'Add a search box')] })}
        onLabel={vi.fn()}
        onTriage={onTriage}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Sort them with triage' }));

    expect(onTriage).toHaveBeenCalled();
  });

  it('asks for a first issue when the repo has none open', () => {
    render(<FirstTasks status={status({})} onLabel={vi.fn()} onTriage={vi.fn()} />);

    expect(screen.getByText(/No open issues yet/)).toBeInTheDocument();
  });
});
