export const ACCESS_KINDS = ['refused', 'paired', 'revoked'] as const;

export const ACCESS_REASONS = [
  'no identity',
  'identity off the list',
  'bad token',
  'wrong host',
  'wrong origin',
  'remote write',
  'no session',
  'wrong code',
  'no pairing window',
] as const;

export type AccessKind = (typeof ACCESS_KINDS)[number];

export type AccessReason = (typeof ACCESS_REASONS)[number];

// One line of the access log. Only these fields: never a token, cookie, header value or code.
export interface AccessEvent {
  readonly at: string;
  readonly kind: AccessKind;
  readonly reason?: AccessReason;
  // The identity the tunnel verified, when it did.
  readonly login?: string;
  readonly peer?: string;
  readonly device?: string;
}
