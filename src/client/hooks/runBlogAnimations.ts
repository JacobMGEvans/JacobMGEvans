import {
  initSharedEffects,
  prefersReducedMotion,
} from './useSiteAnimations';

export default async function runBlogAnimations(): Promise<() => void> {
  document.documentElement.dataset.animReady = '1';

  const anime = await import('animejs');
  const cleanupShared = initSharedEffects(anime);

  if (prefersReducedMotion()) {
    return cleanupShared;
  }

  const { animate, stagger } = anime;
  const cards = document.querySelectorAll<HTMLElement>('.blog-card');

  const cardAnim =
    cards.length > 0
      ? animate(cards, {
          opacity: [0, 1],
          translateY: [18, 0],
          delay: stagger(80, { start: 120 }),
          ease: 'outExpo',
          duration: 700,
        })
      : null;

  return () => {
    cardAnim?.pause?.();
    cardAnim?.revert?.();
    cleanupShared();
  };
}
