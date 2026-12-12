import { join } from 'node:path';
import { NOTIFIER_NAME } from './constants.ts';

export const notifierApp = (home: string) =>
  join(home, 'Library', 'Application Support', 'sandwright', `${NOTIFIER_NAME}.app`);
