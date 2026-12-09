import { execFile } from 'node:child_process';
import { MIN_DARWIN, SANDBOX_EXEC } from './seatbelt-constants.ts';

const REFUSE_OLD = `Seatbelt needs macOS 14 or later (Darwin ${MIN_DARWIN})`;

// Why this Darwin release can't run the sandbox, or null. `release` is `os.release()`.
export const refusalOfDarwin = (release: string): string | null => {
  const major = Number(release.split('.')[0]);
  return Number.isInteger(major) && major >= MIN_DARWIN
    ? null
    : `${REFUSE_OLD}, found Darwin ${release || 'unknown'}`;
};

export interface SeatbeltFailure {
  readonly error: string;
  readonly fix: string;
}

// The smallest sandbox: it fails when sandwright already runs inside one, as a Seatbelt can't nest.
export const SEATBELT_PROBE_ARGS = ['-p', '(version 1)(allow default)', '/usr/bin/true'] as const;

export const describeSeatbeltFailure = (error: string): SeatbeltFailure => ({
  error,
  fix: /sandbox_apply|not permitted/i.test(error)
    ? "sandwright already runs inside another sandbox, and Seatbelt can't nest: switch off the agent's own sandbox"
    : `run ${SANDBOX_EXEC} ${SEATBELT_PROBE_ARGS.map((arg) => `'${arg}'`).join(' ')} by hand to see why it stops`,
});

const startSandbox = () =>
  new Promise<string | null>((resolve) => {
    execFile(SANDBOX_EXEC, [...SEATBELT_PROBE_ARGS], (error, _stdout, stderr) => {
      resolve(error === null ? null : stderr.trim() || error.message);
    });
  });

// Refuses an old macOS, or a sandbox that can't start. A run never falls back to none.
export const ensureSeatbelt = async (release: string): Promise<void> => {
  const old = refusalOfDarwin(release);
  if (old !== null) {
    throw new Error(old);
  }
  const error = await startSandbox();
  if (error !== null) {
    throw new Error(
      `Seatbelt can't start a sandbox: ${error}. Fix: ${describeSeatbeltFailure(error).fix}`,
    );
  }
};
