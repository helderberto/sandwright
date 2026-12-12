export interface Notice {
  readonly title: string;
  readonly body: string;
  // Opened when the notification is clicked, where the sender supports it.
  readonly url?: string;
}

export interface SenderCommand {
  readonly bin: string;
  readonly args: readonly string[];
}
