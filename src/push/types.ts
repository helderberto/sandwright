// A phone's push subscription, as its browser made it. The endpoint is a secret URL.
export interface PushSubscription {
  readonly endpoint: string;
  // The phone's public key and auth secret, base64url.
  readonly p256dh: string;
  readonly auth: string;
  // The paired device it belongs to, or 'local' for this machine's own page.
  readonly deviceId: string;
}

// The machine's VAPID key pair: it proves each push came from this sandwright.
export interface VapidKeys {
  // The public key as a push service wants it: base64url, uncompressed point.
  readonly publicKey: string;
  // The private key, a JWK. Never leaves the state folder.
  readonly privateJwk: JsonWebKey;
}

export type PushResult = 'sent' | 'gone' | 'failed';
