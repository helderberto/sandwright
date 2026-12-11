import { availableParallelism, loadavg } from 'node:os';

export const hostStats = () => ({
  load: loadavg()[0] ?? 0,
  cores: availableParallelism(),
});
