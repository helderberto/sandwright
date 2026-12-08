import { PHONE_QUERY } from '@/lib/phone';

import { useMediaQuery } from './use-media-query';

export const usePhoneLayout = (): boolean => useMediaQuery(PHONE_QUERY);
