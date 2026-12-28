import fs from 'node:fs';
import path from 'node:path';

const USERNAME = process.env.GITHUB_USERNAME || 'JacobMGEvans';
const TOKEN = process.env.GITHUB_TOKEN || '';
const PRIVATE_TOKEN = process.env.PROFILE_STATS_TOKEN || '';
const OUT_DIR = path.resolve(process.cwd(), process.env.STATS_OUT_DIR || '.github/assets');
const DATA_PATH = path.join(OUT_DIR, 'stats.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

function ghHeaders(extra = {}, token = TOKEN) {
  const headers = {
    'User-Agent': `${USERNAME}-profile-stats/1.0`,
    Accept: 'application/vnd.github+json',
    ...extra,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchJsonWithHeaders(url, retries = 2, token = TOKEN) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers: ghHeaders({}, token) });
    if (res.status === 204) return { data: null, headers: res.headers };
    if (res.ok) return { data: await res.json(), headers: res.headers };
    if (attempt < retries && (res.status >= 500 || res.status === 429)) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status} for ${url}: ${(await res.text()).slice(0, 200)}`);
  }
}

async function fetchJson(url, retries = 2, token = TOKEN) {
  const { data } = await fetchJsonWithHeaders(url, retries, token);
  return data;
}

async function fetchGraphql(query, token, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: ghHeaders({ 'Content-Type': 'application/json' }, token),
      body: JSON.stringify({ query }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.errors?.length) {
        throw new Error(`GraphQL error: ${json.errors.map((e) => e.message).join('; ').slice(0, 240)}`);
      }
      return json.data;
    }
    if (attempt < retries && (res.status >= 500 || res.status === 429)) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status} for GraphQL: ${(await res.text()).slice(0, 200)}`);
  }
}

async function fetchText(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GitHubProfileStats/1.0)' },
    });
    if (res.ok) return res.text();
    if (attempt < retries && res.status >= 500) {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      continue;
    }
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtNum(n) {
  return new Intl.NumberFormat('en-US').format(n);
}

function fmtCompact(n) {
  if (n >= 10000) return `${(n / 1000).toFixed(1)}k`;
  return fmtNum(n);
}

function parseContributionCalendar(html) {
  const headingMatch = html.match(/([0-9,]+)\s+contributions?\s+in\s+/i);
  const headingTotal = headingMatch ? Number(headingMatch[1].replace(/,/g, '')) : 0;

  // Map component id -> exact count from <tool-tip>
  const countsById = new Map();
  const tooltipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let tm;
  while ((tm = tooltipRegex.exec(html)) !== null) {
    const id = tm[1];
    const text = tm[2].trim();
    if (/^No contributions?/i.test(text)) {
      countsById.set(id, 0);
    } else {
      const nm = text.match(/([0-9,]+)\s+contribution/i);
      countsById.set(id, nm ? Number(nm[1].replace(/,/g, '')) : 0);
    }
  }

  // Extract every day cell with date, id, level
  const days = [];
  const tdRegex = /<td[^>]*class="ContributionCalendar-day"[^>]*>/g;
  let dm;
  while ((dm = tdRegex.exec(html)) !== null) {
    const tag = dm[0];
    const dateM = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/);
    const idM = tag.match(/\bid="([^"]+)"/);
    const levelM = tag.match(/data-level="([0-4])"/);
    if (!dateM) continue;
    const date = dateM[1];
    const id = idM ? idM[1] : '';
    const level = levelM ? Number(levelM[1]) : 0;
    const count = countsById.has(id) ? countsById.get(id) : 0;
    days.push({ date, level, count });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const sumDays = days.reduce((acc, d) => acc + d.count, 0);
  return {
    total: headingTotal || sumDays,
    days,
  };
}

function computeStreaks(allDays, todayIso) {
  const map = new Map();
  for (const d of allDays) {
    if (d.date <= todayIso) map.set(d.date, d);
  }
  const sorted = [...map.values()].sort((a, b) => a.date.localeCompare(b.date));

  let longest = 0;
  let run = 0;
  let prevTime = null;
  for (const d of sorted) {
    const t = Date.parse(`${d.date}T00:00:00Z`);
    if (d.count > 0) {
      if (prevTime !== null && t - prevTime === 86400000) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
    prevTime = t;
  }

  // Current streak: walk backwards from today (allowing today to be 0 if still in progress)
  let current = 0;
  let idx = sorted.length - 1;
  if (idx >= 0 && sorted[idx].date === todayIso && sorted[idx].count === 0) {
    idx -= 1;
  }
  let expectedTime = idx >= 0 ? Date.parse(`${sorted[idx].date}T00:00:00Z`) : null;
  while (idx >= 0) {
    const d = sorted[idx];
    const t = Date.parse(`${d.date}T00:00:00Z`);
    if (t !== expectedTime || d.count <= 0) break;
    current += 1;
    expectedTime -= 86400000;
    idx -= 1;
  }

  return { current, longest };
}

function catmullRomPath(pts) {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function topoContoursSvg(stroke, opacity, tx = 0, ty = 0, scale = 1) {
  return `<g transform="translate(${tx}, ${ty}) scale(${scale})" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="1">
    <path d="M-40 160 C40 90, 120 120, 180 60 C240 0, 320 40, 390 -20"/>
    <path d="M-30 195 C55 120, 140 150, 205 88 C265 30, 345 68, 420 10"/>
    <path d="M-20 230 C70 155, 160 182, 230 116 C295 54, 370 96, 450 38"/>
    <path d="M10 260 C95 190, 185 210, 255 148 C320 90, 395 126, 475 70"/>
    <path d="M85 110 C115 72, 165 62, 195 88 C222 112, 210 158, 168 172 C125 186, 60 144, 85 110 Z"/>
    <path d="M108 116 C126 94, 158 88, 176 104 C192 118, 184 146, 158 154 C132 162, 92 136, 108 116 Z"/>
    <path d="M128 122 C138 110, 154 108, 164 116 C172 124, 168 136, 154 140 C140 144, 120 132, 128 122 Z"/>
  </g>`;
}

const LANG_COLORS = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  CSS: '#a855f7',
  PHP: '#7c83b8',
  Shell: '#34d399',
  HTML: '#f97316',
  Blade: '#fb7185',
  Python: '#38bdf8',
  Rust: '#e58f55',
  Go: '#00add8',
  Astro: '#ff5a03',
  Lean: '#c084fc',
  TLA: '#2dd4bf',
  'Wolfram Language': '#ef4444',
  'C#': '#68b86a',
  'C++': '#f472b6',
  C: '#94a3b8',
  Java: '#f59e0b',
  Swift: '#fa7343',
  MDX: '#fcb32c',
  HCL: '#844fba',
  Dockerfile: '#64748b',
  Other: '#64748b',
};

const LANG_DISPLAY_NAMES = {
  TLA: 'TLA+',
  'Wolfram Language': 'Wolfram',
};

function displayLangName(name) {
  return LANG_DISPLAY_NAMES[name] || name;
}

const ANON_ALLOWLIST_WORDS = new Set([
  'github', 'public', 'private', 'stats', 'activity', 'actions', 'cloudflare', 'workers',
  'stripe', 'webhooks', 'crucible', 'tutorial', 'quest', 'archive', 'turbo', 'osrg',
  'typescript', 'javascript', 'python', 'rust', 'html', 'shell', 'lean', 'wolfram',
  'astro', 'blade', 'dockerfile', 'markdown', 'other', 'react', 'node', 'code',
]);

function parseNextLink(linkHeader) {
  if (!linkHeader) return null;
  const m = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
  return m ? m[1] : null;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertAnonymized(outputs, forbidden) {
  const combined = outputs.join('\n');
  const lower = combined.toLowerCase();
  for (const fullName of forbidden.fullNames) {
    if (fullName && lower.includes(fullName.toLowerCase())) {
      throw new Error('Anonymization check failed: a private/org repository identifier leaked into output.');
    }
  }
  for (const orgLogin of forbidden.orgLogins) {
    if (!orgLogin) continue;
    const orgLower = orgLogin.toLowerCase();
    if (lower.includes(`github.com/${orgLower}/`)) {
      throw new Error('Anonymization check failed: an org URL leaked into output.');
    }
    if (orgLower.length >= 4 && !ANON_ALLOWLIST_WORDS.has(orgLower)) {
      const re = new RegExp(`\\b${escapeRegExp(orgLogin)}\\b`, 'i');
      if (re.test(combined)) {
        throw new Error('Anonymization check failed: an org identifier leaked into output.');
      }
    }
  }
}

async function fetchRepoCommitCounts(fullName, token) {
  let url = `https://api.github.com/repos/${fullName}/contributors?per_page=100`;
  let myCommits = 0;
  let totalCommits = 0;
  const meLower = USERNAME.toLowerCase();

  for (let page = 0; page < 5 && url; page++) {
    try {
      const { data, headers } = await fetchJsonWithHeaders(url, 2, token);
      if (!Array.isArray(data)) break;
      for (const entry of data) {
        if (!entry || typeof entry !== 'object') continue;
        const cnt = entry.contributions || 0;
        totalCommits += cnt;
        if ((entry.login || '').toLowerCase() === meLower) {
          myCommits += cnt;
        }
      }
      url = data.length === 100 ? parseNextLink(headers.get('link')) : null;
    } catch {
      break;
    }
  }

  return { myCommits, totalCommits };
}

function buildRankedLanguages(langWeights, maxNamed = 7) {
  const total = [...langWeights.values()].reduce((s, v) => s + v, 0) || 1;
  const sorted = [...langWeights.entries()]
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);

  const significant = sorted.filter(([, v]) => v / total >= 0.004);
  const top = significant.slice(0, maxNamed).map(([rawName, weight]) => ({
    name: displayLangName(rawName),
    pct: (weight / total) * 100,
    color: LANG_COLORS[rawName] || '#64748b',
  }));
  const used = significant.slice(0, maxNamed).reduce((s, [, w]) => s + w, 0);
  const remainder = total - used;
  if (remainder > 0 && (remainder / total) * 100 >= 0.3) {
    const otherBreakdown = sorted
      .slice(top.length)
      .filter(([, v]) => v / total >= 0.001)
      .slice(0, 6)
      .map(([rawName, v]) => ({
        name: displayLangName(rawName),
        pct: (v / total) * 100,
      }));
    top.push({
      name: 'Other',
      pct: (remainder / total) * 100,
      color: LANG_COLORS.Other,
      ...(otherBreakdown.length ? { breakdown: otherBreakdown } : {}),
    });
  }
  return top;
}

async function fetchPaginatedRepoConnection(fieldName, args, token) {
  const nodes = [];
  let cursor = null;
  for (let page = 0; page < 10; page++) {
    const afterClause = cursor ? `, after: ${JSON.stringify(cursor)}` : '';
    const data = await fetchGraphql(
      `query {
        viewer {
          ${fieldName}(first: 100${args}${afterClause}) {
            pageInfo { hasNextPage endCursor }
            nodes {
              nameWithOwner
              isPrivate
              isFork
              owner { __typename login }
              languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
                edges { size node { name } }
              }
            }
          }
        }
      }`,
      token
    );
    const conn = data?.viewer?.[fieldName];
    if (!conn) break;
    for (const node of conn.nodes || []) {
      if (node) nodes.push(node);
    }
    if (!conn.pageInfo?.hasNextPage || !conn.pageInfo?.endCursor) break;
    cursor = conn.pageInfo.endCursor;
  }
  return nodes;
}

async function collectPrivateMetrics(createdYear, currentYear, token) {
  const yearFields = [];
  for (let yr = createdYear; yr <= currentYear; yr++) {
    yearFields.push(`y${yr}: contributionsCollection(from: "${yr}-01-01T00:00:00Z", to: "${yr}-12-31T23:59:59Z") {
      restrictedContributionsCount
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      contributionCalendar { totalContributions }
    }`);
  }
  const contribData = await fetchGraphql(
    `query {
      viewer {
        rolling: contributionsCollection {
          restrictedContributionsCount
          totalCommitContributions
          totalIssueContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalRepositoryContributions
          contributionCalendar { totalContributions }
        }
        ${yearFields.join('\n')}
      }
    }`,
    token
  );
  const viewer = contribData.viewer;

  const splitOf = (c) => {
    const priv = c.restrictedContributionsCount || 0;
    const pub =
      (c.totalCommitContributions || 0) +
      (c.totalIssueContributions || 0) +
      (c.totalPullRequestContributions || 0) +
      (c.totalPullRequestReviewContributions || 0) +
      (c.totalRepositoryContributions || 0);
    const denom = pub + priv;
    return {
      public: pub,
      private: priv,
      privatePct: denom > 0 ? (priv / denom) * 100 : 0,
    };
  };

  const rollingSplit = splitOf(viewer.rolling);
  const yearlySplits = {};
  let allTimePub = 0;
  let allTimePriv = 0;
  for (let yr = createdYear; yr <= currentYear; yr++) {
    const s = splitOf(viewer[`y${yr}`]);
    yearlySplits[String(yr)] = { privatePct: Number(s.privatePct.toFixed(2)) };
    allTimePub += s.public;
    allTimePriv += s.private;
  }
  const allTimeDenom = allTimePub + allTimePriv;
  const allTimePrivatePct = allTimeDenom > 0 ? (allTimePriv / allTimeDenom) * 100 : 0;

  // Gather candidate non-fork repos: contributed-to (past year) + owned (all) + older collab/org repos
  const [contributedNodes, ownedNodes] = await Promise.all([
    fetchPaginatedRepoConnection(
      'repositoriesContributedTo',
      ', includeUserRepositories: true, contributionTypes: [COMMIT, PULL_REQUEST, PULL_REQUEST_REVIEW, ISSUE, REPOSITORY]',
      token
    ),
    fetchPaginatedRepoConnection('repositories', ', ownerAffiliations: [OWNER]', token),
  ]);

  const forbidden = {
    fullNames: new Set(),
    orgLogins: new Set(),
  };
  const publicFeaturedOrgs = new Set(
    FEATURED_REPOS.map((r) => r.fullName.split('/')[0].toLowerCase())
  );

  const reposByKey = new Map();
  const trackNode = (node) => {
    if (!node) return;
    if (node.isPrivate) {
      forbidden.fullNames.add(node.nameWithOwner);
    }
    if (
      node.owner?.__typename === 'Organization' &&
      node.owner?.login &&
      !publicFeaturedOrgs.has(node.owner.login.toLowerCase())
    ) {
      forbidden.orgLogins.add(node.owner.login);
    }
    if (node.isFork) return;
    const langs = {};
    for (const edge of node.languages?.edges || []) {
      langs[edge.node.name] = edge.size;
    }
    reposByKey.set(node.nameWithOwner.toLowerCase(), {
      fullName: node.nameWithOwner,
      isPrivate: Boolean(node.isPrivate),
      langs,
      needsLangFetch: false,
    });
  };
  for (const n of contributedNodes) trackNode(n);
  for (const n of ownedNodes) trackNode(n);

  // Also include older (< currentYear) collab/org repos missed by rolling repositoriesContributedTo
  const cutoffIso = `${currentYear}-01-01`;
  let nextUrl =
    'https://api.github.com/user/repos?per_page=100&affiliation=collaborator,organization_member';
  for (let page = 0; page < 15 && nextUrl; page++) {
    const { data, headers } = await fetchJsonWithHeaders(nextUrl, 2, token);
    if (!Array.isArray(data)) break;
    for (const r of data) {
      if (r.private) forbidden.fullNames.add(r.full_name);
      if (
        r.owner?.type === 'Organization' &&
        r.owner?.login &&
        !publicFeaturedOrgs.has(r.owner.login.toLowerCase())
      ) {
        forbidden.orgLogins.add(r.owner.login);
      }
      if (r.fork) continue;
      const key = r.full_name.toLowerCase();
      if (reposByKey.has(key)) continue;
      if ((r.pushed_at || '') < cutoffIso) {
        reposByKey.set(key, {
          fullName: r.full_name,
          isPrivate: Boolean(r.private),
          langs: null,
          needsLangFetch: true,
        });
      }
    }
    nextUrl = data.length === 100 ? parseNextLink(headers.get('link')) : null;
  }

  // Fetch commit counts & any missing language maps in bounded batches
  const entries = [...reposByKey.values()];
  const weightedLangBytes = new Map();
  let publicReposContributed = 0;
  let privateReposContributed = 0;
  let trackedCommits = 0;

  for (let i = 0; i < entries.length; i += 8) {
    const chunk = entries.slice(i, i + 8);
    const results = await Promise.all(
      chunk.map(async (repo) => {
        const counts = await fetchRepoCommitCounts(repo.fullName, token);
        if (counts.myCommits <= 0) return null;
        let langs = repo.langs;
        if (repo.needsLangFetch || !langs) {
          try {
            langs = (await fetchJson(`https://api.github.com/repos/${repo.fullName}/languages`, 2, token)) || {};
          } catch {
            langs = {};
          }
        }
        const totalBytes = Object.values(langs).reduce((s, v) => s + v, 0);
        return { isPrivate: repo.isPrivate, ...counts, langs, totalBytes };
      })
    );
    for (const r of results) {
      if (!r || r.totalBytes <= 0 || r.totalCommits <= 0) continue;
      if (r.isPrivate) privateReposContributed += 1;
      else publicReposContributed += 1;
      trackedCommits += r.myCommits;
      const share = r.myCommits / r.totalCommits;
      for (const [lang, bytes] of Object.entries(r.langs)) {
        weightedLangBytes.set(lang, (weightedLangBytes.get(lang) || 0) + share * bytes);
      }
    }
  }

  return {
    privateMetrics: {
      syncedAt: new Date().toISOString().slice(0, 10),
      rollingPrivatePct: Number(rollingSplit.privatePct.toFixed(1)),
      allTimePrivatePct: Number(allTimePrivatePct.toFixed(1)),
      publicReposContributed,
      privateReposContributed,
      trackedCommits,
      weighting: 'commit-share-bytes',
      yearlySplits,
      languages: buildRankedLanguages(weightedLangBytes, 7),
    },
    forbidden,
  };
}

const FEATURED_REPOS = [
  {
    slug: 'tutorial-quest',
    fullName: 'OpenSourceRaidGuild/tutorial-quest',
    displayName: 'OSRG / tutorial-quest',
    description: 'Gamified onboarding quest for newcomers taking on their first open-source PRs.',
    tag: 'OSS Onboarding',
  },
  {
    slug: 'turbo-r2-archive',
    fullName: 'JacobMGEvans/Turbo-R2-Archive',
    displayName: 'Turbo-R2-Archive',
    description: 'Turborepo API-compliant remote caching powered by Cloudflare Workers and R2.',
    tag: 'Cloudflare R2',
  },
  {
    slug: 'stripe-webhooks',
    fullName: 'JacobMGEvans/stripe-with-webhooks-and-metadata',
    displayName: 'stripe-with-webhooks-and-metadata',
    description: 'Practical reference for syncing Stripe webhooks and user metadata cleanly.',
    tag: 'Stripe Webhooks',
  },
  {
    slug: 'crucible',
    fullName: 'JacobMGEvans/crucible',
    displayName: 'crucible',
    description: 'Tooling for syncing live API responses into mock JSON for tests and backup servers.',
    tag: 'Testing / DX',
  },
];

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function collectAllData(existingStats = null) {
  const user = await fetchJson(`https://api.github.com/users/${USERNAME}`);
  const createdYear = new Date(user.created_at).getUTCFullYear();
  const createdMonth = MONTH_SHORT[new Date(user.created_at).getUTCMonth()];

  // Fetch all owned repos (paginated)
  let repos = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await fetchJson(
      `https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner&page=${page}`
    );
    repos = repos.concat(batch);
    if (batch.length < 100) break;
  }
  const ownPublic = repos.filter((r) => !r.fork && !r.private);
  const totalStars = ownPublic.reduce((s, r) => s + (r.stargazers_count || 0), 0);
  const totalForks = ownPublic.reduce((s, r) => s + (r.forks_count || 0), 0);

  // Public-only byte-weighted language breakdown (fallback when no private snapshot exists)
  const langBytes = new Map();
  let langFallbackUsed = false;
  for (let i = 0; i < ownPublic.length; i += 8) {
    const chunk = ownPublic.slice(i, i + 8);
    const results = await Promise.all(
      chunk.map(async (repo) => {
        try {
          return await fetchJson(repo.languages_url);
        } catch {
          langFallbackUsed = true;
          return repo.language ? { [repo.language]: Math.max(repo.size || 1, 1) * 1024 } : {};
        }
      })
    );
    for (const map of results) {
      for (const [lang, bytes] of Object.entries(map || {})) {
        langBytes.set(lang, (langBytes.get(lang) || 0) + bytes);
      }
    }
  }
  const publicTopLangs = buildRankedLanguages(langBytes, 5);

  // Rolling last-year contribution calendar (exact daily counts)
  const rollingHtml = await fetchText(`https://github.com/users/${USERNAME}/contributions`);
  const rolling = parseContributionCalendar(rollingHtml);
  const todayIso = new Date().toISOString().slice(0, 10);

  // Yearly totals from account creation year through current year
  const currentYear = new Date().getUTCFullYear();
  const yearly = [];
  let prevYearDays = [];
  const allDaysForStreak = [...rolling.days];
  for (let yr = createdYear; yr <= currentYear; yr++) {
    const html = await fetchText(
      `https://github.com/users/${USERNAME}/contributions?from=${yr}-01-01&to=${yr}-12-31`
    );
    const parsed = parseContributionCalendar(html);
    yearly.push({ year: yr, total: parsed.total });
    allDaysForStreak.push(...parsed.days);
    if (yr === currentYear - 1) prevYearDays = parsed.days;
  }
  const allTimeContributions = yearly.reduce((s, y) => s + y.total, 0);
  const streaks = computeStreaks(allDaysForStreak, todayIso);

  // Anonymized private + org metrics (live when PROFILE_STATS_TOKEN is set, otherwise preserved)
  let privateMetrics = null;
  let privateMetricsLive = false;
  let forbidden = { fullNames: new Set(), orgLogins: new Set() };
  if (PRIVATE_TOKEN) {
    const collected = await collectPrivateMetrics(createdYear, currentYear, PRIVATE_TOKEN);
    privateMetrics = collected.privateMetrics;
    forbidden = collected.forbidden;
    privateMetricsLive = true;
  } else if (existingStats?.privateMetrics?.languages?.length) {
    privateMetrics = existingStats.privateMetrics;
    privateMetricsLive = false;
  }

  // Merge proportional public/private split into each yearly bar when available
  const yearlyWithSplits = yearly.map((y) => {
    const split = privateMetrics?.yearlySplits?.[String(y.year)];
    if (!split || typeof split.privatePct !== 'number') return y;
    const privFrac = Math.min(1, Math.max(0, split.privatePct / 100));
    const privateCount = Math.round(y.total * privFrac);
    const publicCount = Math.max(0, y.total - privateCount);
    return {
      ...y,
      publicCount,
      privateCount,
      privatePct: Number((privFrac * 100).toFixed(1)),
    };
  });

  const activeDaysLastYear = rolling.days.filter((d) => d.date <= todayIso && d.count > 0).length;
  const maxDailyLastYear = rolling.days.reduce((m, d) => Math.max(m, d.count), 0);

  // Aggregate last 12 full/current calendar months (oldest -> newest)
  const monthBuckets = [];
  const now = new Date();
  for (let offset = 11; offset >= 0; offset--) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
    monthBuckets.push({ key, label: MONTH_SHORT[dt.getUTCMonth()], total: 0 });
  }
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));
  const seenMonthDays = new Set();
  for (const d of [...prevYearDays, ...rolling.days]) {
    if (d.date > todayIso || seenMonthDays.has(d.date)) continue;
    seenMonthDays.add(d.date);
    const b = bucketMap.get(d.date.slice(0, 7));
    if (b) b.total += d.count;
  }

  // Live metadata for featured public repos
  const repoByFullName = new Map(ownPublic.map((r) => [r.full_name.toLowerCase(), r]));
  const featuredRepos = [];
  for (const spec of FEATURED_REPOS) {
    let info = repoByFullName.get(spec.fullName.toLowerCase());
    if (!info) {
      try {
        info = await fetchJson(`https://api.github.com/repos/${spec.fullName}`);
      } catch {
        info = null;
      }
    }
    featuredRepos.push({
      ...spec,
      stars: info?.stargazers_count ?? 0,
      forks: info?.forks_count ?? 0,
      language: info?.language || 'TypeScript',
      langColor: LANG_COLORS[info?.language] || '#64748b',
      pushedAt: info?.pushed_at ? info.pushed_at.slice(0, 10) : '',
    });
  }

  const useAllLangs = Boolean(privateMetrics?.languages?.length);
  return {
    data: {
      username: USERNAME,
      createdYear,
      createdMonth,
      followers: user.followers || 0,
      following: user.following || 0,
      publicRepos: ownPublic.length,
      totalPublicReposIncludingForks: user.public_repos || ownPublic.length,
      totalStars,
      totalForks,
      lastYearContributions: rolling.total,
      allTimeContributions,
      currentStreak: streaks.current,
      longestStreak: streaks.longest,
      activeDaysLastYear,
      maxDailyLastYear,
      monthly: monthBuckets,
      yearly: yearlyWithSplits,
      languageScope: useAllLangs ? 'all' : 'public',
      languages: useAllLangs ? privateMetrics.languages : publicTopLangs,
      langFallbackUsed,
      privateMetrics,
      privateMetricsLive,
      featuredRepos,
      calendarDays: rolling.days.slice(-371), // up to 53 weeks
      asOfDate: todayIso,
    },
    forbidden,
  };
}

function renderStatsCard(data, mode) {
  const isDark = mode === 'dark';
  const t = isDark
    ? {
        bg: '#0c1614',
        bg2: '#151626',
        border: 'rgba(0,240,255,0.22)',
        divider: 'rgba(148,163,184,0.14)',
        title: '#03edf9',
        text: '#f8fafc',
        muted: '#94a3b8',
        subtle: '#64748b',
        cyan: '#00f0ff',
        blue: '#03edf9',
        magenta: '#df00fe',
        peak: '#fc28fb',
        yellow: '#fef851',
        grid: 'rgba(148,163,184,0.13)',
        pillBg: 'rgba(252,40,251,0.14)',
        pillBorder: 'rgba(252,40,251,0.38)',
        pillText: '#fcd6ff',
        dotStroke: '#0c1614',
        glow: '#00f0ff',
        glowOpacity: '0.12',
        topoStroke: '#00f0ff',
        topoOpacity: '0.075',
      }
    : {
        bg: '#f8fcfc',
        bg2: '#f6f5fc',
        border: 'rgba(15,23,42,0.14)',
        divider: 'rgba(15,23,42,0.09)',
        title: '#0369a1',
        text: '#0f172a',
        muted: '#475569',
        subtle: '#64748b',
        cyan: '#0284c7',
        blue: '#0ea5e9',
        magenta: '#c026d3',
        peak: '#a21caf',
        yellow: '#ca8a04',
        grid: 'rgba(15,23,42,0.08)',
        pillBg: 'rgba(192,38,211,0.08)',
        pillBorder: 'rgba(192,38,211,0.26)',
        pillText: '#86198f',
        dotStroke: '#ffffff',
        glow: '#0ea5e9',
        glowOpacity: '0.08',
        topoStroke: '#0284c7',
        topoOpacity: '0.065',
      };

  const pm = data.privateMetrics;
  const hasPrivate = Boolean(pm);
  const W = 920;
  const H = 368;
  const mono = `ui-monospace, 'SF Mono', Menlo, Consolas, monospace`;
  const sans = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', 'Helvetica Neue', sans-serif`;

  // Chart area (right side)
  const cx = 432;
  const cy = 94;
  const cw = 454;
  const ch = 108;
  const maxVal = Math.max(...data.monthly.map((m) => m.total), 10);
  const niceMax = Math.ceil(maxVal / (maxVal > 1000 ? 500 : maxVal > 200 ? 100 : 25)) *
    (maxVal > 1000 ? 500 : maxVal > 200 ? 100 : 25);

  const pts = data.monthly.map((m, i) => ({
    x: cx + (i / Math.max(data.monthly.length - 1, 1)) * cw,
    y: cy + ch - (m.total / niceMax) * ch,
    ...m,
  }));
  const peakPt = pts.reduce((best, p) => (p.total >= best.total ? p : best), pts[0]);
  const lineD = catmullRomPath(pts);
  const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${(cy + ch).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(cy + ch).toFixed(1)} Z`;

  const gridLines = [0, 0.5, 1]
    .map((f) => {
      const gy = cy + ch - f * ch;
      const val = Math.round(niceMax * f);
      return `<line x1="${cx}" y1="${gy.toFixed(1)}" x2="${cx + cw}" y2="${gy.toFixed(1)}" stroke="${t.grid}" stroke-dasharray="${f === 0 ? '' : '3 4'}" stroke-width="1"/>
      <text x="${cx - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-family="${mono}" font-size="9.5" fill="${t.subtle}">${fmtCompact(val)}</text>`;
    })
    .join('\n');

  const xLabels = pts
    .map(
      (p) =>
        `<text x="${p.x.toFixed(1)}" y="${cy + ch + 18}" text-anchor="middle" font-family="${mono}" font-size="9.5" fill="${t.subtle}">${escapeXml(p.label)}</text>`
    )
    .join('\n');

  const dots = pts
    .map((p) => {
      const isPeak = p.key === peakPt.key;
      return isPeak
        ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="7" fill="${t.peak}" fill-opacity="0.22"/>
           <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.8" fill="${t.peak}" stroke="${t.dotStroke}" stroke-width="1.6"/>`
        : `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6" fill="${t.cyan}" stroke="${t.dotStroke}" stroke-width="1.2"/>`;
    })
    .join('\n');

  const kpis = [
    {
      label: 'LAST 12 MONTHS',
      value: fmtNum(data.lastYearContributions),
      sub: hasPrivate ? `rolling · ${pm.rollingPrivatePct.toFixed(1)}% private` : 'rolling contributions',
      x: 30,
      y: 74,
    },
    {
      label: 'ALL-TIME TOTAL',
      value: fmtNum(data.allTimeContributions),
      sub: hasPrivate
        ? `since ${data.createdMonth} ${data.createdYear} · ${Math.round(pm.allTimePrivatePct)}% priv`
        : `since ${data.createdMonth} ${data.createdYear}`,
      x: 214,
      y: 74,
    },
    {
      label: 'CURRENT STREAK',
      value: `${data.currentStreak}d`,
      sub: `all-time best: ${data.longestStreak} days`,
      x: 30,
      y: 158,
    },
    {
      label: 'FOLLOWERS',
      value: fmtNum(data.followers),
      sub: hasPrivate
        ? `${fmtNum(data.totalStars)} ★ · ${pm.publicReposContributed} pub · ${pm.privateReposContributed} priv`
        : `${fmtNum(data.totalStars)} ★ · ${data.publicRepos} repos`,
      x: 214,
      y: 158,
    },
  ];

  const kpiSvg = kpis
    .map(
      (k) => `
      <text x="${k.x}" y="${k.y + 12}" font-family="${mono}" font-size="10" font-weight="600" letter-spacing="0.09em" fill="${t.muted}">${escapeXml(k.label)}</text>
      <text x="${k.x}" y="${k.y + 46}" font-family="${sans}" font-size="31" font-weight="700" letter-spacing="-0.03em" fill="${t.text}">${escapeXml(k.value)}</text>
      <text x="${k.x}" y="${k.y + 64}" font-family="${mono}" font-size="10" fill="${t.subtle}">${escapeXml(k.sub)}</text>`
    )
    .join('\n');

  // Yearly 2017-present stacked public/private bar strip
  const yearly = data.yearly || [];
  const yMax = Math.max(...yearly.map((y) => y.total), 1);
  const stripX = 30;
  const stripW = W - 60;
  const stripTop = 272;
  const stripH = 44;
  const barGap = 8;
  const barCount = Math.max(yearly.length, 1);
  const barW = (stripW - barGap * (barCount - 1)) / barCount;

  const lastY = yearly[yearly.length - 1];
  const prevY = yearly[yearly.length - 2];
  let yoyLabel = '';
  if (lastY && prevY && prevY.total > 0) {
    const pct = Math.round(((lastY.total - prevY.total) / prevY.total) * 100);
    yoyLabel = `${prevY.year} → ${lastY.year}: ${pct >= 0 ? '+' : ''}${fmtNum(pct)}% YoY`;
  }

  const hasSplits = yearly.some((y) => typeof y.privateCount === 'number');
  const yearlyClipDefs = [];
  const yearlyBars = yearly
    .map((y, i) => {
      const bx = stripX + i * (barW + barGap);
      const bh = Math.max(4, (y.total / yMax) * stripH);
      const by = stripTop + stripH - bh;
      const isLatest = i === yearly.length - 1;
      const op = isLatest ? '1' : '0.78';
      let barShape = '';
      let tooltip = `${y.year}: ${fmtNum(y.total)} contributions`;

      if (hasSplits && typeof y.privateCount === 'number') {
        const pubFrac = y.total > 0 ? (y.publicCount || 0) / y.total : 1;
        const pubH = y.publicCount > 0 ? Math.max(1.5, bh * pubFrac) : 0;
        const privH = Math.max(0, bh - pubH);
        const clipId = `yrClip-${mode}-${y.year}`;
        yearlyClipDefs.push(
          `<clipPath id="${clipId}"><rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3"/></clipPath>`
        );
        tooltip = `${y.year}: ${fmtNum(y.total)} (${fmtNum(y.publicCount)} public · ${fmtNum(y.privateCount)} private)`;
        barShape = `<g clip-path="url(#${clipId})">
          ${privH > 0 ? `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${privH.toFixed(1)}" fill="${t.magenta}" fill-opacity="${isLatest ? '0.92' : '0.68'}"/>` : ''}
          ${pubH > 0 ? `<rect x="${bx.toFixed(1)}" y="${(by + privH).toFixed(1)}" width="${barW.toFixed(1)}" height="${pubH.toFixed(1)}" fill="${t.cyan}" fill-opacity="${isLatest ? '0.95' : '0.62'}"/>` : ''}
          <title>${escapeXml(tooltip)}</title>
        </g>`;
      } else {
        const fill = isLatest ? `url(#yearLatest-${mode})` : t.cyan;
        barShape = `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${fill}" fill-opacity="${op}"><title>${escapeXml(tooltip)}</title></rect>`;
      }

      return `${barShape}
      <text x="${(bx + barW / 2).toFixed(1)}" y="${stripTop + stripH + 13}" text-anchor="middle" font-family="${mono}" font-size="8.6" fill="${isLatest ? t.text : t.subtle}">${y.year}</text>
      <text x="${(bx + barW / 2).toFixed(1)}" y="${(by - 4).toFixed(1)}" text-anchor="middle" font-family="${mono}" font-size="8" fill="${isLatest ? t.peak : t.subtle}">${escapeXml(fmtCompact(y.total))}</text>`;
    })
    .join('\n');

  const headerScope = hasPrivate ? 'public + private (anonymized)' : 'public profile data';
  const footerLeft = hasPrivate
    ? data.privateMetricsLive
      ? 'Auto-synced via GitHub Actions · anonymized private metrics'
      : `Auto-synced via GitHub Actions · private snapshot ${pm.syncedAt}`
    : 'Auto-synced via GitHub Actions';
  const splitLegend = hasSplits
    ? `<rect x="256" y="244" width="7" height="7" rx="1.8" fill="${t.cyan}" fill-opacity="0.85"/>
       <text x="267" y="251" font-family="${mono}" font-size="8.6" fill="${t.subtle}">Public</text>
       <rect x="314" y="244" width="7" height="7" rx="1.8" fill="${t.magenta}" fill-opacity="0.85"/>
       <text x="325" y="251" font-family="${mono}" font-size="8.6" fill="${t.subtle}">Private (anon)</text>`
    : '';

  // Subtle mountain ridge silhouette watermark behind bottom-left
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Live GitHub telemetry for ${escapeXml(data.username)}">
  <defs>
    <clipPath id="cardClip-${mode}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16"/>
    </clipPath>
    <linearGradient id="bgGrad-${mode}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="topBar-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.cyan}"/>
      <stop offset="48%" stop-color="${t.blue}"/>
      <stop offset="100%" stop-color="${t.magenta}"/>
    </linearGradient>
    <linearGradient id="lineGrad-${mode}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${t.cyan}"/>
      <stop offset="72%" stop-color="${t.blue}"/>
      <stop offset="100%" stop-color="${t.peak}"/>
    </linearGradient>
    <linearGradient id="yearLatest-${mode}" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0%" stop-color="${t.cyan}"/>
      <stop offset="100%" stop-color="${t.magenta}"/>
    </linearGradient>
    <linearGradient id="areaGrad-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.cyan}" stop-opacity="${isDark ? '0.28' : '0.22'}"/>
      <stop offset="100%" stop-color="${t.magenta}" stop-opacity="0.01"/>
    </linearGradient>
    <radialGradient id="cornerGlow-${mode}" cx="0%" cy="0%" r="55%">
      <stop offset="0%" stop-color="${t.glow}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${t.glow}" stop-opacity="0"/>
    </radialGradient>
    ${yearlyClipDefs.join('\n    ')}
  </defs>

  <g clip-path="url(#cardClip-${mode})">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#bgGrad-${mode})"/>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#cornerGlow-${mode})"/>
    ${topoContoursSvg(t.topoStroke, t.topoOpacity, -10, 10, 1.15)}
    <rect x="0" y="0" width="${W}" height="2.5" fill="url(#topBar-${mode})"/>

    <!-- Header -->
    <circle cx="34" cy="34" r="3.6" fill="${t.cyan}"/>
    <circle cx="34" cy="34" r="7" fill="${t.cyan}" fill-opacity="0.18"/>
    <text x="48" y="38" font-family="${mono}" font-size="11.5" font-weight="600" letter-spacing="0.12em" fill="${t.title}">LIVE GITHUB TELEMETRY</text>
    <text x="${W - 30}" y="38" text-anchor="end" font-family="${mono}" font-size="10.5" fill="${t.subtle}">@${escapeXml(data.username)} · ${escapeXml(headerScope)}</text>
    <line x1="30" y1="54" x2="${W - 30}" y2="54" stroke="${t.divider}" stroke-width="1"/>

    <!-- KPI 2x2 Grid -->
    ${kpiSvg}
    <line x1="196" y1="74" x2="196" y2="220" stroke="${t.divider}" stroke-width="1"/>
    <line x1="30" y1="149" x2="366" y2="149" stroke="${t.divider}" stroke-width="1"/>

    <!-- Main vertical divider -->
    <line x1="382" y1="68" x2="382" y2="226" stroke="${t.divider}" stroke-width="1"/>

    <!-- Monthly Trend Header -->
    <text x="404" y="72" font-family="${mono}" font-size="10" font-weight="600" letter-spacing="0.09em" fill="${t.muted}">MONTHLY VELOCITY (12M)</text>
    <rect x="${W - 146}" y="58" width="116" height="20" rx="10" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
    <text x="${W - 88}" y="71.5" text-anchor="middle" font-family="${mono}" font-size="9.5" font-weight="600" fill="${t.pillText}">PEAK ${escapeXml(fmtNum(peakPt.total))} · ${escapeXml(peakPt.label.toUpperCase())}</text>

    <!-- Chart -->
    ${gridLines}
    <path d="${areaD}" fill="url(#areaGrad-${mode})"/>
    <path d="${lineD}" fill="none" stroke="url(#lineGrad-${mode})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
    ${xLabels}

    <!-- Yearly Growth Strip -->
    <line x1="30" y1="234" x2="${W - 30}" y2="234" stroke="${t.divider}" stroke-width="1"/>
    <text x="30" y="251" font-family="${mono}" font-size="9.5" font-weight="600" letter-spacing="0.09em" fill="${t.muted}">YEARLY TRAJECTORY (${yearly[0]?.year || data.createdYear}–${yearly[yearly.length - 1]?.year || ''})</text>
    ${splitLegend}
    ${yoyLabel ? `<text x="${W - 30}" y="251" text-anchor="end" font-family="${mono}" font-size="9.5" font-weight="600" fill="${t.peak}">${escapeXml(yoyLabel)}</text>` : ''}
    ${yearlyBars}

    <!-- Footer -->
    <line x1="30" y1="340" x2="${W - 30}" y2="340" stroke="${t.divider}" stroke-width="1"/>
    <text x="30" y="356" font-family="${mono}" font-size="9" fill="${t.subtle}">${escapeXml(footerLeft)}</text>
    <text x="${W - 30}" y="356" text-anchor="end" font-family="${mono}" font-size="9" fill="${t.subtle}">Updated ${escapeXml(data.asOfDate)} UTC</text>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

function renderActivityCard(data, mode) {
  const isDark = mode === 'dark';
  const t = isDark
    ? {
        bg: '#0c1614',
        bg2: '#151626',
        border: 'rgba(0,240,255,0.22)',
        divider: 'rgba(148,163,184,0.14)',
        muted: '#94a3b8',
        text: '#f1f5f9',
        subtle: '#64748b',
        track: '#111d24',
        pillBg: 'rgba(3,237,249,0.10)',
        pillBorder: 'rgba(0,240,255,0.34)',
        pillText: '#a5f3fc',
        levels: ['#101b24', '#0d4657', '#0584a3', '#03edf9', '#fc28fb'],
        gapStroke: '#0c1614',
        topoStroke: '#df00fe',
        topoOpacity: '0.06',
      }
    : {
        bg: '#f8fcfc',
        bg2: '#f6f5fc',
        border: 'rgba(15,23,42,0.14)',
        divider: 'rgba(15,23,42,0.09)',
        muted: '#475569',
        text: '#0f172a',
        subtle: '#64748b',
        track: '#e2e8f0',
        pillBg: 'rgba(2,132,199,0.08)',
        pillBorder: 'rgba(2,132,199,0.24)',
        pillText: '#0369a1',
        levels: ['#edf2f7', '#bae6fd', '#38bdf8', '#0284c7', '#c026d3'],
        gapStroke: '#f8fcfc',
        topoStroke: '#c026d3',
        topoOpacity: '0.045',
      };

  const pm = data.privateMetrics;
  const isAllScope = data.languageScope === 'all' && Boolean(pm);
  const W = 920;
  const H = 216;
  const mono = `ui-monospace, 'SF Mono', Menlo, Consolas, monospace`;
  const sans = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', 'Helvetica Neue', sans-serif`;

  // Languages segmented bar (left: x=30..314, w=284)
  const barX = 30;
  const barY = 56;
  const barW = 284;
  const barH = 11;
  let curX = barX;
  const totalPct = data.languages.reduce((s, l) => s + l.pct, 0) || 100;
  const segments = data.languages
    .map((l, idx) => {
      const segW = idx === data.languages.length - 1 ? barX + barW - curX : (l.pct / totalPct) * barW;
      const x = curX;
      curX += segW;
      const tip = l.breakdown?.length
        ? `${l.name} (${l.pct.toFixed(1)}%): ${l.breakdown.map((b) => `${b.name} ${b.pct.toFixed(1)}%`).join(', ')}`
        : `${l.name}: ${l.pct.toFixed(1)}%`;
      return `<rect x="${x.toFixed(1)}" y="${barY}" width="${Math.max(segW, 1).toFixed(1)}" height="${barH}" fill="${l.color}" stroke="${t.gapStroke}" stroke-width="1.2"><title>${escapeXml(tip)}</title></rect>`;
    })
    .join('\n');

  const legend = data.languages
    .map((l, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const lx = barX + col * 149;
      const ly = 92 + row * 24;
      const tip = l.breakdown?.length
        ? `Includes ${l.breakdown.map((b) => `${b.name} ${b.pct.toFixed(1)}%`).join(', ')}`
        : `${l.name}: ${l.pct.toFixed(1)}%`;
      return `<g><title>${escapeXml(tip)}</title>
      <circle cx="${lx + 4.5}" cy="${ly - 3.5}" r="4.2" fill="${l.color}"/>
      <text x="${lx + 14}" y="${ly}" font-family="${sans}" font-size="11" font-weight="600" fill="${t.text}">${escapeXml(l.name)}</text>
      <text x="${lx + 135}" y="${ly}" text-anchor="end" font-family="${mono}" font-size="9.8" fill="${t.subtle}">${l.pct.toFixed(1)}%</text></g>`;
    })
    .join('\n');

  // 52-week contribution heatmap (right: x=374..889)
  // Align days into Sunday-first columns
  const days = data.calendarDays;
  const weeks = [];
  let currentWeek = new Array(7).fill(null);
  for (const d of days) {
    const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    if (dow === 0 && currentWeek.some(Boolean)) {
      weeks.push(currentWeek);
      currentWeek = new Array(7).fill(null);
    }
    currentWeek[dow] = d;
  }
  if (currentWeek.some(Boolean)) weeks.push(currentWeek);
  const displayWeeks = weeks.slice(-52);

  const cell = 7.9;
  const gap = 2.0;
  const pitch = cell + gap;
  const hx = 374;
  const hy = 76;

  let lastMonth = -1;
  const monthTicks = [];
  const cellsSvg = [];

  displayWeeks.forEach((wk, wi) => {
    const x = hx + wi * pitch;
    const firstValid = wk.find(Boolean);
    if (firstValid) {
      const m = Number(firstValid.date.slice(5, 7)) - 1;
      if (m !== lastMonth && (monthTicks.length === 0 || wi - monthTicks[monthTicks.length - 1].wi >= 3)) {
        if (wi > 0 || !displayWeeks[3]?.find(Boolean) || Number(displayWeeks[3].find(Boolean).date.slice(5, 7)) - 1 === m) {
          monthTicks.push({ wi, label: MONTH_SHORT[m], x });
        }
        lastMonth = m;
      } else if (lastMonth === -1) {
        lastMonth = m;
      }
    }
    for (let dow = 0; dow < 7; dow++) {
      const d = wk[dow];
      if (!d) continue;
      const y = hy + dow * pitch;
      const fill = t.levels[Math.min(4, Math.max(0, d.level || 0))];
      cellsSvg.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.1" fill="${fill}"><title>${escapeXml(`${d.date}: ${d.count} contribution${d.count === 1 ? '' : 's'}`)}</title></rect>`
      );
    }
  });

  const tickSvg = monthTicks
    .map(
      (tk) =>
        `<text x="${tk.x.toFixed(1)}" y="${hy - 8}" font-family="${mono}" font-size="9" fill="${t.subtle}">${escapeXml(tk.label)}</text>`
    )
    .join('\n');

  const dayLabels = [
    { dow: 1, label: 'M' },
    { dow: 3, label: 'W' },
    { dow: 5, label: 'F' },
  ]
    .map(
      (dl) =>
        `<text x="${hx - 7}" y="${(hy + dl.dow * pitch + cell - 1).toFixed(1)}" text-anchor="end" font-family="${mono}" font-size="8.5" fill="${t.subtle}">${dl.label}</text>`
    )
    .join('\n');

  const legendSwatches = t.levels
    .map(
      (col, i) =>
        `<rect x="${806 + i * 11}" y="182.5" width="8.5" height="8.5" rx="2" fill="${col}"/>`
    )
    .join('\n');

  const langHeading = isAllScope ? 'ALL LANGUAGES' : 'TOP PUBLIC LANGUAGES';
  const langSubCount = isAllScope
    ? `${pm.publicReposContributed + pm.privateReposContributed} repos · incl. priv`
    : `${data.publicRepos} own repos`;
  const langCaption = isAllScope
    ? `share-weighted · ${fmtNum(pm.trackedCommits)} commits · anon`
    : 'byte-weighted · non-fork public repos';
  const actAria = isAllScope
    ? `All languages (public and anonymized private) and 52-week contribution heatmap for ${data.username}`
    : `Public languages and 52-week contribution heatmap for ${data.username}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(actAria)}">
  <defs>
    <clipPath id="actClip-${mode}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16"/>
    </clipPath>
    <clipPath id="barClip-${mode}">
      <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5.5"/>
    </clipPath>
    <linearGradient id="actBg-${mode}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
  </defs>

  <g clip-path="url(#actClip-${mode})">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#actBg-${mode})"/>
    ${topoContoursSvg(t.topoStroke, t.topoOpacity, 520, -40, 1.0)}

    <!-- Languages Panel -->
    <text x="${barX}" y="38" font-family="${mono}" font-size="10.5" font-weight="600" letter-spacing="0.10em" fill="${t.muted}">${escapeXml(langHeading)}</text>
    <text x="${barX + barW}" y="38" text-anchor="end" font-family="${mono}" font-size="9.2" fill="${t.subtle}">${escapeXml(langSubCount)}</text>
    <rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="5.5" fill="${t.track}"/>
    <g clip-path="url(#barClip-${mode})">
      ${segments}
    </g>
    ${legend}
    <text x="${barX}" y="190" font-family="${mono}" font-size="9.0" fill="${t.subtle}">${escapeXml(langCaption)}</text>

    <!-- Divider -->
    <line x1="338" y1="26" x2="338" y2="${H - 24}" stroke="${t.divider}" stroke-width="1"/>

    <!-- Heatmap Panel -->
    <text x="362" y="38" font-family="${mono}" font-size="10.5" font-weight="600" letter-spacing="0.10em" fill="${t.muted}">52-WEEK CONTRIBUTION CADENCE</text>
    <rect x="${W - 144}" y="24" width="114" height="20" rx="10" fill="${t.pillBg}" stroke="${t.pillBorder}" stroke-width="1"/>
    <text x="${W - 87}" y="37.5" text-anchor="middle" font-family="${mono}" font-size="9.5" font-weight="600" fill="${t.pillText}">${data.activeDaysLastYear} / 365 ACTIVE</text>

    ${tickSvg}
    ${dayLabels}
    ${cellsSvg.join('\n')}

    <text x="362" y="190" font-family="${mono}" font-size="9.2" fill="${t.subtle}">peak day: ${escapeXml(fmtNum(data.maxDailyLastYear))} contributions</text>
    <text x="799" y="190" text-anchor="end" font-family="${mono}" font-size="9" fill="${t.subtle}">Less</text>
    ${legendSwatches}
    <text x="890" y="190" text-anchor="end" font-family="${mono}" font-size="9" fill="${t.subtle}">More</text>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

function wrapLines(text, maxChars = 54, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (!line) {
      line = w;
    } else if ((line + ' ' + w).length <= maxChars) {
      line += ' ' + w;
    } else {
      lines.push(line);
      line = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const rest = words.slice(consumed).join(' ');
  if (rest) {
    lines.push(rest.length > maxChars ? `${rest.slice(0, maxChars - 1).trimEnd()}…` : rest);
  } else if (line && lines.length < maxLines) {
    lines.push(line);
  }
  return lines.slice(0, maxLines);
}

function formatPushed(iso) {
  if (!iso) return '';
  const [y, m] = iso.split('-');
  return `${MONTH_SHORT[Number(m) - 1]} ${y}`;
}

function renderRepoCard(repo, mode) {
  const isDark = mode === 'dark';
  const t = isDark
    ? {
        bg: '#0c1614',
        bg2: '#151626',
        border: 'rgba(0,240,255,0.20)',
        title: '#03edf9',
        text: '#cbd5e1',
        muted: '#94a3b8',
        subtle: '#64748b',
        cyan: '#00f0ff',
        magenta: '#fc28fb',
        star: '#fef851',
        pillBg: 'rgba(0,240,255,0.09)',
        pillBorder: 'rgba(3,237,249,0.28)',
        pillText: '#a5f3fc',
        divider: 'rgba(148,163,184,0.14)',
      }
    : {
        bg: '#f8fcfc',
        bg2: '#f6f5fc',
        border: 'rgba(15,23,42,0.14)',
        title: '#0369a1',
        text: '#334155',
        muted: '#475569',
        subtle: '#64748b',
        cyan: '#0284c7',
        magenta: '#c026d3',
        star: '#ca8a04',
        pillBg: 'rgba(2,132,199,0.07)',
        pillBorder: 'rgba(2,132,199,0.22)',
        pillText: '#0369a1',
        divider: 'rgba(15,23,42,0.08)',
      };

  const W = 446;
  const H = 132;
  const mono = `ui-monospace, 'SF Mono', Menlo, Consolas, monospace`;
  const sans = `-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', 'Helvetica Neue', sans-serif`;
  const descLines = wrapLines(repo.description, 56, 2);
  const pushedLabel = formatPushed(repo.pushedAt);

  const forkGroup =
    repo.forks > 0
      ? `<g transform="translate(${146 + String(repo.stars).length * 7}, 103)">
          <path d="M5 3.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm6.25.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5ZM8.5 12.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0ZM4.25 5.5v1.25c0 .966.784 1.75 1.75 1.75h3.5a1.75 1.75 0 0 0 1.75-1.75V5.5M7.75 8.5v2" fill="none" stroke="${t.muted}" stroke-width="1.15" stroke-linecap="round"/>
          <text x="16" y="10.5" font-family="${mono}" font-size="10.2" fill="${t.muted}">${fmtNum(repo.forks)}</text>
        </g>`
      : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeXml(repo.fullName)} — ${escapeXml(repo.description)}">
  <defs>
    <clipPath id="rc-${escapeXml(repo.slug)}-${mode}">
      <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="13"/>
    </clipPath>
    <linearGradient id="rb-${escapeXml(repo.slug)}-${mode}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${t.bg}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <linearGradient id="ra-${escapeXml(repo.slug)}-${mode}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${t.cyan}"/>
      <stop offset="100%" stop-color="${t.magenta}"/>
    </linearGradient>
  </defs>
  <g clip-path="url(#rc-${escapeXml(repo.slug)}-${mode})">
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#rb-${escapeXml(repo.slug)}-${mode})"/>
    <rect x="0" y="0" width="3" height="${H}" fill="url(#ra-${escapeXml(repo.slug)}-${mode})"/>

    <!-- Repo icon -->
    <path d="M22 21.5h11a1.5 1.5 0 0 1 1.5 1.5v10.5a1.5 1.5 0 0 1-1.5 1.5H23.5a2 2 0 0 1-2-2V23.5a2 2 0 0 1 2-2Z" fill="none" stroke="${t.muted}" stroke-width="1.25"/>
    <line x1="25" y1="30.5" x2="34.5" y2="30.5" stroke="${t.muted}" stroke-width="1.1" stroke-opacity="0.6"/>
    <text x="42" y="32" font-family="${sans}" font-size="14.5" font-weight="700" letter-spacing="-0.015em" fill="${t.title}">${escapeXml(repo.displayName)}</text>

    <!-- Description -->
    ${descLines
      .map(
        (ln, i) =>
          `<text x="21" y="${56 + i * 17}" font-family="${sans}" font-size="12" fill="${t.text}">${escapeXml(ln)}</text>`
      )
      .join('\n    ')}

    <line x1="21" y1="94" x2="${W - 18}" y2="94" stroke="${t.divider}" stroke-width="1"/>

    <!-- Language -->
    <circle cx="25.5" cy="110" r="4.2" fill="${repo.langColor}"/>
    <text x="35" y="113.5" font-family="${sans}" font-size="11" font-weight="550" fill="${t.text}">${escapeXml(repo.language)}</text>

    <!-- Stars -->
    <g transform="translate(106, 103)">
      <path d="M6.5 1.2l1.62 3.28 3.62.53-2.62 2.55.62 3.6L6.5 9.46l-3.24 1.7.62-3.6L1.26 5.01l3.62-.53L6.5 1.2Z" fill="${t.star}"/>
      <text x="16" y="10.5" font-family="${mono}" font-size="10.2" font-weight="600" fill="${t.text}">${fmtNum(repo.stars)}</text>
    </g>
    ${forkGroup}

    <!-- Tag / updated -->
    <text x="${W - 18}" y="113.5" text-anchor="end" font-family="${mono}" font-size="9.5" fill="${t.subtle}">${escapeXml(pushedLabel ? `${repo.tag} · ${pushedLabel}` : repo.tag)}</text>
  </g>
  <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="13" fill="none" stroke="${t.border}" stroke-width="1"/>
</svg>
`;
}

async function main() {
  const fromCache = process.argv.includes('--from-cache') && fs.existsSync(DATA_PATH);
  const prevRaw = fs.existsSync(DATA_PATH) ? fs.readFileSync(DATA_PATH, 'utf8') : '';
  const prevStats = prevRaw ? JSON.parse(prevRaw) : null;

  let data;
  let forbidden = { fullNames: new Set(), orgLogins: new Set() };
  if (fromCache) {
    data = prevStats;
  } else {
    const collected = await collectAllData(prevStats);
    data = collected.data;
    forbidden = collected.forbidden;
  }

  const comparable = JSON.stringify({ ...data, asOfDate: undefined });
  const prevComparable = prevStats ? JSON.stringify({ ...prevStats, asOfDate: undefined }) : '';

  if (!fromCache && comparable === prevComparable && process.env.FORCE_WRITE !== '1') {
    console.log('No metric changes detected; skipping SVG rewrite.');
    return;
  }

  const jsonText = JSON.stringify(data, null, 2) + '\n';
  const statsDark = renderStatsCard(data, 'dark');
  const statsLight = renderStatsCard(data, 'light');
  const activityDark = renderActivityCard(data, 'dark');
  const activityLight = renderActivityCard(data, 'light');
  const repoAssets = (data.featuredRepos || []).map((repo) => ({
    slug: repo.slug,
    dark: renderRepoCard(repo, 'dark'),
    light: renderRepoCard(repo, 'light'),
  }));

  // Verify zero private/org repo or org login leakage before writing any output
  assertAnonymized(
    [jsonText, statsDark, statsLight, activityDark, activityLight, ...repoAssets.flatMap((r) => [r.dark, r.light])],
    forbidden
  );

  fs.writeFileSync(DATA_PATH, jsonText, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'stats-dark.svg'), statsDark, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'stats-light.svg'), statsLight, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'activity-dark.svg'), activityDark, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'activity-light.svg'), activityLight, 'utf8');
  for (const r of repoAssets) {
    fs.writeFileSync(path.join(OUT_DIR, `repo-${r.slug}-dark.svg`), r.dark, 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, `repo-${r.slug}-light.svg`), r.light, 'utf8');
  }

  const topSummary = (data.languages || []).slice(0, 4).map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(', ');
  console.log(
    `Updated SVGs: 1y=${data.lastYearContributions}, allTime=${data.allTimeContributions}, streak=${data.currentStreak}d (best ${data.longestStreak}d), scope=${data.languageScope}, privateLive=${data.privateMetricsLive}, langs=[${topSummary}], fallback=${data.langFallbackUsed}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
