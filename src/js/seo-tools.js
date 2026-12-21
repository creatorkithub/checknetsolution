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

async function fetchTextSmart(targetUrl, timeoutMs = 8500) {
  // If same origin or local preview test, fetch relative path directly first
  const candidates = [];
  if (targetUrl.startsWith(BASE) || targetUrl.startsWith(location.origin)) {
    candidates.push(targetUrl);
  } else {
    candidates.push(
      targetUrl,
      `https://corsproxy.io/?url=${encodeURIComponent(targetUrl)}`,
      `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`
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
        return { ok: true, status: res.status, text, viaProxy: endpoint !== targetUrl };
      }
      if (res.status === 404 && endpoint === targetUrl) {
        return { ok: false, status: 404, text: '', error: 'HTTP 404 Not Found' };
      }
      lastErr = `HTTP ${res.status}`;
    } catch (e) {
      clearTimeout(timer);
      lastErr = e.name === 'AbortError' ? 'Request timed out' : 'Blocked by CORS or network';
    }
  }
  return { ok: false, status: 0, text: '', error: lastErr };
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
  const fullNotes = document.getElementById('lg-full-notes');
  const outLlms = document.getElementById('lg-out-llms');
  const outFull = document.getElementById('lg-out-full');
  const outRobots = document.getElementById('lg-out-robots');
  const statsEl = document.getElementById('lg-stats');
  const outTabs = [...document.querySelectorAll('[data-lg-tab]')];

  let rows = [
    { title: 'Home', url: 'https://example.com/', desc: 'Main landing page and overview.' },
    { title: 'Documentation', url: 'https://example.com/docs/', desc: 'Getting started guides and API references.' },
    { title: 'Blog', url: 'https://example.com/blog/', desc: 'Tutorials, updates, and practical articles.' }
  ];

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

  importBtn?.addEventListener('click', async () => {
    const target = importUrl.value.trim();
    if (!target) return showToast('Enter a sitemap.xml URL first.');
    importBtn.textContent = 'Importing…';
    const res = await fetchTextSmart(target);
    importBtn.textContent = 'Import from Sitemap';
    if (!res.ok) return showToast(`Could not load sitemap (${res.error}).`);
    const doc = new DOMParser().parseFromString(res.text, 'application/xml');
    const locs = [...doc.querySelectorAll('url > loc')].map((n) => n.textContent.trim()).filter(Boolean).slice(0, 25);
    if (!locs.length) return showToast('No <url><loc> entries found in sitemap.');
    rows = locs.map((u) => {
      try {
        const p = new URL(u);
        const seg = p.pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop() || 'Home';
        const title = seg.replace(/[-_]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
        return { title, url: u, desc: '' };
      } catch {
        return { title: u, url: u, desc: '' };
      }
    });
    try { siteUrl.value = new URL(locs[0]).origin; } catch {}
    renderRows();
    generate();
    showToast(`Imported ${rows.length} URL(s) from sitemap!`);
  });

  document.getElementById('lg-load-cns')?.addEventListener('click', async () => {
    siteName.value = 'CheckNetSolution';
    siteUrl.value = 'https://checknetsolution.com';
    siteDesc.value = 'Multi-domain problem-solving hub with practical guides and free interactive tools.';
    sectionName.value = 'Tools & Guides';
    importUrl.value = `${BASE}sitemap.xml`;
    importBtn.click();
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

document.addEventListener('DOMContentLoaded', () => {
  initSeoAuditSuite();
  initLlmsGenerator();
  initSchemaGenerator();
});
