import { ChevronDownIcon, RadarIcon } from './icons';

const heroBadges = [
  'TypeScript',
  'Rust',
  'Cloudflare Workers',
  'React',
  'Python',
  'Formal Verification',
];

export function Hero() {
  return (
    <section
      aria-label="Introduction"
      className="relative min-h-[84vh] md:min-h-[88vh] flex items-center overflow-hidden bg-[#060d0e]"
    >
      {/* Full-bleed PNW wolf backdrop */}
      <img
        src="/hero-pnw-wolf.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-[72%_58%] scale-[1.01] select-none pointer-events-none"
        loading="eager"
        decoding="async"
      />

      {/* Multi-layer obsidian-pine scrim keeping right-side wolf, topo mist & aurora vivid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(6,13,14,0.92) 0%, rgba(6,13,14,0.74) 44%, rgba(6,13,14,0.20) 78%, rgba(6,13,14,0.34) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,13,14,0.52) 0%, rgba(6,13,14,0) 24%, rgba(6,13,14,0) 74%, #060d0e 100%)',
        }}
      />

      {/* Atmospheric cyan & aurora accent orbs */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_22%_44%,rgba(0,240,255,0.14),transparent_45%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_68%_18%,rgba(223,0,254,0.08),transparent_36%)]"
      />

      {/* Editorial foreground */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-24 pb-28 sm:pb-32 relative z-10 w-full min-w-0">
        <div className="max-w-2xl min-w-0">
          {/* Eyebrow pill */}
          <div className="eyebrow-pill inline-flex flex-wrap items-center gap-2 px-3 sm:px-3.5 py-1.5 max-w-full rounded-full border border-mountain-blue/30 bg-[#0c1614]/80 backdrop-blur-md text-[10px] sm:text-xs font-mono tracking-[0.1em] sm:tracking-[0.12em] uppercase text-mountain-blue/95 mb-6 shadow-[0_0_24px_rgba(0,240,255,0.12)]">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mountain-blue opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-mountain-blue shadow-[0_0_8px_rgba(0,240,255,0.9)]" />
            </span>
            <span className="sm:hidden">PNW · Principal Engineer</span>
            <span className="hidden sm:inline">
              PNW // 47.6°N · Principal Engineer · Cloudflare Workers
            </span>
          </div>

          {/* Primary headline */}
          <h1
            id="hero-title"
            data-text="Jacob M.G. Evans"
            className="hero-glitch-text font-heading text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-[1.04]"
          >
            Jacob M.G.{' '}
            <span className="bg-gradient-to-r from-mountain-blue via-cyber-blue to-cyber-pink bg-clip-text text-transparent">
              Evans
            </span>
          </h1>

          {/* Gradient divider */}
          <div
            aria-hidden="true"
            className="mt-6 h-[2px] w-44 rounded-full bg-gradient-to-r from-mountain-blue via-cyber-pink to-transparent shadow-[0_0_12px_rgba(0,240,255,0.45)]"
          />

          {/* Subtitle */}
          <p
            id="hero-subtitle"
            className="mt-6 text-base sm:text-lg md:text-xl text-slate-200/90 leading-relaxed max-w-xl font-body"
          >
            Building developer tools, resilient edge systems, and welcoming
            open-source communities — Pacific Northwest roots, systems on the
            wire.
          </p>

          {/* Compact capability badges */}
          <div
            id="hero-badges"
            className="mt-7 flex flex-wrap items-center gap-2 sm:gap-2.5"
          >
            {heroBadges.map((label) => (
              <span key={label} className="cyber-badge">
                {label}
              </span>
            ))}
          </div>

          {/* Dual CTA row */}
          <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              id="explore-button"
              type="button"
              className="cyber-btn-primary inline-flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <RadarIcon className="w-4 h-4 shrink-0" />
              <span>Launch Cyber HUD</span>
            </button>

            <a
              href="#telemetry"
              className="cyber-btn-ghost inline-flex items-center justify-center gap-2"
            >
              <span>Live Telemetry</span>
            </a>

            <a
              href="/blog"
              className="group inline-flex items-center gap-1.5 px-2 py-2 font-sans text-sm sm:text-base font-semibold tracking-wide text-mountain-blue/90 hover:text-white transition-colors"
            >
              <span>Read Field Notes</span>
              <span
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:translate-x-1"
              >
                →
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom telemetry bar */}
      <div className="hidden sm:flex items-center justify-between max-w-6xl mx-auto px-6 py-4 absolute bottom-0 inset-x-0 z-10 border-t border-white/[0.08] font-mono text-[11px] uppercase tracking-[0.18em] text-slate-300/80">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-2 text-slate-200">
            <span
              className="h-1.5 w-1.5 rounded-full bg-cyber-green shadow-[0_0_8px_rgba(57,255,20,0.9)]"
              aria-hidden="true"
            />
            SYS.STATUS: ONLINE
          </span>
          <span aria-hidden="true" className="text-mountain-blue/40">
            ·
          </span>
          <span>BUILD: TS / RS / CF</span>
          <span aria-hidden="true" className="text-mountain-blue/40">
            ·
          </span>
          <span>VETERAN: USAF</span>
        </div>

        <a
          href="#about"
          aria-label="Scroll to About section"
          className="inline-flex items-center gap-1.5 text-mountain-blue/80 hover:text-white transition-colors"
        >
          <span>Scroll</span>
          <ChevronDownIcon className="w-4 h-4 animate-bounce" />
        </a>
      </div>
    </section>
  );
}
