import { readFileSync } from 'node:fs';
import { shouldRetry } from './should-retry.ts';

const input = JSON.parse(readFileSync(0, 'utf8')) as Parameters<typeof shouldRetry>[0];

console.log(shouldRetry(input));
