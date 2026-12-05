export interface InhibitorCommand {
  readonly bin: string;
  readonly args: readonly string[];
}

// The part of a child process the inhibitor needs, so tests can pass a fake.
export interface InhibitorProcess {
  once(event: 'spawn', listener: () => void): unknown;
  once(event: 'error', listener: (error: NodeJS.ErrnoException) => void): unknown;
  once(event: 'exit', listener: (code: number | null) => void): unknown;
  kill(): boolean;
}

export type SpawnInhibitor = (command: InhibitorCommand) => InhibitorProcess;

export interface KeepAwake {
  readonly stop: () => void;
}
