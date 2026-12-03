import { SANDBOX, type SandboxKind } from '#/shared';

const SANDBOX_BY_PLATFORM: Partial<Record<NodeJS.Platform, SandboxKind>> = {
  darwin: SANDBOX.seatbelt,
};

export const sandboxFor = (platform: NodeJS.Platform): SandboxKind =>
  SANDBOX_BY_PLATFORM[platform] ?? SANDBOX.bwrap;
