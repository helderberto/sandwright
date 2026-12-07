export interface EditInput {
  readonly file_path?: string;
  readonly content?: string;
  readonly old_string?: string;
  readonly new_string?: string;
  readonly edits?: readonly { readonly old_string?: string; readonly new_string?: string }[];
}

export interface GuardContext {
  readonly cwd: string;
  // Globs, relative to cwd, of the files that define the checks. See checkGuard in #/shared.
  readonly checkPaths?: readonly string[];
}

export interface PathInput extends GuardContext {
  readonly path: string;
}

// The fields of Claude Code's PreToolUse hook input that the guards read.
export interface HookInput {
  readonly tool_name: string;
  readonly cwd: string;
  readonly tool_input: EditInput & { readonly command?: string };
}
