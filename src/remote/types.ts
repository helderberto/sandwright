export type Headers = Readonly<Record<string, string | readonly string[] | undefined>>;

export interface IdentityRequest {
  readonly headers: Headers;
  readonly remoteAddress: string | undefined;
}

// The verified identity a request carries, or null.
export type IdentityCheck = (request: IdentityRequest) => Promise<string | null>;

export type Access =
  | { readonly kind: 'allowed'; readonly login: string }
  | {
      readonly kind: 'refused';
      readonly status: 401;
      readonly reason: 'no identity' | 'bad token';
    }
  | {
      readonly kind: 'refused';
      readonly status: 403;
      readonly reason: 'identity off the list';
      readonly login: string;
    };
