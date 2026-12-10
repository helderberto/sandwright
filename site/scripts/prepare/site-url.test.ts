import { PLACEHOLDER_URL, isPreview, resolveSiteUrl } from './site-url.ts';

describe('resolveSiteUrl', () => {
  it('uses SITE_URL without a trailing slash', () => {
    expect(resolveSiteUrl({ SITE_URL: 'https://example.test/' })).toBe('https://example.test');
  });

  it('prefers SITE_URL over every Vercel URL', () => {
    expect(
      resolveSiteUrl({
        SITE_URL: 'https://example.test',
        VERCEL_ENV: 'production',
        VERCEL_PROJECT_PRODUCTION_URL: 'app.vercel.app',
      }),
    ).toBe('https://example.test');
  });

  it('uses the production URL in production', () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: 'production',
        VERCEL_PROJECT_PRODUCTION_URL: 'app.vercel.app',
        VERCEL_URL: 'app-abc.vercel.app',
      }),
    ).toBe('https://app.vercel.app');
  });

  it('uses VERCEL_URL on previews', () => {
    expect(
      resolveSiteUrl({
        VERCEL_ENV: 'preview',
        VERCEL_PROJECT_PRODUCTION_URL: 'app.vercel.app',
        VERCEL_URL: 'app-git-b.vercel.app',
      }),
    ).toBe('https://app-git-b.vercel.app');
  });

  it('falls back to the placeholder locally', () => {
    expect(resolveSiteUrl({})).toBe(PLACEHOLDER_URL);
  });

  it('fails production when neither SITE_URL nor the production URL is set', () => {
    expect(() => resolveSiteUrl({ VERCEL_ENV: 'production', VERCEL_URL: 'x.vercel.app' })).toThrow(
      /SITE_URL/,
    );
  });

  it('fails production when SITE_URL is the placeholder', () => {
    expect(() =>
      resolveSiteUrl({ VERCEL_ENV: 'production', SITE_URL: `${PLACEHOLDER_URL}/` }),
    ).toThrow(/placeholder/);
  });

  it('fails when SITE_URL is not an http(s) URL', () => {
    expect(() => resolveSiteUrl({ SITE_URL: 'sandwright.dev' })).toThrow(/SITE_URL/);
  });
});

describe('isPreview', () => {
  it('is true only for Vercel previews', () => {
    expect(isPreview({ VERCEL_ENV: 'preview' })).toBe(true);
    expect(isPreview({ VERCEL_ENV: 'production' })).toBe(false);
    expect(isPreview({})).toBe(false);
  });
});
