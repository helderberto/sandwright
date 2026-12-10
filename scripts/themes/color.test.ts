import { contrastRatio } from './contrast.ts';
import { hexToHsl, hslToHex, hueDistance, mix, nudge } from './color.ts';

describe('hexToHsl and hslToHex', () => {
  it('round-trips a colour', () => {
    expect(hslToHex(hexToHsl('#e8c872'))).toBe('#e8c872');
    expect(hslToHex(hexToHsl('#0f0e0b'))).toBe('#0f0e0b');
  });

  it('reads hue in degrees', () => {
    expect(hexToHsl('#ff0000').h).toBe(0);
    expect(hexToHsl('#00ff00').h).toBe(120);
    expect(hexToHsl('#0000ff').h).toBe(240);
  });
});

describe('hueDistance', () => {
  it('wraps around the circle', () => {
    expect(hueDistance({ a: 350, b: 10 })).toBe(20);
    expect(hueDistance({ a: 90, b: 180 })).toBe(90);
  });
});

describe('mix', () => {
  it('blends two colours by a share of the second', () => {
    expect(mix({ from: '#000000', to: '#ffffff', share: 0.5 })).toBe('#808080');
    expect(mix({ from: '#112233', to: '#ffffff', share: 0 })).toBe('#112233');
  });
});

describe('nudge', () => {
  it('leaves a passing colour alone', () => {
    expect(nudge({ colour: '#ffffff', against: ['#000000'], min: 4.5 })).toBe('#ffffff');
  });

  it('lightens a colour on a dark ground until it passes', () => {
    const out = nudge({ colour: '#333344', against: ['#282a36'], min: 4.5 });
    expect(contrastRatio(out, '#282a36')).toBeGreaterThanOrEqual(4.5);
  });

  it('darkens a colour on a light ground until it passes', () => {
    const out = nudge({ colour: '#aaaaaa', against: ['#ffffff', '#f4f1e8'], min: 4.5 });
    expect(contrastRatio(out, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(out, '#f4f1e8')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the hue', () => {
    const out = nudge({ colour: '#4466aa', against: ['#ffffff'], min: 7 });
    expect(Math.abs(hexToHsl(out).h - hexToHsl('#4466aa').h)).toBeLessThan(3);
  });
});
