import type { FC } from 'react';
import type { BlogPost } from '../../utils/rss';
import { BackgroundElements } from '../components/background';
import { Header } from '../components/header';
import { Footer } from '../components/footer';
import { Blog } from '../components/blog';
import { ArrowLeftIcon, ExternalLinkIcon } from '../components/icons';

export interface BlogPageProps {
  posts: BlogPost[];
}

const BlogPage: FC<BlogPageProps> = ({ posts }) => {
  return (
    <>
      <BackgroundElements />
      <Header />

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="mb-8">
          <a
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-slate-300 hover:text-mountain-blue transition-colors"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Back to Home</span>
          </a>
        </div>

        {posts.length > 0 ? (
          <Blog posts={posts} />
        ) : (
          <section className="pnw-panel rounded-xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-mountain-blue mb-3">
              Transmissions // DEV.to
            </p>
            <h1 className="font-cyberpunk text-3xl sm:text-4xl font-bold text-white mb-4">
              Field Notes &amp; Writing
            </h1>
            <p className="text-slate-300 font-body leading-relaxed mb-8">
              The live RSS feed from DEV.to is temporarily unavailable or
              returned no articles. You can browse every published post directly
              on DEV.to.
            </p>
            <a
              href="https://dev.to/jacobmgevans"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-mountain-blue/50 bg-mountain-blue/10 text-mountain-blue hover:bg-mountain-blue/20 hover:border-mountain-blue transition-colors font-electronic font-semibold tracking-wide"
            >
              <span>Visit DEV.to Profile</span>
              <ExternalLinkIcon className="h-4 w-4" />
            </a>
          </section>
        )}
      </main>

      <Footer />
    </>
  );
};

export default BlogPage;
