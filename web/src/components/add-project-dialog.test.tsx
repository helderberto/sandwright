import { postSetup, type SetupStatus } from '@/lib/project-setup';
import { render, screen } from '@/test-support/render';

import { AddProjectDialog } from './add-project-dialog';

vi.mock('@/lib/project-setup', () => ({ postSetup: vi.fn() }));

const STATUS: SetupStatus = {
  repo: '/work/shop',
  watched: true,
  checks: [
    { label: 'gh', status: 'ok', detail: 'signed in', fix: null },
    { label: 'Briefs', status: 'warn', detail: 'none yet', fix: 'run sandwright run --issues' },
  ],
  ready: [],
  unlabelled: [
    { number: 4, title: 'Add a search box', url: 'https://github.com/acme/shop/issues/4' },
  ],
};

const open = () => render(<AddProjectDialog open onOpenChange={vi.fn()} token="t" />);

describe('AddProjectDialog', () => {
  it('previews what the setup will do before anything is written', async () => {
    vi.mocked(postSetup).mockResolvedValueOnce({
      ok: true,
      output: 'config.json:\n+ checks: pnpm test',
      repo: '/work/shop',
      status: null,
    });
    const { user } = open();

    await user.type(screen.getByLabelText('Folder or GitHub URL'), '~/work/shop');
    await user.click(screen.getByRole('button', { name: 'Preview' }));

    expect(postSetup).toHaveBeenCalledWith({
      request: { step: 'add', target: '~/work/shop', dryRun: true },
      token: 't',
    });
    expect(await screen.findByText(/\+ checks: pnpm test/)).toBeInTheDocument();
  });

  it('adds the project, then shows its checks and first tasks', async () => {
    vi.mocked(postSetup)
      .mockResolvedValueOnce({ ok: true, output: 'plan', repo: '/work/shop', status: null })
      .mockResolvedValueOnce({ ok: true, output: 'done', repo: '/work/shop', status: STATUS });
    const { user } = open();
    await user.type(screen.getByLabelText('Folder or GitHub URL'), '~/work/shop');
    await user.click(screen.getByRole('button', { name: 'Preview' }));

    await user.click(await screen.findByRole('button', { name: 'Add project' }));

    expect(await screen.findByText('none yet')).toBeInTheDocument();
    expect(screen.getByText('run sandwright run --issues')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '#4 Add a search box' })).toHaveAttribute(
      'href',
      'https://github.com/acme/shop/issues/4',
    );
  });

  it('shows why the setup failed', async () => {
    vi.mocked(postSetup).mockResolvedValueOnce({
      ok: false,
      output: '/work/nope is not a git repo.',
      repo: '/work/nope',
      status: null,
    });
    const { user } = open();
    await user.type(screen.getByLabelText('Folder or GitHub URL'), '/work/nope');

    await user.click(screen.getByRole('button', { name: 'Preview' }));

    expect(await screen.findByText(/is not a git repo/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add project' })).not.toBeInTheDocument();
  });
});
