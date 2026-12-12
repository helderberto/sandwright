import { render, screen } from '@/test-support/testing-library';

import { InsightMeter } from './insight-meter';

const renderMeter = (rate: number | null) =>
  render(
    <div role="group" aria-label="Cell">
      <InsightMeter rate={rate} />
    </div>,
  );

describe('InsightMeter', () => {
  it('fills to the rate, hidden from a screen reader beside its number', () => {
    renderMeter(0.25);

    const meter = screen.getByRole('group').firstElementChild;
    expect(meter).toHaveAttribute('aria-hidden', 'true');
    expect(meter?.firstElementChild).toHaveStyle({ width: '25%' });
  });

  it('draws nothing without a rate', () => {
    renderMeter(null);

    expect(screen.getByRole('group')).toBeEmptyDOMElement();
  });
});
