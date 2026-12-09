import { sandcastleSandbox } from '#/runners';
import { SANDBOX, type SandboxKind } from '#/shared';

// The sandbox the suite attacks. Point it at another adapter to judge that one.
export const escapeSandbox = sandcastleSandbox;

export const escapeSandboxKind = (): SandboxKind =>
  process.platform === 'darwin' ? SANDBOX.seatbelt : SANDBOX.bwrap;
