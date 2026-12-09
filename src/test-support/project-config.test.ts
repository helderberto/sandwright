import { DEFAULT_LABEL_NAMES } from '#/labels';
import { projectConfig } from './project-config.ts';

describe('projectConfig', () => {
  it('sets nothing but the default label names', () => {
    expect(projectConfig()).toMatchObject({ checks: null, labels: DEFAULT_LABEL_NAMES });
  });

  it('takes overrides', () => {
    expect(projectConfig({ checks: ['npm test'] }).checks).toEqual(['npm test']);
  });
});
