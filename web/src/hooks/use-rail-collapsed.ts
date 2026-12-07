import { useState } from 'react';

export const RAIL_KEY = 'sandwright:rail-collapsed';

const read = (): boolean => {
  try {
    return window.localStorage.getItem(RAIL_KEY) === 'true';
  } catch {
    return false;
  }
};

const write = (collapsed: boolean): void => {
  try {
    window.localStorage.setItem(RAIL_KEY, String(collapsed));
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};

// Whether the projects rail shows only badges, kept in the browser.
export const useRailCollapsed = (): readonly [boolean, () => void] => {
  const [collapsed, setCollapsed] = useState(read);
  const toggle = () => {
    setCollapsed((current) => {
      write(!current);
      return !current;
    });
  };
  return [collapsed, toggle];
};
