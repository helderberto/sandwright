import { webcrypto } from 'node:crypto';

// vmThreads gives each worker a fresh context whose crypto has no subtle, which hashing needs.
if (globalThis.crypto?.subtle === undefined) {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
}
