import { render, screen } from '@/test-support/render';

import {
  PhoneSkeleton,
  ProjectsSkeleton,
  ReportSkeleton,
  RunPageSkeleton,
  SettingsSkeleton,
} from './detail-skeletons';

import { PROJECT_ROW } from './projects-layout';

const NARROW = 'max-w-3xl';

describe('SettingsSkeleton', () => {
  it('holds the settings page: back link, title, tab row, then its cards', () => {
    render(<SettingsSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading settings' })).toBeInTheDocument();
    const page = screen.getByRole('main');
    expect(page).toHaveAttribute('aria-busy', 'true');
    expect(page.querySelector('[data-skeleton="back"]')).not.toBeNull();
    expect(page.querySelector('[data-skeleton="title"]')).not.toBeNull();
    expect(page.querySelector('[data-skeleton="tabs"]')).not.toBeNull();
    expect(page.querySelectorAll('[data-skeleton="card"]').length).toBeGreaterThanOrEqual(6);
  });
});

describe('ReportSkeleton', () => {
  it('holds the report page: narrow, title, a day and its sections', () => {
    render(<ReportSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading the report' })).toBeInTheDocument();
    const page = screen.getByRole('main');
    expect(page).toHaveAttribute('aria-busy', 'true');
    expect(page.className).toContain(NARROW);
    expect(page.querySelector('[data-skeleton="title"]')).not.toBeNull();
    expect(page.querySelectorAll('[data-skeleton="section"]').length).toBeGreaterThanOrEqual(3);
  });
});

describe('RunPageSkeleton', () => {
  it('holds the run page: full width and height, header, then a log that fills it', () => {
    render(<RunPageSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading the run' })).toBeInTheDocument();
    const page = screen.getByRole('main');
    expect(page).toHaveAttribute('aria-busy', 'true');
    expect(page.className).toContain('max-w-page');
    expect(page.className).toContain('h-[calc(100dvh-3.5rem)]');
    expect(page.querySelector('[data-skeleton="run-header"]')).not.toBeNull();
    expect(page.querySelector('[data-skeleton="log"]')).not.toBeNull();
  });
});

describe('PhoneSkeleton', () => {
  it('holds the phone page: bar, cards and the tab bar', () => {
    render(<PhoneSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading runs' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelector('[data-skeleton="phone-bar"]')).not.toBeNull();
    expect(document.querySelectorAll('[data-skeleton="card"]').length).toBeGreaterThanOrEqual(2);
    expect(document.querySelector('[data-skeleton="tab-bar"]')).not.toBeNull();
  });
});

describe('ProjectsSkeleton', () => {
  it('holds the projects table: its column headings, then rows of the same height', () => {
    render(<ProjectsSkeleton />);

    expect(screen.getByRole('status', { name: 'Loading projects' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('columnheader', { name: 'Last 12 runs' })).toBeInTheDocument();
    const rows = screen.getAllByRole('row', { hidden: true }).slice(1);
    expect(rows.length).toBeGreaterThanOrEqual(3);
    expect(rows.every((row) => row.className.includes(PROJECT_ROW))).toBe(true);
  });
});
