import type { AccessEvent } from '#/access-log';
import { parseDevicesArgs, parsePairArgs } from '#/dashboard';
import {
  awaitPairing,
  deviceViews,
  formatCode,
  formatDevices,
  listDevices,
  openPairing,
  pairLinks,
  qrText,
  revokeDevice,
  type DeviceFiles,
  type PairingEnd,
} from '#/devices';

const PAIR_POLL_MS = 1000;

const PAIRING_ENDS: Readonly<Record<PairingEnd['outcome'], string>> = {
  paired: '',
  closed: 'Pairing window closed after 5 wrong codes. Run sandwright dashboard pair again.',
  expired: 'The code expired. Run sandwright dashboard pair again.',
  stopped: 'Pairing window closed.',
};

// The code goes to this terminal only: never to a log or a run record.
export const pairCommand = async ({
  argv,
  files,
  hosts,
  signal,
}: {
  argv: readonly string[];
  files: DeviceFiles;
  // The machine's .local name first, then its LAN addresses.
  hosts: readonly string[];
  signal: AbortSignal;
}) => {
  const { port } = parsePairArgs(argv);
  const since = Date.now();
  const code = openPairing({ files, now: since });
  const [link = '', ...fallbacks] = pairLinks({ hosts, port, code });
  console.log(`Pairing code: ${formatCode(code)} (works once, for 5 minutes)`);
  console.log(qrText(link));
  console.log(`Scan it with your phone, or open ${link} and type the code.`);
  fallbacks.forEach((url) => console.log(`If that name doesn't load: ${url}`));
  console.log(
    'The dashboard needs --lan, or --remote for a tunnel, for the device to reach it. Ctrl-C closes the window.',
  );
  const end = await awaitPairing({ files, since, intervalMs: PAIR_POLL_MS, signal });
  console.log(end.outcome === 'paired' ? `Paired ${end.name}.` : PAIRING_ENDS[end.outcome]);
  return end.outcome === 'paired' || end.outcome === 'stopped' ? 0 : 1;
};

export const devicesCommand = async ({
  argv,
  files,
  record,
}: {
  argv: readonly string[];
  files: DeviceFiles;
  // Told of each revocation, for the access log.
  record?: (event: AccessEvent) => void;
}) => {
  const args = parseDevicesArgs(argv);
  if (args.action === 'revoke') {
    const found = revokeDevice({ files, ref: args.ref });
    if ('error' in found) {
      console.error(found.error);
      return 1;
    }
    record?.({ at: new Date().toISOString(), kind: 'revoked', device: found.device.name });
    console.log(`Revoked ${found.device.name} (${found.device.id}).`);
    return 0;
  }
  const devices = listDevices({ files, now: Date.now() });
  console.log(
    args.json ? JSON.stringify({ devices: deviceViews(devices) }, null, 2) : formatDevices(devices),
  );
  return 0;
};
