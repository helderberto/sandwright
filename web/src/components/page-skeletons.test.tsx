import { render, screen } from '@/test-support/render';

import { HeaderShell } from './header-frame';
import { RunsSkeleton } from './page-skeletons';

describe('RunsSkeleton', () => {
  it('holds the runs page layout: full width, summary, tabs, then the list', () => {
    window.localStorage.clear();
    render(<RunsSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading runs' })).toBeInTheDocument();
    const page = screen.getByRole('main');
    expect(page).toHaveAttribute('aria-busy', 'true');
    expect(page.className).toContain('max-w-[120rem]');
    expect(page.querySelector('[data-skeleton="summary"]')).not.toBeNull();
    expect(page.querySelector('[data-skeleton="toolbar"]')).not.toBeNull();
    expect(page.querySelector('[data-skeleton="list"]')).not.toBeNull();
  });

  it('reserves the projects rail only when the last visit had one', () => {
    window.localStorage.clear();
    const { unmount } = render(<RunsSkeleton />);
    expect(document.querySelector('[data-skeleton="rail"]')).toBeNull();
    unmount();

    window.localStorage.setItem('sandwright:rail-seen', 'true');
    render(<RunsSkeleton />);
    expect(document.querySelector('[data-skeleton="rail"]')).not.toBeNull();
  });
});

describe('HeaderShell', () => {
  it('drops the wordmark on the narrowest screens, so the brand never meets the controls', () => {
    render(<HeaderShell />);

    expect(screen.getByText('sandwright').className).toContain('max-[24rem]:hidden');
  });

  it('shows the brand and holds room for the controls', () => {
    render(<HeaderShell />);

    expect(screen.getByRole('link', { name: 'sandwright dashboard' })).toBeInTheDocument();
    expect(document.querySelector('[data-skeleton="controls"]')).not.toBeNull();
    expect(document.querySelector('[data-skeleton="machine"]')).not.toBeNull();
    expect(document.querySelector('[data-skeleton="pill"]')?.className).toContain(
      'w-[1.875rem] sm:w-[8.25rem]',
    );
  });
});
