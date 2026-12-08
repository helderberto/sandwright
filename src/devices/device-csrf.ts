import { createHmac } from 'node:crypto';

// Derived from the per-start token, so a restart or a revoke leaves an old page unable to write.
export const deviceCsrf = ({ secret, deviceId }: { secret: string; deviceId: string }) =>
  createHmac('sha256', secret).update(deviceId).digest('base64url');
