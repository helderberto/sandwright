// docs/assets/icon/favicon.svg, with a dot in the failed colour when a run needs attention.
const MARK =
  '<rect width="100" height="100" rx="22" fill="#1E1A17"/><g transform="translate(14 14) scale(0.72)"><rect x="44" y="3" width="12" height="27" rx="6" fill="#F4EEE6"/><rect x="44.5" y="28" width="11" height="9" fill="#C0623B"/><path d="M50 37 L82 55 Q78 83 50 97 Q22 83 18 55 Z" fill="#E3C99A" stroke="#1E1A17" stroke-width="3" stroke-linejoin="round"/><path d="M50 88 V56 M50 75 L37 62 M50 75 L63 62" stroke="#1E1A17" stroke-width="3.5" stroke-linecap="round" fill="none"/><circle cx="37" cy="61" r="4.5" fill="#1E1A17"/><circle cx="50" cy="54" r="4.5" fill="#1E1A17"/><circle cx="63" cy="61" r="4.5" fill="#1E1A17"/></g>';
const BADGE = '<circle cx="80" cy="20" r="18" fill="#B3261E" stroke="#F4EEE6" stroke-width="6"/>';

export const faviconHref = (attention: boolean): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${MARK}${attention ? BADGE : ''}</svg>`,
  )}`;
