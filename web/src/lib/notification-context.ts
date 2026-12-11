import { createContext } from 'react';

import type { NotificationSettings } from '@/hooks/use-notification-settings';

import type { FeedItem } from './notification-feed';

// The notification list and how to open a run from it: App provides it, the headers' bell reads it.
export interface NotificationFeed {
  readonly feed: readonly FeedItem[];
  readonly onOpen: (runId: string) => void;
  readonly settings: BellSettings;
}

export type BellSettings = Pick<
  NotificationSettings,
  'notificationsOn' | 'soundOn' | 'permission' | 'enable' | 'disable' | 'setSound'
>;

const OFF: BellSettings = {
  notificationsOn: false,
  soundOn: false,
  permission: 'unsupported',
  enable: () => undefined,
  disable: () => undefined,
  setSound: () => undefined,
};

export const NotificationContext = createContext<NotificationFeed>({
  feed: [],
  onOpen: () => undefined,
  settings: OFF,
});
