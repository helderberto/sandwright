import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { notifierApp } from './notifier-app.ts';
import { senderCommand } from './sender-command.ts';
import type { Notice } from './types.ts';

// Shows a notice and moves on: a notification that fails to show never fails a run.
export const notify = (notice: Notice) => {
  const app = notifierApp(homedir());
  const command = senderCommand({
    platform: process.platform,
    app: existsSync(app) ? app : null,
    notice,
  });
  if (command === null) {
    return;
  }
  execFile(command.bin, [...command.args], () => {});
};
