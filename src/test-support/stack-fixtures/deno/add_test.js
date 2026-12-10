import { add } from './add.js';

Deno.test('adds', () => {
  if (add(1, 2) !== 3) {
    throw new Error('want 3');
  }
});
