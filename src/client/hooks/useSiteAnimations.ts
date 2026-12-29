type AnimeModule = typeof import('animejs');

type ControllableAnimation = {
  pause?: () => unknown;
  revert?: () => unknown;
};

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function revealAllImmediately() {
  document
    .querySelectorAll<HTMLElement>('.reveal-on-scroll, .animate-fade-in')
    .forEach((el) => {
      el.classList.add('is-revealed');
      el.style.opacity = '1';
      el.style.transform = 'none';
    });
}

function ensureGridOverlays() {
  document.querySelectorAll('.content-section').forEach((section) => {
    if (!section.querySelector(':scope > .grid-overlay')) {
      const gridOverlay = document.createElement('div');
      gridOverlay.classList.add('grid-overlay');
      section.appendChild(gridOverlay);
    }
  });
}

export function initSharedEffects(anime: AnimeModule): () => void {
  const { animate, steps } = anime;
  const reducedMotion = prefersReducedMotion();
  const cleanups: Array<() => void> = [];
  const runningAnimations: ControllableAnimation[] = [];

  document.documentElement.dataset.animReady = '1';
  ensureGridOverlays();

  if (reducedMotion) {
    revealAllImmediately();
    const tracks = document.querySelector<HTMLElement>('.wolf-tracks');
    if (tracks) tracks.style.opacity = '0.12';
    return () => {};
  }

  // Reveal-on-scroll and fade-in observer
  const revealTargets = document.querySelectorAll<HTMLElement>(
    '.reveal-on-scroll, .animate-fade-in'
  );
  if (revealTargets.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target instanceof HTMLElement) {
            const el = entry.target;
            el.classList.add('is-revealed');

            if (el.classList.contains('animate-fade-in')) {
              const anim = animate(el, {
                opacity: [0, 1],
                translateY: [20, 0],
                ease: 'outExpo',
                duration: 750,
              });
              runningAnimations.push(anim);
            }

            obs.unobserve(el);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -32px 0px' }
    );

    revealTargets.forEach((el) => observer.observe(el));
    cleanups.push(() => observer.disconnect());
  } else {
    revealAllImmediately();
  }

  // Passive scroll listener throttled with requestAnimationFrame
  const mountains = document.querySelector<HTMLElement>('.parallax-mountains');
  const scanlines = document.querySelector<HTMLElement>('.scanlines');

  if (mountains || scanlines) {
    let rafId: number | null = null;

    const applyParallax = () => {
      rafId = null;
      const scrollY = window.scrollY;
      if (mountains) {
        const offsetY = Math.min(scrollY * 0.12, 180);
        mountains.style.transform = `translate3d(0, ${offsetY}px, 0)`;
        mountains.style.opacity = String(
          Math.max(0.14, Math.min(0.42, 0.18 + scrollY * 0.00035))
        );
      }
      if (scanlines) {
        scanlines.style.opacity = String(
          Math.max(0.06, Math.min(0.18, 0.08 + scrollY * 0.00015))
        );
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    applyParallax();

    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    });
  }

  // Subtle hover glitch on .cyber-glitch elements (animejs v5 syntax)
  document.querySelectorAll<HTMLElement>('.cyber-glitch').forEach((el) => {
    const onEnter = () => {
      const anim = animate(el, {
        skewX: [0, -4, 4, 0],
        translateX: [0, -4, 4, 0],
        color: [
          { to: '#00F0FF', duration: 90 },
          { to: '#DF00FE', duration: 90 },
          { to: '#39FF14', duration: 90 },
          { to: '#FFFFFF', duration: 90 },
        ],
        ease: steps(1),
        duration: 420,
      });
      runningAnimations.push(anim);
    };

    el.addEventListener('mouseenter', onEnter);
    cleanups.push(() => el.removeEventListener('mouseenter', onEnter));
  });

  // Ambient wolf-tracks breathing fade
  const tracks = document.querySelector<HTMLElement>('.wolf-tracks');
  if (tracks) {
    const intro = animate(tracks, {
      opacity: [0, 0.14],
      ease: 'inOutQuad',
      duration: 2400,
      onComplete: () => {
        const loopAnim = animate(tracks, {
          opacity: [0.14, 0.06],
          ease: 'inOutSine',
          duration: 6000,
          alternate: true,
          loop: true,
        });
        runningAnimations.push(loopAnim);
      },
    });
    runningAnimations.push(intro);
  }

  // Ambient cyan/magenta glow loops
  if (document.querySelector('.glow-animate')) {
    runningAnimations.push(
      animate('.glow-animate', {
        boxShadow: [
          '0 0 0px rgba(0, 240, 255, 0.25), 0 0 0px rgba(223, 0, 254, 0.25)',
          '0 0 18px rgba(0, 240, 255, 0.6), 0 0 36px rgba(223, 0, 254, 0.35)',
        ],
        alternate: true,
        loop: true,
        ease: 'inOutSine',
        duration: 2400,
      })
    );
  }

  if (document.querySelector('.drop-shadow-glow')) {
    runningAnimations.push(
      animate('.drop-shadow-glow', {
        textShadow: [
          '0 0 5px rgba(0, 240, 255, 0.45), 0 0 10px rgba(223, 0, 254, 0.25)',
          '0 0 18px rgba(0, 240, 255, 0.75), 0 0 28px rgba(223, 0, 254, 0.45)',
        ],
        alternate: true,
        loop: true,
        ease: 'inOutSine',
        duration: 2400,
      })
    );
  }

  return () => {
    runningAnimations.forEach((anim) => {
      anim.pause?.();
      anim.revert?.();
    });
    cleanups.forEach((fn) => fn());
  };
}

export default async function runSiteAnimations(): Promise<() => void> {
  document.documentElement.dataset.animReady = '1';

  const anime = await import('animejs');
  const cleanupShared = initSharedEffects(anime);

  if (prefersReducedMotion()) {
    return cleanupShared;
  }

  const { animate, stagger } = anime;
  const heroAnimations: ControllableAnimation[] = [];

  // Keep hero text visible on frame 0 (no LCP/FOIT flash) with a subtle entrance rise
  if (document.querySelector('#hero-title')) {
    heroAnimations.push(
      animate('#hero-title', {
        translateY: [14, 0],
        ease: 'outExpo',
        duration: 700,
      })
    );
  }

  if (document.querySelector('#hero-subtitle')) {
    heroAnimations.push(
      animate('#hero-subtitle', {
        translateY: [10, 0],
        ease: 'outExpo',
        duration: 650,
        delay: 75,
      })
    );
  }

  const badges = document.querySelectorAll('#hero-badges .cyber-badge, #hero-badges .tech-badge');
  if (badges.length > 0) {
    heroAnimations.push(
      animate(badges, {
        translateY: [8, 0],
        delay: stagger(40, { start: 110 }),
        ease: 'outExpo',
        duration: 500,
      })
    );
  }

  return () => {
    heroAnimations.forEach((anim) => {
      anim.pause?.();
      anim.revert?.();
    });
    cleanupShared();
  };
}
