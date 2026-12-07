import { CSRF_META } from './constants.ts';

// The token is base64url, so it needs no escaping inside the attribute.
export const injectCsrf = ({ html, token }: { html: string; token: string | null }) =>
  token === null
    ? html
    : html.replace('</head>', `<meta name="${CSRF_META}" content="${token}"></head>`);
