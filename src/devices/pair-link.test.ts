import { pairLinks, qrSvg, qrText } from './pair-link.ts';

describe('pairLinks', () => {
  it('links each LAN host to the pairing screen with the code, the .local name first', () => {
    expect(
      pairLinks({ hosts: ['my-mac.local', '192.168.1.20'], port: 4477, code: '482913' }),
    ).toEqual(['http://my-mac.local:4477/?pair=482913', 'http://192.168.1.20:4477/?pair=482913']);
  });
});

describe('qrSvg', () => {
  it('draws the text as an SVG QR code', () => {
    expect(qrSvg('http://my-mac.local:4477/?pair=482913')).toMatch(/^<svg[\s\S]*<\/svg>$/);
  });
});

describe('qrText', () => {
  it('draws the text as a QR code of block characters, for a terminal', () => {
    expect(qrText('http://my-mac.local:4477/?pair=482913')).toMatch(/[▀▄█]/);
  });
});
