import type React from 'react';
import { useEffect, useRef } from 'react';
import type { Scope } from 'animejs';

/**
 * Hook that wraps anime.js v5 `createScope` with automatic cleanup and
 * `prefers-reduced-motion` awareness.
 */
export function useAnimeScope(
  rootRef: React.RefObject<HTMLElement | null>,
  setupFn: (scope?: Scope) => void,
  dependencies: React.DependencyList = []
) {
  const scopeRef = useRef<Scope | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !rootRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let cancelled = false;
    const root = rootRef.current;

    import('animejs').then(({ createScope }) => {
      if (cancelled || !rootRef.current || rootRef.current !== root) return;
      scopeRef.current = createScope({ root }).add(setupFn);
    });

    return () => {
      cancelled = true;
      scopeRef.current?.revert();
      scopeRef.current = null;
    };
  }, dependencies);

  return scopeRef;
}
