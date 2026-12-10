interface Move {
  readonly indicator: HTMLElement | null;
  readonly target: HTMLElement | null;
}

const moveTo = ({ indicator, target }: Move, within: HTMLElement): void => {
  if (indicator === null || target === null) {
    return;
  }
  const y = target.getBoundingClientRect().top - within.getBoundingClientRect().top;
  indicator.style.setProperty('--y', `${y}px`);
  indicator.style.opacity = '1';
};

const initSidebar = (): void => {
  const side = document.querySelector<HTMLElement>('.side');
  const indicator = side?.querySelector<HTMLElement>('.side__ind') ?? null;
  if (side === null) {
    return;
  }
  const place = (link: HTMLElement | null): void => moveTo({ indicator, target: link }, side);
  place(side.querySelector<HTMLElement>('a[aria-current="page"]'));
  side.querySelectorAll<HTMLElement>('a').forEach((link) => {
    link.addEventListener('click', () => place(link));
  });
};

const initToc = (): void => {
  const nav = document.querySelector<HTMLElement>('.toc nav');
  const indicator = nav?.querySelector<HTMLElement>('.toc__ind') ?? null;
  if (nav === null) {
    return;
  }
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const headings = links.flatMap((link) => {
    const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    return heading === null ? [] : [{ link, heading }];
  });
  const update = (): void => {
    const passed = headings.filter(({ heading }) => heading.getBoundingClientRect().top < 140);
    const current = passed.at(-1)?.link ?? headings[0]?.link ?? null;
    links.forEach((link) => link.removeAttribute('aria-current'));
    current?.setAttribute('aria-current', 'true');
    moveTo({ indicator, target: current }, nav);
  };
  addEventListener('scroll', update, { passive: true });
  update();
};

export const initMarkers = (): void => {
  initSidebar();
  initToc();
};
