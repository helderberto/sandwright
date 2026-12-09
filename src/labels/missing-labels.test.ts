import { DEFAULT_LABEL_NAMES } from './constants.ts';
import { missingLabels } from './missing-labels.ts';

describe('missingLabels', () => {
  it('lists the role names the repo lacks, area aside', () => {
    const missing = missingLabels({ names: DEFAULT_LABEL_NAMES, existing: ['hitl', 'flaky'] });

    expect(missing).toContain('agent-ready');
    expect(missing).not.toContain('hitl');
    expect(missing).not.toContain('area:');
  });

  it('reads the mapped name', () => {
    const names = { ...DEFAULT_LABEL_NAMES, ready: 'ai' };

    expect(missingLabels({ names, existing: ['ai'] })).not.toContain('ai');
  });
});
