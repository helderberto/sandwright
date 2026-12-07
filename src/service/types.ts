// What the login service runs: this node, this sandwright, with the PATH it has now.
export interface ServiceLaunch {
  readonly node: string;
  readonly bin: string;
  readonly path: string;
  readonly logPath: string;
}
