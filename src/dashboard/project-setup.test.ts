import { parseSetupBody } from './project-setup.ts';

describe('parseSetupBody', () => {
  it('reads an add with its target and whether to only preview', () => {
    expect(parseSetupBody({ step: 'add', text: '{"target":"../shop","dryRun":true}' })).toEqual({
      step: 'add',
      target: '../shop',
      dryRun: true,
    });
  });

  it('reads a label with the repo and the issue number', () => {
    expect(parseSetupBody({ step: 'label', text: '{"repo":"/work/shop","number":12}' })).toEqual({
      step: 'label',
      repo: '/work/shop',
      number: 12,
    });
  });

  it('reads a triage and a status with the repo', () => {
    expect(parseSetupBody({ step: 'triage', text: '{"repo":"/work/shop"}' })).toEqual({
      step: 'triage',
      repo: '/work/shop',
    });
    expect(parseSetupBody({ step: 'status', text: '{"repo":"/work/shop"}' })).toEqual({
      step: 'status',
      repo: '/work/shop',
    });
  });

  it.each([
    ['add', '{"target":"","dryRun":false}'],
    ['add', '{"target":"--yes","dryRun":false}'],
    ['add', '{"target":"../shop"}'],
    ['label', '{"repo":"/work/shop","number":0}'],
    ['label', '{"repo":"/work/shop","number":"12"}'],
    ['triage', '{"repo":""}'],
    ['triage', 'not json'],
  ] as const)('refuses a %s body that is not whole: %s', (step, text) => {
    expect(parseSetupBody({ step, text })).toBeNull();
  });
});
