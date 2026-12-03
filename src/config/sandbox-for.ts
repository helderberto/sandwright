import type { SandboxKind } from '#/shared';

export const sandboxFor = (platform: NodeJS.Platform): SandboxKind =>
  platform === 'darwin' ? 'seatbelt' : 'bwrap';
