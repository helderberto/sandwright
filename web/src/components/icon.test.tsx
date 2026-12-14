import { render, screen } from '@/test-support/render';

import { Icon, strokeFor, type IconName } from './icon';
import { ICON_SHAPES } from './icon-shapes';

const ICON_NAMES = Object.keys(ICON_SHAPES) as readonly IconName[];

describe('Icon', () => {
  it('hides itself from assistive tech without a label', () => {
    const { container } = render(<Icon name="running" />);

    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('names itself when given a label', () => {
    render(<Icon name="merged" label="Merged" />);

    expect(screen.getByRole('img', { name: 'Merged' })).toBeTruthy();
  });

  it('draws on a 24 unit grid at the size it is given', () => {
    const { container } = render(<Icon name="sandbox" size={20} />);
    const svg = container.querySelector('svg');

    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg?.getAttribute('width')).toBe('20');
  });

  it('keeps the stroke from the rules: 1.75 at 16 and below, 1.5 from 24', () => {
    expect(strokeFor(16)).toBe(1.75);
    expect(strokeFor(12)).toBe(1.75);
    expect(strokeFor(20)).toBe(1.6);
    expect(strokeFor(24)).toBe(1.5);
    expect(strokeFor(48)).toBe(1.5);
  });

  it('lets a caller override the stroke', () => {
    const { container } = render(<Icon name="failed" strokeWidth={2.25} />);

    expect(container.querySelector('svg')?.getAttribute('stroke-width')).toBe('2.25');
  });

  it('colours with currentColor, and the accent only where the shape marks the live part', () => {
    const { container } = render(<Icon name="running" />);

    expect(container.querySelector('svg')?.getAttribute('stroke')).toBe('currentColor');
    expect(container.querySelectorAll('.af')).toHaveLength(1);
  });

  it.each(ICON_NAMES)('draws %s', (name) => {
    const { container } = render(<Icon name={name} />);

    expect(container.querySelectorAll('svg > *').length).toBeGreaterThan(0);
  });

  it('has the nineteen icons of the set', () => {
    expect(ICON_NAMES).toHaveLength(19);
  });
});
