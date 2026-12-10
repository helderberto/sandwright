import { render, screen } from '@/test-support/render';

import { Button } from './button';

describe('Button', () => {
  it.each(['default', 'outline', 'ghost', 'shell', 'link'] as const)(
    'presses on click and rests under reduced motion in the %s variant',
    (variant) => {
      render(<Button variant={variant}>Go</Button>);

      const { className } = screen.getByRole('button', { name: 'Go' });
      expect(className).toContain('active:scale-[0.98]');
      expect(className).toContain('motion-reduce:transition-none');
      expect(className).toContain('motion-reduce:active:scale-100');
    },
  );

  it('steps the background on hover and press', () => {
    render(<Button>Go</Button>);

    expect(screen.getByRole('button').className).toContain('active:bg-primary-fill/80');
  });
});
