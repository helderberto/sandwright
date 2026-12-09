export type Claims = Readonly<Record<string, unknown>>;

export const isObject = (value: unknown): value is Claims =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const decode = (part: string): Claims | null => {
  try {
    const value: unknown = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
};

// The payload of a well-formed JWT: three parts, a JSON header and payload, some signature.
// It reads without checking the signature, and never calls the network.
export const jwtClaims = (token: unknown): Claims | null => {
  if (typeof token !== 'string') {
    return null;
  }
  const [header, payload, signature, ...extra] = token.split('.');
  if (!header || !payload || !signature || extra.length > 0 || decode(header) === null) {
    return null;
  }
  return decode(payload);
};
