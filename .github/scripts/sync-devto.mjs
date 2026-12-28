import fs from 'node:fs';
import path from 'node:path';

const FEED_URL = process.env.DEVTO_FEED_URL || 'https://dev.to/feed/jacobmgevans';
const README_PATH = path.resolve(process.cwd(), 'README.md');
const MAX_POSTS = Number(process.env.DEVTO_MAX_POSTS || 4);
const START_MARKER = '<!-- DEVTO:START -->';
const END_MARKER = '<!-- DEVTO:END -->';
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function extractTag(block, tag) {
  const cdata = block.match(new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`, 'i'));
  if (cdata) return cdata[1].trim();
  const plain = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return plain ? plain[1].trim() : '';
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
}

function escapeMdLinkText(str) {
  return str.replace(/[\[\]]/g, (ch) => `\\${ch}`).replace(/\s+/g, ' ').trim();
}

function formatDate(pubDate) {
  const dt = new Date(pubDate);
  if (Number.isNaN(dt.getTime())) return '';
  return `${MONTH_SHORT[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

function parseFeed(xml) {
  const posts = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRegex.exec(xml)) !== null) {
    const title = decodeEntities(extractTag(m[1], 'title'));
    const link = extractTag(m[1], 'link');
    const pubDate = extractTag(m[1], 'pubDate');
    if (!title || !/^https:\/\/dev\.to\//.test(link)) continue;
    posts.push({ title, link, date: formatDate(pubDate) });
    if (posts.length >= MAX_POSTS) break;
  }
  return posts;
}

async function main() {
  const readme = fs.readFileSync(README_PATH, 'utf8');
  const startIdx = readme.indexOf(START_MARKER);
  const endIdx = readme.indexOf(END_MARKER);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
    console.log('DEVTO markers not found in README.md; skipping.');
    return;
  }

  let xml;
  try {
    const res = await fetch(FEED_URL, {
      headers: {
        Accept: 'application/rss+xml, application/xml, text/xml',
        'User-Agent': 'JacobMGEvans-profile-sync/1.0',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    xml = await res.text();
  } catch (err) {
    console.warn(`Failed to fetch DEV.to feed (${err.message}); keeping existing entries.`);
    return;
  }

  const posts = parseFeed(xml);
  if (posts.length === 0) {
    console.warn('DEV.to feed returned zero posts; keeping existing entries.');
    return;
  }

  const lines = posts.map(
    (p) => `- ✍️ [${escapeMdLinkText(p.title)}](${p.link})${p.date ? ` · <sub>${p.date}</sub>` : ''}`
  );
  const block = `${START_MARKER}\n${lines.join('\n')}\n${END_MARKER}`;
  const updated = readme.slice(0, startIdx) + block + readme.slice(endIdx + END_MARKER.length);

  if (updated === readme) {
    console.log('DEV.to section unchanged.');
    return;
  }

  fs.writeFileSync(README_PATH, updated, 'utf8');
  console.log(`Synced ${posts.length} DEV.to posts into README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
