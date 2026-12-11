import { drag } from '@/test-support/phone';
import { render, screen } from '@/test-support/testing-library';

import { useDrag } from './use-drag';

interface PadProps {
  readonly onEnd: (delta: { dx: number; dy: number }) => void;
}

const Pad = ({ onEnd }: PadProps) => {
  const { handlers } = useDrag(onEnd);
  return (
    <section aria-label="Pad" {...handlers}>
      Pad
    </section>
  );
};

describe('useDrag', () => {
  it('reports how far the finger moved when it lifts', () => {
    const onEnd = vi.fn();
    render(<Pad onEnd={onEnd} />);

    drag({ element: screen.getByRole('region', { name: 'Pad' }), from: [10, 20], to: [110, 5] });

    expect(onEnd).toHaveBeenCalledWith({ dx: 100, dy: -15 });
  });
});
