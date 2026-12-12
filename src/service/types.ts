// What the login service runs: this node, this sandwright, with the PATH it has now.
export interface ServiceLaunch {
  readonly node: string;
  readonly bin: string;
  readonly path: string;
  readonly logPath: string;
  // Projects are set: sandwright watch starts beside the dashboard.
  readonly watch: boolean;
  // The dashboard listens on the LAN too, for phones to pair.
  readonly lan: boolean;
}
