import { render, screen } from '@/test-support/render';
import { ServerContext } from '@/lib/server-context';
import type { HealthPayload } from '@/lib/types';

import { ConnectionIndicator } from './connection-indicator';

const HEALTH: HealthPayload = {
  ok: true,
  version: '0.43.0',
  installed: '0.43.0',
  outdated: false,
  server: {
    startedAt: new Date(Date.now() - 3_600_000).toISOString(),
    reach: { mode: 'remote', urls: ['https://runs.example.com/'] },
    load: 3.2,
    cores: 12,
  },
};

describe('ConnectionIndicator', () => {
  it('says the connection state', () => {
    render(<ConnectionIndicator connection="reconnecting" />);

    expect(screen.getByRole('status')).toHaveTextContent('Reconnecting');
  });

  it('opens the server panel with the server, its address and its machine', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
    );
    const { user } = render(
      <ServerContext value={{ health: HEALTH, receivedAt: Date.now(), running: 2, maxAgents: 4 }}>
        <ConnectionIndicator connection="live" />
      </ServerContext>,
    );

    await user.click(screen.getByRole('button', { name: 'Server: Live' }));

    const panel = await screen.findByRole('dialog', { name: 'Server' });
    expect(panel).toHaveTextContent('v0.43.0');
    expect(panel).toHaveTextContent('2 running of 4');
    expect(panel).toHaveTextContent('3.2 on 12 cores');
    expect(screen.getByRole('link', { name: 'https://runs.example.com/' })).toHaveAttribute(
      'href',
      'https://runs.example.com/',
    );
  });
});
