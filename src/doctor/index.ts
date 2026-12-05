export { CHECK_TIMEOUT_MS, DOCTOR_HINT } from './constants.ts';
export { isSetupError, withDoctorHint } from './doctor-hint.ts';
export { exitCode } from './exit-code.ts';
export { formatJson, formatReport } from './format-report.ts';
export { parseDoctorArgs } from './parse-doctor-args.ts';
export { resolveRepo, runDoctor } from './run-doctor.ts';
export { createSystemDeps } from './system-deps.ts';
export type { CheckResult, CheckStatus, DoctorArgs, DoctorDeps, DoctorFacts } from './types.ts';
