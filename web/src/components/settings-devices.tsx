import { useCallback, useEffect, useState } from 'react';

import { useBusy } from '@/hooks/use-busy';
import { useNow } from '@/hooks/use-now';
import {
  fetchDevices,
  openPairing,
  revokeDevice,
  type DevicesPayload,
  type PairingWindow,
} from '@/lib/devices';
import { formatRelative } from '#/run-view';

import { Icon } from './icon';
import { ActionButton } from './action-button';
import { SettingsGroup } from './settings-controls';
import { CopyButton } from './copy-button';

// While a code shows, the list follows, so a phone that pairs appears on its own.
const REFRESH_MS = 3000;

const qrSource = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

interface PairingProps {
  readonly window: PairingWindow;
}

const Pairing = ({ window }: PairingProps) => (
  <div className="flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:gap-5">
    {window.qr === null ? null : (
      <img
        src={qrSource(window.qr)}
        alt="QR code to pair a phone"
        className="size-40 rounded bg-white"
        width={160}
        height={160}
      />
    )}
    <div className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="font-mono text-2xl font-semibold tracking-widest">{window.code}</span>
      <span className="text-muted-foreground">
        Scan it with the phone, or open the address below and type the code. It works once, for 5
        minutes.
      </span>
      {window.links.map((link) => (
        <span key={link} className="flex items-start gap-1">
          <code className="min-w-0 font-mono text-xs break-all">{link}</code>
          <CopyButton value={link} label={`Copy ${link}`} className="-my-1 size-6 shrink-0" />
        </span>
      ))}
    </div>
  </div>
);

interface SettingsDevicesProps {
  readonly token: string;
}

// On this machine only: pairing a phone and revoking one are writes, behind the write token.
export const SettingsDevices = ({ token }: SettingsDevicesProps) => {
  const [payload, setPayload] = useState<DevicesPayload | null>(null);
  const [pairing, setPairing] = useState<PairingWindow | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const now = useNow(false);
  const { track, busy } = useBusy();
  const refresh = useCallback(() => {
    fetchDevices(new AbortController().signal).then(setPayload, () => undefined);
  }, []);

  useEffect(refresh, [refresh]);

  useEffect(() => {
    if (pairing === null) {
      return undefined;
    }
    const timer = window.setInterval(refresh, REFRESH_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [pairing, refresh]);

  const pair = async () => {
    const opened = await track('pair', () => openPairing(token));
    if (opened === null) {
      return;
    }
    if ('error' in opened) {
      setProblem(opened.error);
      return;
    }
    setProblem(null);
    setPairing(opened);
  };

  const revoke = async (id: string) => {
    await track(`revoke:${id}`, () => revokeDevice({ id, token }));
    refresh();
  };

  if (payload === null) {
    return null;
  }
  return (
    <SettingsGroup title="Devices">
      {payload.lan ? (
        <>
          <p className="text-sm text-pretty text-muted-foreground">
            Paired devices read the dashboard over your network. They can’t act on runs.
          </p>
          <ActionButton
            variant="outline"
            className="w-fit"
            icon={<Icon name="phone" />}
            pending={busy('pair')}
            pendingLabel="Opening…"
            onClick={() => void pair()}
          >
            Pair a phone
          </ActionButton>
          {problem === null ? null : (
            <p role="alert" className="text-sm text-status-failed">
              {problem}
            </p>
          )}
          {pairing === null ? null : <Pairing window={pairing} />}
        </>
      ) : (
        <p className="text-sm text-pretty text-muted-foreground">
          To pair a phone, start the dashboard on your network:{' '}
          <code className="font-mono text-xs">sandwright dashboard --lan</code>
        </p>
      )}
      {payload.devices.length === 0 ? (
        <p className="text-sm text-muted-foreground">No paired devices.</p>
      ) : (
        <ul className="flex flex-col divide-y text-sm">
          {payload.devices.map((device) => (
            <li key={device.id} className="flex items-center justify-between gap-3 py-2">
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-medium">{device.name}</span>
                <span className="text-xs text-muted-foreground">
                  Paired {formatRelative(device.pairedAt, now)} · Last seen{' '}
                  {formatRelative(device.lastSeenAt, now)}
                </span>
              </span>
              <ActionButton
                variant="outline"
                size="sm"
                aria-label={`Revoke ${device.name}`}
                pending={busy(`revoke:${device.id}`)}
                pendingLabel="Revoking…"
                onClick={() => void revoke(device.id)}
              >
                Revoke
              </ActionButton>
            </li>
          ))}
        </ul>
      )}
    </SettingsGroup>
  );
};
