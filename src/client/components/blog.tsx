import type { FC } from 'react';
import type { BlogPost } from '../../utils/rss';
import { BookIcon, ExternalLinkIcon } from './icons';

export interface BlogProps {
  posts: BlogPost[];
}

function stripHtml(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/?[^>]+(>|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildExcerpt(text: string, maxLength = 240): string {
  if (!text) return 'Read the full article on DEV.to.';
  if (text.length <= maxLength) return text;
  const truncated = text.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  return `${(lastSpace > maxLength * 0.6 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
}

function formatDate(pubDate: string): string | null {
  if (!pubDate) return null;
  const parsed = new Date(pubDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function estimateReadLabel(plainText: string): string {
  const words = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  if (words < 80) return 'External article';
  const minutes = Math.max(1, Math.round(words / 200));
  return `~${minutes} min read`;
}

export const Blog: FC<BlogProps> = ({ posts }) => {
  return (
    <section id="blog" aria-labelledby="blog-heading">
      <header className="mb-12">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-mountain-blue mb-3">
          Transmissions // DEV.to
        </p>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <h1
            id="blog-heading"
            className="font-cyberpunk text-3xl sm:text-5xl font-bold tracking-tight text-white flex items-center gap-3"
          >
            <BookIcon className="h-8 w-8 sm:h-10 sm:w-10 text-mountain-blue shrink-0" />
            <span>Field Notes &amp; Writing</span>
          </h1>
          <a
            href="https://dev.to/jacobmgevans"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-slate-300 hover:text-mountain-blue transition-colors"
          >
            <span>All on DEV.to</span>
            <ExternalLinkIcon className="h-3.5 w-3.5" />
          </a>
        </div>
        <p className="mt-4 max-w-2xl font-body text-sm sm:text-base text-slate-300 leading-relaxed">
          Notes on Cloudflare Workers, distributed systems, TypeScript, React,
          and building durable developer tools.
        </p>
      </header>

      {posts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {posts.map((post) => {
            const plainText = stripHtml(post.content);
            const excerpt = buildExcerpt(plainText);
            const dateLabel = formatDate(post.pubDate);
            const readLabel = estimateReadLabel(plainText);
            const categories = (post.categories ?? [])
              .filter(Boolean)
              .slice(0, 3);

            return (
              <article
                key={post.link}
                className="pnw-panel rounded-xl p-6 flex flex-col h-full transition-colors duration-300 hover:border-mountain-blue/50"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-mountain-blue mb-3">
                  {dateLabel ? (
                    <time dateTime={new Date(post.pubDate).toISOString()}>
                      {dateLabel}
                    </time>
                  ) : (
                    <span>Recent post</span>
                  )}
                  <span className="text-slate-600" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-400">{readLabel}</span>
                </div>

                <h2 className="font-electronic text-xl sm:text-2xl font-bold text-white leading-snug mb-3">
                  <a
                    href={post.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-mountain-blue transition-colors"
                  >
                    {post.title}
                  </a>
                </h2>

                <p className="font-body text-sm text-slate-300 leading-relaxed line-clamp-3 mb-5">
                  {excerpt}
                </p>

                {categories.length > 0 && (
                  <ul
                    className="flex flex-wrap gap-2 mb-5"
                    aria-label="Categories"
                  >
                    {categories.map((category) => (
                      <li
                        key={category}
                        className="cyber-badge text-[11px] font-mono px-2.5 py-0.5 rounded-full"
                      >
                        #{category}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-3 border-t border-white/10">
                  <a
                    href={post.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-electronic text-sm font-semibold uppercase tracking-wider text-mountain-blue hover:text-white transition-colors"
                  >
                    <span>Read on DEV.to</span>
                    <ExternalLinkIcon className="h-4 w-4" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="pnw-panel rounded-xl p-10 text-center">
          <p className="font-body text-slate-300 mb-4">
            No articles are available right now.
          </p>
          <a
            href="https://dev.to/jacobmgevans"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-mountain-blue hover:text-white transition-colors font-electronic font-semibold"
          >
            <span>Visit DEV.to</span>
            <ExternalLinkIcon className="h-4 w-4" />
          </a>
        </div>
      )}
    </section>
  );
};
