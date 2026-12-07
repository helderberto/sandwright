export const SHELLS = ['bash', 'zsh', 'fish'] as const;

// The hidden flag the scripts call for the run ids in the state folder.
export const RUN_IDS_FLAG = '--run-ids';

export const RUN_IDS = `sandwright completion ${RUN_IDS_FLAG} 2>/dev/null`;
