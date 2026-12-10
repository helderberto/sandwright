import { sandwrightSandbox } from '#/runners';
import { SANDBOX, type SandboxKind } from '#/shared';

// The sandbox the suite attacks. Point it at another adapter to judge that one.
export const escapeSandbox = sandwrightSandbox;

export const escapeSandboxKind = (): SandboxKind => SANDBOX.sandwright;

// `SANDWRIGHT_ESCAPE_VM=1` points the suite at the VM mode on macOS: the Linux jail, run in Lima.
// Every expectation is then the Linux one, so a test asks `escapePlatform`, never `process.platform`.
export const escapeVm = process.env.SANDWRIGHT_ESCAPE_VM === '1';

export const escapePlatform: NodeJS.Platform = escapeVm ? 'linux' : process.platform;
