import { readCsrfToken } from './run-actions';

const TOKEN = ['csrf', 'f'.repeat(24)].join('-');

describe('readCsrfToken', () => {
  const page = (meta: { content: string } | null) => {
    const querySelector = vi.fn().mockReturnValue(meta);
    vi.stubGlobal('document', { querySelector });
    return querySelector;
  };

  it('reads the token the server put in the page', () => {
    const querySelector = page({ content: TOKEN });

    expect(readCsrfToken()).toBe(TOKEN);
    expect(querySelector).toHaveBeenCalledWith('meta[name="sandwright-csrf"]');
  });

  it('gives null when the page has none, as in LAN mode', () => {
    page(null);

    expect(readCsrfToken()).toBeNull();
  });
});
