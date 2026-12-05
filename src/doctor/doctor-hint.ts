import { DOCTOR_HINT, SETUP_ERROR_PATTERN } from './constants.ts';

export const withDoctorHint = (message: string) => `${message}\n${DOCTOR_HINT}`;

// A run that failed this way failed for a reason doctor checks.
export const isSetupError = (message: string) => SETUP_ERROR_PATTERN.test(message);
