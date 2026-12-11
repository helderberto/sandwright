import { START_LOG_LINES, START_LOG_MAX_CHARS } from './constants.ts';

const isNoise = (line: string) =>
  line === '' || line.startsWith('at ') || line.startsWith('Node.js v');

// The last few lines of a log that say something: not blanks, stack frames or Node's footer.
export const logTail = (log: string) =>
  log
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => !isNoise(line))
    .slice(-START_LOG_LINES)
    .join(' ')
    .slice(-START_LOG_MAX_CHARS);
