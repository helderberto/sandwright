const LOOP_MS = 4800;

const reveal = (): void => {
  const targets = document.querySelectorAll('.rv, .callout');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((target) => target.classList.add('in'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      }),
    { threshold: 0.2 },
  );
  targets.forEach((target) => observer.observe(target));
};

const waiting = (animation: Animation): boolean => {
  const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
  return target?.closest('.rv:not(.in)') != null;
};

const restart = (svg: Element): void => {
  svg.getAnimations({ subtree: true }).forEach((animation) => {
    animation.cancel();
    animation.play();
  });
};

export const initMotion = (): void => {
  reveal();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paused = { value: false };

  document.querySelectorAll<HTMLButtonElement>('[data-pause]').forEach((button) => {
    button.addEventListener('click', () => {
      paused.value = button.getAttribute('aria-pressed') !== 'true';
      document.querySelectorAll('[data-pause]').forEach((other) => {
        other.setAttribute('aria-pressed', String(paused.value));
      });
      document.documentElement.classList.toggle('mo-paused', paused.value);
      document.getAnimations().forEach((animation) => {
        if (paused.value) {
          animation.pause();
        } else if (animation.playState === 'paused' && !waiting(animation)) {
          animation.play();
        }
      });
    });
  });

  if (reduced) {
    return;
  }
  document.querySelectorAll('[data-loop]').forEach((svg) => {
    setInterval(() => {
      const section = svg.closest('.rv');
      if (!paused.value && section?.classList.contains('in') === true) {
        restart(svg);
      }
    }, LOOP_MS);
  });
};
