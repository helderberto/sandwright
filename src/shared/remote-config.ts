interface RemoteBase {
  // The public name the tunnel serves the dashboard under, such as agents.example.com.
  readonly hostname: string;
  // The only identities that get in, lowercase. Anyone else is refused.
  readonly allow: readonly string[];
}

export interface CloudflareRemote extends RemoteBase {
  readonly provider: 'cloudflare-access';
  readonly team: string;
  readonly audience: string;
}

export interface TailscaleRemote extends RemoteBase {
  readonly provider: 'tailscale-serve';
}

export type RemoteConfig = CloudflareRemote | TailscaleRemote;
