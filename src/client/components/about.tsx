import {
  CodeIcon,
  CompassIcon,
  CpuIcon,
  ExternalLinkIcon,
  GamepadIcon,
  HeartIcon,
  ShieldIcon,
  SparklesIcon,
  TerminalIcon,
  UsersIcon,
} from './icons';

const capabilities = [
  {
    title: 'Edge & Cloud',
    description:
      'Cloudflare Workers, serverless architecture, CI/CD pipelines, and resilient DevOps.',
    Icon: TerminalIcon,
  },
  {
    title: 'Systems & Rust',
    description:
      'Production TypeScript, Rust, and Python engineered for speed and clarity.',
    Icon: CpuIcon,
  },
  {
    title: 'DX & Tooling',
    description:
      'React interfaces, developer workflows, UX/DX polish, and performance tuning.',
    Icon: CodeIcon,
  },
  {
    title: 'Verification & Security',
    description:
      'Auth & security foundations paired with formal verification in Lean and TLA+.',
    Icon: ShieldIcon,
  },
] as const;

const beyondTerminal = [
  { label: 'Father & Husband', Icon: HeartIcon },
  { label: 'US Air Force Veteran', Icon: ShieldIcon },
  { label: 'Autistic & Neurodiversity Advocate', Icon: SparklesIcon },
  { label: 'Hardware Tinkerer & Maker', Icon: CpuIcon },
  { label: 'Star Trek Fan (Trekkie)', Icon: CompassIcon },
  { label: 'Pickleball', Icon: UsersIcon },
] as const;

const signalStats = [
  { value: '2017', label: 'Building on GitHub' },
  { value: 'USAF', label: 'Veteran' },
  { value: 'OSRG', label: 'Founder' },
  { value: 'PNW', label: 'Cascades & Olympics' },
] as const;

export function AboutSection() {
  return (
    <section
      id="about"
      className="max-w-6xl mx-auto px-6 py-20 reveal-on-scroll"
    >
      <div className="mb-10">
        <p className="section-eyebrow">01 // DOSSIER</p>
        <h2 className="section-title">Engineering &amp; Craft</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-7 pnw-panel p-7 md:p-8 flex flex-col justify-between gap-8">
          <div>
            <div className="cyber-badge inline-flex items-center gap-2 mb-5">
              <TerminalIcon className="w-3.5 h-3.5" />
              <span>Principal Engineer · Cloudflare Workers</span>
            </div>

            <div className="space-y-4 font-body text-slate-200/90 leading-relaxed text-[15px] md:text-base">
              <p>
                I build edge-native systems, developer tooling, and secure,
                scalable cloud platforms designed to stay fast, reliable, and
                approachable under real-world pressure.
              </p>
              <p>
                My craft spans TypeScript, Rust, React, Cloudflare Workers, and
                Python — connecting pragmatic product engineering, auth and
                security, performance, and UX/DX with formal verification in
                Lean and TLA+.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {capabilities.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="rounded-xl border border-mountain-blue/20 bg-forest-dark/55 p-4 transition-colors duration-300 hover:border-mountain-blue/50"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-mountain-blue/10 border border-mountain-blue/25 text-mountain-blue">
                    <Icon className="w-4 h-4" />
                  </span>
                  <h3 className="font-heading text-sm font-semibold tracking-wide text-white">
                    {title}
                  </h3>
                </div>
                <p className="font-body text-xs leading-relaxed text-wolf-light">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="md:col-span-5 flex flex-col gap-6">
          <div className="pnw-panel p-6 flex-1">
            <h3 className="font-heading text-sm uppercase tracking-widest text-mountain-blue mb-4">
              Beyond the Terminal
            </h3>
            <ul className="space-y-3 font-body text-sm text-slate-200/90">
              {beyondTerminal.map(({ label, Icon }) => (
                <li key={label} className="flex items-center gap-3">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-mountain-blue/10 border border-mountain-blue/20 text-mountain-blue shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span>{label}</span>
                </li>
              ))}
              <li className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-cyber-pink/10 border border-cyber-pink/25 text-cyber-pink shrink-0">
                  <GamepadIcon className="w-3.5 h-3.5" />
                </span>
                <a
                  href="https://twitch.tv/jacobmgevans"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-cyber-pink underline underline-offset-4 decoration-mountain-blue/40 hover:decoration-cyber-pink transition-colors"
                >
                  <span>Dungeons &amp; Dragons</span>
                  <ExternalLinkIcon className="w-3.5 h-3.5 opacity-80" />
                </a>
              </li>
            </ul>
          </div>

          <div className="pnw-panel p-6">
            <h3 className="font-heading text-xs uppercase tracking-widest text-wolf-light mb-4">
              Signal Snapshot
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {signalStats.map(({ value, label }) => (
                <div
                  key={label}
                  className="rounded-xl border border-mountain-blue/15 bg-forest-dark/60 p-3.5"
                >
                  <div className="font-mono text-xl font-semibold tracking-wider text-mountain-blue">
                    {value}
                  </div>
                  <div className="font-body text-xs text-wolf-light mt-1">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
