import type React from 'react';
import { useState, useEffect, useRef, useCallback, lazy, Suspense } from 'react';
import { DISABLE_PRESENCE, type UserLocation } from '../lib/presence';
import { DetailsPanel, getPingMeta } from './DetailsPanel';

const MapWindow = lazy(() => import('./MapWindow'));

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const HudClock: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="tabular-nums text-[#00f0ff] tracking-wider">
      {currentTime.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })}
    </span>
  );
};

const Overlay: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [locations, setLocations] = useState<UserLocation[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserLocation | null>(null);

  const overlayRef = useRef<HTMLDivElement>(null);
  const scanLinesRef = useRef<HTMLDivElement>(null);
  const isClosingRef = useRef(false);

  const handleLocationsChange = useCallback((next: UserLocation[]) => {
    setLocations(next);
  }, []);

  const handleUserHover = useCallback((user: UserLocation | null) => {
    setSelectedUser(user);
  }, []);

  const finishClose = useCallback(() => {
    isClosingRef.current = false;
    setSelectedUser(null);
    setIsOpen(false);
  }, []);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    if (!overlayRef.current || prefersReducedMotion()) {
      finishClose();
      return;
    }

    const node = overlayRef.current;
    import('animejs')
      .then(({ animate, steps }) => {
        if (!overlayRef.current || overlayRef.current !== node) {
          finishClose();
          return;
        }

        animate(node, {
          opacity: [1, 0.7, 0.25, 0.45, 0],
          translateX: [0, 3, -3, 4, 0],
          translateY: [0, -2, 2, -2, 0],
          duration: 360,
          ease: steps(5),
          onComplete: finishClose,
        });
      })
      .catch(finishClose);
  }, [finishClose]);

  // Delegated click listener for #explore-button and any [data-explore-trigger]
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const trigger = target.closest('#explore-button, [data-explore-trigger]');
      if (!trigger) return;

      e.preventDefault();
      isClosingRef.current = false;
      setIsOpen(true);
    };

    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, []);

  // Body scroll lock + Escape key handling while open
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  // Anime.js v5 entrance animation
  useEffect(() => {
    if (!isOpen || !overlayRef.current || prefersReducedMotion()) return;

    const node = overlayRef.current;
    let cancelled = false;

    import('animejs').then(({ animate, stagger, steps }) => {
      if (cancelled || !overlayRef.current || overlayRef.current !== node) return;

      animate(node, {
        opacity: [0, 0.4, 0.18, 0.8, 1],
        translateX: [-4, 4, -2, 2, 0],
        duration: 420,
        ease: steps(6),
      });

      if (scanLinesRef.current) {
        animate(scanLinesRef.current, {
          opacity: [0, 0.25],
          duration: 380,
          ease: 'outQuad',
        });
      }

      const panels = node.querySelectorAll('.cp-panel');
      if (panels.length > 0) {
        animate(panels, {
          scale: [0.96, 1],
          opacity: [0, 1],
          translateY: [12, 0],
          delay: stagger(110),
          duration: 520,
          ease: 'outExpo',
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const pingMeta = getPingMeta(selectedUser?.ping);

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="CyberScan Tactical HUD"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-[9999] flex flex-col overflow-hidden"
      style={{
        backgroundColor: 'rgba(6, 13, 14, 0.88)',
        backdropFilter: 'blur(10px)',
      }}
    >
      {/* Subtle obsidian-pine tactical dot grid */}
      <div className="absolute inset-0 bg-[radial-gradient(rgba(0,240,255,0.18)_1px,transparent_1px)] bg-[size:22px_22px] opacity-25 pointer-events-none" />

      {/* Scanlines layer */}
      <div
        ref={scanLinesRef}
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(to bottom, transparent 50%, rgba(0, 0, 0, 0.16) 51%, transparent 51%)',
          backgroundSize: '100% 4px',
          opacity: 0.22,
        }}
      />

      {/* Film grain texture */}
      <div className="absolute inset-0 bg-noise opacity-[0.06] pointer-events-none" />

      {/* Top HUD Header Bar */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-4 md:px-6 py-3 border-b border-[#00f0ff]/30 bg-[#060d0e]/90 font-mono text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2.5 h-2.5 border border-[#00f0ff] bg-[#00f0ff]/25 shrink-0" />
          <span className="text-[#00f0ff] tracking-[0.18em] uppercase hidden sm:inline">
            Telemetry: Active
          </span>
          <span className="px-2 py-0.5 text-[10px] border border-cyber-yellow/50 text-cyber-yellow bg-cyber-yellow/10 tracking-[0.14em] uppercase whitespace-nowrap">
            {DISABLE_PRESENCE ? 'MODE: SIMULATED GRID' : 'MODE: LIVE GRID'}
          </span>
        </div>

        <div className="text-center uppercase tracking-[0.22em] font-semibold hidden md:block">
          <span className="text-[#df00fe]">Wolf</span>
          <span className="text-[#00f0ff]">Scan</span>
          <span className="text-cyber-yellow/90 ml-1.5 text-[10px]">v3.0</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <HudClock />
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close CyberScan HUD"
            className="flex items-center justify-center gap-1.5 px-2.5 h-8 border border-[#df00fe]/70 text-[#df00fe] hover:border-cyber-yellow hover:text-cyber-yellow hover:bg-cyber-yellow/10 transition-colors cursor-pointer"
          >
            <span className="text-[10px] tracking-[0.14em] uppercase hidden sm:inline">
              Esc
            </span>
            <span className="text-sm font-bold leading-none">×</span>
          </button>
        </div>
      </header>

      {/* Main Content Panels */}
      <div
        className="relative z-10 flex-1 flex items-center justify-center p-4 md:p-6 min-h-0"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleClose();
          }
        }}
      >
        <div className="w-full max-w-6xl h-full max-h-[78vh] flex flex-col lg:flex-row gap-4 md:gap-6 min-h-0">
          {/* Map Panel */}
          <section
            className="cp-panel relative w-full lg:w-[66%] h-[52%] lg:h-full border border-[#00f0ff]/45 flex flex-col min-h-0"
            style={{
              backgroundColor: 'rgba(6, 13, 14, 0.88)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 0 28px rgba(0, 240, 255, 0.12)',
            }}
          >
            {/* Corner brackets */}
            <div className="absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 border-[#00f0ff] pointer-events-none z-20" />
            <div className="absolute -top-px -right-px w-5 h-5 border-t-2 border-r-2 border-cyber-yellow pointer-events-none z-20" />
            <div className="absolute -bottom-px -left-px w-5 h-5 border-b-2 border-l-2 border-cyber-yellow pointer-events-none z-20" />
            <div className="absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 border-[#00f0ff] pointer-events-none z-20" />

            {/* Panel header */}
            <div className="relative z-10 flex justify-between items-center px-4 py-2 border-b border-[#00f0ff]/30 bg-black/50 text-[11px] font-mono uppercase tracking-[0.16em]">
              <span className="text-[#00f0ff]">Global Positioning Array</span>
              <span className="text-cyber-yellow/90 text-[10px]">
                Dark Matter · CartoDB
              </span>
            </div>

            {/* Map viewport */}
            <div className="relative flex-1 min-h-0">
              <Suspense
                fallback={
                  <div
                    className="absolute inset-0 flex flex-col items-center justify-center text-[#00f0ff] font-mono"
                    style={{ backgroundColor: 'rgba(6, 13, 14, 0.9)' }}
                  >
                    <div className="w-10 h-10 border-2 border-t-[#00f0ff] border-r-[#df00fe] border-b-[#fef851] border-l-transparent rounded-full animate-spin mb-3" />
                    <div className="text-[11px] uppercase tracking-[0.2em]">
                      Loading Map Module
                    </div>
                  </div>
                }
              >
                <MapWindow
                  onUserHover={handleUserHover}
                  onLocationsChange={handleLocationsChange}
                />
              </Suspense>
            </div>
          </section>

          {/* Details / Wolf Reticle Panel */}
          <aside
            className="cp-panel relative w-full lg:w-[34%] h-[48%] lg:h-full border border-[#df00fe]/45 flex flex-col min-h-0"
            style={{
              backgroundColor: 'rgba(6, 13, 14, 0.88)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 0 28px rgba(223, 0, 254, 0.12)',
            }}
          >
            {/* Corner brackets */}
            <div className="absolute -top-px -left-px w-5 h-5 border-t-2 border-l-2 border-[#df00fe] pointer-events-none z-20" />
            <div className="absolute -top-px -right-px w-5 h-5 border-t-2 border-r-2 border-[#00f0ff] pointer-events-none z-20" />
            <div className="absolute -bottom-px -left-px w-5 h-5 border-b-2 border-l-2 border-[#00f0ff] pointer-events-none z-20" />
            <div className="absolute -bottom-px -right-px w-5 h-5 border-b-2 border-r-2 border-[#df00fe] pointer-events-none z-20" />

            {/* Panel header */}
            <div className="relative z-10 flex justify-between items-center px-4 py-2 border-b border-[#df00fe]/30 bg-black/50 text-[11px] font-mono uppercase tracking-[0.16em]">
              <span className="text-[#df00fe]">Target Scanner</span>
              <span className="flex items-center gap-1.5 text-[10px]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    selectedUser
                      ? 'bg-cyber-green animate-pulse'
                      : 'bg-cyber-yellow/70'
                  }`}
                />
                <span
                  className={
                    selectedUser ? 'text-cyber-green' : 'text-cyber-yellow/80'
                  }
                >
                  {selectedUser ? 'Locked' : 'Standby'}
                </span>
              </span>
            </div>

            <div className="relative flex-1 min-h-0">
              <DetailsPanel user={selectedUser} />
            </div>
          </aside>
        </div>
      </div>

      {/* Footer status bar */}
      <footer className="relative z-20 flex flex-wrap justify-between items-center gap-2 px-4 md:px-6 py-2.5 border-t border-[#00f0ff]/25 bg-[#060d0e]/90 font-mono text-[10px] tracking-[0.14em] uppercase">
        <div className="text-[#00f0ff]/85">
          SYS: <span className="text-cyber-green">OPERATIONAL</span>
        </div>

        <div className="text-center text-gray-300">
          PRESENCE:{' '}
          {DISABLE_PRESENCE ? (
            <span className="text-cyber-yellow">SIMULATED GRID ({locations.length})</span>
          ) : (
            <span className="text-cyber-green">CLOUDFLARE DO LIVE</span>
          )}
        </div>

        <div className="text-gray-300">
          {selectedUser ? (
            <>
              PING:{' '}
              <span className={`font-semibold tabular-nums ${pingMeta.colorClass}`}>
                {pingMeta.label}
              </span>
            </>
          ) : (
            <span className="text-[#00f0ff]/65">SELECT A NODE</span>
          )}
        </div>
      </footer>
    </div>
  );
};

export default Overlay;
