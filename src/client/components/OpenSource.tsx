import { BookIcon, ExternalLinkIcon, UsersIcon } from './icons';

const featuredRepos = [
  {
    name: 'tutorial-quest',
    href: 'https://github.com/OpenSourceRaidGuild/tutorial-quest',
    svg: 'https://raw.githubusercontent.com/JacobMGEvans/JacobMGEvans/stats/repo-tutorial-quest-dark.svg',
    alt: 'OpenSourceRaidGuild/tutorial-quest repository stats card',
  },
  {
    name: 'Turbo-R2-Archive',
    href: 'https://github.com/JacobMGEvans/Turbo-R2-Archive',
    svg: 'https://raw.githubusercontent.com/JacobMGEvans/JacobMGEvans/stats/repo-turbo-r2-archive-dark.svg',
    alt: 'JacobMGEvans/Turbo-R2-Archive repository stats card',
  },
  {
    name: 'stripe-with-webhooks-and-metadata',
    href: 'https://github.com/JacobMGEvans/stripe-with-webhooks-and-metadata',
    svg: 'https://raw.githubusercontent.com/JacobMGEvans/JacobMGEvans/stats/repo-stripe-webhooks-dark.svg',
    alt: 'JacobMGEvans/stripe-with-webhooks-and-metadata repository stats card',
  },
  {
    name: 'crucible',
    href: 'https://github.com/JacobMGEvans/crucible',
    svg: 'https://raw.githubusercontent.com/JacobMGEvans/JacobMGEvans/stats/repo-crucible-dark.svg',
    alt: 'JacobMGEvans/crucible repository stats card',
  },
] as const;

const communityRoles = [
  {
    name: 'Open Source Raid Guild',
    role: 'Founder',
    href: 'https://osrg.t3.gg/',
    detail: '@O_S_R_G · Helping developers ship their first open-source PRs.',
  },
  {
    name: "Theo's T3 Community",
    role: 'Moderator',
    href: 'https://discord.gg/xQsq2JzcUM',
    detail: 'Technical moderation for a modern full-stack TypeScript community.',
  },
  {
    name: 'Epic Web Community',
    role: 'Moderator',
    href: 'https://kentcdodds.com/discord',
    detail: 'Formerly KCD Discord · Supporting builders learning in public.',
  },
  {
    name: 'VetsWhoCode',
    role: 'Mentor',
    href: 'https://vetswhocode.io/',
    detail: 'Mentoring military veterans transitioning into software engineering.',
  },
] as const;

const badges = [
  {
    src: '/hacktober2019.webp',
    alt: '2019 Hacktoberfest Contributor',
    href: 'https://dev.to/jacobmgevans',
  },
  {
    src: '/hacktober2020.webp',
    alt: '2020 Hacktoberfest Contributor',
    href: 'https://dev.to/jacobmgevans',
  },
  {
    src: '/hacktober2021.webp',
    alt: '2021 Hacktoberfest Contributor',
    href: 'https://dev.to/jacobmgevans',
  },
  {
    src: '/osrg.webp',
    alt: 'Open Source Raid Guild',
    href: 'https://osrg.t3.gg/',
  },
] as const;

const featuredContent = [
  {
    title: 'Guest on PodRocket — Cloudflare Workers',
    source: 'Podcast',
    href: 'https://podrocket.logrocket.com/cloudflare-workers',
  },
  {
    title: 'JavaScript Resources: Podcasts, Books, Videos, and Tutorials',
    source: 'DEV.to',
    href: 'https://dev.to/jacobmgevans/javascript-resources-podcasts-books-videos-and-tutorials-4a6e',
  },
  {
    title: 'More Podcasts and Video Programming Resources',
    source: 'DEV.to',
    href: 'https://dev.to/jacobmgevans/more-podcasts-and-video-programming-resources-5a8k',
  },
  {
    title: 'Should You Listen to Podcasts?',
    source: 'DEV.to',
    href: 'https://dev.to/jacobmgevans/should-you-listen-to-podcasts-4m5j',
  },
  {
    title: 'Writing Immutable and Functional JavaScript',
    source: 'DEV.to',
    href: 'https://dev.to/jacobmgevans/writing-immutable-javascript-why-how-3if6',
  },
] as const;

export function OssSection() {
  return (
    <section
      id="oss"
      className="max-w-6xl mx-auto px-6 py-20 reveal-on-scroll"
    >
      <div className="mb-10">
        <p className="section-eyebrow">03 // OPEN SOURCE &amp; COMMUNITY</p>
        <h2 className="section-title">Open Source &amp; Guild</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
        {featuredRepos.map((repo) => (
          <a
            key={repo.name}
            href={repo.href}
            target="_blank"
            rel="noopener noreferrer"
            className="oss-svg-frame block rounded-2xl overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-mountain-blue"
          >
            <img
              src={repo.svg}
              alt={repo.alt}
              loading="lazy"
              decoding="async"
              className="w-full h-auto block"
            />
          </a>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-4">
        <UsersIcon className="w-4 h-4 text-mountain-blue" />
        <h3 className="font-heading text-xs uppercase tracking-widest text-wolf-light">
          Community Roles
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {communityRoles.map((item) => (
          <a
            key={item.name}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="pnw-panel p-5 flex flex-col justify-between gap-4 group transition-all duration-300 hover:border-mountain-blue/60 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-mountain-blue"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="cyber-badge text-[10px]">{item.role}</span>
                <ExternalLinkIcon className="w-3.5 h-3.5 text-wolf-light group-hover:text-mountain-blue transition-colors" />
              </div>
              <h4 className="font-heading text-base font-semibold text-white group-hover:text-mountain-blue transition-colors mb-1.5">
                {item.name}
              </h4>
              <p className="font-body text-xs leading-relaxed text-wolf-light">
                {item.detail}
              </p>
            </div>
          </a>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
        <span className="font-heading text-xs uppercase tracking-widest text-wolf-light shrink-0">
          Badges &amp; Milestones
        </span>
        <div className="flex flex-wrap items-center gap-3.5">
          {badges.map((badge) => (
            <a
              key={badge.src}
              href={badge.href}
              target="_blank"
              rel="noopener noreferrer"
              title={badge.alt}
              className="rounded-xl border border-mountain-blue/25 bg-forest-dark/70 p-2 transition-all duration-300 hover:border-cyber-pink/60 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyber-pink"
            >
              <img
                src={badge.src}
                alt={badge.alt}
                loading="lazy"
                decoding="async"
                className="object-cover w-28 h-24 rounded-lg"
              />
            </a>
          ))}
        </div>
      </div>

      <div className="pnw-panel p-6 md:p-7 mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-mountain-blue/10 border border-mountain-blue/25 text-mountain-blue shrink-0">
              <BookIcon className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-heading text-lg font-semibold text-white">
                Featured Appearances &amp; Classics
              </h3>
              <p className="font-body text-xs sm:text-sm text-wolf-light">
                Learning in public so others — and my future self — can benefit.
              </p>
            </div>
          </div>

          <a
            href="/blog"
            className="cyber-btn-ghost inline-flex items-center gap-2 self-start sm:self-auto shrink-0"
          >
            <span>Browse all live blog posts →</span>
          </a>
        </div>

        <ul className="divide-y divide-mountain-blue/15">
          {featuredContent.map((entry) => (
            <li key={entry.href}>
              <a
                href={entry.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-4 py-3.5 px-2 -mx-2 rounded-lg transition-colors duration-200 hover:bg-mountain-blue/5"
              >
                <span className="font-body text-sm md:text-[15px] text-slate-200 group-hover:text-mountain-blue transition-colors">
                  {entry.title}
                </span>
                <span className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-mountain-blue/25 bg-forest-dark/70 text-wolf-light group-hover:text-mountain-blue group-hover:border-mountain-blue/45 transition-colors">
                    {entry.source}
                  </span>
                  <ExternalLinkIcon className="w-3.5 h-3.5 text-wolf-light group-hover:text-mountain-blue transition-colors" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
