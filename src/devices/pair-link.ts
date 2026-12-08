import { renderSVG, renderUnicodeCompact } from 'uqr';

// The QR code holds the address and the one-time code, never a session token.
export const pairLinks = ({
  hosts,
  port,
  code,
}: {
  hosts: readonly string[];
  port: number;
  code: string;
}) => hosts.map((host) => `http://${host}:${port}/?pair=${code}`);

export const qrSvg = (text: string) => renderSVG(text, { border: 2 }).trim();

export const qrText = (text: string) => renderUnicodeCompact(text, { border: 2 });
