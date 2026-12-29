import { ExternalLinkIcon, GitHubIcon } from './icons';

const GITHUB_PROFILE_URL = 'https://github.com/JacobMGEvans';
const STATS_SVG_URL =
  'https://raw.githubusercontent.com/JacobMGEvans/JacobMGEvans/stats/stats-dark.svg';
const ACTIVITY_SVG_URL =
  'https://raw.githubusercontent.com/JacobMGEvans/JacobMGEvans/stats/activity-dark.svg';

export function TelemetrySection() {
  return (
    <section
      id="telemetry"
      className="max-w-6xl mx-auto px-6 py-20 reveal-on-scroll"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="section-eyebrow">02 // LIVE TELEMETRY</p>
          <h2 className="section-title mb-0">Engineering Output</h2>
        </div>
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="cyber-btn-ghost inline-flex items-center gap-2 self-start sm:self-auto shrink-0"
        >
          <GitHubIcon className="w-4 h-4" />
          <span>View on GitHub</span>
          <ExternalLinkIcon className="w-3.5 h-3.5 opacity-80" />
        </a>
      </div>

      <p className="font-body text-slate-300/90 max-w-3xl mb-8 leading-relaxed text-[15px] md:text-base">
        Live auto-synced GitHub metrics combining public open source and
        anonymized private repository contributions — including Rust,
        TypeScript, Python, and formal verification.
      </p>

      <div className="flex flex-col gap-5">
        <div className="pnw-panel p-2 sm:p-3 overflow-hidden">
          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block group rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-mountain-blue"
          >
            <img
              src={STATS_SVG_URL}
              alt="Jacob Evans live GitHub engineering statistics combining public and anonymized private contributions"
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-xl transition-transform duration-500 group-hover:scale-[1.005]"
            />
          </a>
        </div>

        <div className="pnw-panel p-2 sm:p-3 overflow-hidden">
          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="block group rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-mountain-blue"
          >
            <img
              src={ACTIVITY_SVG_URL}
              alt="Jacob Evans live GitHub contribution activity graph across public and anonymized private repositories"
              loading="lazy"
              decoding="async"
              className="w-full h-auto rounded-xl transition-transform duration-500 group-hover:scale-[1.005]"
            />
          </a>
        </div>
      </div>

      <p className="mt-4 flex items-center justify-center sm:justify-start gap-2 text-xs font-mono tracking-wide text-wolf-light/85">
        <span
          aria-hidden="true"
          className="inline-block w-1.5 h-1.5 rounded-full bg-cyber-green/80 shrink-0"
        />
        <span>
          Updated automatically via GitHub Actions · Private repositories
          strictly anonymized
        </span>
      </p>
    </section>
  );
}
