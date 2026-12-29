import type { FC } from 'react';

export const BackgroundElements: FC = () => (
  <>
    <div className="topo-bg" aria-hidden="true" />
    <div
      className="fixed inset-0 -z-10 pointer-events-none bg-noise"
      aria-hidden="true"
    />
    <div className="parallax-mountains" aria-hidden="true" />
    <div className="scanlines-subtle" aria-hidden="true" />
  </>
);
