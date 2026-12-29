import { reactRenderer } from '@hono/react-renderer';

declare const __BUILD_ID__: string | undefined;

declare module '@hono/react-renderer' {
  interface Props {
    title?: string;
    description?: string;
    path?: string;
  }
}

const SITE_URL = 'https://jacobmgevans.com';
const DEFAULT_TITLE =
  'Jacob M.G. Evans — Principal Engineer · Cloudflare Workers';
const DEFAULT_DESCRIPTION =
  'Principal Engineer specializing in Cloudflare Workers, distributed systems, TypeScript, React, and open-source developer tooling in the Pacific Northwest.';
const OG_IMAGE_URL = `${SITE_URL}/og-image.webp`;

function buildCanonicalUrl(path?: string): string {
  if (!path || path === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export const renderer = reactRenderer(
  ({ children, title, description, path }) => {
    const isProd = import.meta.env.PROD ?? import.meta.env.MODE === 'production';
    const buildId = typeof __BUILD_ID__ !== 'undefined' ? __BUILD_ID__ : 'dev';
    const pageTitle = title ?? DEFAULT_TITLE;
    const pageDescription = description ?? DEFAULT_DESCRIPTION;
    const canonicalUrl = buildCanonicalUrl(path);

    return (
      <html lang="en" className="dark bg-[#060d0e]">
        <head>
          <meta charSet="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <meta name="theme-color" content="#060d0e" />
          <meta name="color-scheme" content="dark" />

          <title>{pageTitle}</title>
          <meta name="description" content={pageDescription} />
          <link rel="canonical" href={canonicalUrl} />

          <link
            rel="icon"
            type="image/png"
            sizes="64x64"
            href="/favicon-64.png"
          />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

          {/* OpenGraph */}
          <meta property="og:type" content="website" />
          <meta property="og:site_name" content="Jacob M.G. Evans" />
          <meta property="og:title" content={pageTitle} />
          <meta property="og:description" content={pageDescription} />
          <meta property="og:url" content={canonicalUrl} />
          <meta property="og:image" content={OG_IMAGE_URL} />

          {/* Twitter Card */}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:creator" content="@JacobMGEvans" />
          <meta name="twitter:title" content={pageTitle} />
          <meta name="twitter:description" content={pageDescription} />
          <meta name="twitter:image" content={OG_IMAGE_URL} />

          {/* Fonts */}
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
          <link
            href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Orbitron:wght@500;600;700;800;900&family=Poppins:wght@300;400;500;600;700&family=Rajdhani:wght@400;500;600;700&display=swap"
            rel="stylesheet"
          />

          {isProd ? (
            <link rel="stylesheet" href={`/assets/index.css?v=${buildId}`} />
          ) : (
            <>
              <script type="module" src="/@vite/client"></script>
              <link rel="stylesheet" href="/src/style.css" />
            </>
          )}
        </head>
        <body className="bg-[#060d0e] text-slate-100 antialiased selection:bg-mountain-blue/30 selection:text-white">
          <div id="root">{children}</div>
          <div id="client-root"></div>

          {isProd ? (
            <script type="module" src={`/assets/index.js?v=${buildId}`}></script>
          ) : (
            <script type="module" src="/src/client/index.tsx"></script>
          )}
        </body>
      </html>
    );
  }
);
