export const INSTALL_LABEL = 'Install app';

export const IOS_INSTALL_HINT = 'To install on iPhone or iPad: Share, then Add to Home Screen.';

// iPadOS asks for the desktop site and calls itself a Mac. Only its touch screen tells them apart.
export const isIos = ({
  userAgent,
  maxTouchPoints,
}: {
  readonly userAgent: string;
  readonly maxTouchPoints: number;
}): boolean =>
  /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1);
