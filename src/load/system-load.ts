import { loadavg } from 'node:os';

export const systemLoad = () => loadavg()[0] ?? 0;
