import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { NO_MACHINE as MACHINE } from '@/lib/api';
import { makeRun } from '#/test-support';
import { setUpPhone } from '@/test-support/phone';
import { render, screen, within } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const merged = makeRun({
  id: 'm1',
  status: 'done',
  batch: { position: 1, size: 1, merge: true, budgetEndsAt: null, budget: null },
  issue: { number: 5, title: 'Dark mode' },
  prUrl: 'https://github.com/o/r/pull/9',
  finishedAt: hoursAgo(3),
});

const answerMachine = (machine: object) =>
  vi.fn(async (url: string) =>
    url === '/api/machine' ? Response.json(machine) : Promise.reject(new TypeError('offline')),
  );

const strip = () => screen.getByRole('region', { name: 'Since yesterday' });

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal(
    'fetch',
    answerMachine({ ...MACHINE, flaky: [{ file: 'a.test.ts', runId: 'm1' }] }),
  );
  vi.mocked(useRuns).mockReturnValue({ runs: [merged], connection: 'live', receivedAt: null });
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

describe('Since yesterday', () => {
  it('heads the runs page with no report scheduled', async () => {
    render(<App />);

    const link = await within(
      await screen.findByRole('region', { name: 'Since yesterday' }),
    ).findByRole('link', { name: '#5 Dark mode' });
    expect(link).toHaveAttribute('href', 'https://github.com/o/r/pull/9');
    expect(await within(strip()).findByText('a.test.ts')).toBeInTheDocument();
  });

  it('heads the phone Needs you', async () => {
    setUpPhone();
    vi.stubGlobal(
      'fetch',
      answerMachine({ ...MACHINE, flaky: [{ file: 'a.test.ts', runId: 'm1' }] }),
    );
    vi.mocked(useRuns).mockReturnValue({ runs: [merged], connection: 'live', receivedAt: null });
    render(<App />);

    expect(
      within(await screen.findByRole('region', { name: 'Since yesterday' })).getByRole('link', {
        name: '#5 Dark mode',
      }),
    ).toBeInTheDocument();
    expect(await within(strip()).findByText('a.test.ts')).toBeInTheDocument();
  });

  it('redirects /report to /', async () => {
    window.history.replaceState(null, '', '/report');
    render(<App />);

    await screen.findByRole('region', { name: 'Since yesterday' });
    expect(window.location.pathname).toBe('/');
  });

  it('leaves no header link to a report', async () => {
    render(<App />);

    expect(await screen.findByRole('link', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Morning report' })).toBeNull();
  });
});
