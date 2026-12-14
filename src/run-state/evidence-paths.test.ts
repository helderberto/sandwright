import { evidencePath } from './evidence-paths.ts';

describe('evidencePath', () => {
  it('names a file inside the run folder', () => {
    expect(evidencePath({ logPath: '/s/logs/run-1.log', name: 'a.png' })).toBe(
      '/s/logs/run-1.evidence/a.png',
    );
  });

  it.each(['../a.png', 'x/a.png', 'x\\a.png', '..', '.', '', 'a\0.png'])('refuses %j', (name) => {
    expect(evidencePath({ logPath: '/s/logs/run-1.log', name })).toBeNull();
  });
});
