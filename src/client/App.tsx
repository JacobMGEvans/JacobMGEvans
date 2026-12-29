import type React from 'react';
import { useEffect } from 'react';
import runSiteAnimations from './hooks/useSiteAnimations';
import runBlogAnimations from './hooks/runBlogAnimations';
import Overlay from './components/Overlay';

const App: React.FC = () => {
  useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;

    const isBlog =
      window.location.pathname === '/blog' ||
      window.location.pathname === '/blog/';

    const initPromise = isBlog ? runBlogAnimations() : runSiteAnimations();

    initPromise.then((fn) => {
      if (!active) {
        fn();
      } else {
        cleanup = fn;
      }
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, []);

  return <Overlay />;
};

export { App };
