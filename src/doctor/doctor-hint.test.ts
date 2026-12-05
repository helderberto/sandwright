import { isSetupError, withDoctorHint } from './doctor-hint.ts';

describe('withDoctorHint', () => {
  it('adds the doctor hint on its own line', () => {
    expect(withDoctorHint('No agent login.')).toBe(
      'No agent login.\nRun `sandwright doctor` to check your setup.',
    );
  });
});

describe('isSetupError', () => {
  it.each([
    'bwrap: setting up uid map: Permission denied',
    'Mount hostPath does not exist: /home/me/skills',
    'sandbox-exec: execvp() failed',
  ])('spots a setup failure: %s', (message) => {
    expect(isSetupError(message)).toBe(true);
  });

  it('leaves other failures alone', () => {
    expect(isSetupError('budget exceeded')).toBe(false);
  });
});
