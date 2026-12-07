import type { Device } from './types.ts';

// What leaves the devices file: names and dates, never a session's hash.
export const deviceViews = (devices: readonly Device[]) =>
  devices.map(({ id, name, pairedAt, lastSeenAt }) => ({ id, name, pairedAt, lastSeenAt }));

const minute = (iso: string) => iso.slice(0, 16).replace('T', ' ');

export const formatDevices = (devices: readonly Device[]) => {
  if (devices.length === 0) {
    return 'No paired devices. Pair one with: sandwright dashboard pair';
  }
  const rows = [
    ['NAME', 'ID', 'PAIRED', 'LAST SEEN'],
    ...devices.map(({ name, id, pairedAt, lastSeenAt }) => [
      name,
      id,
      minute(pairedAt),
      minute(lastSeenAt),
    ]),
  ];
  const widths =
    rows[0]?.map((_, column) => Math.max(...rows.map((row) => row[column]?.length ?? 0))) ?? [];
  return rows
    .map((row) =>
      row
        .map((cell, column) => cell.padEnd(widths[column] ?? 0))
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
};
