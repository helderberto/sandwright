import { createContext, use } from 'react';

type Announce = (message: string) => void;

// The page's one live region: many regions would each be read out as the list updates.
export const AnnounceContext = createContext<Announce>(() => undefined);

export const useAnnounce = (): Announce => use(AnnounceContext);
