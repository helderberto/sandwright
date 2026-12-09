import { sandcastleSandbox, sandwrightSandbox } from '#/runners';
import { SANDBOX, type SandboxKind } from '#/shared';

// sandwright's own sandbox on Linux (Bubblewrap) and macOS (Seatbelt). Other platforms stay on Sandcastle.
const OWN = process.platform === 'linux' || process.platform === 'darwin';

// The sandbox the suite attacks. Point it at another adapter to judge that one.
export const escapeSandbox = OWN ? sandwrightSandbox : sandcastleSandbox;

export const escapeSandboxKind = (): SandboxKind => (OWN ? SANDBOX.sandwright : SANDBOX.bwrap);
