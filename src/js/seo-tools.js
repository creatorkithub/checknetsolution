/* CheckNetSolution - SEO, AI Readiness & Schema Tools Suite
   1. Combined Checker: robots.txt, sitemap.xml, llms.txt, llms-full.txt, rss.xml
   2. llms.txt & llms-full.txt Generator (with Sitemap Auto-Import & Token Estimator)
   3. Schema.org JSON-LD Generator (Article, FAQPage, WebApplication, HowTo, Organization, BreadcrumbList)
*/

import { copyText, showToast } from './app.js';

const BASE = document.querySelector('meta[name="cns-base"]')?.content || '/';

// =========================================================================
// Shared Helpers
// =========================================================================
function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(`Downloaded ${filename}`);
}

function escapeHtml(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function estimateTokens(text = '') {
  const clean = text.trim();
  if (!clean) return 0;
  return Math.max(1, Math.round(clean.length / 4));
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function normalizeOrigin(raw) {
  let u = (raw || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
  try {
    const parsed = new URL(u);
    return parsed.origin;
  } catch {
    return '';
  }
}

const corsBlockedOrigins = new Set();

function resolveFetchUrl(targetUrl) {
  try {
    const parsed = new URL(targetUrl, location.href);
    const isLocalHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocalHost && (parsed.hostname === 'checknetsolution.com' || parsed.hostname === 'www.checknetsolution.com')) {
      const baseClean = BASE.replace(/\/+$/, '');
      return `${baseClean}${parsed.pathname}${parsed.search}`;
    }
    return parsed.href;
  } catch {
    return targetUrl;
  }
}

async function fetchTextSmart(targetUrl, timeoutMs = 8500) {
  const effectiveUrl = resolveFetchUrl(targetUrl);
  // If same origin or local preview test, fetch relative path directly first
  const candidates = [];
  let isSameOrigin = false;
  let originKey = '';
  try {
    const parsed = new URL(effectiveUrl, location.href);
    isSameOrigin = parsed.origin === location.origin;
    originKey = parsed.origin;
  } catch {
    isSameOrigin = effectiveUrl.startsWith(BASE);
  }

  if (isSameOrigin) {
    candidates.push(effectiveUrl);
  } else {
    if (!corsBlockedOrigins.has(originKey)) {
      candidates.push(effectiveUrl);
    }
    candidates.push(
      `https://corsproxy.io/?url=${encodeURIComponent(effectiveUrl)}`,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(effectiveUrl)}`
    );
  }

  let lastErr = 'Unable to reach URL';
  for (const endpoint of candidates) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(endpoint, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        const text = await res.text();
        const viaProxy = endpoint !== effectiveUrl;
        if (viaProxy && originKey) corsBlockedOrigins.add(originKey);
        return { ok: true, status: res.status, text, viaProxy };
      }
      if (res.status === 404 && endpoint === effectiveUrl) {
        return { ok: false, status: 404, text: '', error: 'HTTP 404 Not Found' };
      }
      lastErr = `HTTP ${res.status}`;
    } catch (e) {
      clearTimeout(timer);
      if (endpoint === effectiveUrl && !isSameOrigin && originKey) {
        corsBlockedOrigins.add(originKey);
      }
      lastErr = e.name === 'AbortError' ? 'Request timed out' : 'Blocked by CORS or network';
    }
  }
  return { ok: false, status: 0, text: '', error: lastErr };
}

function cleanMetaText(s = '') {
  return String(s).replace(/\s+/g, ' ').trim();
}

function truncateOneLine(s = '', maxLen = 180) {
  const clean = cleanMetaText(s);
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const safe = lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${safe.replace(/[.,;:\-–—]+$/, '').trim()}…`;
}

function stripSiteSuffix(title = '', siteNameHint = '') {
  const clean = cleanMetaText(title);
  if (!clean) return '';
  const parts = clean.split(/\s+[|—–]\s+|\s+-\s+/);
  if (parts.length < 2) return clean;
  const last = parts[parts.length - 1].trim();
  const hint = cleanMetaText(siteNameHint).toLowerCase();
  if (hint && last.toLowerCase() === hint) {
    const trimmed = parts.slice(0, -1).join(' - ').trim();
    return trimmed || clean;
  }
  return clean;
}

function escapeXml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toDateInputValue(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

function toRfc822(raw = '') {
  const d = raw ? new Date(raw) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString();
}

function toIso8601(raw = '') {
  const d = raw ? new Date(raw) : new Date();
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

function urlToTitle(rawUrl) {
  try {
    const p = new URL(rawUrl);
    const seg = p.pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop() || 'Home';
    return seg.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
  } catch {
    return rawUrl;
  }
}

async function extractSitemapItems(rawXml, maxUrls = 25, depth = 0) {
  const doc = new DOMParser().parseFromString(rawXml, 'application/xml');
  if (doc.querySelector('parsererror')) return [];
  const urlNodes = [...doc.querySelectorAll('url')];
  if (urlNodes.length) {
    const seen = new Set();
    const items = [];
    for (const node of urlNodes) {
      const url = node.querySelector('loc')?.textContent?.trim() || '';
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const lastmod = toDateInputValue(node.querySelector('lastmod')?.textContent?.trim() || '');
      items.push({ url, lastmod });
      if (items.length >= maxUrls) break;
    }
    if (items.length) return items;
  }

  if (depth >= 1) return [];
  const childMaps = [...doc.querySelectorAll('sitemap > loc')].map((n) => n.textContent.trim()).filter(Boolean).slice(0, 3);
  if (!childMaps.length) return [];

  const seen = new Set();
  const collected = [];
  for (const childUrl of childMaps) {
    if (collected.length >= maxUrls) break;
    const childRes = await fetchTextSmart(childUrl, 7500);
    if (!childRes.ok) continue;
    const nested = await extractSitemapItems(childRes.text, maxUrls - collected.length, depth + 1);
    for (const item of nested) {
      if (!seen.has(item.url)) {
        seen.add(item.url);
        collected.push(item);
      }
      if (collected.length >= maxUrls) break;
    }
  }
  return collected;
}

function extractPageMeta(html = '', siteNameHint = '') {
  if (!html || !/<(?:html|head|title|meta)\b/i.test(html)) {
    return { siteName: '', title: '', desc: '', pubDate: '' };
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const getMeta = (selector) => cleanMetaText(doc.querySelector(selector)?.getAttribute('content') || '');

  const siteName = getMeta('meta[property="og:site_name" i]');
  const rawDesc =
    getMeta('meta[name="description" i]') ||
    getMeta('meta[property="og:description" i]') ||
    getMeta('meta[name="twitter:description" i]') ||
    getMeta('meta[itemprop="description" i]');
  const rawTitle =
    getMeta('meta[property="og:title" i]') ||
    cleanMetaText(doc.querySelector('title')?.textContent || '');

  let rawDate =
    getMeta('meta[property="article:published_time" i]') ||
    getMeta('meta[property="article:modified_time" i]') ||
    getMeta('meta[name="date" i]') ||
    getMeta('meta[name="pubdate" i]') ||
    getMeta('meta[itemprop="datePublished" i]') ||
    cleanMetaText(doc.querySelector('time[datetime]')?.getAttribute('datetime') || '');

  if (!rawDate) {
    for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
      const m = (script.textContent || '').match(/"date(?:Published|Modified)"\s*:\s*"([^"]+)"/);
      if (m) { rawDate = m[1]; break; }
    }
  }

  return {
    siteName,
    title: stripSiteSuffix(rawTitle, siteName || siteNameHint),
    desc: truncateOneLine(rawDesc, 180),
    pubDate: toDateInputValue(rawDate)
  };
}

// =========================================================================
// Validators (llms.txt, llms-full.txt, robots.txt, sitemap.xml, rss.xml)
// =========================================================================
function analyzeLlmsTxt(raw) {
  const text = (raw || '').trim();
  const checks = [];
  let score = 0;

  if (!text) {
    return {
      key: 'llms',
      name: 'llms.txt',
      score: 0,
      status: 'fail',
      summary: 'Missing or empty file.',
      checks: [{ level: 'fail', msg: 'No content found. Add an H1 title, blockquote summary, and Markdown links.' }],
      stats: { Size: '0 B', Links: '0', Tokens: '0' }
    };
  }

  const lines = text.split(/\r?\n/);
  const h1 = lines.find((l) => /^#\s+.+/.test(l.trim()));
  const blockquote = lines.find((l) => /^>\s+.+/.test(l.trim()));
  const h2s = lines.filter((l) => /^##\s+.+/.test(l.trim()));
  const links = [...text.matchAll(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g)];
  const tokens = estimateTokens(text);

  if (h1) { score += 25; checks.push({ level: 'pass', msg: `H1 title found: "${h1.replace(/^#\s+/, '').trim()}"` }); }
  else checks.push({ level: 'fail', msg: 'Missing required H1 heading (# Site Name) per llmstxt.org spec.' });

  if (blockquote) { score += 25; checks.push({ level: 'pass', msg: 'Summary blockquote (> description) present.' }); }
  else checks.push({ level: 'warn', msg: 'Recommended blockquote summary (> short description) is missing.' });

  if (h2s.length > 0) { score += 20; checks.push({ level: 'pass', msg: `Found ${h2s.length} H2 section(s).` }); }
  else checks.push({ level: 'warn', msg: 'No H2 sections (## Docs, ## Guides, etc.) found.' });

  if (links.length >= 3) { score += 20; checks.push({ level: 'pass', msg: `Found ${links.length} valid Markdown links.` }); }
  else if (links.length > 0) { score += 10; checks.push({ level: 'warn', msg: `Only ${links.length} Markdown link(s) found. Consider listing key pages.` }); }
  else checks.push({ level: 'fail', msg: 'No Markdown links ([Title](https://...)) found.' });

  if (tokens <= 4000) { score += 10; checks.push({ level: 'pass', msg: `Concise size (~${tokens.toLocaleString()} tokens) ideal for LLM routing.` }); }
  else checks.push({ level: 'warn', msg: `File is large (~${tokens.toLocaleString()} tokens). Keep llms.txt concise and move full text to llms-full.txt.` });

  return {
    key: 'llms',
    name: 'llms.txt',
    score,
    status: score >= 80 ? 'pass' : score >= 50 ? 'warn' : 'fail',
    summary: `${links.length} links · ${h2s.length} sections · ~${tokens.toLocaleString()} tokens`,
    checks,
    stats: { Size: formatBytes(new Blob([text]).size), Links: String(links.length), Tokens: `~${tokens.toLocaleString()}` }
  };
}

function analyzeLlmsFull(raw) {
  const text = (raw || '').trim();
  const checks = [];
  let score = 0;

  if (!text) {
    return {
      key: 'llmsFull',
      name: 'llms-full.txt',
      score: 0,
      status: 'fail',
      summary: 'Missing or empty file.',
      checks: [{ level: 'fail', msg: 'No content found. Consider providing a clean plain-text corpus for single-prompt AI ingestion.' }],
      stats: { Size: '0 B', Words: '0', Tokens: '0' }
    };
  }

  const words = text.split(/\s+/).filter(Boolean).length;
  const tokens = estimateTokens(text);
  const hasH1 = /^#\s+.+/m.test(text);
  const hasH2 = /^##\s+.+/m.test(text);
  const htmlLeaks = (text.match(/<\/?(?:div|span|script|style|table|figure|p|a)\b[^>]*>/gi) || []).length;
  const entityLeaks = (text.match(/&(?:amp|nbsp|quot|lt|gt|#39);/g) || []).length;

  if (hasH1) { score += 20; checks.push({ level: 'pass', msg: 'Top-level H1 heading detected.' }); }
  else checks.push({ level: 'warn', msg: 'Add a top-level # Title heading.' });

  if (hasH2) { score += 20; checks.push({ level: 'pass', msg: 'Structured H2 article/document headings detected.' }); }
  else checks.push({ level: 'warn', msg: 'Add ## Heading separators between documents.' });

  if (words >= 300) { score += 20; checks.push({ level: 'pass', msg: `Substantial corpus: ${words.toLocaleString()} words.` }); }
  else checks.push({ level: 'warn', msg: `Short corpus (${words} words). Include more full-text guides.` });

  if (htmlLeaks === 0) { score += 20; checks.push({ level: 'pass', msg: 'Clean plain text with zero leftover HTML tags.' }); }
  else checks.push({ level: 'warn', msg: `Found ${htmlLeaks} raw HTML tag(s). Strip tags for cleaner LLM ingestion.` });

  if (entityLeaks === 0) { score += 20; checks.push({ level: 'pass', msg: 'Zero unescaped HTML entities (&amp;, &nbsp;, etc.).' }); }
  else checks.push({ level: 'warn', msg: `Found ${entityLeaks} unescaped HTML entity token(s).` });

  if (tokens > 100000) checks.push({ level: 'warn', msg: `Very large (~${tokens.toLocaleString()} tokens); may exceed smaller context windows.` });

  return {
    key: 'llmsFull',
    name: 'llms-full.txt',
    score,
    status: score >= 80 ? 'pass' : score >= 50 ? 'warn' : 'fail',
    summary: `${words.toLocaleString()} words · ~${tokens.toLocaleString()} tokens · ${htmlLeaks} HTML leaks`,
    checks,
    stats: { Size: formatBytes(new Blob([text]).size), Words: words.toLocaleString(), Tokens: `~${tokens.toLocaleString()}` }
  };
}

function analyzeRobotsTxt(raw) {
  const text = (raw || '').trim();
  const checks = [];
  let score = 0;

  if (!text) {
    return {
      key: 'robots',
      name: 'robots.txt',
      score: 0,
      status: 'fail',
      summary: 'Missing or empty robots.txt.',
      checks: [{ level: 'fail', msg: 'No robots.txt found. Create one with User-agent: *, Allow: /, and a Sitemap: directive.' }],
      stats: { Rules: '0', Sitemaps: '0', 'AI Bots': 'Default' }
    };
  }

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const userAgents = lines.filter((l) => /^User-agent:/i.test(l));
  const sitemaps = lines.filter((l) => /^Sitemap:/i.test(l));
  const blocksAll = /User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/im.test(text);
  const mentionsLlms = /llms\.txt/i.test(text);
  const aiBots = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot'].filter((b) =>
    new RegExp(b, 'i').test(text)
  );

  if (userAgents.length > 0) { score += 25; checks.push({ level: 'pass', msg: `Found ${userAgents.length} User-agent directive(s).` }); }
  else checks.push({ level: 'fail', msg: 'Missing User-agent directive.' });

  if (!blocksAll) { score += 30; checks.push({ level: 'pass', msg: 'Site is crawlable (not blocking Disallow: / for all bots).' }); }
  else checks.push({ level: 'fail', msg: 'CRITICAL: "Disallow: /" blocks search engines from indexing your site!' });

  if (sitemaps.length > 0) { score += 30; checks.push({ level: 'pass', msg: `Found ${sitemaps.length} Sitemap directive(s).` }); }
  else checks.push({ level: 'warn', msg: 'No Sitemap: URL declared inside robots.txt.' });

  if (mentionsLlms) { score += 15; checks.push({ level: 'pass', msg: 'References llms.txt for AI crawler discovery.' }); }
  else { score += 10; checks.push({ level: 'warn', msg: 'Optional tip: add a comment pointing to https://yourdomain.com/llms.txt.' }); }

  if (aiBots.length > 0) checks.push({ level: 'pass', msg: `Explicit AI bot rule(s) found for: ${aiBots.join(', ')}.` });

  return {
    key: 'robots',
    name: 'robots.txt',
    score: Math.min(100, score),
    status: score >= 80 ? 'pass' : score >= 50 ? 'warn' : 'fail',
    summary: `${userAgents.length} user-agent(s) · ${sitemaps.length} sitemap(s) · ${blocksAll ? 'BLOCKED!' : 'Crawlable'}`,
    checks,
    stats: { Rules: String(lines.filter((l) => !l.startsWith('#')).length), Sitemaps: String(sitemaps.length), 'AI Rules': aiBots.length ? String(aiBots.length) : 'Default Allow' }
  };
}

function analyzeSitemapXml(raw) {
  const text = (raw || '').trim();
  const checks = [];
  let score = 0;

  if (!text) {
    return {
      key: 'sitemap',
      name: 'sitemap.xml',
      score: 0,
      status: 'fail',
      summary: 'Missing or empty sitemap.xml.',
      checks: [{ level: 'fail', msg: 'No sitemap found.' }],
      stats: { URLs: '0', Lastmod: '0', Duplicates: '0' }
    };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(text, 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    return {
      key: 'sitemap',
      name: 'sitemap.xml',
      score: 10,
      status: 'fail',
      summary: 'Invalid XML syntax.',
      checks: [{ level: 'fail', msg: 'XML parser error detected. Check closing tags and escaped & characters.' }],
      stats: { URLs: '0', Lastmod: '0', Duplicates: '0' }
    };
  }

  score += 30;
  checks.push({ level: 'pass', msg: 'Well-formed XML document.' });

  const urlNodes = [...doc.querySelectorAll('url')];
  const indexNodes = [...doc.querySelectorAll('sitemap > loc')];
  const locs = urlNodes.map((u) => u.querySelector('loc')?.textContent?.trim() || '').filter(Boolean);
  const lastmods = urlNodes.filter((u) => u.querySelector('lastmod')?.textContent?.trim()).length;
  const dupCount = locs.length - new Set(locs).size;
  const httpCount = locs.filter((l) => l.startsWith('http://')).length;

  if (indexNodes.length > 0 && locs.length === 0) {
    score = 90;
    checks.push({ level: 'pass', msg: `Valid Sitemap Index referencing ${indexNodes.length} child sitemap(s).` });
    return {
      key: 'sitemap',
      name: 'sitemap.xml',
      score,
      status: 'pass',
      summary: `Sitemap index with ${indexNodes.length} child sitemap(s)`,
      checks,
      stats: { 'Child Maps': String(indexNodes.length), Type: 'Index', Valid: 'Yes' }
    };
  }

  if (locs.length > 0) { score += 25; checks.push({ level: 'pass', msg: `Found ${locs.length} <loc> URL entries.` }); }
  else checks.push({ level: 'fail', msg: 'No <url><loc> entries found in sitemap.' });

  if (lastmods === locs.length && locs.length > 0) { score += 15; checks.push({ level: 'pass', msg: 'Every URL includes a <lastmod> date.' }); }
  else if (lastmods > 0) { score += 10; checks.push({ level: 'warn', msg: `${lastmods}/${locs.length} URLs include <lastmod>.` }); }
  else checks.push({ level: 'warn', msg: 'Consider adding <lastmod> dates to help search engines prioritize fresh content.' });

  if (dupCount === 0) { score += 15; checks.push({ level: 'pass', msg: 'No duplicate URLs detected.' }); }
  else checks.push({ level: 'warn', msg: `Found ${dupCount} duplicate URL(s).` });

  if (httpCount === 0) { score += 15; checks.push({ level: 'pass', msg: 'All URLs use secure HTTPS.' }); }
  else checks.push({ level: 'warn', msg: `${httpCount} URL(s) use insecure http:// instead of https://.` });

  return {
    key: 'sitemap',
    name: 'sitemap.xml',
    score: Math.min(100, score),
    status: score >= 80 ? 'pass' : score >= 50 ? 'warn' : 'fail',
    summary: `${locs.length} URLs · ${lastmods} with lastmod · ${dupCount} duplicates`,
    checks,
    stats: { URLs: String(locs.length), Lastmod: `${lastmods}/${locs.length}`, Duplicates: String(dupCount) }
  };
}

function analyzeRssXml(raw) {
  const text = (raw || '').trim();
  const checks = [];
  let score = 0;

  if (!text) {
    return {
      key: 'rss',
      name: 'rss.xml',
      score: 0,
      status: 'fail',
      summary: 'Missing or empty RSS/Atom feed.',
      checks: [{ level: 'fail', msg: 'No feed content found.' }],
      stats: { Format: 'None', Items: '0', Dated: '0' }
    };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) {
    return {
      key: 'rss',
      name: 'rss.xml',
      score: 10,
      status: 'fail',
      summary: 'Invalid XML feed syntax.',
      checks: [{ level: 'fail', msg: 'XML parser error. Escape special characters (&, <, >) inside titles and descriptions.' }],
      stats: { Format: 'Broken', Items: '0', Dated: '0' }
    };
  }

  const isRss = Boolean(doc.querySelector('rss channel'));
  const isAtom = Boolean(doc.querySelector('feed'));
  if (!isRss && !isAtom) {
    return {
      key: 'rss',
      name: 'rss.xml',
      score: 20,
      status: 'fail',
      summary: 'Valid XML, but not RSS 2.0 or Atom.',
      checks: [{ level: 'fail', msg: 'Root element must be <rss><channel> or Atom <feed>.' }],
      stats: { Format: 'Unknown', Items: '0', Dated: '0' }
    };
  }

  const fmt = isRss ? 'RSS 2.0' : 'Atom';
  score += 30;
  checks.push({ level: 'pass', msg: `Valid ${fmt} XML feed detected.` });

  const items = isRss ? [...doc.querySelectorAll('channel > item')] : [...doc.querySelectorAll('feed > entry')];
  const chTitle = isRss
    ? doc.querySelector('channel > title')?.textContent?.trim()
    : doc.querySelector('feed > title')?.textContent?.trim();
  const chLink = isRss
    ? doc.querySelector('channel > link')?.textContent?.trim()
    : doc.querySelector('feed > link')?.getAttribute('href');
  const dated = items.filter((it) =>
    isRss ? it.querySelector('pubDate')?.textContent?.trim() : (it.querySelector('updated') || it.querySelector('published'))?.textContent?.trim()
  ).length;
  const withDesc = items.filter((it) =>
    isRss ? it.querySelector('description')?.textContent?.trim() : (it.querySelector('summary') || it.querySelector('content'))?.textContent?.trim()
  ).length;

  if (chTitle && chLink) { score += 20; checks.push({ level: 'pass', msg: `Feed channel metadata OK: "${chTitle}".` }); }
  else checks.push({ level: 'warn', msg: 'Missing channel <title> or <link>.' });

  if (items.length > 0) { score += 20; checks.push({ level: 'pass', msg: `Contains ${items.length} published item(s).` }); }
  else checks.push({ level: 'warn', msg: 'Feed contains 0 items.' });

  if (items.length > 0 && dated === items.length) { score += 15; checks.push({ level: 'pass', msg: 'All items include valid publish dates.' }); }
  else checks.push({ level: 'warn', msg: `${dated}/${items.length} items include dates.` });

  if (items.length > 0 && withDesc === items.length) { score += 15; checks.push({ level: 'pass', msg: 'All items include descriptions/summaries.' }); }
  else checks.push({ level: 'warn', msg: `${withDesc}/${items.length} items include descriptions.` });

  return {
    key: 'rss',
    name: 'rss.xml',
    score: Math.min(100, score),
    status: score >= 80 ? 'pass' : score >= 50 ? 'warn' : 'fail',
    summary: `${fmt} · ${items.length} items · ${dated} dated`,
    checks,
    stats: { Format: fmt, Items: String(items.length), Dated: `${dated}/${items.length}` }
  };
}

// =========================================================================
// 1. Combined SEO & AI Readiness Suite Controller
// =========================================================================
function initSeoAuditSuite() {
  const root = document.getElementById('seo-suite-tool');
  if (!root) return;

  const urlInput = document.getElementById('suite-url');
  const runBtn = document.getElementById('suite-run-btn');
  const clearBtn = document.getElementById('suite-clear-btn');
  const demoBtn = document.getElementById('suite-demo-btn');
  const statusEl = document.getElementById('suite-status');
  const outputEl = document.getElementById('suite-output');
  const pasteModeTabs = [...document.querySelectorAll('[data-suite-tab]')];
  const pasteType = document.getElementById('paste-type');
  const pasteArea = document.getElementById('paste-raw');
  const pasteBtn = document.getElementById('paste-run-btn');
  const urlPanel = document.getElementById('suite-url-panel');
  const pastePanel = document.getElementById('suite-paste-panel');

  let lastResults = [];
  let lastTarget = '';

  const renderCard = (res) => {
    const pillClass = res.status === 'pass' ? 'pill-emerald' : res.status === 'warn' ? 'pill-amber' : 'pill-cyan';
    const label = res.status === 'pass' ? 'PASS' : res.status === 'warn' ? 'NEEDS POLISH' : 'MISSING / ISSUE';
    const badgeStyle = res.status === 'fail' ? 'background:rgba(244,63,94,0.14);color:#fb7185;border-color:rgba(244,63,94,0.3)' : '';
    return `
      <div class="audit-card">
        <div class="audit-card-head">
          <div>
            <strong>${res.name}</strong>
            <div style="font-size:0.84rem;color:var(--text-muted)">${res.summary}</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px">
            <span class="audit-score-pill ${res.status}">${res.score}/100</span>
            <span class="pill ${pillClass}" style="${badgeStyle}">${label}</span>
          </div>
        </div>
        <div class="audit-stats">
          ${Object.entries(res.stats).map(([k, v]) => `<span><strong>${k}:</strong> ${v}</span>`).join('')}
        </div>
        <ul class="audit-checks">
          ${res.checks.map((c) => `<li class="chk-${c.level}">${c.level === 'pass' ? '✓' : c.level === 'warn' ? '!' : '×'} ${escapeHtml(c.msg)}</li>`).join('')}
        </ul>
      </div>`;
  };

  const renderSuite = (results, targetLabel) => {
    lastResults = results;
    lastTarget = targetLabel;
    const avg = Math.round(results.reduce((s, r) => s + r.score, 0) / Math.max(1, results.length));
    const overallClass = avg >= 80 ? 'pass' : avg >= 50 ? 'warn' : 'fail';
    outputEl.innerHTML = `
      <div class="overall-score glass">
        <div class="score-ring ${overallClass}">${avg}</div>
        <div style="flex:1;min-width:200px">
          <h3 style="margin:0;font-family:var(--font-heading)">Overall AI &amp; SEO Readiness Score</h3>
          <p style="margin:4px 0 0;font-size:0.9rem;color:var(--text-muted)">Target: <strong>${escapeHtml(targetLabel)}</strong> · Checked ${results.length} endpoint(s)</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="btn btn-secondary btn-sm" id="export-md-btn">Download Report (.md)</button>
          <button type="button" class="btn btn-ghost btn-sm" id="export-json-btn">Export JSON</button>
        </div>
      </div>
      <div class="audit-grid">${results.map(renderCard).join('')}</div>`;

    document.getElementById('export-md-btn')?.addEventListener('click', () => {
      const md = `# SEO & AI Readiness Audit Report\nTarget: ${targetLabel}\nOverall Score: ${avg}/100\n\n` +
        results.map((r) => `## ${r.name} (${r.score}/100)\n${r.summary}\n${r.checks.map((c) => `- [${c.level.toUpperCase()}] ${c.msg}`).join('\n')}`).join('\n\n');
      downloadFile('seo-ai-readiness-report.md', md, 'text/markdown;charset=utf-8');
    });
    document.getElementById('export-json-btn')?.addEventListener('click', () => {
      downloadFile('seo-ai-readiness-report.json', JSON.stringify({ target: targetLabel, overallScore: avg, results }, null, 2), 'application/json');
    });
  };

  const runLiveAudit = async (isSelfDemo = false) => {
    const origin = isSelfDemo ? '' : normalizeOrigin(urlInput.value);
    if (!isSelfDemo && !origin) {
      statusEl.innerHTML = `<div class="callout callout-warn">Please enter a valid domain or URL (e.g., https://checknetsolution.com).</div>`;
      return;
    }

    const prefix = isSelfDemo ? BASE : `${origin}/`;
    const label = isSelfDemo ? `${location.origin}${BASE} (CheckNetSolution)` : origin;
    statusEl.innerHTML = `<p style="color:var(--text-muted);margin-top:12px">Checking robots.txt, sitemap.xml, llms.txt, llms-full.txt, and rss.xml on <strong>${escapeHtml(label)}</strong>…</p>`;
    outputEl.innerHTML = '';

    const checks = [
      { path: 'robots.txt', fn: analyzeRobotsTxt },
      { path: 'sitemap.xml', fn: analyzeSitemapXml },
      { path: 'llms.txt', fn: analyzeLlmsTxt },
      { path: 'llms-full.txt', fn: analyzeLlmsFull },
      { path: 'rss.xml', fn: analyzeRssXml }
    ];

    const settled = await Promise.all(
      checks.map(async (c) => {
        const res = await fetchTextSmart(`${prefix}${c.path}`);
        if (!res.ok) {
          const base = c.fn('');
          base.checks = [{ level: 'fail', msg: `Could not fetch ${c.path} (${res.error}). If this site blocks CORS, paste its contents in the "Paste Raw Content" tab.` }];
          return base;
        }
        const analyzed = c.fn(res.text);
        if (res.viaProxy) analyzed.checks.push({ level: 'pass', msg: 'Fetched via CORS fallback relay.' });
        return analyzed;
      })
    );

    statusEl.innerHTML = '';
    renderSuite(settled, label);
  };

  pasteModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const mode = tab.dataset.suiteTab;
      pasteModeTabs.forEach((t) => t.classList.toggle('active', t === tab));
      urlPanel.style.display = mode === 'url' ? 'block' : 'none';
      pastePanel.style.display = mode === 'paste' ? 'block' : 'none';
    });
  });

  runBtn?.addEventListener('click', () => runLiveAudit(false));
  urlInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') runLiveAudit(false); });
  clearBtn?.addEventListener('click', () => {
    urlInput.value = '';
    statusEl.innerHTML = '';
    outputEl.innerHTML = '';
    lastResults = [];
    lastTarget = '';
    urlInput.focus();
  });
  demoBtn?.addEventListener('click', () => {
    urlInput.value = 'https://checknetsolution.com';
    runLiveAudit(true);
  });

  pasteBtn?.addEventListener('click', () => {
    const type = pasteType.value;
    const raw = pasteArea.value;
    const map = {
      llms: analyzeLlmsTxt,
      llmsFull: analyzeLlmsFull,
      robots: analyzeRobotsTxt,
      sitemap: analyzeSitemapXml,
      rss: analyzeRssXml
    };
    const res = (map[type] || analyzeLlmsTxt)(raw);
    statusEl.innerHTML = '';
    renderSuite([res], `Pasted ${res.name}`);
  });

  // Pre-fill demo note via query string (?tab=paste&type=llms)
  const params = new URLSearchParams(location.search);
  const presetType = params.get('type');
  if (params.get('tab') === 'paste') {
    pasteModeTabs.find((t) => t.dataset.suiteTab === 'paste')?.click();
    if (presetType && pasteType) pasteType.value = presetType;
  }
}

// =========================================================================
// 2. llms.txt & llms-full.txt Generator
// =========================================================================
function initLlmsGenerator() {
  const root = document.getElementById('llms-gen-tool');
  if (!root) return;

  const siteName = document.getElementById('lg-name');
  const siteUrl = document.getElementById('lg-url');
  const siteDesc = document.getElementById('lg-desc');
  const sectionName = document.getElementById('lg-section');
  const includeFullRef = document.getElementById('lg-include-full');
  const rowsWrap = document.getElementById('lg-rows');
  const addRowBtn = document.getElementById('lg-add-row');
  const importUrl = document.getElementById('lg-import-url');
  const importBtn = document.getElementById('lg-import-btn');
  const clearBtn = document.getElementById('lg-clear-btn');
  const importModeTabs = [...document.querySelectorAll('[data-lg-import-mode]')];
  const fetchMetaToggle = document.getElementById('lg-fetch-meta');
  const fetchMetaBtn = document.getElementById('lg-fetch-meta-btn');
  const importStatus = document.getElementById('lg-import-status');
  const fullNotes = document.getElementById('lg-full-notes');
  const outLlms = document.getElementById('lg-out-llms');
  const outFull = document.getElementById('lg-out-full');
  const outRobots = document.getElementById('lg-out-robots');
  const statsEl = document.getElementById('lg-stats');
  const outTabs = [...document.querySelectorAll('[data-lg-tab]')];

  let fetchRunId = 0;
  let importMode = 'website';

  const setImportMode = (mode) => {
    importMode = mode === 'sitemap' ? 'sitemap' : 'website';
    importModeTabs.forEach((t) => t.classList.toggle('active', t.dataset.lgImportMode === importMode));
    if (importUrl) {
      importUrl.placeholder =
        importMode === 'sitemap'
          ? 'https://yourdomain.com/sitemap.xml'
          : 'https://yourdomain.com (or domain.com)';
    }
    if (importBtn && !importBtn.disabled) {
      importBtn.textContent = importMode === 'sitemap' ? 'Import Sitemap' : 'Import Website';
    }
  };

  importModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => setImportMode(tab.dataset.lgImportMode));
  });

  const defaultImportBtnLabel = () => (importMode === 'sitemap' ? 'Import Sitemap' : 'Import Website');

  const urlToTitle = (rawUrl) => {
    try {
      const p = new URL(rawUrl);
      const seg = p.pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop() || 'Home';
      return seg.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
    } catch {
      return rawUrl;
    }
  };

  const extractSitemapEntries = async (rawXml, maxUrls = 25, depth = 0) => {
    const doc = new DOMParser().parseFromString(rawXml, 'application/xml');
    if (doc.querySelector('parsererror')) return [];
    const locs = [...doc.querySelectorAll('url > loc')].map((n) => n.textContent.trim()).filter(Boolean);
    if (locs.length) return [...new Set(locs)].slice(0, maxUrls);

    if (depth >= 1) return [];
    const childMaps = [...doc.querySelectorAll('sitemap > loc')].map((n) => n.textContent.trim()).filter(Boolean).slice(0, 3);
    if (!childMaps.length) return [];

    const collected = [];
    for (const childUrl of childMaps) {
      if (collected.length >= maxUrls) break;
      const childRes = await fetchTextSmart(childUrl, 7500);
      if (!childRes.ok) continue;
      const nested = await extractSitemapEntries(childRes.text, maxUrls - collected.length, depth + 1);
      for (const u of nested) {
        if (!collected.includes(u)) collected.push(u);
        if (collected.length >= maxUrls) break;
      }
    }
    return collected;
  };

  const extractLinksFromHomepage = (html, origin, maxUrls = 25) => {
    if (!html || !/<(?:html|body|a)\b/i.test(html)) return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const seen = new Set();
    const results = [];

    const normKey = (u) => {
      try {
        const parsed = new URL(u);
        return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '') || '/'}`;
      } catch {
        return u;
      }
    };

    const addItem = (href, linkLabel = '') => {
      if (results.length >= maxUrls) return;
      try {
        const parsed = new URL(href, `${origin}/`);
        if (parsed.origin !== origin || !/^https?:$/i.test(parsed.protocol)) return;
        const path = parsed.pathname || '/';
        if (/\.(?:png|jpe?g|gif|svg|webp|ico|css|js|mjs|json|xml|txt|pdf|zip|gz|mp3|mp4|woff2?|ttf|eot)$/i.test(path)) return;
        if (/^\/(?:wp-admin|wp-login|wp-json|cdn-cgi|feed|cart|checkout)\b/i.test(path)) return;
        const cleanUrl = `${parsed.origin}${path}`;
        const key = normKey(cleanUrl);
        if (seen.has(key)) return;
        seen.add(key);
        const label = cleanMetaText(linkLabel);
        const title = path === '/' ? 'Home' : truncateOneLine(label || urlToTitle(cleanUrl), 60);
        results.push({ title, url: cleanUrl, desc: '' });
      } catch {}
    };

    addItem(`${origin}/`, 'Home');
    doc.querySelectorAll('a[href]').forEach((a) => {
      const rawHref = a.getAttribute('href') || '';
      if (!rawHref || /^(?:#|mailto:|tel:|javascript:)/i.test(rawHref)) return;
      addItem(rawHref, a.textContent || '');
    });
    return results;
  };

  let rows = [
    { title: 'Home', url: 'https://example.com/', desc: 'Main landing page and overview.' },
    { title: 'Documentation', url: 'https://example.com/docs/', desc: 'Getting started guides and API references.' },
    { title: 'Blog', url: 'https://example.com/blog/', desc: 'Tutorials, updates, and practical articles.' }
  ];

  const syncRowInput = (rowObj, field, value) => {
    const idx = rows.indexOf(rowObj);
    if (idx === -1) return;
    rowObj[field] = value;
    const inp = rowsWrap.querySelector(`input[data-r="${idx}"][data-f="${field}"]`);
    if (inp && document.activeElement !== inp) inp.value = value;
  };

  const fetchMetadataForRows = async ({ overwriteTitles = false, fillSiteDetails = false } = {}) => {
    const targets = rows.filter((r) => /^https?:\/\//i.test(r.url.trim()));
    if (!targets.length) {
      if (importStatus) importStatus.textContent = 'Add valid http(s) page URLs first.';
      return showToast('Add valid http(s) page URLs first.');
    }

    const myRunId = ++fetchRunId;
    const total = targets.length;
    let done = 0;
    let foundDesc = 0;
    let emptyDesc = 0;
    let failed = 0;
    let siteNameHint = '';
    let rootMetaApplied = false;

    if (fetchMetaBtn) {
      fetchMetaBtn.disabled = true;
      fetchMetaBtn.textContent = `Fetching (0/${total})…`;
    }
    if (importStatus) {
      importStatus.textContent = `Fetching meta descriptions… 0/${total}`;
    }

    const updateProgress = () => {
      if (myRunId !== fetchRunId) return;
      if (fetchMetaBtn) fetchMetaBtn.textContent = `Fetching (${done}/${total})…`;
      if (importStatus) {
        importStatus.textContent = `Fetching meta descriptions… ${done}/${total} (${foundDesc} found)`;
      }
    };

    const isRootUrl = (rawUrl) => {
      try {
        const p = new URL(rawUrl);
        return p.pathname === '/' || p.pathname === '';
      } catch {
        return false;
      }
    };

    let cursor = 0;
    const concurrency = Math.min(4, total);
    const worker = async () => {
      while (cursor < total && myRunId === fetchRunId) {
        const rowObj = targets[cursor++];
        const targetUrl = rowObj.url.trim();
        const res = await fetchTextSmart(targetUrl, 7000);
        if (myRunId !== fetchRunId) return;

        if (!res.ok) {
          failed += 1;
        } else {
          const meta = extractPageMeta(res.text, siteNameHint);
          if (meta.siteName && !siteNameHint) siteNameHint = meta.siteName;

          if (fillSiteDetails && !rootMetaApplied && isRootUrl(targetUrl)) {
            rootMetaApplied = true;
            if (meta.siteName) siteName.value = meta.siteName;
            else if (meta.title) siteName.value = meta.title.split(/\s+[|—–]\s+/)[0].trim();
            if (meta.desc) siteDesc.value = meta.desc;
          }

          if (meta.desc) {
            syncRowInput(rowObj, 'desc', meta.desc);
            foundDesc += 1;
          } else {
            emptyDesc += 1;
          }

          if (meta.title && (overwriteTitles || !rowObj.title.trim())) {
            const isRoot = isRootUrl(targetUrl);
            if (!isRoot) {
              syncRowInput(rowObj, 'title', truncateOneLine(meta.title, 70));
            }
          }
        }

        done += 1;
        updateProgress();
        generate();
      }
    };

    // Prioritize homepage first so siteNameHint is available early
    targets.sort((a, b) => Number(isRootUrl(b.url)) - Number(isRootUrl(a.url)));
    await Promise.all(Array.from({ length: concurrency }, worker));

    if (myRunId !== fetchRunId) return;

    if (fetchMetaBtn) {
      fetchMetaBtn.disabled = false;
      fetchMetaBtn.textContent = 'Fetch Meta Descriptions';
    }

    const notes = [];
    if (emptyDesc > 0) notes.push(`${emptyDesc} had no meta description`);
    if (failed > 0) notes.push(`${failed} blocked/failed`);
    const summary = `Fetched ${foundDesc}/${total} descriptions${notes.length ? ` (${notes.join(', ')})` : ''}.`;
    if (importStatus) importStatus.textContent = summary;
    showToast(summary);
  };

  const renderRows = () => {
    rowsWrap.innerHTML = rows
      .map(
        (r, i) => `
      <div class="dyn-row">
        <input class="input" data-r="${i}" data-f="title" value="${escapeHtml(r.title)}" placeholder="Page Title" />
        <input class="input" data-r="${i}" data-f="url" value="${escapeHtml(r.url)}" placeholder="https://example.com/page/" />
        <input class="input" data-r="${i}" data-f="desc" value="${escapeHtml(r.desc)}" placeholder="Short 1-line description" />
        <button type="button" class="btn btn-ghost btn-sm" data-del-row="${i}" title="Remove row">×</button>
      </div>`
      )
      .join('');
    rowsWrap.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        rows[Number(inp.dataset.r)][inp.dataset.f] = inp.value;
        generate();
      });
    });
    rowsWrap.querySelectorAll('[data-del-row]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rows.splice(Number(btn.dataset.delRow), 1);
        renderRows();
        generate();
      });
    });
  };

  const generate = () => {
    const name = siteName.value.trim() || 'My Website';
    const base = (siteUrl.value.trim() || 'https://example.com').replace(/\/+$/, '');
    const desc = siteDesc.value.trim() || 'Concise summary of what this website provides.';
    const sec = sectionName.value.trim() || 'Key Pages';
    const validRows = rows.filter((r) => r.title.trim() && r.url.trim());

    let llms = `# ${name}\n\n> ${desc}\n\n## ${sec}\n`;
    for (const r of validRows) {
      llms += `- [${r.title.trim()}](${r.url.trim()})${r.desc.trim() ? `: ${r.desc.trim()}` : ''}\n`;
    }
    if (includeFullRef.checked) {
      llms += `\n## Optional Full Context\n- [Full Knowledge Corpus (llms-full.txt)](${base}/llms-full.txt): Complete plain-text context for single-prompt AI ingestion.\n`;
    }

    const extra = fullNotes.value.trim();
    let full = `# ${name} - Full Knowledge Corpus\n\n> ${desc}\n\nSource: ${base}/\n`;
    for (const r of validRows) {
      full += `\n---\n\n## ${r.title.trim()}\nURL: ${r.url.trim()}\n\n${r.desc.trim() || 'Overview page.'}\n`;
    }
    if (extra) {
      full += `\n---\n\n## Additional Context & Notes\n\n${extra}\n`;
    }

    const robots = `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n\n# LLM Discovery\n# ${base}/llms.txt\n# ${base}/llms-full.txt\n`;

    outLlms.textContent = llms;
    outFull.textContent = full;
    outRobots.textContent = robots;

    const lCheck = analyzeLlmsTxt(llms);
    statsEl.innerHTML = `
      <span class="pill pill-emerald">llms.txt score: ${lCheck.score}/100</span>
      <span class="pill pill-cyan">~${estimateTokens(llms)} tokens (llms.txt)</span>
      <span class="pill pill-indigo">~${estimateTokens(full)} tokens (llms-full.txt)</span>`;
  };

  outTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const k = tab.dataset.lgTab;
      outTabs.forEach((t) => t.classList.toggle('active', t === tab));
      outLlms.style.display = k === 'llms' ? 'block' : 'none';
      outFull.style.display = k === 'full' ? 'block' : 'none';
      outRobots.style.display = k === 'robots' ? 'block' : 'none';
    });
  });

  [siteName, siteUrl, siteDesc, sectionName, includeFullRef, fullNotes].forEach((el) =>
    el?.addEventListener('input', generate)
  );
  addRowBtn?.addEventListener('click', () => {
    rows.push({ title: '', url: '', desc: '' });
    renderRows();
    generate();
  });

  const runImport = async () => {
    const rawTarget = (importUrl?.value || '').trim();
    if (!rawTarget) {
      return showToast(importMode === 'sitemap' ? 'Enter a sitemap.xml URL first.' : 'Enter a website URL first.');
    }

    fetchRunId += 1;
    const myImportId = fetchRunId;
    if (fetchMetaBtn) {
      fetchMetaBtn.disabled = false;
      fetchMetaBtn.textContent = 'Fetch Meta Descriptions';
    }
    importBtn.disabled = true;
    importBtn.textContent = 'Importing…';

    const looksLikeSitemap = /\.xml(?:\?|$)/i.test(rawTarget) || /sitemap/i.test(rawTarget);
    const useSitemapFlow = importMode === 'sitemap' || looksLikeSitemap;

    let importedRows = [];
    let resolvedOrigin = '';
    let sourceLabel = 'sitemap';
    let homeMetaApplied = false;

    const finishError = (msg) => {
      if (myImportId !== fetchRunId) return;
      importBtn.disabled = false;
      importBtn.textContent = defaultImportBtnLabel();
      if (importStatus) importStatus.textContent = msg;
      showToast(msg);
    };

    try {
      if (useSitemapFlow) {
        const sitemapTarget =
          rawTarget.startsWith('/') || /^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget}`;
        if (importStatus) importStatus.textContent = 'Reading sitemap.xml…';
        const res = await fetchTextSmart(sitemapTarget);
        if (myImportId !== fetchRunId) return;
        if (res.ok) {
          const locs = await extractSitemapEntries(res.text, 25);
          if (myImportId !== fetchRunId) return;
          if (locs.length) {
            importedRows = locs.map((u) => ({ title: urlToTitle(u), url: u, desc: '' }));
            try { resolvedOrigin = new URL(locs[0]).origin; } catch {}
          } else if (importMode === 'sitemap') {
            return finishError('No <url><loc> entries found in sitemap.');
          }
        } else if (importMode === 'sitemap') {
          return finishError(`Could not load sitemap (${res.error}).`);
        }
      }

      if (!importedRows.length) {
        const origin = normalizeOrigin(rawTarget);
        if (!origin) return finishError('Enter a valid website URL (e.g., https://yourdomain.com).');
        resolvedOrigin = origin;

        if (importStatus) importStatus.textContent = `Scanning ${origin} for sitemap & pages…`;
        const candidates = [];
        const robotsRes = await fetchTextSmart(`${origin}/robots.txt`, 6000);
        if (myImportId !== fetchRunId) return;
        if (robotsRes.ok) {
          for (const m of robotsRes.text.matchAll(/^Sitemap:\s*(https?:\/\/\S+)/gim)) {
            const sUrl = m[1].trim();
            if (!candidates.includes(sUrl)) candidates.push(sUrl);
          }
        }
        for (const fallbackMap of [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]) {
          if (!candidates.includes(fallbackMap)) candidates.push(fallbackMap);
        }

        for (const sUrl of candidates.slice(0, 4)) {
          if (importStatus) importStatus.textContent = `Checking ${sUrl.replace(origin, '') || '/sitemap.xml'}…`;
          const sRes = await fetchTextSmart(sUrl, 7000);
          if (myImportId !== fetchRunId) return;
          if (!sRes.ok) continue;
          const locs = await extractSitemapEntries(sRes.text, 25);
          if (myImportId !== fetchRunId) return;
          if (locs.length) {
            importedRows = locs.map((u) => ({ title: urlToTitle(u), url: u, desc: '' }));
            sourceLabel = sUrl.replace(origin, '') || 'sitemap.xml';
            break;
          }
        }

        // Fallback: crawl homepage links directly if no sitemap was reachable
        if (!importedRows.length) {
          if (importStatus) importStatus.textContent = `No sitemap found — reading homepage links from ${origin}…`;
          const homeRes = await fetchTextSmart(`${origin}/`, 8500);
          if (myImportId !== fetchRunId) return;
          if (!homeRes.ok) return finishError(`Could not reach website (${homeRes.error}).`);
          const meta = extractPageMeta(homeRes.text);
          if (meta.siteName) siteName.value = meta.siteName;
          else if (meta.title) siteName.value = meta.title.split(/\s+[|—–]\s+/)[0].trim();
          if (meta.desc) siteDesc.value = meta.desc;
          homeMetaApplied = Boolean(meta.siteName || meta.title || meta.desc);
          importedRows = extractLinksFromHomepage(homeRes.text, origin, 25);
          if (importedRows.length && meta.desc) {
            importedRows[0].desc = meta.desc;
          }
          sourceLabel = 'homepage links';
        }
      }
    } catch {
      return finishError('Could not import data from that URL.');
    }

    if (myImportId !== fetchRunId) return;
    importBtn.disabled = false;
    importBtn.textContent = defaultImportBtnLabel();

    if (!importedRows.length) {
      return finishError('No pages could be discovered from that URL.');
    }

    rows = importedRows;
    if (resolvedOrigin) siteUrl.value = resolvedOrigin;
    renderRows();
    generate();

    if (fetchMetaToggle?.checked) {
      await fetchMetadataForRows({ overwriteTitles: true, fillSiteDetails: !homeMetaApplied });
    } else {
      const msg = `Imported ${rows.length} URL(s) from ${sourceLabel}!`;
      if (importStatus) importStatus.textContent = msg;
      showToast(msg);
    }
  };

  importBtn?.addEventListener('click', runImport);
  importUrl?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runImport();
    }
  });

  fetchMetaBtn?.addEventListener('click', () => {
    fetchMetadataForRows({ overwriteTitles: false, fillSiteDetails: false });
  });

  clearBtn?.addEventListener('click', () => {
    fetchRunId += 1;
    if (importBtn) {
      importBtn.disabled = false;
      importBtn.textContent = defaultImportBtnLabel();
    }
    if (fetchMetaBtn) {
      fetchMetaBtn.disabled = false;
      fetchMetaBtn.textContent = 'Fetch Meta Descriptions';
    }
    if (importUrl) importUrl.value = '';
    if (importStatus) importStatus.textContent = '';
    siteName.value = '';
    siteUrl.value = '';
    siteDesc.value = '';
    sectionName.value = 'Key Pages';
    fullNotes.value = '';
    rows = [{ title: '', url: '', desc: '' }];
    renderRows();
    generate();
    showToast('Cleared site data.');
  });

  document.getElementById('lg-load-cns')?.addEventListener('click', async () => {
    setImportMode('sitemap');
    siteName.value = 'CheckNetSolution';
    siteUrl.value = 'https://checknetsolution.com';
    siteDesc.value = 'Multi-domain problem-solving hub with practical guides and free interactive tools.';
    sectionName.value = 'Tools & Guides';
    importUrl.value = `${BASE}sitemap.xml`;
    runImport();
  });

  document.getElementById('lg-copy-llms')?.addEventListener('click', () => copyText(outLlms.textContent, 'Copied llms.txt!'));
  document.getElementById('lg-dl-llms')?.addEventListener('click', () => downloadFile('llms.txt', outLlms.textContent));
  document.getElementById('lg-copy-full')?.addEventListener('click', () => copyText(outFull.textContent, 'Copied llms-full.txt!'));
  document.getElementById('lg-dl-full')?.addEventListener('click', () => downloadFile('llms-full.txt', outFull.textContent));
  document.getElementById('lg-copy-robots')?.addEventListener('click', () => copyText(outRobots.textContent, 'Copied robots.txt!'));

  renderRows();
  generate();
}

// =========================================================================
// 3. Schema.org JSON-LD Markup Generator
// =========================================================================
function initSchemaGenerator() {
  const root = document.getElementById('schema-gen-tool');
  if (!root) return;

  const typeSel = document.getElementById('sg-type');
  const fieldsWrap = document.getElementById('sg-fields');
  const outPre = document.getElementById('sg-output');
  const statusEl = document.getElementById('sg-status');

  const schemas = {
    Article: {
      headline: 'How to Build Fast Static Sites on GitHub Pages',
      description: 'Step-by-step guide covering Vite builds, custom domains, and automated deployment.',
      url: 'https://checknetsolution.com/posts/example/',
      image: 'https://checknetsolution.com/images/consumer-court-infographic.jpg',
      authorName: 'Balachandar Nadar',
      publisherName: 'CheckNetSolution',
      datePublished: '2026-12-21',
      dateModified: '2026-12-21'
    },
    FAQPage: {
      items: [
        { q: 'What is llms.txt?', a: 'llms.txt is a curated Markdown index at the root of a website that helps AI assistants quickly understand and cite key content.' },
        { q: 'Is llms.txt free to add?', a: 'Yes, it is a plain text file hosted alongside robots.txt and sitemap.xml on any static or dynamic website.' }
      ]
    },
    WebApplication: {
      name: 'SEO & AI Readiness Checker',
      url: 'https://checknetsolution.com/tools/seo-audit-suite/',
      description: 'Free browser tool to validate llms.txt, llms-full.txt, robots.txt, sitemap.xml, and rss.xml.',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      price: '0',
      priceCurrency: 'INR'
    },
    HowTo: {
      name: 'How to Add llms.txt to GitHub Pages',
      description: 'Add an LLM-friendly discovery file to your static site in 3 simple steps.',
      steps: [
        'Generate llms.txt listing your site title, summary, and key Markdown links.',
        'Save the file inside your public/ folder so Vite copies it to the site root.',
        'Push to GitHub and verify https://yourdomain.com/llms.txt loads cleanly.'
      ]
    },
    Organization: {
      name: 'CheckNetSolution',
      url: 'https://checknetsolution.com',
      logo: 'https://checknetsolution.com/favicon.svg',
      email: 'balachandar.app@gmail.com',
      sameAs: 'https://www.linkedin.com/in/balachandar-nadar'
    },
    BreadcrumbList: {
      items: [
        { name: 'Home', item: 'https://checknetsolution.com/' },
        { name: 'Tools', item: 'https://checknetsolution.com/tools/' },
        { name: 'Schema Generator', item: 'https://checknetsolution.com/tools/schema-generator/' }
      ]
    }
  };

  let activeType = typeSel?.value || 'Article';

  const buildJson = () => {
    const d = schemas[activeType];
    if (activeType === 'Article') {
      return {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: d.headline,
        description: d.description,
        image: d.image ? [d.image] : undefined,
        datePublished: d.datePublished,
        dateModified: d.dateModified || d.datePublished,
        author: { '@type': 'Person', name: d.authorName },
        publisher: { '@type': 'Organization', name: d.publisherName },
        mainEntityOfPage: d.url
      };
    }
    if (activeType === 'FAQPage') {
      return {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: d.items.filter((x) => x.q && x.a).map((x) => ({
          '@type': 'Question',
          name: x.q,
          acceptedAnswer: { '@type': 'Answer', text: x.a }
        }))
      };
    }
    if (activeType === 'WebApplication') {
      return {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: d.name,
        url: d.url,
        description: d.description,
        applicationCategory: d.applicationCategory,
        operatingSystem: d.operatingSystem,
        offers: { '@type': 'Offer', price: d.price, priceCurrency: d.priceCurrency }
      };
    }
    if (activeType === 'HowTo') {
      return {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: d.name,
        description: d.description,
        step: d.steps.filter(Boolean).map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s }))
      };
    }
    if (activeType === 'Organization') {
      return {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: d.name,
        url: d.url,
        logo: d.logo,
        email: d.email,
        sameAs: d.sameAs.split(',').map((s) => s.trim()).filter(Boolean)
      };
    }
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: d.items.filter((x) => x.name && x.item).map((x, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: x.name,
        item: x.item
      }))
    };
  };

  const renderOutput = () => {
    const obj = buildJson();
    const jsonStr = JSON.stringify(obj, null, 2);
    outPre.textContent = `<script type="application/ld+json">\n${jsonStr}\n<\/script>`;
    try {
      JSON.parse(jsonStr);
      statusEl.innerHTML = `<span class="pill pill-emerald">✓ Valid JSON-LD (${activeType})</span>`;
    } catch {
      statusEl.innerHTML = `<span class="pill pill-amber">Invalid JSON syntax</span>`;
    }
  };

  const renderFields = () => {
    const d = schemas[activeType];
    if (activeType === 'FAQPage') {
      fieldsWrap.innerHTML =
        d.items.map((it, i) => `
          <div class="dyn-box">
            <div class="form-field"><label>Question ${i + 1}</label><input class="input" data-faq="${i}" data-k="q" value="${escapeHtml(it.q)}" /></div>
            <div class="form-field" style="margin-bottom:8px"><label>Answer ${i + 1}</label><textarea class="textarea" rows="2" data-faq="${i}" data-k="a">${escapeHtml(it.a)}</textarea></div>
            <button type="button" class="btn btn-ghost btn-sm" data-del-faq="${i}">Remove Q&amp;A</button>
          </div>`).join('') +
        `<button type="button" class="btn btn-secondary btn-sm" id="sg-add-faq">+ Add Question</button>`;
      fieldsWrap.querySelectorAll('[data-faq]').forEach((el) =>
        el.addEventListener('input', () => { d.items[Number(el.dataset.faq)][el.dataset.k] = el.value; renderOutput(); })
      );
      fieldsWrap.querySelectorAll('[data-del-faq]').forEach((b) =>
        b.addEventListener('click', () => { d.items.splice(Number(b.dataset.delFaq), 1); renderFields(); renderOutput(); })
      );
      document.getElementById('sg-add-faq')?.addEventListener('click', () => {
        d.items.push({ q: '', a: '' }); renderFields(); renderOutput();
      });
    } else if (activeType === 'HowTo') {
      fieldsWrap.innerHTML = `
        <div class="form-field"><label>HowTo Title</label><input class="input" data-key="name" value="${escapeHtml(d.name)}" /></div>
        <div class="form-field"><label>Description</label><textarea class="textarea" rows="2" data-key="description">${escapeHtml(d.description)}</textarea></div>` +
        d.steps.map((s, i) => `<div class="dyn-row" style="grid-template-columns:1fr auto"><input class="input" data-step="${i}" value="${escapeHtml(s)}" placeholder="Step ${i + 1}" /><button type="button" class="btn btn-ghost btn-sm" data-del-step="${i}">×</button></div>`).join('') +
        `<button type="button" class="btn btn-secondary btn-sm" id="sg-add-step" style="margin-top:8px">+ Add Step</button>`;
      fieldsWrap.querySelectorAll('[data-key]').forEach((el) =>
        el.addEventListener('input', () => { d[el.dataset.key] = el.value; renderOutput(); })
      );
      fieldsWrap.querySelectorAll('[data-step]').forEach((el) =>
        el.addEventListener('input', () => { d.steps[Number(el.dataset.step)] = el.value; renderOutput(); })
      );
      fieldsWrap.querySelectorAll('[data-del-step]').forEach((b) =>
        b.addEventListener('click', () => { d.steps.splice(Number(b.dataset.delStep), 1); renderFields(); renderOutput(); })
      );
      document.getElementById('sg-add-step')?.addEventListener('click', () => { d.steps.push(''); renderFields(); renderOutput(); });
    } else if (activeType === 'BreadcrumbList') {
      fieldsWrap.innerHTML =
        d.items.map((it, i) => `<div class="dyn-row" style="grid-template-columns:1fr 1.6fr auto"><input class="input" data-bc="${i}" data-k="name" value="${escapeHtml(it.name)}" placeholder="Label" /><input class="input" data-bc="${i}" data-k="item" value="${escapeHtml(it.item)}" placeholder="https://..." /><button type="button" class="btn btn-ghost btn-sm" data-del-bc="${i}">×</button></div>`).join('') +
        `<button type="button" class="btn btn-secondary btn-sm" id="sg-add-bc" style="margin-top:8px">+ Add Breadcrumb</button>`;
      fieldsWrap.querySelectorAll('[data-bc]').forEach((el) =>
        el.addEventListener('input', () => { d.items[Number(el.dataset.bc)][el.dataset.k] = el.value; renderOutput(); })
      );
      fieldsWrap.querySelectorAll('[data-del-bc]').forEach((b) =>
        b.addEventListener('click', () => { d.items.splice(Number(b.dataset.delBc), 1); renderFields(); renderOutput(); })
      );
      document.getElementById('sg-add-bc')?.addEventListener('click', () => { d.items.push({ name: '', item: '' }); renderFields(); renderOutput(); });
    } else {
      const labelMap = {
        headline: 'Headline', description: 'Description', url: 'Page URL', image: 'Image URL',
        authorName: 'Author Name', publisherName: 'Publisher Name', datePublished: 'Date Published',
        dateModified: 'Date Modified', name: 'Name', applicationCategory: 'Category',
        operatingSystem: 'Operating System', price: 'Price (0 = Free)', priceCurrency: 'Currency',
        logo: 'Logo URL', email: 'Email', sameAs: 'Social Profile URLs (comma-separated)'
      };
      fieldsWrap.innerHTML = Object.entries(d).map(([k, v]) =>
        `<div class="form-field"><label>${labelMap[k] || k}</label>${
          k === 'description'
            ? `<textarea class="textarea" rows="2" data-key="${k}">${escapeHtml(v)}</textarea>`
            : `<input class="input" data-key="${k}" value="${escapeHtml(v)}" />`
        }</div>`
      ).join('');
      fieldsWrap.querySelectorAll('[data-key]').forEach((el) =>
        el.addEventListener('input', () => { d[el.dataset.key] = el.value; renderOutput(); })
      );
    }
    renderOutput();
  };

  typeSel?.addEventListener('change', () => { activeType = typeSel.value; renderFields(); });
  document.getElementById('sg-copy-btn')?.addEventListener('click', () => copyText(outPre.textContent, 'Schema <script> tag copied!'));
  document.getElementById('sg-dl-btn')?.addEventListener('click', () => downloadFile(`${activeType.toLowerCase()}-schema.jsonld`, JSON.stringify(buildJson(), null, 2), 'application/ld+json'));

  renderFields();
}

// =========================================================================
// 4. RSS 2.0 & Atom 1.0 Feed Generator
// =========================================================================
function initRssGenerator() {
  const root = document.getElementById('rss-gen-tool');
  if (!root) return;

  const chTitle = document.getElementById('rg-title');
  const chUrl = document.getElementById('rg-url');
  const chFeedUrl = document.getElementById('rg-feed-url');
  const chLang = document.getElementById('rg-lang');
  const chDesc = document.getElementById('rg-desc');
  const itemsWrap = document.getElementById('rg-items');
  const addItemBtn = document.getElementById('rg-add-item');
  const importUrl = document.getElementById('rg-import-url');
  const importBtn = document.getElementById('rg-import-btn');
  const clearBtn = document.getElementById('rg-clear-btn');
  const loadCnsBtn = document.getElementById('rg-load-cns');
  const importModeTabs = [...document.querySelectorAll('[data-rg-import-mode]')];
  const fetchMetaToggle = document.getElementById('rg-fetch-meta');
  const fetchMetaBtn = document.getElementById('rg-fetch-meta-btn');
  const importStatus = document.getElementById('rg-import-status');
  const outRss = document.getElementById('rg-out-rss');
  const outAtom = document.getElementById('rg-out-atom');
  const outHead = document.getElementById('rg-out-head');
  const statsEl = document.getElementById('rg-stats');
  const outTabs = [...document.querySelectorAll('[data-rg-tab]')];

  let fetchRunId = 0;
  let importMode = 'website';
  const today = new Date().toISOString().slice(0, 10);

  let items = [
    {
      title: 'Getting Started Guide',
      url: 'https://example.com/posts/getting-started/',
      date: today,
      desc: 'Quick walkthrough covering setup, key features, and best practices.'
    },
    {
      title: 'Release Notes & Updates',
      url: 'https://example.com/posts/updates/',
      date: today,
      desc: 'Latest improvements, fixes, and announcements.'
    }
  ];

  const defaultImportBtnLabel = () => (importMode === 'sitemap' ? 'Import Sitemap' : 'Import Website');

  const setImportMode = (mode) => {
    importMode = mode === 'sitemap' ? 'sitemap' : 'website';
    importModeTabs.forEach((t) => t.classList.toggle('active', t.dataset.rgImportMode === importMode));
    if (importUrl) {
      importUrl.placeholder =
        importMode === 'sitemap'
          ? 'https://yourdomain.com/sitemap.xml'
          : 'https://yourdomain.com (or domain.com)';
    }
    if (importBtn && !importBtn.disabled) {
      importBtn.textContent = defaultImportBtnLabel();
    }
  };

  importModeTabs.forEach((tab) => tab.addEventListener('click', () => setImportMode(tab.dataset.rgImportMode)));

  const syncItemInput = (itemObj, field, value) => {
    const idx = items.indexOf(itemObj);
    if (idx === -1) return;
    itemObj[field] = value;
    const inp = itemsWrap.querySelector(`input[data-ri="${idx}"][data-rf="${field}"]`);
    if (inp && document.activeElement !== inp) inp.value = value;
  };

  const renderItems = () => {
    itemsWrap.innerHTML = items
      .map(
        (it, i) => `
      <div class="dyn-box">
        <div class="rss-item-top">
          <input class="input" data-ri="${i}" data-rf="title" value="${escapeHtml(it.title)}" placeholder="Item / Post Title" />
          <input class="input" type="date" data-ri="${i}" data-rf="date" value="${escapeHtml(it.date || '')}" aria-label="Publish date" />
          <button type="button" class="btn btn-ghost btn-sm" data-del-rss="${i}" title="Remove item">×</button>
        </div>
        <div class="rss-item-bottom">
          <input class="input" data-ri="${i}" data-rf="url" value="${escapeHtml(it.url)}" placeholder="https://example.com/posts/article/" />
          <input class="input" data-ri="${i}" data-rf="desc" value="${escapeHtml(it.desc)}" placeholder="Short summary or excerpt" />
        </div>
      </div>`
      )
      .join('');
    itemsWrap.querySelectorAll('input').forEach((inp) => {
      inp.addEventListener('input', () => {
        items[Number(inp.dataset.ri)][inp.dataset.rf] = inp.value;
        generate();
      });
    });
    itemsWrap.querySelectorAll('[data-del-rss]').forEach((btn) => {
      btn.addEventListener('click', () => {
        items.splice(Number(btn.dataset.delRss), 1);
        renderItems();
        generate();
      });
    });
  };

  const generate = () => {
    const title = chTitle.value.trim() || 'My Website';
    const siteBase = (chUrl.value.trim() || 'https://example.com').replace(/\/+$/, '');
    const feedUrl = chFeedUrl.value.trim() || `${siteBase}/rss.xml`;
    const atomUrl = `${siteBase}/atom.xml`;
    const lang = chLang.value.trim() || 'en-us';
    const desc = chDesc.value.trim() || 'Latest articles, guides, and updates.';
    const valid = items.filter((it) => it.title.trim() && it.url.trim());

    const sortedDates = valid.map((it) => it.date).filter(Boolean).sort().reverse();
    const latestDate = sortedDates[0] || today;

    let rss = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    rss += `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n`;
    rss += `    <title>${escapeXml(title)}</title>\n`;
    rss += `    <link>${escapeXml(siteBase)}/</link>\n`;
    rss += `    <description>${escapeXml(desc)}</description>\n`;
    rss += `    <language>${escapeXml(lang)}</language>\n`;
    rss += `    <lastBuildDate>${escapeXml(toRfc822(latestDate))}</lastBuildDate>\n`;
    rss += `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />\n`;
    for (const it of valid) {
      const link = it.url.trim();
      rss += `    <item>\n`;
      rss += `      <title>${escapeXml(it.title.trim())}</title>\n`;
      rss += `      <link>${escapeXml(link)}</link>\n`;
      rss += `      <guid isPermaLink="true">${escapeXml(link)}</guid>\n`;
      if (it.date) rss += `      <pubDate>${escapeXml(toRfc822(it.date))}</pubDate>\n`;
      if (it.desc.trim()) rss += `      <description>${escapeXml(it.desc.trim())}</description>\n`;
      rss += `    </item>\n`;
    }
    rss += `  </channel>\n</rss>\n`;

    let atom = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    atom += `<feed xmlns="http://www.w3.org/2005/Atom">\n`;
    atom += `  <id>${escapeXml(siteBase)}/</id>\n`;
    atom += `  <title>${escapeXml(title)}</title>\n`;
    atom += `  <subtitle>${escapeXml(desc)}</subtitle>\n`;
    atom += `  <updated>${escapeXml(toIso8601(latestDate))}</updated>\n`;
    atom += `  <link href="${escapeXml(siteBase)}/" rel="alternate" />\n`;
    atom += `  <link href="${escapeXml(atomUrl)}" rel="self" type="application/atom+xml" />\n`;
    for (const it of valid) {
      const link = it.url.trim();
      const iso = toIso8601(it.date || latestDate);
      atom += `  <entry>\n`;
      atom += `    <id>${escapeXml(link)}</id>\n`;
      atom += `    <title>${escapeXml(it.title.trim())}</title>\n`;
      atom += `    <link href="${escapeXml(link)}" />\n`;
      if (it.date) {
        atom += `    <published>${escapeXml(iso)}</published>\n`;
        atom += `    <updated>${escapeXml(iso)}</updated>\n`;
      } else {
        atom += `    <updated>${escapeXml(iso)}</updated>\n`;
      }
      if (it.desc.trim()) atom += `    <summary>${escapeXml(it.desc.trim())}</summary>\n`;
      atom += `  </entry>\n`;
    }
    atom += `</feed>\n`;

    const head =
      `<!-- Paste inside <head> for automatic RSS & Atom discovery -->\n` +
      `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(title)} RSS Feed" href="${escapeHtml(feedUrl)}" />\n` +
      `<link rel="alternate" type="application/atom+xml" title="${escapeHtml(title)} Atom Feed" href="${escapeHtml(atomUrl)}" />\n`;

    outRss.textContent = rss;
    outAtom.textContent = atom;
    outHead.textContent = head;

    const rCheck = analyzeRssXml(rss);
    const aCheck = analyzeRssXml(atom);
    statsEl.innerHTML = `
      <span class="pill pill-emerald">RSS 2.0 score: ${rCheck.score}/100</span>
      <span class="pill pill-cyan">Atom score: ${aCheck.score}/100</span>
      <span class="pill pill-indigo">${valid.length} item(s)</span>`;
  };

  const fetchMetaForItems = async ({ overwriteTitles = false, fillChannel = false } = {}) => {
    const targets = items.filter((it) => /^https?:\/\//i.test(it.url.trim()));
    if (!targets.length) {
      if (importStatus) importStatus.textContent = 'Add valid http(s) item URLs first.';
      return showToast('Add valid http(s) item URLs first.');
    }

    const myRunId = ++fetchRunId;
    const total = targets.length;
    let done = 0;
    let foundDesc = 0;
    let foundDates = 0;
    let failed = 0;
    let siteNameHint = chTitle.value.trim();

    if (fetchMetaBtn) {
      fetchMetaBtn.disabled = true;
      fetchMetaBtn.textContent = `Fetching (0/${total})…`;
    }
    if (importStatus) importStatus.textContent = `Fetching descriptions & dates… 0/${total}`;

    const isRootUrl = (u) => {
      try { const p = new URL(u); return p.pathname === '/' || p.pathname === ''; } catch { return false; }
    };

    if (fillChannel && chUrl.value.trim()) {
      const rootRes = await fetchTextSmart(`${chUrl.value.trim().replace(/\/+$/, '')}/`, 7000);
      if (myRunId !== fetchRunId) return;
      if (rootRes.ok) {
        const rootMeta = extractPageMeta(rootRes.text);
        if (rootMeta.siteName) { chTitle.value = rootMeta.siteName; siteNameHint = rootMeta.siteName; }
        else if (rootMeta.title) chTitle.value = rootMeta.title.split(/\s+[|—–]\s+/)[0].trim();
        if (rootMeta.desc) chDesc.value = rootMeta.desc;
        generate();
      }
    }

    let cursor = 0;
    const concurrency = Math.min(4, total);
    const worker = async () => {
      while (cursor < total && myRunId === fetchRunId) {
        const itemObj = targets[cursor++];
        const res = await fetchTextSmart(itemObj.url.trim(), 7000);
        if (myRunId !== fetchRunId) return;
        if (!res.ok) {
          failed += 1;
        } else {
          const meta = extractPageMeta(res.text, siteNameHint);
          if (meta.siteName && !siteNameHint) siteNameHint = meta.siteName;
          if (meta.desc) { syncItemInput(itemObj, 'desc', meta.desc); foundDesc += 1; }
          if (meta.pubDate && !itemObj.date) { syncItemInput(itemObj, 'date', meta.pubDate); foundDates += 1; }
          if (meta.title && (overwriteTitles || !itemObj.title.trim()) && !isRootUrl(itemObj.url)) {
            syncItemInput(itemObj, 'title', truncateOneLine(meta.title, 90));
          }
        }
        done += 1;
        if (fetchMetaBtn) fetchMetaBtn.textContent = `Fetching (${done}/${total})…`;
        if (importStatus) importStatus.textContent = `Fetching descriptions & dates… ${done}/${total} (${foundDesc} descriptions)`;
        generate();
      }
    };

    await Promise.all(Array.from({ length: concurrency }, worker));
    if (myRunId !== fetchRunId) return;

    if (fetchMetaBtn) {
      fetchMetaBtn.disabled = false;
      fetchMetaBtn.textContent = 'Fetch Meta & Dates';
    }
    const notes = [];
    if (foundDates > 0) notes.push(`${foundDates} dates added`);
    if (failed > 0) notes.push(`${failed} blocked/failed`);
    const summary = `Fetched ${foundDesc}/${total} descriptions${notes.length ? ` (${notes.join(', ')})` : ''}.`;
    if (importStatus) importStatus.textContent = summary;
    showToast(summary);
  };

  const extractLinksForRss = (html, origin, maxUrls = 20) => {
    if (!html || !/<(?:html|body|a)\b/i.test(html)) return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const seen = new Set();
    const list = [];
    doc.querySelectorAll('a[href]').forEach((a) => {
      if (list.length >= maxUrls) return;
      const rawHref = a.getAttribute('href') || '';
      if (!rawHref || /^(?:#|mailto:|tel:|javascript:)/i.test(rawHref)) return;
      try {
        const parsed = new URL(rawHref, `${origin}/`);
        if (parsed.origin !== origin || !/^https?:$/i.test(parsed.protocol)) return;
        const path = parsed.pathname || '/';
        if (path === '/') return;
        if (/\.(?:png|jpe?g|gif|svg|webp|ico|css|js|mjs|json|xml|txt|pdf|zip|gz|mp3|mp4|woff2?|ttf|eot)$/i.test(path)) return;
        if (/^\/(?:wp-admin|wp-login|wp-json|cdn-cgi|feed|cart|checkout)\b/i.test(path)) return;
        const cleanUrl = `${parsed.origin}${path}`;
        const key = `${parsed.origin}${path.replace(/\/+$/, '')}`;
        if (seen.has(key)) return;
        seen.add(key);
        const label = cleanMetaText(a.textContent || '');
        list.push({ title: truncateOneLine(label || urlToTitle(cleanUrl), 80), url: cleanUrl, date: '', desc: '' });
      } catch {}
    });
    return list;
  };

  const runImport = async () => {
    const rawTarget = (importUrl?.value || '').trim();
    if (!rawTarget) {
      return showToast(importMode === 'sitemap' ? 'Enter a sitemap.xml URL first.' : 'Enter a website URL first.');
    }

    fetchRunId += 1;
    const myImportId = fetchRunId;
    if (fetchMetaBtn) { fetchMetaBtn.disabled = false; fetchMetaBtn.textContent = 'Fetch Meta & Dates'; }
    importBtn.disabled = true;
    importBtn.textContent = 'Importing…';

    const looksLikeSitemap = /\.xml(?:\?|$)/i.test(rawTarget) || /sitemap/i.test(rawTarget);
    const useSitemapFlow = importMode === 'sitemap' || looksLikeSitemap;

    let imported = [];
    let resolvedOrigin = '';
    let sourceLabel = 'sitemap';

    const finishError = (msg) => {
      if (myImportId !== fetchRunId) return;
      importBtn.disabled = false;
      importBtn.textContent = defaultImportBtnLabel();
      if (importStatus) importStatus.textContent = msg;
      showToast(msg);
    };

    try {
      if (useSitemapFlow) {
        const sitemapTarget =
          rawTarget.startsWith('/') || /^https?:\/\//i.test(rawTarget) ? rawTarget : `https://${rawTarget}`;
        if (importStatus) importStatus.textContent = 'Reading sitemap.xml…';
        const res = await fetchTextSmart(sitemapTarget);
        if (myImportId !== fetchRunId) return;
        if (res.ok) {
          const entries = await extractSitemapItems(res.text, 20);
          if (myImportId !== fetchRunId) return;
          if (entries.length) {
            imported = entries.map((e) => ({ title: urlToTitle(e.url), url: e.url, date: e.lastmod || '', desc: '' }));
            try { resolvedOrigin = new URL(entries[0].url).origin; } catch {}
          } else if (importMode === 'sitemap') {
            return finishError('No <url><loc> entries found in sitemap.');
          }
        } else if (importMode === 'sitemap') {
          return finishError(`Could not load sitemap (${res.error}).`);
        }
      }

      if (!imported.length) {
        const origin = normalizeOrigin(rawTarget);
        if (!origin) return finishError('Enter a valid website URL (e.g., https://yourdomain.com).');
        resolvedOrigin = origin;

        if (importStatus) importStatus.textContent = `Scanning ${origin} for sitemap & pages…`;
        const candidates = [];
        const robotsRes = await fetchTextSmart(`${origin}/robots.txt`, 6000);
        if (myImportId !== fetchRunId) return;
        if (robotsRes.ok) {
          for (const m of robotsRes.text.matchAll(/^Sitemap:\s*(https?:\/\/\S+)/gim)) {
            const sUrl = m[1].trim();
            if (!candidates.includes(sUrl)) candidates.push(sUrl);
          }
        }
        for (const fallback of [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]) {
          if (!candidates.includes(fallback)) candidates.push(fallback);
        }
        for (const sUrl of candidates.slice(0, 4)) {
          if (importStatus) importStatus.textContent = `Checking ${sUrl.replace(origin, '') || '/sitemap.xml'}…`;
          const sRes = await fetchTextSmart(sUrl, 7000);
          if (myImportId !== fetchRunId) return;
          if (!sRes.ok) continue;
          const entries = await extractSitemapItems(sRes.text, 20);
          if (myImportId !== fetchRunId) return;
          if (entries.length) {
            imported = entries.map((e) => ({ title: urlToTitle(e.url), url: e.url, date: e.lastmod || '', desc: '' }));
            sourceLabel = sUrl.replace(origin, '') || 'sitemap.xml';
            break;
          }
        }

        if (!imported.length) {
          if (importStatus) importStatus.textContent = `No sitemap found — reading homepage links from ${origin}…`;
          const homeRes = await fetchTextSmart(`${origin}/`, 8500);
          if (myImportId !== fetchRunId) return;
          if (!homeRes.ok) return finishError(`Could not reach website (${homeRes.error}).`);
          const meta = extractPageMeta(homeRes.text);
          if (meta.siteName) chTitle.value = meta.siteName;
          else if (meta.title) chTitle.value = meta.title.split(/\s+[|—–]\s+/)[0].trim();
          if (meta.desc) chDesc.value = meta.desc;
          imported = extractLinksForRss(homeRes.text, origin, 20);
          sourceLabel = 'homepage links';
        }
      }
    } catch {
      return finishError('Could not import data from that URL.');
    }

    if (myImportId !== fetchRunId) return;
    importBtn.disabled = false;
    importBtn.textContent = defaultImportBtnLabel();

    if (!imported.length) return finishError('No feed items could be discovered from that URL.');

    // Prefer non-root URLs for RSS items if available
    const nonRoot = imported.filter((it) => {
      try { const p = new URL(it.url); return p.pathname !== '/' && p.pathname !== ''; } catch { return true; }
    });
    items = nonRoot.length ? nonRoot : imported;

    if (resolvedOrigin) {
      chUrl.value = resolvedOrigin;
      if (!chFeedUrl.value.trim() || chFeedUrl.value.includes('example.com')) {
        chFeedUrl.value = `${resolvedOrigin}/rss.xml`;
      }
    }

    renderItems();
    generate();

    if (fetchMetaToggle?.checked) {
      await fetchMetaForItems({ overwriteTitles: true, fillChannel: true });
    } else {
      const msg = `Imported ${items.length} item(s) from ${sourceLabel}!`;
      if (importStatus) importStatus.textContent = msg;
      showToast(msg);
    }
  };

  outTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const k = tab.dataset.rgTab;
      outTabs.forEach((t) => t.classList.toggle('active', t === tab));
      outRss.style.display = k === 'rss' ? 'block' : 'none';
      outAtom.style.display = k === 'atom' ? 'block' : 'none';
      outHead.style.display = k === 'head' ? 'block' : 'none';
    });
  });

  [chTitle, chUrl, chFeedUrl, chLang, chDesc].forEach((el) => el?.addEventListener('input', generate));
  addItemBtn?.addEventListener('click', () => {
    items.push({ title: '', url: '', date: today, desc: '' });
    renderItems();
    generate();
  });
  importBtn?.addEventListener('click', runImport);
  importUrl?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runImport(); } });
  fetchMetaBtn?.addEventListener('click', () => fetchMetaForItems({ overwriteTitles: false, fillChannel: false }));

  clearBtn?.addEventListener('click', () => {
    fetchRunId += 1;
    if (importBtn) { importBtn.disabled = false; importBtn.textContent = defaultImportBtnLabel(); }
    if (fetchMetaBtn) { fetchMetaBtn.disabled = false; fetchMetaBtn.textContent = 'Fetch Meta & Dates'; }
    if (importUrl) importUrl.value = '';
    if (importStatus) importStatus.textContent = '';
    chTitle.value = '';
    chUrl.value = '';
    chFeedUrl.value = '';
    chDesc.value = '';
    chLang.value = 'en-us';
    items = [{ title: '', url: '', date: today, desc: '' }];
    renderItems();
    generate();
    showToast('Cleared feed data.');
  });

  loadCnsBtn?.addEventListener('click', () => {
    setImportMode('sitemap');
    chTitle.value = 'CheckNetSolution';
    chUrl.value = 'https://checknetsolution.com';
    chFeedUrl.value = 'https://checknetsolution.com/rss.xml';
    chDesc.value = 'Multi-domain problem-solving hub with practical guides and free interactive tools.';
    importUrl.value = `${BASE}sitemap.xml`;
    runImport();
  });

  document.getElementById('rg-copy-rss')?.addEventListener('click', () => copyText(outRss.textContent, 'Copied rss.xml!'));
  document.getElementById('rg-dl-rss')?.addEventListener('click', () => downloadFile('rss.xml', outRss.textContent, 'application/rss+xml;charset=utf-8'));
  document.getElementById('rg-copy-atom')?.addEventListener('click', () => copyText(outAtom.textContent, 'Copied atom.xml!'));
  document.getElementById('rg-dl-atom')?.addEventListener('click', () => downloadFile('atom.xml', outAtom.textContent, 'application/atom+xml;charset=utf-8'));
  document.getElementById('rg-copy-head')?.addEventListener('click', () => copyText(outHead.textContent, 'Copied <link> discovery tags!'));

  renderItems();
  generate();
}

document.addEventListener('DOMContentLoaded', () => {
  initSeoAuditSuite();
  initLlmsGenerator();
  initSchemaGenerator();
  initRssGenerator();
});
