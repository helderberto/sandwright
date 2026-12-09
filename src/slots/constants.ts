export const SLOT_EXTENSION = '.json';

// How often a queued run looks for a free slot.
export const SLOT_POLL_MS = 2000;

// Each slot owns PORT_RANGE_SIZE ports from its base, below the OS ephemeral range.
export const PORT_RANGE_START = 20000;
export const PORT_RANGE_SIZE = 100;
