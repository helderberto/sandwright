export interface Job {
  name: string;
  repo: string;
  brief: string;
  branch: string;
  model: string;
  maxIterations: number;
  logPath: string;
  skillsDir: string;
  claudeHome: string;
}

export interface Outcome {
  commits: number;
  completed: boolean;
}

export type Runner = (job: Job, signal: AbortSignal) => Promise<Outcome>;

export interface SetupPaths {
  skillsDir: string;
  claudeHome: string;
  logsDir: string;
}
