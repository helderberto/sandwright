import { sandcastleSandbox, sandwrightSandbox } from '#/runners';
import { SANDBOX, type SandboxKind } from '#/shared';

// Linux judges sandwright's own sandbox. macOS stays on the current one until #249.
const OWN = process.platform === 'linux';

// The sandbox the suite attacks. Point it at another adapter to judge that one.
export const escapeSandbox = OWN ? sandwrightSandbox : sandcastleSandbox;

export const escapeSandboxKind = (): SandboxKind => {
  if (OWN) {
    return SANDBOX.sandwright;
  }
  return process.platform === 'darwin' ? SANDBOX.seatbelt : SANDBOX.bwrap;
};
