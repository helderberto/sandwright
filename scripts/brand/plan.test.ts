import { assetName, rasterJobs, textJobs } from './plan.ts';

describe('assetName', () => {
  it('keeps light plain and marks dark and 2x in the name', () => {
    expect(assetName({ stem: 'logo', mode: 'light', suffix: '-16' })).toBe('logo-16.png');
    expect(assetName({ stem: 'logo', mode: 'dark', suffix: '-16' })).toBe('logo-dark-16.png');
    expect(assetName({ stem: 'banner', mode: 'dark', scale: 2 })).toBe('banner-dark@2x.png');
  });
});

describe('rasterJobs', () => {
  const jobs = rasterJobs();
  const files = jobs.map((job) => job.file);

  it('has no duplicate files', () => {
    expect(new Set(files).size).toBe(files.length);
  });

  it('gives every light file a dark twin', () => {
    const dark = files.filter((file) => file.includes('-dark'));
    expect(dark.length * 2).toBe(files.length);
  });

  it('renders every @2x file at twice its size', () => {
    const doubled = jobs.filter((job) => job.file.includes('@2x'));
    expect(doubled.length).toBeGreaterThan(0);
    expect(doubled.every((job) => job.scale === 2)).toBe(true);
  });

  it('keeps the favicon sizes', () => {
    expect(files).toEqual(
      expect.arrayContaining(['favicon/favicon-16.png', 'favicon/favicon-dark-48.png']),
    );
  });
});

describe('textJobs', () => {
  it('writes the logos and one adaptive favicon', () => {
    expect(textJobs().map((job) => job.file)).toEqual(
      expect.arrayContaining(['logo/logo.svg', 'logo/logo-dark.svg', 'favicon/favicon.svg']),
    );
  });
});
