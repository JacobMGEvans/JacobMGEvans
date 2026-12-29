import {
  DevToIcon,
  GitHubIcon,
  LinkedInIcon,
  TwitchIcon,
  XIcon,
} from './icons';

const quickLinks = [
  { label: 'About', href: '/#about' },
  { label: 'Telemetry', href: '/#telemetry' },
  { label: 'Open Source', href: '/#oss' },
  { label: 'Blog', href: '/blog' },
  { label: 'Outdoor', href: '/#outdoor' },
];

const socialLinks = [
  {
    label: 'GitHub',
    href: 'https://github.com/JacobMGEvans',
    Icon: GitHubIcon,
  },
  {
    label: 'X',
    href: 'https://x.com/JacobMGEvans',
    Icon: XIcon,
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/jacob-m-g-evans',
    Icon: LinkedInIcon,
  },
  {
    label: 'Twitch',
    href: 'https://twitch.tv/jacobmgevans',
    Icon: TwitchIcon,
  },
  {
    label: 'DEV.to',
    href: 'https://dev.to/jacobmgevans',
    Icon: DevToIcon,
  },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative mt-20 bg-[#060d0e]/85 backdrop-blur-md text-slate-300">
      {/* Top cyan-to-magenta gradient hairline */}
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-mountain-blue/60 to-cyber-pink/55"
      />

      <div className="max-w-6xl mx-auto px-6 py-12">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand identity */}
          <div className="flex items-center gap-3.5">
            <img
              src="/wolf-emblem.webp"
              alt=""
              aria-hidden="true"
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg border border-mountain-blue/35 object-cover shadow-[0_0_12px_rgba(0,240,255,0.2)] shrink-0"
            />
            <div>
              <a
                href="/"
                className="font-heading text-base font-bold tracking-wide text-white hover:text-mountain-blue transition-colors"
              >
                Jacob M.G. Evans
              </a>
              <p className="text-xs sm:text-sm text-slate-400 font-body mt-0.5">
                Principal Engineer · Cloudflare Workers · USAF Veteran
              </p>
            </div>
          </div>

          {/* Quick links */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap lg:flex-nowrap items-center gap-x-5 gap-y-2.5 shrink-0"
          >
            {quickLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap text-xs sm:text-sm font-sans font-semibold uppercase tracking-[0.12em] text-slate-300 hover:text-mountain-blue transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Social links */}
          <div className="flex items-center gap-2.5">
            {socialLinks.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-300 hover:border-mountain-blue/50 hover:text-mountain-blue hover:bg-mountain-blue/10 hover:shadow-[0_0_14px_rgba(0,240,255,0.22)] transition-all duration-200"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 font-body">
          <p>
            &copy; {currentYear} Jacob M.G. Evans · Built with Hono, React, Vite
            &amp; Cloudflare Workers
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mountain-blue/70">
            PNW // 47.6°N
          </p>
        </div>
      </div>
    </footer>
  );
}
