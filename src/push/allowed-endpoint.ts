const SERVICES = [
  'fcm.googleapis.com',
  '.push.services.mozilla.com',
  '.push.apple.com',
  '.notify.windows.com',
];

const MAX_LENGTH = 1024;

// The server posts to this URL: only the browsers' own push services may be named, never an
// address on this machine's network.
export const isPushService = (endpoint: string): boolean => {
  if (endpoint.length > MAX_LENGTH) {
    return false;
  }
  try {
    const { protocol, hostname, port, username, password } = new URL(endpoint);
    return (
      protocol === 'https:' &&
      port === '' &&
      username === '' &&
      password === '' &&
      SERVICES.some((service) =>
        service.startsWith('.') ? hostname.endsWith(service) : hostname === service,
      )
    );
  } catch {
    return false;
  }
};
