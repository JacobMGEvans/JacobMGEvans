import { CloseIcon, MenuIcon, RadarIcon } from './icons';

const navItems = [
  { label: 'About', href: '/#about' },
  { label: 'Telemetry', href: '/#telemetry' },
  { label: 'Open Source', href: '/#oss' },
  { label: 'Writing', href: '/blog' },
  { label: 'Wild', href: '/#outdoor' },
];

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full bg-[#060d0e]/82 backdrop-blur-xl border-b border-mountain-blue/20 text-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <a
          href="/"
          className="group flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-mountain-blue rounded-xl"
        >
          <img
            src="/wolf-emblem.webp"
            alt=""
            aria-hidden="true"
            width={36}
            height={36}
            className="h-9 w-9 rounded-xl border border-mountain-blue/40 object-cover shadow-[0_0_16px_rgba(0,240,255,0.22)] transition-all duration-300 group-hover:border-mountain-blue/80 group-hover:shadow-[0_0_22px_rgba(0,240,255,0.42)] group-hover:scale-105"
          />
          <span className="font-heading font-bold tracking-wide text-white text-sm sm:text-base whitespace-nowrap group-hover:text-mountain-blue transition-colors">
            Jacob M.G. Evans
          </span>
          <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-md font-mono text-[10px] tracking-[0.16em] uppercase text-mountain-blue/90 border border-mountain-blue/25 bg-mountain-blue/[0.07]">
            PRINCIPAL ENGINEER
          </span>
        </a>

        {/* Desktop Nav + Action */}
        <div className="flex items-center gap-2 sm:gap-4 md:gap-5 shrink-0">
          <nav aria-label="Primary" className="hidden md:flex items-center gap-5 lg:gap-6">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="cyber-nav-link whitespace-nowrap text-xs lg:text-[13px] font-sans font-semibold uppercase tracking-[0.14em] text-slate-300 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            data-explore-trigger="true"
            aria-label="Open Cyber HUD Explorer"
            className="cyber-btn-ghost inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-heading uppercase tracking-[0.14em] border border-mountain-blue/40 bg-mountain-blue/[0.08] text-mountain-blue hover:bg-mountain-blue/20 hover:text-white hover:border-mountain-blue/80 hover:shadow-[0_0_16px_rgba(0,240,255,0.28)] transition-all duration-200 cursor-pointer whitespace-nowrap"
          >
            <RadarIcon className="w-3.5 h-3.5 shrink-0" />
            <span>HUD</span>
          </button>

          {/* Zero-hydration mobile drawer */}
          <details className="md:hidden relative group">
            <summary
              aria-label="Toggle navigation menu"
              className="list-none [&::-webkit-details-marker]:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg border border-white/15 bg-white/[0.04] text-slate-200 hover:border-mountain-blue/50 hover:text-mountain-blue transition-colors cursor-pointer"
            >
              <MenuIcon className="w-5 h-5 group-open:hidden" />
              <CloseIcon className="w-5 h-5 hidden group-open:block" />
            </summary>

            <nav
              aria-label="Mobile"
              className="pnw-panel absolute right-0 top-[calc(100%+0.65rem)] w-56 rounded-xl border border-mountain-blue/30 bg-[#060d0e]/95 backdrop-blur-xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.75)] flex flex-col gap-1"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="cyber-nav-link px-3 py-2.5 rounded-lg text-sm font-sans font-semibold uppercase tracking-[0.14em] text-slate-200 hover:text-mountain-blue hover:bg-mountain-blue/10 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </details>
        </div>
      </div>

      {/* Subtle cyan-to-magenta hairline */}
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-mountain-blue/35 to-cyber-pink/25 pointer-events-none"
      />
    </header>
  );
}
