import { App } from '@/app';
import { useRuns } from '@/hooks/use-runs';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/testing-library';

vi.mock('@/hooks/use-runs');

const RUN = makeRun({ id: 'abcd1234', brief: '', status: 'done' });

// happy-dom has no scrollTo, which the log calls to follow its end.
beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', { value: vi.fn(), configurable: true });
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
  vi.mocked(useRuns).mockReturnValue({ runs: [RUN], connection: 'live', receivedAt: null });
  window.localStorage.clear();
});

describe('run page', () => {
  it('renders a run at its own address', async () => {
    window.history.replaceState(null, '', '/runs/abcd1234');
    render(<App />);

    expect(await screen.findByRole('region', { name: 'Log' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to runs' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /All/ })).not.toBeInTheDocument();
  });

  it('keeps headings in order: the title, a hidden section heading, then the sections', async () => {
    window.history.replaceState(null, '', '/runs/abcd1234');
    render(<App />);

    await screen.findByRole('region', { name: 'Log' });
    const levels = screen.getAllByRole('heading').map((heading) => Number(heading.tagName[1]));

    expect(levels[0]).toBe(1);
    expect(levels.slice(1).every((level, index) => level - (levels[index] ?? 0) <= 1)).toBe(true);
  });

  it('underlines the issue link, so it does not rely on colour', async () => {
    vi.mocked(useRuns).mockReturnValue({
      runs: [
        makeRun({
          ...RUN,
          issue: { number: 84, title: 'Rail' },
          issueUrl: 'https://github.com/acme/app/issues/84',
        }),
      ],
      connection: 'live',
      receivedAt: null,
    });
    window.history.replaceState(null, '', '/runs/abcd1234');
    render(<App />);

    await screen.findByRole('region', { name: 'Log' });

    expect(screen.getByRole('link', { name: /^issue #/ }).className).toContain('underline');
  });

  it('says so when the run is unknown', async () => {
    window.history.replaceState(null, '', '/runs/nope');
    render(<App />);

    expect(await screen.findByText('No run with this id.')).toBeInTheDocument();
  });

  it('opens from the drawer', async () => {
    window.history.replaceState(null, '', '/?run=abcd1234');
    render(<App />);

    const link = await screen.findByRole('link', { name: 'Open run page' });

    expect(link.getAttribute('href')).toBe('/runs/abcd1234');
  });
});
