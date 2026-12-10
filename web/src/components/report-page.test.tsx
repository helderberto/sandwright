import { render, screen } from '@/test-support/render';

import { ReportPage } from './report-page';

describe('ReportPage', () => {
  it('shows an empty report page when the server has none or is out of reach', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    render(<ReportPage />);

    expect(await screen.findByRole('heading', { name: 'No report yet' })).toBeInTheDocument();
  });
});
