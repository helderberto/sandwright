export const PLACEHOLDER_URL = 'https://sandwright.dev';

interface Env {
  readonly SITE_URL?: string | undefined;
  readonly VERCEL_ENV?: string | undefined;
  readonly VERCEL_URL?: string | undefined;
  readonly VERCEL_PROJECT_PRODUCTION_URL?: string | undefined;
}

const clean = (url: string): string => url.replace(/\/+$/, '');
const given = (value: string | undefined): string | undefined =>
  value === undefined || value.trim() === '' ? undefined : value.trim();

export const isPreview = (env: Env): boolean => env.VERCEL_ENV === 'preview';

// SITE_URL wins; otherwise Vercel's own URLs. Production fails when it has neither.
export const resolveSiteUrl = (env: Env): string => {
  const set = given(env.SITE_URL);
  const production = env.VERCEL_ENV === 'production';
  if (set !== undefined) {
    if (!/^https?:\/\/[^/\s]+/.test(set)) {
      throw new Error(`SITE_URL must start with http:// or https://, got "${set}"`);
    }
    if (production && clean(set) === PLACEHOLDER_URL) {
      throw new Error(`SITE_URL is still the placeholder ${PLACEHOLDER_URL}: set the real domain`);
    }
    return clean(set);
  }
  const live = given(env.VERCEL_PROJECT_PRODUCTION_URL);
  if (production) {
    if (live === undefined) {
      throw new Error('Neither SITE_URL nor VERCEL_PROJECT_PRODUCTION_URL is set');
    }
    return `https://${live}`;
  }
  const preview = given(env.VERCEL_URL);
  return preview === undefined ? PLACEHOLDER_URL : `https://${preview}`;
};
