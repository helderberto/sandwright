export type Backend = 'bubblewrap' | 'seatbelt';

// The one setting, "sandbox": "sandwright", picks by platform. No platform runs without a sandbox.
export const backendFor = (platform: NodeJS.Platform): Backend => {
  if (platform === 'linux') {
    return 'bubblewrap';
  }
  if (platform === 'darwin') {
    return 'seatbelt';
  }
  throw new Error(`the sandwright sandbox runs only on Linux and macOS, and this is ${platform}`);
};
