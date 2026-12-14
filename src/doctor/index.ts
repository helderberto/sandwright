export { CHECK_TIMEOUT_MS, DOCTOR_HINT } from './constants.ts';
export { isSetupError, withDoctorHint } from './doctor-hint.ts';
export { exitCode } from './exit-code.ts';
export { formatReadiness } from './format-readiness.ts';
export { formatJson, formatReport } from './format-report.ts';
export { parseDoctorArgs } from './parse-doctor-args.ts';
export { resolveRepo } from './resolve-repo.ts';
export { countStale } from './ready-checks.ts';
export { runDoctor } from './run-doctor.ts';
export { runReadiness } from './run-readiness.ts';
export type { ReadinessLive } from './run-readiness.ts';
export { readFailingChecks, settleReadiness } from './settle-readiness.ts';
export { createSystemDeps } from './system-deps.ts';
export type {
  CheckResult,
  CheckStatus,
  DoctorArgs,
  DoctorDeps,
  DoctorFacts,
  Readiness,
  ReadyCheck,
} from './types.ts';
