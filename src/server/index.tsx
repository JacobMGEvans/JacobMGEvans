import { Hono } from 'hono';
import type { website } from '../../alchemy.run';
import { renderer } from './renderer';
import type { BlogPost } from '../utils/rss';
import { fetchBlogPosts } from '../utils/rss';
import HomePage from '../client/pages/HomePage';
import BlogPage from '../client/pages/BlogPage';

const app = new Hono<{ Bindings: typeof website.bindings }>();

app.use('*', renderer);

app.get('/favicon.ico', (c) => c.redirect('/favicon-64.png', 301));

app.get('/blog', async (c) => {
  const posts: BlogPost[] = await fetchBlogPosts();
  c.header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
  return c.render(<BlogPage posts={posts} />, {
    title: 'Field Notes & Writing — Jacob M.G. Evans',
    description:
      'Technical essays, field notes, and engineering guides on Cloudflare Workers, TypeScript, React, and developer experience from DEV.to.',
    path: '/blog',
  });
});

app.get('/', (c) => {
  return c.render(<HomePage />, {
    title: 'Jacob M.G. Evans — Principal Engineer · Cloudflare Workers',
    description:
      'Principal Engineer specializing in Cloudflare Workers, distributed systems, TypeScript, React, and open-source developer tooling in the Pacific Northwest.',
    path: '/',
  });
});

export default app;
