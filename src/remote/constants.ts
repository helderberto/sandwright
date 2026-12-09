export const CLOCK_SKEW_S = 60;

export const MIN_KEY_BITS = 2048;

// Cloudflare rotates about every 6 weeks and keeps old keys 7 days, so an hour is safe.
export const KEYS_TTL_MS = 60 * 60 * 1000;

// An unknown kid refetches the keys, but never more often than this: a forged kid can't flood Cloudflare.
export const KEYS_MIN_REFETCH_MS = 60 * 1000;

export const KEYS_TIMEOUT_MS = 5000;

export const CLOUDFLARE_HEADER = 'cf-access-jwt-assertion';

export const TAILSCALE_HEADER = 'tailscale-user-login';

export const LOOPBACK_ADDRESSES = ['127.0.0.1', '::1', '::ffff:127.0.0.1'] as const;
