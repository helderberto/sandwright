import type { Exec } from '#/exec';
import type { NOTES_MODE } from './constants.ts';

export type NotesMode = (typeof NOTES_MODE)[keyof typeof NOTES_MODE];

export interface NotesSetup {
  readonly mode: NotesMode;
  readonly tools: { readonly gh: Exec; readonly git: Exec };
  readonly secrets: readonly string[];
  // Notes never stop a run: a failed post is only warned about.
  readonly warn: (message: string) => void;
}
