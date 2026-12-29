export interface BlogPost {
  title: string;
  link: string;
  pubDate: string;
  content: string;
  categories?: string[];
}

const NAMED_ENTITIES: Record<string, string> = {
  quot: '"',
  apos: "'",
  amp: '&',
  lt: '<',
  gt: '>',
  nbsp: ' ',
  rsquo: '\u2019',
  lsquo: '\u2018',
  rdquo: '\u201d',
  ldquo: '\u201c',
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
};

export async function fetchBlogPosts(): Promise<BlogPost[]> {
  try {
    const response = await fetch('https://dev.to/feed/jacobmgevans', {
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml',
        'User-Agent': 'Mozilla/5.0 Cloudflare Worker',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(
        `Failed to fetch RSS feed: ${response.status} ${response.statusText}`
      );
      return [];
    }

    const xml = await response.text();
    const posts: BlogPost[] = [];
    const seenLinks = new Set<string>();
    const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null) {
      const itemContent = match[1];

      try {
        const title = decodeHtmlEntities(extractTag(itemContent, 'title')).trim();
        const link = decodeHtmlEntities(extractTag(itemContent, 'link')).trim();
        const pubDate = extractTag(itemContent, 'pubDate').trim();
        const content = decodeHtmlEntities(
          extractTag(itemContent, 'description')
        ).trim();

        if (!title || !link || seenLinks.has(link)) {
          continue;
        }
        seenLinks.add(link);

        const categories = extractCategories(itemContent);

        posts.push({
          title,
          link,
          pubDate,
          content,
          categories,
        });
      } catch (err) {
        console.error('Error parsing RSS item:', err);
      }
    }

    return posts;
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    return [];
  }
}

function extractTag(content: string, tag: string): string {
  const cdataRegex = new RegExp(
    `<${tag}\\b[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`,
    'i'
  );
  const cdataMatch = content.match(cdataRegex);
  if (cdataMatch) {
    return cdataMatch[1].trim();
  }

  const regex = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = content.match(regex);
  return match ? match[1].trim() : '';
}

function extractCategories(itemContent: string): string[] {
  const categories: string[] = [];
  const seen = new Set<string>();
  const categoryRegex =
    /<category\b[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/category>/gi;
  let match: RegExpExecArray | null;

  while ((match = categoryRegex.exec(itemContent)) !== null) {
    const raw = (match[1] ?? match[2] ?? '').trim();
    const decoded = decodeHtmlEntities(raw).trim();
    if (decoded && !seen.has(decoded)) {
      seen.add(decoded);
      categories.push(decoded);
    }
  }

  return categories;
}

function decodeHtmlEntities(input: string): string {
  if (!input) return '';

  return input.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (match, entity) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(codePoint) &&
        codePoint >= 0 &&
        codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : match;
    }

    if (entity.startsWith('#')) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(codePoint) &&
        codePoint >= 0 &&
        codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : match;
    }

    return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
  });
}
