import { sandwrightSandbox } from '#/runners';
import { SANDBOX, type SandboxKind } from '#/shared';

// The sandbox the suite attacks. Point it at another adapter to judge that one.
export const escapeSandbox = sandwrightSandbox;

export const escapeSandboxKind = (): SandboxKind => SANDBOX.sandwright;
