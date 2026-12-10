export const RAIL_SEEN_KEY = 'sandwright:rail-seen';

// Whether the last visit showed the projects rail, so the loading page can leave room for it.
export const writeRailSeen = (seen: boolean): void => {
  try {
    window.localStorage.setItem(RAIL_SEEN_KEY, String(seen));
  } catch {
    // Storage can be off (private mode); the page then loads without the room.
  }
};
