export const NETWORK_MODE = { enforce: 'enforce', observe: 'observe' } as const;

export type NetworkMode = (typeof NETWORK_MODE)[keyof typeof NETWORK_MODE];

export interface Policy {
  // Exact hosts, or `*.domain` patterns that match its subdomains.
  readonly allow: readonly string[];
  readonly mode: NetworkMode;
}

// One host a command asked to reach. A blocked one was refused.
export interface HostEvent {
  readonly host: string;
  readonly blocked: boolean;
}

export type Listen = { readonly socket: string } | { readonly loopback: true };

export type Endpoint = { readonly socket: string } | { readonly port: number };

export interface Proxy {
  readonly endpoint: Endpoint;
  readonly close: () => void;
}

// The hosts a run reached and the ones it was refused, each listed once.
export interface NetworkReport {
  readonly reached: readonly string[];
  readonly blocked: readonly string[];
}
