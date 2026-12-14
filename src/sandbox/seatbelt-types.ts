// What a command may reach on the network.
export interface NetworkRule {
  readonly kind: 'loopback';
  readonly port: number;
}

// Everything a Seatbelt profile needs, as plain data. Every path is a real path.
export interface ProfileSpec {
  // Roots the command may write.
  readonly writable: readonly string[];
  // Single files it may write, and the `.lock` beside each.
  readonly writableFiles: readonly string[];
  // Folders it may read, beyond the system's own.
  readonly readOnly: readonly string[];
  // Paths inside a writable root that stay read-only.
  readonly protectedPaths: readonly string[];
  // .git folders and files inside the read-only folders. Reading them is denied.
  readonly masked: readonly string[];
  // Named Mach services the command may look up. Off by default.
  readonly machServices: readonly string[];
  // Named Mach services the command may register. Off by default.
  readonly machRegister: readonly string[];
  // IOKit user-client classes the command may open. Off by default.
  readonly iokitClasses: readonly string[];
  readonly network: NetworkRule;
  // Further host loopback ports the command may reach.
  readonly hostPorts: readonly number[];
}

export interface Profile {
  readonly text: string;
  // Each `-D key=value` the text refers to with `(param "key")`.
  readonly params: Readonly<Record<string, string>>;
}
