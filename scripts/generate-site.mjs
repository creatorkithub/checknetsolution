import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, TOOLS } from '../src/data/site.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Ensure trailing slash on base (e.g., '/' for custom domain, '/CheckNetSolution/' for project GH Pages)
function normalizeBase(raw) {
  let b = (raw || '/').trim();
  if (!b.startsWith('/')) b = '/' + b;
  if (!b.endsWith('/')) b += '/';
  return b;
}

const BASE = normalizeBase(process.env.SITE_BASE || '/');

const posts = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'posts.json'), 'utf8'));
const pages = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'pages.json'), 'utf8'));

function writeFile(relPath, content) {
  const full = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function escapeAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripTags(html = '') {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function absoluteUrl(route = '') {
  const clean = route.replace(/^\/+/, '');
  return `${SITE.url}/${clean}`;
}

// =========================================================================
// Reusable HTML Components
// =========================================================================
function renderFeeCalculatorWidget(compact = false) {
  return `
<div class="${compact ? 'tool-embed' : 'tool-shell glass'}" data-fee-calc>
  ${compact ? '<h3 style="margin:0 0 6px;font-family:var(--font-heading)">⚡ Interactive G.S.R. 892(E) Fee Calculator</h3><p style="margin:0 0 14px;font-size:0.9rem;color:var(--text-muted)">Enter the value of goods or services paid to check your exact commission &amp; filing fee instantly.</p>' : ''}
  <label class="tool-label" for="${compact ? 'fee-in-embed' : 'fee-in-main'}">Value of Goods / Services Paid as Consideration (₹)</label>
  <input id="${compact ? 'fee-in-embed' : 'fee-in-main'}" class="input fee-input" type="number" min="0" step="1000" value="350000" placeholder="Enter amount in rupees (e.g., 350000)" />
  <div class="chip-row">
    <button type="button" class="chip" data-preset="25000">₹25,000</button>
    <button type="button" class="chip" data-preset="150000">₹1.5 Lakh</button>
    <button type="button" class="chip" data-preset="500000">₹5 Lakh (Max Free)</button>
    <button type="button" class="chip" data-preset="1200000">₹12 Lakh</button>
    <button type="button" class="chip" data-preset="3500000">₹35 Lakh</button>
    <button type="button" class="chip" data-preset="7500000">₹75 Lakh</button>
    <button type="button" class="chip" data-preset="30000000">₹3 Crore</button>
  </div>
  <div class="result-grid">
    <div class="result-tile">
      <div class="rt-label">Commission Level</div>
      <div class="rt-value fee-out-level">District Commission</div>
    </div>
    <div class="result-tile fee-tile-amount highlight-free">
      <div class="rt-label">Court Fee Payable</div>
      <div class="rt-value fee-out-amount">NIL (Free)</div>
    </div>
    <div class="result-tile">
      <div class="rt-label">Official Slab</div>
      <div class="rt-value fee-out-range" style="font-size:1.15rem">Up to ₹5 Lakh</div>
    </div>
  </div>
  <div class="tier-bar">
    <div class="tier-seg active-free" data-tier="district">District (≤ ₹50L)</div>
    <div class="tier-seg" data-tier="state">State (₹50L – ₹2Cr)</div>
    <div class="tier-seg" data-tier="national">National (&gt; ₹2Cr)</div>
  </div>
  <div class="callout fee-note" style="margin:16px 0 0"></div>
</div>`;
}

const FEE_TABLE_HTML = `
<div class="table-wrap">
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:12%">Sl. No.</th>
        <th style="width:62%">Value of Goods or Services Paid as Consideration</th>
        <th style="width:26%;text-align:right">Fee Payable</th>
      </tr>
    </thead>
    <tbody>
      <tr class="table-group-row"><td colspan="3">District Commission (Up to ₹50 Lakh)</td></tr>
      <tr class="row-free"><td>(1)</td><td>Up to ₹5,00,000 (Five Lakh)</td><td style="text-align:right"><span class="pill-free">Nil (Free)</span></td></tr>
      <tr><td>(2)</td><td>Above ₹5 Lakh and up to ₹10 Lakh</td><td style="text-align:right"><strong>₹200</strong></td></tr>
      <tr><td>(3)</td><td>Above ₹10 Lakh and up to ₹20 Lakh</td><td style="text-align:right"><strong>₹400</strong></td></tr>
      <tr><td>(4)</td><td>Above ₹20 Lakh and up to ₹50 Lakh</td><td style="text-align:right"><strong>₹1,000</strong></td></tr>
      <tr class="table-group-row"><td colspan="3">State Commission (₹50 Lakh to ₹2 Crore)</td></tr>
      <tr><td>(5)</td><td>Above ₹50 Lakh and up to ₹1 Crore</td><td style="text-align:right"><strong>₹2,000</strong></td></tr>
      <tr><td>(6)</td><td>Above ₹1 Crore and up to ₹2 Crore</td><td style="text-align:right"><strong>₹2,500</strong></td></tr>
      <tr class="table-group-row"><td colspan="3">National Commission (Above ₹2 Crore)</td></tr>
      <tr><td>(7)</td><td>Above ₹2 Crore and up to ₹4 Crore</td><td style="text-align:right"><strong>₹3,000</strong></td></tr>
      <tr><td>(8)</td><td>Above ₹4 Crore and up to ₹6 Crore</td><td style="text-align:right"><strong>₹4,000</strong></td></tr>
      <tr><td>(9)</td><td>Above ₹6 Crore and up to ₹8 Crore</td><td style="text-align:right"><strong>₹5,000</strong></td></tr>
      <tr><td>(10)</td><td>Above ₹8 Crore and up to ₹10 Crore</td><td style="text-align:right"><strong>₹6,000</strong></td></tr>
      <tr><td>(11)</td><td>Above ₹10 Crore</td><td style="text-align:right"><strong>₹7,500</strong></td></tr>
    </tbody>
  </table>
</div>`;

const INDEX_TABLE_HTML = `
<div class="table-wrap">
  <table class="data-table">
    <thead>
      <tr>
        <th style="width:14%">Sr. No.</th>
        <th style="width:60%">Description of Documents</th>
        <th style="width:26%">Page No.</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>1</td><td>Gist of Complaint / Synopsis</td><td>1</td></tr>
      <tr><td>2</td><td>Proforma for Filing Complaint</td><td>1 – 3</td></tr>
      <tr><td>3</td><td>Main Consumer Complaint Text</td><td>1 – 5</td></tr>
      <tr><td>4</td><td>Supporting Affidavit (Notarised)</td><td>1 – 2</td></tr>
      <tr><td>5</td><td>List of Documents (Evidence Packets)</td><td>1 – 10</td></tr>
      <tr><td>6</td><td>Vakalatnama / Authorization Form</td><td>N/A</td></tr>
    </tbody>
  </table>
</div>
<div class="callout">
  <strong>Note:</strong> If an item in your index is marked <strong>"N/A" (Not Applicable)</strong>, such as a Vakalatnama when filing in person without a lawyer, do not insert a blank sheet. Skip directly to the next document packet.
</div>`;

const SYNOPSIS_TEMPLATE_HTML = `
<div class="paper-preview">
  <div class="paper-toolbar">
    <span>📄 Editable Court Synopsis Layout Preview (1 Page)</span>
    <button type="button" class="btn btn-secondary btn-sm" id="copy-synopsis-btn">Copy Template Text</button>
  </div>
  <div class="paper-sheet" id="synopsis-template-text">
    <div class="paper-page-num">Synopsis - Page 1</div>
    <div class="paper-court">BEFORE THE HON'BLE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION,<br/>[MUMBAI SUBURBAN DISTRICT, BANDRA (EAST)]</div>
    <div class="paper-row"><span>[Your Full Name]</span><strong>... Complainant</strong></div>
    <div style="margin:10px 0 10px 18px;font-weight:700">VERSUS</div>
    <div class="paper-row"><span>[Company / Opposite Party Name]</span><strong>... Respondent</strong></div>
    <div class="paper-banner">GIST OF THE COMPLAINT / SYNOPSIS</div>
    <p><strong>1. BRIEF FACTS:</strong><br/>The Complainant purchased a [Product / Service Name] from the Respondent on [DD/MM/YYYY] for ₹[Amount]. Within [Number] days, the product/service developed a severe defect/deficiency. Despite multiple written complaints and a formal notice, the Respondent failed to resolve the issue or provide a refund.</p>
    <p><strong>2. IMPORTANT TIMELINE:</strong><br/>• [DD/MM/YYYY]: Date of purchase &amp; invoice generation.<br/>• [DD/MM/YYYY]: Defect / deficiency first occurred.<br/>• [DD/MM/YYYY]: Written complaint emailed to customer care.<br/>• [DD/MM/YYYY]: Final legal notice served to the Respondent.</p>
    <p><strong>3. RELIEF CLAIMED:</strong><br/>• Direction to refund ₹[Amount] with applicable interest.<br/>• Compensation of ₹[Amount] for mental agony and harassment.<br/>• Litigation expenses of ₹[Amount].</p>
    <div class="paper-sign">
      <div><strong>Place:</strong> [Your City]<br/><strong>Date:</strong> [DD/MM/YYYY]</div>
      <div style="text-align:right;min-width:190px"><strong>Filed By:</strong><div style="border-top:1px solid #222;margin-top:34px;padding-top:4px"><strong>[Your Signature]</strong><br/><small>(Complainant-in-Person)</small></div></div>
    </div>
  </div>
</div>`;

const BUNDLE_CARD_HTML = `
<div class="bundle-card">
  <span class="pill pill-emerald">Optional Time-Saving Kit</span>
  <h3>Consumer Complaint Format &amp; Document Filing Bundle</h3>
  <p>Skip manual layout trial-and-error. Get all <strong>5 editable Word (.docx) templates</strong> structured for District Consumer Commissions: Index, Proforma, Synopsis, Memo of Parties, and Main Complaint with Notarised Affidavit.</p>
  <div class="bundle-perks">
    <span>✓ Non-Technical Friendly</span>
    <span>✓ Instant Digital Download</span>
    <span>✓ Court-Ready Margins</span>
    <span>✓ UPI / Cards / NetBanking</span>
  </div>
  <div class="bundle-actions">
    <a href="${SITE.bundleUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-emerald btn-lg">Get All 5 Word Templates (${SITE.bundlePrice}) →</a>
    <a href="${BASE}tools/filing-checklist/" class="btn btn-secondary btn-lg">Use Free Checklist First</a>
  </div>
  <small style="color:var(--text-soft);font-size:0.78rem">Secure checkout via Peerseek. Structural layout templates only, not legal advice.</small>
</div>`;

const DISCLAIMER_HTML = `
<div class="disclaimer-box">
  <strong>⚖️ Educational &amp; Multi-Domain Disclaimer</strong>
  The guides, interactive tools, and templates on <strong>${SITE.name}</strong> are published strictly for educational and informational purposes. ${SITE.name} is an independent platform and is not a law firm, advocate, or affiliated with any court, consumer commission, the e-Jagriti portal, India Post, or any government body. Always verify critical procedures, statutory rules, and technical configurations against official sources or a qualified professional before acting. <a href="${BASE}disclaimer/">Read the full Disclaimer →</a>
</div>`;

function renderLayout({
  title,
  description,
  route,
  activeNav = '',
  body,
  ogType = 'website',
  ogImage = 'images/consumer-court-infographic.jpg',
  jsonLd = [],
  includeToolsJs = false,
  includeSeoToolsJs = false,
  isArticle = false,
  robots = ''
}) {
  const canonical = absoluteUrl(route);
  const fullTitle = title.includes(SITE.name) ? title : `${title} | ${SITE.name}`;
  const ogImgAbs = absoluteUrl(ogImage);
  const robotsMeta = robots ? `\n  <meta name="robots" content="${escapeAttr(robots)}" />` : '';
  const schemas = jsonLd
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join('\n  ');

  const navLink = (href, label, key) =>
    `<li><a href="${BASE}${href}" class="${activeNav === key ? 'active' : ''}">${label}</a></li>`;

  // Note: relative script/css imports resolve cleanly with Vite; count directory segments only
  const dirOnly = route.replace(/^\/+|\/+$/g, '').replace(/[^/]+\.html$/i, '').replace(/\/+$/, '');
  const depth = dirOnly ? dirOnly.split('/').filter(Boolean).length : 0;
  const relPrefix = depth === 0 ? './' : '../'.repeat(depth);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="cns-base" content="${BASE}" />
  <title>${escapeAttr(fullTitle)}</title>
  <meta name="description" content="${escapeAttr(description)}" />${robotsMeta}
  <meta name="google-adsense-account" content="ca-${SITE.adsensePubId}" />
  <link rel="canonical" href="${canonical}" />
  <link rel="icon" type="image/svg+xml" href="${BASE}favicon.svg" />
  <link rel="icon" href="${BASE}favicon.ico" sizes="any" />
  <link rel="alternate" type="application/rss+xml" title="${SITE.name} RSS Feed" href="${BASE}rss.xml" />

  <!-- Open Graph / Twitter -->
  <meta property="og:site_name" content="${SITE.name}" />
  <meta property="og:type" content="${ogType}" />
  <meta property="og:title" content="${escapeAttr(fullTitle)}" />
  <meta property="og:description" content="${escapeAttr(description)}" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${ogImgAbs}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeAttr(fullTitle)}" />
  <meta name="twitter:description" content="${escapeAttr(description)}" />
  <meta name="twitter:image" content="${ogImgAbs}" />

  <!-- Prevent theme flash -->
  <script>
    (function(){
      try {
        var t = localStorage.getItem('cns_theme_v1');
        if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
      } catch(e){}
    })();
  </script>

  <!-- Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />

  <link rel="stylesheet" href="${relPrefix}src/styles/main.css" />
  ${schemas}

  <!-- Production-only GTM, GA4 & AdSense (skips localhost) -->
  <script>
    if (location.hostname === 'checknetsolution.com' || location.hostname === 'www.checknetsolution.com') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
      var gtm = document.createElement('script');
      gtm.async = true;
      gtm.src = 'https://www.googletagmanager.com/gtm.js?id=${SITE.gtmId}';
      document.head.appendChild(gtm);

      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=${SITE.ga4Id}';
      document.head.appendChild(s);
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${SITE.ga4Id}');${robots === 'noindex' ? '' : `
      var ad = document.createElement('script');
      ad.async = true;
      ad.crossOrigin = 'anonymous';
      ad.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${SITE.adsensePubId}';
      document.head.appendChild(ad);`}
    }
  </script>
</head>
<body>
  <div class="ambient-bg"></div>
  ${isArticle ? '<div id="reading-progress" aria-hidden="true"></div>' : ''}

  <header class="site-header">
    <div class="container nav-inner">
      <a href="${BASE}" class="brand" aria-label="${SITE.name} Home">
        <span class="brand-mark">C</span>
        <span>CheckNet<span class="accent">Solution</span></span>
      </a>

      <ul class="nav-links">
        ${navLink('', 'Home', 'home')}
        ${navLink('articles/', 'Guides', 'articles')}
        ${navLink('tools/', 'Free Tools', 'tools')}
        ${navLink('about/', 'About', 'about')}
        ${navLink('contact/', 'Contact', 'contact')}
      </ul>

      <div class="nav-actions">
        <button type="button" class="search-trigger" data-open-search aria-label="Search guides and tools">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <span class="search-label">Search</span>
          <kbd>Ctrl K</kbd>
        </button>
        <a href="${BASE}articles/?cat=saved" class="icon-btn" title="Saved Guides" aria-label="Saved Guides" style="position:relative;width:auto;padding:0 10px;gap:4px">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          <span class="bookmark-count" style="display:none">0</span>
        </a>
        <button type="button" class="icon-btn" id="theme-toggle" aria-label="Toggle theme"></button>
        <button type="button" class="icon-btn menu-toggle" id="menu-toggle" aria-label="Open menu" aria-expanded="false">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
    </div>
  </header>

  <nav class="mobile-nav" id="mobile-nav" aria-label="Mobile Navigation">
    <a href="${BASE}">Home</a>
    <a href="${BASE}articles/">All Guides (${posts.length})</a>
    <a href="${BASE}tools/">Free Interactive Tools (${TOOLS.length})</a>
    <a href="${BASE}about/">About &amp; Standards</a>
    <a href="${BASE}contact/">Contact</a>
  </nav>

  <main>
    ${body}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a href="${BASE}" class="brand">
            <span class="brand-mark">C</span>
            <span>CheckNet<span class="accent">Solution</span></span>
          </a>
          <p>${SITE.tagline} Practical, field-tested guides, templates, and free digital utilities across tech, networking, governance, consumer rights, and everyday problem solving.</p>
          <p style="font-size:0.82rem;margin-top:10px">Built with static performance for GitHub Pages · <a href="${BASE}rss.xml">RSS Feed</a></p>
        </div>
        <div class="footer-col">
          <h4>Guides</h4>
          <a href="${BASE}articles/">All ${posts.length} Guides</a>
          <a href="${BASE}posts/file-ejagriti-consumer-complaint-mumbai-suburban-without-lawyer/">File Without a Lawyer</a>
          <a href="${BASE}posts/consumer-court-fee-schedule-india/">Court Fee Schedule</a>
          <a href="${BASE}posts/e-jagriti-application-reverted-how-to-fix-scrutiny-remarks/">Fix Reverted Case</a>
        </div>
        <div class="footer-col">
          <h4>Free Tools</h4>
          ${TOOLS.map((t) => `<a href="${BASE}tools/${t.slug}/">${t.title}</a>`).join('\n          ')}
        </div>
        <div class="footer-col">
          <h4>Policies &amp; Info</h4>
          <a href="${BASE}about/">About Us</a>
          <a href="${BASE}contact/">Contact Us</a>
          <a href="${BASE}privacy-policy/">Privacy Policy</a>
          <a href="${BASE}terms/">Terms of Service</a>
          <a href="${BASE}refund-policy/">Refund Policy</a>
          <a href="${BASE}disclaimer/">Legal Disclaimer</a>
          <a href="${SITE.author.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${SITE.year} ${SITE.name}. Maintained by ${SITE.author.name}.</span>
        <span>Independent multi-domain educational hub. Solutions are informational and not professional legal advice.</span>
      </div>
    </div>
  </footer>

  <!-- Global Search Modal (Ctrl+K) -->
  <div class="modal-backdrop" id="search-modal" role="dialog" aria-modal="true" aria-label="Search CheckNetSolution">
    <div class="search-modal">
      <div class="search-modal-top">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color:var(--text-soft)"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="text" id="global-search-input" placeholder="Search guides, errors, fees, pincode, checklist…" autocomplete="off" />
        <kbd style="font-family:var(--font-mono);font-size:0.74rem;padding:3px 7px;border-radius:6px;border:1px solid var(--border);color:var(--text-soft)">ESC</kbd>
      </div>
      <div class="search-modal-results" id="global-search-results"></div>
      <div class="search-modal-foot">
        <span>Use ↑ ↓ arrows to navigate · Enter to open</span>
        <span>Powered by local instant index</span>
      </div>
    </div>
  </div>

  <!-- Image Lightbox -->
  <div class="lightbox-backdrop" id="lightbox" role="dialog" aria-modal="true" aria-label="Image preview">
    <button type="button" class="lightbox-close" id="lightbox-close" aria-label="Close preview">&times;</button>
    <div class="lightbox-inner">
      <img id="lightbox-img" src="" alt="" />
      <p class="lightbox-caption" id="lightbox-caption"></p>
    </div>
  </div>

  <!-- Scroll to Top -->
  <button type="button" id="scroll-top-btn" aria-label="Scroll to top">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
  </button>

  <script type="module" src="${relPrefix}src/js/app.js"></script>
  ${includeToolsJs ? `<script type="module" src="${relPrefix}src/js/tools.js"></script>` : ''}
  ${includeSeoToolsJs ? `<script type="module" src="${relPrefix}src/js/seo-tools.js"></script>` : ''}
</body>
</html>`;
}

function renderPostCard(post) {
  const searchBlob = `${post.title} ${post.excerpt} ${post.category} ${post.labels.join(' ')}`.replace(/"/g, '&quot;');
  return `
<article class="post-card glass reveal" data-category="${escapeAttr(post.category)}" data-slug="${post.slug}" data-search="${searchBlob}">
  <div class="post-card-media">
    <a href="${BASE}posts/${post.slug}/" aria-label="${escapeAttr(post.title)}">
      <img src="${BASE}${post.cover}" alt="${escapeAttr(post.coverAlt)}" loading="lazy" />
    </a>
    <span class="post-card-series">${post.seriesLabel}</span>
    <button type="button" class="post-card-bookmark" data-bookmark="${post.slug}" aria-label="Save guide"></button>
  </div>
  <div class="post-card-body">
    <div class="post-card-meta">
      <span class="pill pill-${post.badgeColor}">${post.category}</span>
      <span>${post.publishedFormatted} · ${post.readingTime} min</span>
    </div>
    <h3 class="post-card-title"><a href="${BASE}posts/${post.slug}/">${post.title}</a></h3>
    <p class="post-card-excerpt">${post.excerpt}</p>
    <div class="post-card-foot">
      <a href="${BASE}posts/${post.slug}/" class="read-link">Read Guide →</a>
      <span style="color:var(--text-soft);font-size:0.78rem;font-weight:500">${post.faqs.length ? `${post.faqs.length} FAQs` : 'Step-by-Step'}</span>
    </div>
  </div>
</article>`;
}

function renderToolCard(tool) {
  return `
<a href="${BASE}tools/${tool.slug}/" class="tool-card glass reveal">
  <div class="tool-icon ${tool.accent}">${tool.icon}</div>
  <span class="pill pill-${tool.accent}" style="align-self:flex-start">${tool.badge}</span>
  <h3>${tool.title}</h3>
  <p>${tool.shortDesc}</p>
  <div class="tool-card-meta">
    <span>${tool.stats}</span>
    <span style="color:var(--cyan);font-weight:700">Open Tool →</span>
  </div>
</a>`;
}

// =========================================================================
// 1. Homepage
// =========================================================================
const featuredPosts = [
  posts.find((p) => p.slug === 'file-ejagriti-consumer-complaint-mumbai-suburban-without-lawyer'),
  posts.find((p) => p.slug === 'consumer-court-fee-schedule-india'),
  posts.find((p) => p.slug === 'e-jagriti-application-reverted-how-to-fix-scrutiny-remarks'),
  posts.find((p) => p.slug === 'understanding-mumbai-suburban-consumer-court-jurisdiction'),
  posts.find((p) => p.slug === 'consumer-court-index-pagination-logic'),
  posts.find((p) => p.slug === 'fix-ejagriti-please-file-your-consumer-complaint-in-proper-format-error')
].filter(Boolean);

writeFile(
  'index.html',
  renderLayout({
    title: `${SITE.name} | Multi-Domain Solutions, Guides & Free Tools`,
    description: SITE.description,
    route: '',
    activeNav: 'home',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE.url}/articles/?q={search_term_string}`,
          'query-input': 'required name=search_term_string'
        }
      },
      {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: SITE.name,
        url: SITE.url,
        founder: { '@type': 'Person', name: SITE.author.name, sameAs: [SITE.author.linkedin] },
        sameAs: [SITE.author.linkedin],
        email: SITE.email
      }
    ],
    body: `
<section class="hero">
  <div class="container">
    <span class="eyebrow">✦ Multi-Domain Problem-Solving Hub</span>
    <h1>${SITE.heroTitleLine1}<br/><span class="gradient-text">${SITE.heroTitleLine2}</span></h1>
    <p class="hero-sub">Practical, field-tested guides and free browser tools to help you solve everyday challenges, spanning <strong>consumer rights, government portals, tech, networking, and digital utilities</strong>.</p>
    <div class="hero-cta">
      <a href="${BASE}articles/" class="btn btn-primary btn-lg">Explore All ${posts.length} Guides →</a>
      <a href="${BASE}tools/" class="btn btn-secondary btn-lg">Open Free Tools Hub</a>
    </div>
    <div class="hero-stats">
      <div class="stat-card glass">
        <span class="stat-val gradient-text">${posts.length}</span>
        <span class="stat-label">Published Guides</span>
      </div>
      <div class="stat-card glass">
        <span class="stat-val" style="color:var(--cyan)">${TOOLS.length}</span>
        <span class="stat-label">Free Interactive Tools</span>
      </div>
      <div class="stat-card glass">
        <span class="stat-val" style="color:var(--emerald)">Multi</span>
        <span class="stat-label">Domain Solutions Hub</span>
      </div>
      <div class="stat-card glass">
        <span class="stat-val" style="color:#a78bfa">Fast</span>
        <span class="stat-label">Static &amp; Clean UX</span>
      </div>
    </div>
  </div>
</section>

<section class="section-sm">
  <div class="container">
    <div class="section-head">
      <div>
        <h2>Domains <span class="gradient-text">We Solve For</span></h2>
        <p>Built to grow across every practical problem area, starting with our flagship consumer rights series and expanding into tech, networking, and everyday utilities.</p>
      </div>
    </div>
    <div class="grid-4">
      <a href="${BASE}articles/" class="tool-card glass reveal">
        <div class="tool-icon emerald">⚖</div>
        <span class="pill pill-emerald" style="align-self:flex-start">${posts.length} Guides Live</span>
        <h3>Consumer &amp; Civic Processes</h3>
        <p>Step-by-step filing guides, official fee breakdowns, and document formatting solutions for portals like e-Jagriti.</p>
      </a>
      <a href="${BASE}tools/" class="tool-card glass reveal">
        <div class="tool-icon cyan">⚙</div>
        <span class="pill pill-cyan" style="align-self:flex-start">${TOOLS.length} Tools Live</span>
        <h3>Free Digital Utilities</h3>
        <p>Instant browser-based calculators, checklists, template builders, and India Pincode lookup with no sign-up required.</p>
      </a>
      <a href="${BASE}articles/" class="tool-card glass reveal">
        <div class="tool-icon indigo">⌘</div>
        <span class="pill pill-indigo" style="align-self:flex-start">Expanding Hub</span>
        <h3>Tech, Web &amp; Networking</h3>
        <p>Practical troubleshooting, web architecture notes, system fixes, and configuration walkthroughs as new posts publish.</p>
      </a>
      <a href="${BASE}contact/" class="tool-card glass reveal">
        <div class="tool-icon amber">✦</div>
        <span class="pill pill-amber" style="align-self:flex-start">Reader Requests</span>
        <h3>Everyday Solutions</h3>
        <p>Stuck on a confusing portal, error message, or workflow? Send a topic request and we'll turn it into a clear guide.</p>
      </a>
    </div>
  </div>
</section>

<section class="section-sm">
  <div class="container">
    <div class="section-head">
      <div>
        <h2>Free <span class="gradient-text">Interactive Tools</span></h2>
        <p>Run practical lookups, calculators, and checklists right in your browser. Built for speed and everyday use.</p>
      </div>
      <a href="${BASE}tools/" class="btn btn-secondary btn-sm">View Tools Hub →</a>
    </div>
    <div class="grid-3">
      ${TOOLS.slice(0, 3).map(renderToolCard).join('\n')}
    </div>
    <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center">
      <span style="font-size:0.84rem;color:var(--text-soft);font-weight:600">Also available:</span>
      ${TOOLS.slice(3).map((t) => `<a href="${BASE}tools/${t.slug}/" class="chip">${t.icon} ${t.title}</a>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section-sm">
  <div class="container">
    <div class="series-banner glass reveal">
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:14px">
        <div>
          <span class="pill pill-cyan" style="margin-bottom:10px">Featured Series • Consumer Rights</span>
          <h2 style="font-family:var(--font-heading);font-size:clamp(1.45rem,2.5vw,2rem);font-weight:800">e-Jagriti Filing Roadmap (Parts 1–10)</h2>
          <p style="color:var(--text-muted);margin-top:6px;max-width:660px">Our first complete multi-part series. Follow it step by step from jurisdiction checks to fixing scrutiny remarks.</p>
        </div>
        <a href="${BASE}posts/${posts[0].slug}/" class="btn btn-primary btn-sm">Start at Part 1 →</a>
      </div>
      <div class="series-steps">
        ${posts
          .map(
            (p, idx) => `
          <a href="${BASE}posts/${p.slug}/" class="series-step">
            <span class="series-step-num">${String(idx + 1).padStart(2, '0')} • ${p.category}</span>
            <span class="series-step-title">${p.shortTitle}</span>
          </a>`
          )
          .join('\n')}
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head">
      <div>
        <h2>Featured <span class="gradient-text">Step-by-Step Guides</span></h2>
        <p>Every guide migrated directly from CheckNetSolution with clean formatting, local high-res evidence photos, and print-ready layout.</p>
      </div>
      <a href="${BASE}articles/" class="btn btn-secondary btn-sm">See All ${posts.length} Guides →</a>
    </div>
    <div class="grid-3">
      ${featuredPosts.map(renderPostCard).join('\n')}
    </div>
  </div>
</section>

<section class="section-sm">
  <div class="container">
    <div class="doc-card glass" style="max-width:100%;margin-bottom:24px">
      <div class="prose">
        <h2>Practical Solutions Built for Real Searchers, Citizens &amp; Builders</h2>
        <p><strong>CheckNetSolution</strong> brings together step-by-step troubleshooting guides, civic process walkthroughs, and free browser-based web utilities under one fast static hub. Whether you are a citizen navigating online government portals like <strong>e-Jagriti</strong> under the <strong>Consumer Protection Act, 2019</strong>, a blogger running a <strong>technical SEO &amp; AI readiness audit</strong> (<code>llms.txt</code>, <code>robots.txt</code>, <code>sitemap.xml</code>, <code>rss.xml</code>, JSON-LD Schema), or someone looking up an official <strong>India Post PIN code</strong>, every resource is written in plain language and tested against real workflows.</p>
        <p>All free calculators, validators, and generators run <strong>client-side in your browser</strong> with no account required, clean dark and light reading modes, print-friendly layouts, and clear educational disclaimers. As the library grows, new guides expand into networking diagnostics, cloud workflows, productivity, and everyday digital problem solving.</p>
      </div>
    </div>
    <div class="bundle-card" style="border-color:rgba(0,229,255,0.35);background:linear-gradient(135deg,rgba(0,229,255,0.08),rgba(124,92,255,0.07))">
      <span class="pill pill-cyan">Multi-Domain Solutions</span>
      <h3>Have a Real-World Problem You Want Solved?</h3>
      <p>CheckNetSolution publishes clear, step-by-step guides across tech, networking, digital utilities, governance, and everyday issues. No fluff, no generic filler. Suggest a topic anytime.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center">
        <a href="${BASE}contact/" class="btn btn-primary btn-lg">Suggest a Guide Topic →</a>
        <a href="${BASE}about/" class="btn btn-secondary btn-lg">Our Editorial Approach</a>
      </div>
    </div>
  </div>
</section>`
  })
);

// =========================================================================
// 2. Articles Catalog Page
// =========================================================================
const categories = ['all', ...new Set(posts.map((p) => p.category)), 'saved'];
writeFile(
  'articles/index.html',
  renderLayout({
    title: 'All Guides & Practical Solutions',
    description: 'Search, filter, and bookmark field-tested CheckNetSolution guides across tech, networking, digital utilities, governance, and consumer rights.',
    route: 'articles/',
    activeNav: 'articles',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'CheckNetSolution Guides Library',
        url: absoluteUrl('articles/'),
        description: SITE.description
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="${BASE}">Home</a><span class="sep">/</span><span>All Guides</span>
    </nav>
    <span class="eyebrow">Knowledge Library</span>
    <h1>All Guides &amp; <span class="gradient-text">Practical Solutions</span></h1>
    <p>Search, filter by category, or bookmark guides locally. Categories update automatically as new topics are published across tech, digital tools, governance, and consumer rights.</p>
  </div>
</section>

<section class="container" style="padding-bottom:64px">
  <div class="filter-bar glass">
    <div class="search-input-wrap">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input type="text" id="catalog-search" class="input with-icon" placeholder="Search guides, e.g. revert, affidavit, fees…" aria-label="Filter guides" />
    </div>
    <div class="filter-pills">
      ${categories
        .map((c) => {
          const label = c === 'all' ? 'All Guides' : c === 'saved' ? '★ Saved' : c;
          return `<button type="button" class="filter-btn ${c === 'all' ? 'active' : ''}" data-filter="${escapeAttr(c)}">${label}</button>`;
        })
        .join('\n      ')}
    </div>
  </div>
  <p id="catalog-count" style="font-size:0.86rem;color:var(--text-soft);margin-bottom:18px"></p>

  <div class="grid-3" id="catalog-grid">
    ${posts.map(renderPostCard).join('\n')}
  </div>

  <div class="empty-state glass" id="catalog-empty" style="display:none;margin-top:20px">
    <h3>No matching guides found</h3>
    <p style="color:var(--text-muted);margin-top:8px">Try clearing your search query or switching to "All Guides".</p>
  </div>

  <div class="doc-card glass" style="max-width:100%;margin-top:36px">
    <div class="prose">
      <h2>Browse Practical Guides by Problem Area</h2>
      <p>Our growing knowledge base covers actionable, field-tested documentation designed to help you complete complex processes accurately the first time. Our inaugural series focuses on <strong>online consumer dispute filing via e-Jagriti</strong> in India, including territorial and pecuniary jurisdiction, <strong>G.S.R. 892(E) court fee slabs</strong>, party-in-person (no-lawyer) preparation, sub-section index pagination, filing proformas, one-page chronological synopses, notarised verification affidavits, and fixing scrutiny revert remarks at District Consumer Commissions such as Mumbai Suburban (Bandra East).</p>
      <p>Use the live search bar, category filter pills, or local bookmark feature (<code>★ Saved</code>) to keep your go-to walkthroughs handy while new tutorials expand into web development, networking, SEO/AEO automation, and everyday digital troubleshooting.</p>
    </div>
  </div>
</section>`
  })
);

// =========================================================================
// 3. Individual Article Pages (all 10 real Blogger posts)
// =========================================================================
posts.forEach((post, idx) => {
  const prevPost = idx > 0 ? posts[idx - 1] : null;
  const nextPost = idx < posts.length - 1 ? posts[idx + 1] : null;
  const related = posts.filter((p) => p.slug !== post.slug).slice(0, 4);

  // Render Quick Summary + Matched Free Interactive Tool CTA
  const summaryHtml = post.summary
    ? `<div class="quick-summary"><strong>Quick Takeaway</strong>${post.summary}</div>`
    : '';
  const toolCtaHtml = post.toolCta
    ? `<div class="inline-tool-cta">
        <div>
          <span class="pill pill-cyan">${post.toolCta.badge}</span>
          <h4>${post.toolCta.title}</h4>
          <p>${post.toolCta.desc}</p>
        </div>
        <a href="${BASE}tools/${post.toolCta.slug}/" class="btn btn-primary btn-sm">${post.toolCta.button}</a>
      </div>`
    : '';

  // Inject dynamic component markers & BASE token
  let contentHtml = post.html
    .replaceAll('{{BASE}}', BASE)
    .replace('[[BUNDLE_CARD]]', BUNDLE_CARD_HTML)
    .replace('[[FEE_TABLE]]', FEE_TABLE_HTML)
    .replace('[[FEE_CALCULATOR_EMBED]]', renderFeeCalculatorWidget(true))
    .replace('[[INDEX_TABLE]]', INDEX_TABLE_HTML)
    .replace('[[SYNOPSIS_TEMPLATE]]', SYNOPSIS_TEMPLATE_HTML);

  const faqHtml = post.faqs.length
    ? `
<section class="faq-section" id="faqs">
  <h2>Frequently Asked Questions</h2>
  <div class="faq-list">
    ${post.faqs
      .map(
        (f, i) => `
    <details class="faq-item" ${i === 0 ? 'open' : ''}>
      <summary>${f.q}</summary>
      <div class="faq-answer">${f.a}</div>
    </details>`
      )
      .join('\n')}
  </div>
</section>`
    : '';

  const tocItems = [...post.toc];
  if (post.faqs.length) tocItems.push({ id: 'faqs', text: 'Frequently Asked Questions' });

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.description,
      image: absoluteUrl(post.cover),
      datePublished: post.published,
      dateModified: post.updated,
      author: { '@type': 'Person', name: SITE.author.name, sameAs: [SITE.author.linkedin] },
      publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url, sameAs: [SITE.author.linkedin] },
      mainEntityOfPage: absoluteUrl(`posts/${post.slug}/`)
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: absoluteUrl('articles/') },
        { '@type': 'ListItem', position: 3, name: post.shortTitle, item: absoluteUrl(`posts/${post.slug}/`) }
      ]
    }
  ];
  if (post.faqs.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: post.faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a }
      }))
    });
  }

  const shareUrl = encodeURIComponent(absoluteUrl(`posts/${post.slug}/`));
  const shareText = encodeURIComponent(post.title);

  writeFile(
    `posts/${post.slug}/index.html`,
    renderLayout({
      title: post.title,
      description: post.description,
      route: `posts/${post.slug}/`,
      activeNav: 'articles',
      ogType: 'article',
      ogImage: post.cover,
      jsonLd,
      isArticle: true,
      includeToolsJs: post.embedTool === 'fee-calculator',
      body: `
<div class="container">
  <div class="article-layout">
    <div>
      <nav class="breadcrumb" aria-label="Breadcrumb">
        <a href="${BASE}">Home</a><span class="sep">/</span>
        <a href="${BASE}articles/">Guides</a><span class="sep">/</span>
        <span>${post.shortTitle}</span>
      </nav>

      <header class="article-header">
        <div class="article-badges">
          <span class="pill pill-${post.badgeColor}">${post.category}</span>
          <span class="pill pill-indigo">${post.seriesLabel}</span>
          <span class="pill pill-cyan">${post.readingTime} min read</span>
        </div>
        <h1>${post.title}</h1>
        <div class="article-meta-bar">
          <div class="article-meta-left">
            <span class="author-chip"><span class="author-avatar">BN</span> ${SITE.author.name}</span>
            <span>Published ${post.publishedFormatted}</span>
            ${post.updatedFormatted !== post.publishedFormatted ? `<span>• Updated ${post.updatedFormatted}</span>` : ''}
          </div>
          <div class="article-toolbar">
            <button type="button" class="tool-mini-btn" id="font-dec" title="Smaller text">A−</button>
            <button type="button" class="tool-mini-btn" id="font-inc" title="Larger text">A+</button>
            <button type="button" class="tool-mini-btn bookmark-text-btn" data-bookmark="${post.slug}">☆ Save</button>
            <button type="button" class="tool-mini-btn" id="print-guide-btn" title="Print or save PDF">🖨 Print</button>
          </div>
        </div>
      </header>

      <article class="article-surface glass">
        ${summaryHtml}
        <div class="prose">
          ${contentHtml}
        </div>

        ${toolCtaHtml}

        ${faqHtml}

        ${DISCLAIMER_HTML}

        <div class="share-bar">
          <span style="font-size:0.86rem;font-weight:600;color:var(--text-muted)">Helpful? Share this guide:</span>
          <div class="share-buttons">
            <a class="btn btn-ghost btn-sm" href="https://wa.me/?text=${shareText}%20${shareUrl}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <a class="btn btn-ghost btn-sm" href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" target="_blank" rel="noopener noreferrer">LinkedIn</a>
            <a class="btn btn-ghost btn-sm" href="https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}" target="_blank" rel="noopener noreferrer">X / Twitter</a>
            <button type="button" class="btn btn-ghost btn-sm" data-copy-url>Copy Link</button>
            <button type="button" class="btn btn-ghost btn-sm" data-native-share>Share</button>
          </div>
        </div>
      </article>

      <nav class="post-nav" aria-label="Series Navigation">
        ${
          prevPost
            ? `<a href="${BASE}posts/${prevPost.slug}/" class="post-nav-card glass"><span class="post-nav-label">← Previous in Series</span><span class="post-nav-title">${prevPost.shortTitle}</span></a>`
            : `<a href="${BASE}articles/" class="post-nav-card glass"><span class="post-nav-label">← Library</span><span class="post-nav-title">Browse All Guides</span></a>`
        }
        ${
          nextPost
            ? `<a href="${BASE}posts/${nextPost.slug}/" class="post-nav-card glass next"><span class="post-nav-label">Next in Series →</span><span class="post-nav-title">${nextPost.shortTitle}</span></a>`
            : `<a href="${BASE}tools/" class="post-nav-card glass next"><span class="post-nav-label">Free Utilities →</span><span class="post-nav-title">Explore Interactive Tools</span></a>`
        }
      </nav>
    </div>

    <aside class="sidebar">
      ${
        tocItems.length
          ? `
      <div class="widget glass">
        <h3>On This Page</h3>
        <ul class="toc-list">
          ${tocItems.map((t) => `<li><a href="#${t.id}">${t.text}</a></li>`).join('\n          ')}
        </ul>
      </div>`
          : ''
      }

      <div class="widget glass">
        <h3>Interactive Helpers</h3>
        <div class="related-list">
          <a href="${BASE}tools/fee-calculator/" class="related-item">
            <span class="related-num">₹</span>
            <div><div class="related-title">Court Fee Calculator</div><div class="related-meta">Free under ₹5 Lakh check</div></div>
          </a>
          <a href="${BASE}tools/jurisdiction-checker/" class="related-item">
            <span class="related-num">⚖</span>
            <div><div class="related-title">Jurisdiction Checker</div><div class="related-meta">Bandra East vs South Mumbai</div></div>
          </a>
          <a href="${BASE}tools/filing-checklist/" class="related-item">
            <span class="related-num">✓</span>
            <div><div class="related-title">Checklist &amp; Revert Replies</div><div class="related-meta">Saved in your browser</div></div>
          </a>
        </div>
      </div>

      <div class="widget glass">
        <h3>More Guides</h3>
        <div class="related-list">
          ${related
            .map(
              (r, ri) => `
          <a href="${BASE}posts/${r.slug}/" class="related-item">
            <span class="related-num">${String(ri + 1).padStart(2, '0')}</span>
            <div><div class="related-title">${r.shortTitle}</div><div class="related-meta">${r.category} · ${r.readingTime} min</div></div>
          </a>`
            )
            .join('\n          ')}
        </div>
      </div>
    </aside>
  </div>
</div>`
    })
  );
});

// =========================================================================
// 4. Interactive Tools Hub & 4 Tool Pages
// =========================================================================
writeFile(
  'tools/index.html',
  renderLayout({
    title: 'Free Interactive SEO, AI & Utility Tools',
    description: 'Free browser-based tools: llms.txt & llms-full.txt Checker/Generator, robots.txt, sitemap.xml, rss.xml Validator, Schema.org JSON-LD Generator, Court Fee Calculator, Jurisdiction Checker, and India Pincode Finder.',
    route: 'tools/',
    activeNav: 'tools',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'CheckNetSolution Free Interactive Tools',
        url: absoluteUrl('tools/'),
        description: 'Free browser-based SEO, AI discovery, Schema markup, civic, and everyday lookup utilities.'
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><span>Free Tools</span></nav>
    <span class="eyebrow">100% Free • ${TOOLS.length} Browser Tools</span>
    <h1>Interactive <span class="gradient-text">SEO, AI &amp; Utility Tools</span></h1>
    <p>No sign-ups, no usage caps, no backend tracking. Every checker, generator, and calculator runs fast directly in your browser.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px">
  <h2 style="font-family:var(--font-heading);font-size:1.4rem;margin:0 0 16px">SEO, AI Discovery &amp; Developer Tools</h2>
  <div class="grid-3" style="margin-bottom:40px">
    ${TOOLS.filter((t) => t.group === 'seo').map(renderToolCard).join('\n')}
  </div>

  <h2 style="font-family:var(--font-heading);font-size:1.4rem;margin:0 0 16px">Civic, Postal &amp; Everyday Utilities</h2>
  <div class="grid-4">
    ${TOOLS.filter((t) => t.group === 'utility').map(renderToolCard).join('\n')}
  </div>

  <div class="doc-card glass" style="max-width:100%;margin-top:36px">
    <div class="prose">
      <h2>Why Use Client-Side Browser Tools on CheckNetSolution?</h2>
      <p>Every utility in this hub is built for speed, accuracy, and privacy. Whether you need an <strong>AI search readiness checker</strong>, an <strong><code>llms.txt</code> and <code>llms-full.txt</code> generator</strong>, a <strong>Schema.org JSON-LD structured data builder</strong>, an official <strong>consumer court fee calculator</strong>, or an <strong>India Post PIN code lookup</strong>, all calculations, validations, checklists, and file exports execute directly on your device with instant copy and download controls.</p>
      <p>Developers, bloggers, and site owners use the SEO &amp; AI suite to strengthen <strong>Googlebot crawlability</strong>, <strong>Answer Engine Optimization (AEO)</strong>, and rich snippet eligibility, while everyday Indian users rely on the civic and postal tools to verify jurisdictions, statutory fees, and document readiness before submitting official applications.</p>
    </div>
  </div>
</section>`
  })
);

// New SEO Tool 1: All-in-One Checker (llms.txt, llms-full.txt, robots.txt, sitemap.xml, rss.xml)
writeFile(
  'tools/seo-audit-suite/index.html',
  renderLayout({
    title: 'Free llms.txt, llms-full.txt, robots.txt, sitemap.xml & RSS Checker',
    description: 'Validate llms.txt, llms-full.txt, robots.txt, sitemap.xml, and rss.xml in one click. Get a 0-100 SEO & AI readiness score and export Markdown or JSON audit reports.',
    route: 'tools/seo-audit-suite/',
    activeNav: 'tools',
    includeSeoToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'All-in-One SEO & AI File Checker',
        url: absoluteUrl('tools/seo-audit-suite/'),
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: 'What does this SEO & AI checker validate?', acceptedAnswer: { '@type': 'Answer', text: 'It checks robots.txt (crawl rules, sitemaps, AI bots), sitemap.xml (valid XML, lastmod, duplicates, HTTPS), llms.txt (H1, blockquote, Markdown links, token size), llms-full.txt (corpus size, HTML/entity leaks), and rss.xml (RSS 2.0 or Atom validity).' } },
          { '@type': 'Question', name: 'What if a website blocks CORS fetching?', acceptedAnswer: { '@type': 'Answer', text: 'The checker automatically tries public CORS relays and also provides a Paste Raw Content tab so you can validate any file instantly even if a server blocks browser requests.' } },
          { '@type': 'Question', name: 'Do I need both llms.txt and sitemap.xml?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. sitemap.xml helps traditional search engines like Google and Bing discover every indexable URL, while llms.txt gives AI assistants a concise, curated map of your most useful content.' } },
          { '@type': 'Question', name: 'Where should robots.txt, sitemap.xml, llms.txt, and rss.xml live?', acceptedAnswer: { '@type': 'Answer', text: 'All five files should be served directly at your domain root (for example https://yourdomain.com/robots.txt and https://yourdomain.com/llms.txt) with HTTP 200 status and plain text or XML content types.' } },
          { '@type': 'Question', name: 'Is my website data stored when I run an audit?', acceptedAnswer: { '@type': 'Answer', text: 'No. Everything executes directly in your browser. Nothing you paste or inspect is saved to any CheckNetSolution server.' } }
        ]
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>SEO &amp; AI File Checker</span></nav>
    <span class="eyebrow">5-in-1 Validator • Live URL or Paste</span>
    <h1>Check <span class="gradient-text">llms.txt, Sitemap, Robots &amp; RSS</span></h1>
    <p>Enter any website URL to audit all 5 SEO and AI-discovery files simultaneously with a 0-100 score, token counts, and downloadable Markdown/JSON reports.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px" id="seo-suite-tool">
  <div class="tool-shell glass">
    <div class="seo-tabs">
      <button type="button" class="seo-tab active" data-suite-tab="url">Check Live Website URL</button>
      <button type="button" class="seo-tab" data-suite-tab="paste">Paste Raw Content</button>
    </div>

    <div id="suite-url-panel">
      <label class="tool-label" for="suite-url">Website Origin / URL</label>
      <div class="po-search-row">
        <input id="suite-url" type="text" inputmode="url" class="input" placeholder="https://example.com" />
        <button type="button" class="btn btn-primary" id="suite-run-btn">Run 5-File Audit</button>
        <button type="button" class="btn btn-ghost" id="suite-clear-btn">Clear</button>
      </div>
      <p style="font-size:0.82rem;color:var(--text-soft);margin-top:10px;display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center">
        <span>Checks <code>/robots.txt</code>, <code>/sitemap.xml</code>, <code>/llms.txt</code>, <code>/llms-full.txt</code>, and <code>/rss.xml</code> in parallel.</span>
        <button type="button" id="suite-demo-btn" style="background:none;border:none;padding:0;color:var(--cyan);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer">Try CheckNetSolution example</button>
      </p>
    </div>

    <div id="suite-paste-panel" style="display:none">
      <div class="form-field">
        <label for="paste-type">File Type to Validate</label>
        <select id="paste-type" class="select" style="max-width:300px">
          <option value="llms">llms.txt</option>
          <option value="llmsFull">llms-full.txt</option>
          <option value="robots">robots.txt</option>
          <option value="sitemap">sitemap.xml</option>
          <option value="rss">rss.xml / Atom</option>
        </select>
      </div>
      <div class="form-field">
        <label for="paste-raw">Paste Raw File Content</label>
        <textarea id="paste-raw" rows="8" class="textarea" placeholder="Paste your llms.txt, robots.txt, sitemap.xml, or rss.xml content here…" style="font-family:var(--font-mono);font-size:0.84rem"></textarea>
      </div>
      <button type="button" class="btn btn-primary" id="paste-run-btn">Validate Content</button>
    </div>

    <div id="suite-status"></div>
    <div id="suite-output"></div>
  </div>

  <div class="tool-next-bar glass">
    <div><strong style="font-family:var(--font-heading)">Missing llms.txt or JSON-LD Schema?</strong><div style="font-size:0.88rem;color:var(--text-muted)">Generate clean, spec-compliant files in seconds with our companion free tools.</div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a href="${BASE}tools/llms-generator/" class="btn btn-primary btn-sm">Generate llms.txt →</a>
      <a href="${BASE}tools/rss-generator/" class="btn btn-secondary btn-sm">Generate rss.xml →</a>
      <a href="${BASE}tools/schema-generator/" class="btn btn-secondary btn-sm">Schema Generator →</a>
    </div>
  </div>

  <article class="doc-card glass" style="max-width:100%;margin-top:28px">
    <div class="prose">
      <h2>How to Use This 5-in-1 SEO &amp; AI File Checker</h2>
      <ol>
        <li><strong>Enter your root domain URL</strong> (for example <code>https://yourdomain.com</code>) in the Live Website URL tab and click <strong>Run 5-File Audit</strong>. You can also click <strong>Try CheckNetSolution example</strong> below the box to preview a live 100/100 audit.</li>
        <li><strong>Review the 0-100 readiness score</strong> for each file. Every card lists exact metrics (URL count, link count, token estimate, HTML leaks) plus actionable pass, warn, or fail notes.</li>
        <li><strong>Use Paste Raw Content mode</strong> if a firewall or CORS policy blocks live browser fetching, or if you want to validate a draft before uploading it.</li>
        <li><strong>Export your audit report</strong> as Markdown (<code>.md</code>) or JSON to share with developers, clients, or your SEO checklist.</li>
      </ol>

      <h2>What Each Root File Does &amp; Where to Place It</h2>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>File</th><th>Required Live URL</th><th>Primary Purpose</th><th>Audience</th></tr></thead>
          <tbody>
            <tr><td><code>robots.txt</code></td><td><code>/robots.txt</code></td><td>Controls crawl permissions, declares sitemap, and notes AI bot rules</td><td>Search &amp; AI crawlers</td></tr>
            <tr><td><code>sitemap.xml</code></td><td><code>/sitemap.xml</code></td><td>Lists canonical URLs with <code>lastmod</code> dates for fast indexing</td><td>Google, Bing, Yandex</td></tr>
            <tr><td><code>llms.txt</code></td><td><code>/llms.txt</code></td><td>Concise Markdown index summarizing key pages and documentation</td><td>AI assistants &amp; LLMs</td></tr>
            <tr><td><code>llms-full.txt</code></td><td><code>/llms-full.txt</code></td><td>Full plain-text knowledge corpus for single-prompt AI context</td><td>AI agents &amp; RAG</td></tr>
            <tr><td><code>rss.xml</code></td><td><code>/rss.xml</code></td><td>Syndication feed alerting readers and aggregators to new posts</td><td>RSS readers &amp; bots</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Common Audit Issues &amp; How to Fix Them</h2>
      <ul>
        <li><strong><code>Disallow: /</code> in <code>robots.txt</code>:</strong> Accidentally blocks every search engine from indexing your site. Change it to <code>Allow: /</code> for public sites and keep only private/admin folders disallowed.</li>
        <li><strong>XML syntax errors in <code>sitemap.xml</code> or <code>rss.xml</code>:</strong> Most often caused by unescaped ampersands (<code>&amp;</code>). Always encode <code>&amp;</code> as <code>&amp;amp;</code> inside XML text and URLs.</li>
        <li><strong>Missing <code>&lt;lastmod&gt;</code> dates or HTTP links:</strong> Update every sitemap URL to <code>https://</code> and include ISO dates (<code>YYYY-MM-DD</code>) so crawlers spot freshly updated pages quickly.</li>
        <li><strong>HTML tags or entities in <code>llms-full.txt</code>:</strong> Strip leftover <code>&lt;div&gt;</code>, <code>&lt;script&gt;</code>, and <code>&amp;nbsp;</code> tokens so LLMs waste fewer tokens on markup noise.</li>
      </ul>

      <h2>Where These Files Go on Popular Platforms</h2>
      <ul>
        <li><strong>GitHub Pages / Vite / React / Next.js:</strong> Save all five files inside your <code>public/</code> folder so they deploy directly to the domain root.</li>
        <li><strong>WordPress:</strong> Use an SEO plugin (Yoast, Rank Math) for <code>sitemap_index.xml</code> and <code>robots.txt</code>, and upload <code>llms.txt</code> / <code>llms-full.txt</code> to <code>public_html/</code> via File Manager or a plugin.</li>
        <li><strong>Netlify / Vercel / Cloudflare Pages:</strong> Place static files inside <code>public/</code> (or your configured publish directory).</li>
      </ul>

      <h2>Technical SEO, AEO &amp; GEO Readiness Explained</h2>
      <p>A modern website needs to satisfy both classic <strong>technical SEO</strong> crawlers (Googlebot, Bingbot) and modern <strong>Answer Engine Optimization (AEO)</strong> / <strong>Generative Engine Optimization (GEO)</strong> crawlers such as GPTBot, ClaudeBot, PerplexityBot, and Google-Extended. Running a regular <strong>crawlability check</strong> catches broken XML sitemap tags, accidental <code>noindex</code> or <code>Disallow</code> blocks, duplicate canonical URLs, and malformed RSS 2.0 or Atom feeds before rankings drop.</p>
      <p>Pairing an <strong>XML sitemap validator</strong> and <strong>robots.txt syntax tester</strong> with dedicated <strong>LLM discovery files</strong> ensures HTTP 200 status reliability, faster index discovery, and cleaner citations across both traditional search engine results pages (SERPs) and AI-powered answer engines.</p>

      <h2>Frequently Asked Questions</h2>
      <div class="faq-list">
        <details class="faq-item" open>
          <summary>What does this SEO &amp; AI checker validate?</summary>
          <div class="faq-answer">It checks <code>robots.txt</code> (crawl rules, sitemaps, AI bots), <code>sitemap.xml</code> (valid XML, <code>lastmod</code>, duplicates, HTTPS), <code>llms.txt</code> (H1, blockquote, Markdown links, token size), <code>llms-full.txt</code> (corpus size, HTML/entity leaks), and <code>rss.xml</code> (RSS 2.0 or Atom validity).</div>
        </details>
        <details class="faq-item">
          <summary>What if a website blocks CORS fetching?</summary>
          <div class="faq-answer">The checker automatically tries public CORS relays and also provides a <strong>Paste Raw Content</strong> tab so you can validate any file instantly even if a server blocks browser requests.</div>
        </details>
        <details class="faq-item">
          <summary>Do I need both llms.txt and sitemap.xml?</summary>
          <div class="faq-answer">Yes. <code>sitemap.xml</code> helps traditional search engines like Google and Bing discover every indexable URL, while <code>llms.txt</code> gives AI assistants a concise, curated map of your most useful content.</div>
        </details>
        <details class="faq-item">
          <summary>Where should robots.txt, sitemap.xml, llms.txt, and rss.xml live?</summary>
          <div class="faq-answer">All five files should be served directly at your domain root (for example <code>https://yourdomain.com/robots.txt</code> and <code>https://yourdomain.com/llms.txt</code>) with HTTP 200 status.</div>
        </details>
        <details class="faq-item">
          <summary>Is my website data stored when I run an audit?</summary>
          <div class="faq-answer">No. Everything executes directly in your browser. Nothing you paste or inspect is saved to any CheckNetSolution server.</div>
        </details>
      </div>
    </div>
  </article>
</section>`
  })
);

// New SEO Tool 2: llms.txt & llms-full.txt Generator
writeFile(
  'tools/llms-generator/index.html',
  renderLayout({
    title: 'Free llms.txt & llms-full.txt Generator (with Sitemap Import)',
    description: 'Generate llmstxt.org compliant llms.txt, llms-full.txt, and robots.txt snippets with live LLM token counts and one-click sitemap.xml import.',
    route: 'tools/llms-generator/',
    activeNav: 'tools',
    includeSeoToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'llms.txt & llms-full.txt Generator',
        url: absoluteUrl('tools/llms-generator/'),
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: 'What is the difference between llms.txt and llms-full.txt?', acceptedAnswer: { '@type': 'Answer', text: 'llms.txt is a short, curated Markdown table of contents linking to your most important pages. llms-full.txt contains the complete plain-text content of those pages so an AI model can read everything in a single prompt.' } },
          { '@type': 'Question', name: 'Where do I place llms.txt on my website?', acceptedAnswer: { '@type': 'Answer', text: 'Place both llms.txt and llms-full.txt at the root of your domain so they are accessible at https://yourdomain.com/llms.txt and https://yourdomain.com/llms-full.txt. In GitHub Pages, Vite, Next.js, or React projects, put them inside the public/ directory.' } },
          { '@type': 'Question', name: 'Does Google require llms.txt for SEO?', acceptedAnswer: { '@type': 'Answer', text: 'No. Google still relies primarily on HTML content, robots.txt, sitemap.xml, and structured data. However, llms.txt is a lightweight emerging standard (llmstxt.org) that helps AI assistants, coding agents, and research tools cite your site accurately.' } },
          { '@type': 'Question', name: 'How big should llms.txt be?', acceptedAnswer: { '@type': 'Answer', text: 'Keep llms.txt concise (ideally under 4,000 tokens) with clean H1, blockquote summary, and grouped Markdown links. Put longer prose and full article text inside llms-full.txt.' } },
          { '@type': 'Question', name: 'Can I add llms.txt on Google Blogger?', acceptedAnswer: { '@type': 'Answer', text: 'Google Blogger does not let you upload custom root .txt files directly. To host llms.txt and llms-full.txt at your domain root, migrate to a static host like GitHub Pages, Cloudflare Pages, or Netlify, or use a Cloudflare Worker route.' } }
        ]
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>llms.txt Generator</span></nav>
    <span class="eyebrow">AI Discovery • llmstxt.org Spec</span>
    <h1><span class="gradient-text">llms.txt &amp; llms-full.txt</span> Generator</h1>
    <p>Create clean Markdown indexes and full-text AI knowledge corpora for ChatGPT, Claude, Perplexity, and Gemini crawlers. Import URLs directly from any <code>sitemap.xml</code>.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px" id="llms-gen-tool">
  <div class="tool-shell glass">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px">
      <h2 style="font-family:var(--font-heading);font-size:1.28rem">1. Auto-Import from Website or Sitemap (Optional)</h2>
      <button type="button" class="btn btn-secondary btn-sm" id="lg-clear-btn">Clear Site</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 14px;margin-bottom:12px">
      <div class="seo-tabs" style="margin-bottom:0">
        <button type="button" class="seo-tab active" data-lg-import-mode="website">Website URL</button>
        <button type="button" class="seo-tab" data-lg-import-mode="sitemap">Sitemap XML</button>
      </div>
      <span style="font-size:0.84rem;color:var(--text-soft)">
        Or <button type="button" id="lg-load-cns" style="background:none;border:none;padding:0;color:var(--cyan);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer">try CheckNetSolution example</button>
      </span>
    </div>
    <div class="po-search-row" style="margin-bottom:10px">
      <input id="lg-import-url" type="text" inputmode="url" class="input" placeholder="https://yourdomain.com (or domain.com)" />
      <button type="button" class="btn btn-primary" id="lg-import-btn">Import Website</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:22px">
      <label style="display:flex;align-items:flex-start;gap:8px;font-size:0.88rem;line-height:1.45;color:var(--text-muted);cursor:pointer">
        <input type="checkbox" id="lg-fetch-meta" checked style="accent-color:var(--cyan);margin-top:3px;flex-shrink:0" />
        <span>Auto-fetch meta descriptions &amp; titles from each page (also fills Site Details from homepage)</span>
      </label>
      <div id="lg-import-status" style="font-size:0.84rem;color:var(--text-soft)" aria-live="polite"></div>
    </div>

    <h2 style="font-family:var(--font-heading);font-size:1.28rem;margin-bottom:14px">2. Site Details</h2>
    <div class="grid-2">
      <div class="form-field"><label for="lg-name">Site / Project Name</label><input id="lg-name" class="input" value="My Website" /></div>
      <div class="form-field"><label for="lg-url">Base URL</label><input id="lg-url" class="input" value="https://example.com" /></div>
    </div>
    <div class="grid-2">
      <div class="form-field"><label for="lg-desc">Short Summary (Blockquote)</label><input id="lg-desc" class="input" value="Concise description of what your website, docs, or product offers." /></div>
      <div class="form-field"><label for="lg-section">Section Heading (H2)</label><input id="lg-section" class="input" value="Key Pages" /></div>
    </div>
    <label style="display:flex;align-items:flex-start;gap:8px;font-size:0.9rem;line-height:1.45;margin-bottom:22px;cursor:pointer">
      <input type="checkbox" id="lg-include-full" checked style="accent-color:var(--cyan);margin-top:3px;flex-shrink:0" />
      <span>Link to <code>/llms-full.txt</code> inside <code>llms.txt</code></span>
    </label>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:10px">
      <h2 style="font-family:var(--font-heading);font-size:1.28rem">3. Pages &amp; Links</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-secondary btn-sm" id="lg-fetch-meta-btn">Fetch Meta Descriptions</button>
        <button type="button" class="btn btn-secondary btn-sm" id="lg-add-row">+ Add Page Row</button>
      </div>
    </div>
    <div id="lg-rows"></div>

    <div class="form-field" style="margin-top:20px">
      <label for="lg-full-notes">Optional Extra Plain-Text Content for <code>llms-full.txt</code></label>
      <textarea id="lg-full-notes" rows="4" class="textarea" placeholder="Paste FAQs, product overview, or plain-text docs to include in llms-full.txt…"></textarea>
    </div>
  </div>

  <div class="tool-shell glass">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px">
      <h2 style="font-family:var(--font-heading);font-size:1.28rem">Generated Output</h2>
      <div id="lg-stats" style="display:flex;flex-wrap:wrap;gap:8px"></div>
    </div>
    <div class="seo-tabs">
      <button type="button" class="seo-tab active" data-lg-tab="llms">llms.txt</button>
      <button type="button" class="seo-tab" data-lg-tab="full">llms-full.txt</button>
      <button type="button" class="seo-tab" data-lg-tab="robots">robots.txt Snippet</button>
    </div>
    <pre class="code-out" id="lg-out-llms"></pre>
    <pre class="code-out" id="lg-out-full" style="display:none"></pre>
    <pre class="code-out" id="lg-out-robots" style="display:none"></pre>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">
      <button type="button" class="btn btn-primary btn-sm" id="lg-copy-llms">Copy llms.txt</button>
      <button type="button" class="btn btn-secondary btn-sm" id="lg-dl-llms">Download llms.txt</button>
      <button type="button" class="btn btn-primary btn-sm" id="lg-copy-full">Copy llms-full.txt</button>
      <button type="button" class="btn btn-secondary btn-sm" id="lg-dl-full">Download llms-full.txt</button>
      <button type="button" class="btn btn-ghost btn-sm" id="lg-copy-robots">Copy robots.txt</button>
    </div>
  </div>

  <div class="tool-next-bar glass">
    <div><strong style="font-family:var(--font-heading)">Ready to Test Your Live Files?</strong><div style="font-size:0.88rem;color:var(--text-muted)">Validate your generated llms.txt, sitemap, robots, and RSS feed together.</div></div>
    <a href="${BASE}tools/seo-audit-suite/" class="btn btn-primary btn-sm">Open 5-in-1 Checker →</a>
  </div>

  <article class="doc-card glass" style="max-width:100%;margin-top:28px">
    <div class="prose">
      <h2>What Is <code>llms.txt</code> vs <code>llms-full.txt</code>?</h2>
      <p>The <strong><code>llms.txt</code> standard</strong> (proposed at <code>llmstxt.org</code>) gives AI assistants and language models a clean, Markdown-formatted map of your website instead of forcing them to parse navigation bars, ads, and scripts.</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>File</th><th>Best For</th><th>Recommended Size</th><th>Content Format</th></tr></thead>
          <tbody>
            <tr><td><code>llms.txt</code></td><td>Quick discovery, routing &amp; citations</td><td>Under ~4,000 tokens</td><td>H1 title, blockquote summary, H2 sections, Markdown links</td></tr>
            <tr><td><code>llms-full.txt</code></td><td>Deep Q&amp;A, RAG &amp; single-prompt reading</td><td>10k to 100k tokens</td><td>Full plain-text articles/docs separated by <code>---</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>How to Use This Generator</h2>
      <ol>
        <li><strong>Option A (Fastest):</strong> Paste your live <code>sitemap.xml</code> URL and click <strong>Import from Sitemap</strong> to auto-fill page links (up to 25 URLs).</li>
        <li><strong>Option B (Manual):</strong> Enter your site name, base URL, blockquote summary, and add key pages with crisp 1-line descriptions.</li>
        <li><strong>Add extra plain text</strong> (FAQs, policies, or documentation) in the optional box to enrich <code>llms-full.txt</code>.</li>
        <li><strong>Check the live score &amp; token badges</strong>, then switch tabs to copy or download <code>llms.txt</code>, <code>llms-full.txt</code>, and the matching <code>robots.txt</code> discovery snippet.</li>
      </ol>

      <h2>Where to Place <code>llms.txt</code> &amp; <code>llms-full.txt</code> on Your Website</h2>
      <p>Both files must be served directly at your <strong>domain root</strong> so crawlers find them at <code>https://yourdomain.com/llms.txt</code> and <code>https://yourdomain.com/llms-full.txt</code>:</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Platform / Framework</th><th>Exact Folder or Method</th><th>Notes</th></tr></thead>
          <tbody>
            <tr><td><strong>GitHub Pages / Vite</strong></td><td><code>public/llms.txt</code> &amp; <code>public/llms-full.txt</code></td><td>Copied automatically to <code>dist/</code> root during build</td></tr>
            <tr><td><strong>Next.js / Astro / React</strong></td><td><code>public/llms.txt</code></td><td>Served statically at <code>/llms.txt</code></td></tr>
            <tr><td><strong>Plain HTML Hosting (cPanel)</strong></td><td><code>public_html/llms.txt</code></td><td>Upload alongside <code>index.html</code></td></tr>
            <tr><td><strong>WordPress</strong></td><td>Root <code>public_html/</code> or plugin</td><td>Use File Manager/SFTP or a dedicated <code>llms.txt</code> plugin</td></tr>
            <tr><td><strong>Netlify / Vercel / Cloudflare</strong></td><td><code>public/</code> publish folder</td><td>Ensure Content-Type is <code>text/plain; charset=utf-8</code></td></tr>
            <tr><td><strong>Google Blogger</strong></td><td>Not natively supported at root</td><td>Requires migrating to GitHub Pages/static hosting or a proxy worker</td></tr>
          </tbody>
        </table>
      </div>

      <h2>How to Reference Them in <code>robots.txt</code></h2>
      <p>Copy the snippet from the <strong>robots.txt Snippet</strong> tab above and append the discovery comments at the bottom of your <code>robots.txt</code>:</p>
      <pre class="code-out">User-agent: *
Allow: /

Sitemap: https://yourdomain.com/sitemap.xml

# LLM Discovery
# https://yourdomain.com/llms.txt
# https://yourdomain.com/llms-full.txt</pre>

      <h2>Best Practices for Better AI &amp; Search Visibility</h2>
      <ul>
        <li><strong>Write clear, factual summaries:</strong> Avoid marketing fluff; state exactly what problem each page solves.</li>
        <li><strong>Keep URLs canonical &amp; HTTPS:</strong> Always link to final <code>https://</code> URLs with no redirects.</li>
        <li><strong>Update after major launches:</strong> Whenever you add new guides or tools, regenerate or automate both files during your build step (just like CheckNetSolution does with Node.js on GitHub Pages).</li>
        <li><strong>Verify after publishing:</strong> Open your URLs in a browser and run our <a href="${BASE}tools/seo-audit-suite/">5-in-1 SEO &amp; AI File Checker</a> to confirm 100/100 formatting.</li>
      </ul>

      <h2>Why AI Search, RAG &amp; Answer Engines Use Markdown Indexes</h2>
      <p>Language models operate within fixed <strong>context windows</strong> and <strong>token budgets</strong>. Parsing raw HTML full of scripts, CSS, sidebars, and cookie banners wastes tokens and lowers answer accuracy. An <strong>AI-readable Markdown site directory</strong> (following the <strong>llmstxt.org specification</strong>) delivers high-signal summaries alongside clean UTF-8 plain text suited for <strong>Retrieval-Augmented Generation (RAG)</strong>, coding assistants, and research agents.</p>
      <p>Using <strong>sitemap-to-llms conversion</strong> keeps your <strong>plain-text knowledge base</strong> aligned with canonical URLs, boosting <strong>AI search visibility</strong> across ChatGPT, Claude, Perplexity, and Gemini while supporting automated CI/CD builds on static hosts like GitHub Pages, Netlify, and Cloudflare Pages.</p>

      <h2>Frequently Asked Questions</h2>
      <div class="faq-list">
        <details class="faq-item" open>
          <summary>What is the difference between llms.txt and llms-full.txt?</summary>
          <div class="faq-answer"><code>llms.txt</code> is a short, curated Markdown table of contents linking to your most important pages. <code>llms-full.txt</code> contains the complete plain-text content of those pages so an AI model can read everything in a single prompt.</div>
        </details>
        <details class="faq-item">
          <summary>Where do I place llms.txt on my website?</summary>
          <div class="faq-answer">Place both files at your domain root (<code>https://yourdomain.com/llms.txt</code> and <code>/llms-full.txt</code>). On GitHub Pages, Vite, Next.js, or React, save them inside the <code>public/</code> directory.</div>
        </details>
        <details class="faq-item">
          <summary>Does Google require llms.txt for SEO?</summary>
          <div class="faq-answer">No. Google still relies primarily on HTML content, <code>robots.txt</code>, <code>sitemap.xml</code>, and structured data. However, <code>llms.txt</code> is a lightweight standard that helps AI assistants, coding agents, and research tools understand and cite your site accurately.</div>
        </details>
        <details class="faq-item">
          <summary>How big should llms.txt be?</summary>
          <div class="faq-answer">Keep <code>llms.txt</code> concise (under ~4,000 tokens) with an H1 heading, blockquote summary, and grouped Markdown links. Place longer plain-text articles inside <code>llms-full.txt</code>.</div>
        </details>
        <details class="faq-item">
          <summary>Can I add llms.txt on Google Blogger?</summary>
          <div class="faq-answer">Google Blogger does not let you upload custom root <code>.txt</code> files directly. To host <code>llms.txt</code> and <code>llms-full.txt</code> at your domain root, migrate to a static host like GitHub Pages, Cloudflare Pages, or Netlify.</div>
        </details>
      </div>
    </div>
  </article>
</section>`
  })
);

// New SEO Tool 3: Schema.org JSON-LD Markup Generator
writeFile(
  'tools/schema-generator/index.html',
  renderLayout({
    title: 'Free Schema.org JSON-LD Markup Generator (6 Types)',
    description: 'Generate valid Google-ready JSON-LD structured data for Article, FAQPage, WebApplication, HowTo, Organization, and BreadcrumbList schemas.',
    route: 'tools/schema-generator/',
    activeNav: 'tools',
    includeSeoToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Schema.org JSON-LD Generator',
        url: absoluteUrl('tools/schema-generator/'),
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: 'Where should I paste generated JSON-LD schema markup?', acceptedAnswer: { '@type': 'Answer', text: 'Paste the full <script type="application/ld+json"> block inside your HTML <head> section (or before </body>). Keep it accurate to the visible content on the same page.' } },
          { '@type': 'Question', name: 'Why does Google recommend JSON-LD over Microdata?', acceptedAnswer: { '@type': 'Answer', text: 'JSON-LD keeps structured data cleanly separated from your HTML layout, making it easier to generate, maintain, validate, and debug without risking broken page styling.' } },
          { '@type': 'Question', name: 'Can I put multiple schema blocks on one page?', acceptedAnswer: { '@type': 'Answer', text: 'Yes. For example, a tutorial page commonly includes Article, BreadcrumbList, and FAQPage JSON-LD blocks as long as each describes content visible to users on that page.' } },
          { '@type': 'Question', name: 'How do I test if my schema markup is valid?', acceptedAnswer: { '@type': 'Answer', text: 'After adding the snippet to your page, test the URL or code using Google Rich Results Test (search.google.com/test/rich-results) or the Schema.org Validator.' } },
          { '@type': 'Question', name: 'Does adding schema guarantee rich snippets in Google?', acceptedAnswer: { '@type': 'Answer', text: 'No. Valid structured data makes your page eligible for rich results and helps Google and AI systems understand your entities, but Google decides when to display enhanced snippets.' } }
        ]
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>Schema Generator</span></nav>
    <span class="eyebrow">Rich Results • Structured Data</span>
    <h1>Schema.org <span class="gradient-text">JSON-LD Generator</span></h1>
    <p>Build clean, valid structured data markup for Google Search and AI engines. Supports 6 popular schema types with instant copy and <code>.jsonld</code> export.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px" id="schema-gen-tool">
  <div class="contact-grid">
    <div class="tool-shell glass">
      <div class="form-field">
        <label for="sg-type">Choose Schema Type</label>
        <select id="sg-type" class="select">
          <option value="Article">Article / BlogPosting</option>
          <option value="FAQPage">FAQPage (Accordion Rich Snippet)</option>
          <option value="WebApplication">WebApplication / Tool</option>
          <option value="HowTo">HowTo (Step-by-Step Guide)</option>
          <option value="Organization">Organization (Brand &amp; sameAs)</option>
          <option value="BreadcrumbList">BreadcrumbList</option>
        </select>
      </div>
      <div id="sg-fields"></div>
    </div>

    <div class="tool-shell glass" style="align-self:start">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px">
        <h2 style="font-family:var(--font-heading);font-size:1.22rem">JSON-LD Output</h2>
        <div id="sg-status"></div>
      </div>
      <p style="font-size:0.84rem;color:var(--text-muted)">Paste this snippet inside your page's <code>&lt;head&gt;</code> tag.</p>
      <pre class="code-out" id="sg-output"></pre>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px">
        <button type="button" class="btn btn-primary btn-sm" id="sg-copy-btn">Copy &lt;script&gt; Tag</button>
        <button type="button" class="btn btn-secondary btn-sm" id="sg-dl-btn">Download .jsonld</button>
        <a href="https://search.google.com/test/rich-results" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Google Rich Results Test ↗</a>
      </div>
    </div>
  </div>

  <article class="doc-card glass" style="max-width:100%;margin-top:28px">
    <div class="prose">
      <h2>Which Schema Type Should You Choose?</h2>
      <p>Structured data (<strong>Schema.org JSON-LD</strong>) helps Google Search, Bing, and AI answer engines understand exactly what a page represents instead of guessing from raw HTML.</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Schema Type</th><th>Best Used On</th><th>SEO / Rich Result Benefit</th></tr></thead>
          <tbody>
            <tr><td><code>Article</code></td><td>Blog posts, tutorials, news guides</td><td>Shows headline, author, publish date &amp; image signals</td></tr>
            <tr><td><code>FAQPage</code></td><td>Pages with visible Q&amp;A sections</td><td>Helps search engines &amp; AI quote exact answers</td></tr>
            <tr><td><code>WebApplication</code></td><td>Calculators, checkers &amp; online tools</td><td>Identifies page as a free/paid interactive utility</td></tr>
            <tr><td><code>HowTo</code></td><td>Step-by-step instructional guides</td><td>Clarifies sequential steps cleanly for crawlers</td></tr>
            <tr><td><code>Organization</code></td><td>Homepage &amp; About page</td><td>Strengthens brand identity &amp; <code>sameAs</code> links</td></tr>
            <tr><td><code>BreadcrumbList</code></td><td>All inner posts, tools &amp; categories</td><td>Clean site hierarchy path in search snippets</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Where to Paste the Generated JSON-LD Code</h2>
      <ul>
        <li><strong>Static HTML / GitHub Pages / Vite:</strong> Paste the entire <code>&lt;script type="application/ld+json"&gt;...&lt;/script&gt;</code> block inside the page's <code>&lt;head&gt;</code> tag.</li>
        <li><strong>WordPress:</strong> Add it using a custom HTML block, header injection plugin, or your SEO plugin's custom schema field (avoid duplicating schema already output by Yoast or Rank Math).</li>
        <li><strong>Google Blogger:</strong> Paste post-specific markup inside the post's <strong>HTML view</strong>, or place sitewide <code>Organization</code> schema inside <strong>Theme → Edit HTML</strong> above <code>&lt;/head&gt;</code>.</li>
        <li><strong>Next.js / React:</strong> Inject the JSON string inside a <code>&lt;script type="application/ld+json" dangerouslySetInnerHTML=... /&gt;</code> element or your metadata helper.</li>
      </ul>

      <h2>How to Test &amp; Avoid Common Mistakes</h2>
      <ul>
        <li><strong>Validate before indexing:</strong> Click <strong>Google Rich Results Test ↗</strong> above and paste your live URL or code snippet to verify zero critical errors.</li>
        <li><strong>Match visible content:</strong> Only mark up facts, FAQs, steps, and ratings that visitors can actually read on that page.</li>
        <li><strong>Use absolute HTTPS URLs:</strong> Always include <code>https://</code> in <code>url</code>, <code>image</code>, <code>logo</code>, and <code>item</code> fields.</li>
        <li><strong>Avoid duplicate conflicting blocks:</strong> Do not paste two different <code>Article</code> or <code>Organization</code> definitions with conflicting names on the same page.</li>
      </ul>

      <h2>Semantic SEO, Entity Signals &amp; Rich Snippet Eligibility</h2>
      <p>Beyond basic keywords, Google relies on <strong>entity disambiguation</strong> and <strong>Knowledge Graph signals</strong> to connect your brand, author, articles, and free tools. Clean <strong>JSON-LD structured data</strong> outperforms legacy Microdata and RDFa because it stays decoupled from layout markup and maps key properties explicitly (<code>headline</code>, <code>datePublished</code>, <code>dateModified</code>, <code>mainEntity</code>, and <code>itemListElement</code>).</p>
      <p>Adding accurate <code>Organization</code> <code>sameAs</code> profiles reinforces <strong>E-E-A-T trust signals</strong>, while valid <code>FAQPage</code>, <code>HowTo</code>, <code>BreadcrumbList</code>, and <code>WebApplication</code> markup improves <strong>SERP click-through rate (CTR)</strong> and machine readability across both Google Rich Results and AI answer engines.</p>

      <h2>Frequently Asked Questions</h2>
      <div class="faq-list">
        <details class="faq-item" open>
          <summary>Where should I paste generated JSON-LD schema markup?</summary>
          <div class="faq-answer">Paste the full <code>&lt;script type="application/ld+json"&gt;</code> block inside your HTML <code>&lt;head&gt;</code> section (or before <code>&lt;/body&gt;</code>). Keep it accurate to the visible content on the same page.</div>
        </details>
        <details class="faq-item">
          <summary>Why does Google recommend JSON-LD over Microdata?</summary>
          <div class="faq-answer">JSON-LD keeps structured data cleanly separated from your HTML layout, making it easier to generate, maintain, validate, and debug without risking broken page styling.</div>
        </details>
        <details class="faq-item">
          <summary>Can I put multiple schema blocks on one page?</summary>
          <div class="faq-answer">Yes. For example, a tutorial page commonly includes <code>Article</code>, <code>BreadcrumbList</code>, and <code>FAQPage</code> JSON-LD blocks as long as each describes content visible to users on that page.</div>
        </details>
        <details class="faq-item">
          <summary>How do I test if my schema markup is valid?</summary>
          <div class="faq-answer">After adding the snippet to your page, test the URL or code using <strong>Google Rich Results Test</strong> or the Schema.org Validator.</div>
        </details>
        <details class="faq-item">
          <summary>Does adding schema guarantee rich snippets in Google?</summary>
          <div class="faq-answer">No. Valid structured data makes your page eligible for rich results and helps Google and AI systems understand your entities, while Google decides when to display enhanced snippets.</div>
        </details>
      </div>
    </div>
  </article>
</section>`
  })
);

// New SEO Tool 4: RSS 2.0 & Atom 1.0 Feed Generator
writeFile(
  'tools/rss-generator/index.html',
  renderLayout({
    title: 'Free RSS 2.0 & Atom Feed Generator (with Auto-Import)',
    description: 'Generate valid rss.xml and atom.xml feeds from any website URL or sitemap.xml with auto-fetched descriptions, publish dates, HTML discovery tags, and live 0-100 validation.',
    route: 'tools/rss-generator/',
    activeNav: 'tools',
    includeSeoToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'RSS 2.0 & Atom Feed Generator',
        url: absoluteUrl('tools/rss-generator/'),
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: 'What is the difference between RSS 2.0 and Atom 1.0?', acceptedAnswer: { '@type': 'Answer', text: 'Both are XML syndication formats supported by modern feed readers, aggregators, and newsletters. RSS 2.0 uses <channel> and <item> with RFC-822 dates, while Atom 1.0 uses <feed> and <entry> with ISO-8601 dates.' } },
          { '@type': 'Question', name: 'Where should I upload rss.xml on my website?', acceptedAnswer: { '@type': 'Answer', text: 'Place rss.xml (and optionally atom.xml) at your domain root so it is reachable at https://yourdomain.com/rss.xml. In GitHub Pages, Vite, Next.js, or React projects, save it inside the public/ folder.' } },
          { '@type': 'Question', name: 'How do browsers and feed readers discover my RSS feed?', acceptedAnswer: { '@type': 'Answer', text: 'Add the <link rel="alternate" type="application/rss+xml" ...> tag from the HTML Discovery Tag tab inside the <head> section of your website pages.' } },
          { '@type': 'Question', name: 'Why does Auto-Import pull dates from sitemap.xml?', acceptedAnswer: { '@type': 'Answer', text: 'Many static and CMS sitemaps already list <lastmod> dates alongside every URL. The generator reuses those dates (and falls back to article meta tags when available) so your feed gets valid <pubDate> values automatically.' } },
          { '@type': 'Question', name: 'Does rss.xml help SEO and AI discovery?', acceptedAnswer: { '@type': 'Answer', text: 'While not a direct ranking factor, a clean RSS feed speeds up fresh content discovery for aggregators, Google News/Discover tools, newsletter automations, and AI research bots.' } }
        ]
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>RSS Feed Generator</span></nav>
    <span class="eyebrow">Syndication • RSS 2.0 &amp; Atom 1.0</span>
    <h1>Free <span class="gradient-text">RSS 2.0 &amp; Atom</span> Feed Generator</h1>
    <p>Build valid <code>rss.xml</code> and <code>atom.xml</code> feeds in seconds. Auto-import pages from any website URL or <code>sitemap.xml</code> with descriptions, dates, and live 0–100 validation.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px" id="rss-gen-tool">
  <div class="tool-shell glass">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px">
      <h2 style="font-family:var(--font-heading);font-size:1.28rem">1. Auto-Import from Website or Sitemap (Optional)</h2>
      <button type="button" class="btn btn-secondary btn-sm" id="rg-clear-btn">Clear Site</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 14px;margin-bottom:12px">
      <div class="seo-tabs" style="margin-bottom:0">
        <button type="button" class="seo-tab active" data-rg-import-mode="website">Website URL</button>
        <button type="button" class="seo-tab" data-rg-import-mode="sitemap">Sitemap XML</button>
      </div>
      <span style="font-size:0.84rem;color:var(--text-soft)">
        Or <button type="button" id="rg-load-cns" style="background:none;border:none;padding:0;color:var(--cyan);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer">try CheckNetSolution example</button>
      </span>
    </div>
    <div class="po-search-row" style="margin-bottom:10px">
      <input id="rg-import-url" type="text" inputmode="url" class="input" placeholder="https://yourdomain.com (or domain.com)" />
      <button type="button" class="btn btn-primary" id="rg-import-btn">Import Website</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:22px">
      <label style="display:flex;align-items:flex-start;gap:8px;font-size:0.88rem;line-height:1.45;color:var(--text-muted);cursor:pointer">
        <input type="checkbox" id="rg-fetch-meta" checked style="accent-color:var(--cyan);margin-top:3px;flex-shrink:0" />
        <span>Auto-fetch meta descriptions, titles &amp; publish dates from each page</span>
      </label>
      <div id="rg-import-status" style="font-size:0.84rem;color:var(--text-soft)" aria-live="polite"></div>
    </div>

    <h2 style="font-family:var(--font-heading);font-size:1.28rem;margin-bottom:14px">2. Feed Channel Details</h2>
    <div class="grid-2">
      <div class="form-field"><label for="rg-title">Site / Feed Title</label><input id="rg-title" class="input" value="My Website" /></div>
      <div class="form-field"><label for="rg-url">Website Base URL</label><input id="rg-url" class="input" value="https://example.com" /></div>
    </div>
    <div class="grid-2">
      <div class="form-field"><label for="rg-feed-url">Self Feed URL (<code>rss.xml</code>)</label><input id="rg-feed-url" class="input" value="https://example.com/rss.xml" /></div>
      <div class="form-field"><label for="rg-lang">Language Code</label><input id="rg-lang" class="input" value="en-us" placeholder="en-us" /></div>
    </div>
    <div class="form-field">
      <label for="rg-desc">Channel Description</label>
      <input id="rg-desc" class="input" value="Latest articles, guides, and practical updates." />
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:22px 0 12px">
      <h2 style="font-family:var(--font-heading);font-size:1.28rem">3. Feed Items / Posts</h2>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="btn btn-secondary btn-sm" id="rg-fetch-meta-btn">Fetch Meta &amp; Dates</button>
        <button type="button" class="btn btn-secondary btn-sm" id="rg-add-item">+ Add Item</button>
      </div>
    </div>
    <div id="rg-items"></div>
  </div>

  <div class="tool-shell glass">
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;margin-bottom:14px">
      <h2 style="font-family:var(--font-heading);font-size:1.28rem">Generated Feed Output</h2>
      <div id="rg-stats" style="display:flex;flex-wrap:wrap;gap:8px"></div>
    </div>
    <div class="seo-tabs">
      <button type="button" class="seo-tab active" data-rg-tab="rss">RSS 2.0 (rss.xml)</button>
      <button type="button" class="seo-tab" data-rg-tab="atom">Atom 1.0 (atom.xml)</button>
      <button type="button" class="seo-tab" data-rg-tab="head">HTML &lt;head&gt; Tag</button>
    </div>
    <pre class="code-out" id="rg-out-rss"></pre>
    <pre class="code-out" id="rg-out-atom" style="display:none"></pre>
    <pre class="code-out" id="rg-out-head" style="display:none"></pre>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">
      <button type="button" class="btn btn-primary btn-sm" id="rg-copy-rss">Copy rss.xml</button>
      <button type="button" class="btn btn-secondary btn-sm" id="rg-dl-rss">Download rss.xml</button>
      <button type="button" class="btn btn-primary btn-sm" id="rg-copy-atom">Copy atom.xml</button>
      <button type="button" class="btn btn-secondary btn-sm" id="rg-dl-atom">Download atom.xml</button>
      <button type="button" class="btn btn-ghost btn-sm" id="rg-copy-head">Copy &lt;link&gt; Tags</button>
    </div>
  </div>

  <div class="tool-next-bar glass">
    <div><strong style="font-family:var(--font-heading)">Ready to Test Your Live Feed?</strong><div style="font-size:0.88rem;color:var(--text-muted)">Validate your generated rss.xml together with sitemap.xml, robots.txt, and llms.txt.</div></div>
    <a href="${BASE}tools/seo-audit-suite/" class="btn btn-primary btn-sm">Open 5-in-1 Checker →</a>
  </div>

  <article class="doc-card glass" style="max-width:100%;margin-top:28px">
    <div class="prose">
      <h2>RSS 2.0 vs Atom 1.0: Which Feed Should You Host?</h2>
      <p>Both formats are valid XML syndication standards supported by Feedly, Inoreader, Zapier, Make, Substack, and email-to-RSS automations. Hosting <strong>RSS 2.0</strong> at <code>/rss.xml</code> works everywhere, and adding <strong>Atom 1.0</strong> at <code>/atom.xml</code> covers readers that prefer ISO-8601 timestamps.</p>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Format</th><th>Root Element</th><th>Date Format</th><th>Typical URL</th></tr></thead>
          <tbody>
            <tr><td><strong>RSS 2.0</strong></td><td><code>&lt;rss&gt;&lt;channel&gt;</code></td><td>RFC-822 (<code>Mon, 22 Dec 2026 ... GMT</code>)</td><td><code>/rss.xml</code></td></tr>
            <tr><td><strong>Atom 1.0</strong></td><td><code>&lt;feed xmlns="..."&gt;</code></td><td>ISO-8601 (<code>2026-12-22T00:00:00.000Z</code>)</td><td><code>/atom.xml</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>Where to Upload <code>rss.xml</code> &amp; <code>atom.xml</code></h2>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Platform / Framework</th><th>Location</th><th>Notes</th></tr></thead>
          <tbody>
            <tr><td><strong>GitHub Pages / Vite / React</strong></td><td><code>public/rss.xml</code></td><td>Copied automatically to root during build</td></tr>
            <tr><td><strong>Next.js / Astro</strong></td><td><code>public/rss.xml</code></td><td>Served statically at <code>/rss.xml</code></td></tr>
            <tr><td><strong>Plain HTML (cPanel)</strong></td><td><code>public_html/rss.xml</code></td><td>Upload beside <code>index.html</code></td></tr>
            <tr><td><strong>WordPress</strong></td><td>Built-in at <code>/feed/</code></td><td>Already generated automatically by WordPress</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Frequently Asked Questions</h2>
      <div class="faq-list">
        <details class="faq-item" open>
          <summary>What is the difference between RSS 2.0 and Atom 1.0?</summary>
          <div class="faq-answer">Both are XML syndication formats supported by modern feed readers and automations. RSS 2.0 uses <code>&lt;channel&gt;</code> and <code>&lt;item&gt;</code> with RFC-822 dates, while Atom 1.0 uses <code>&lt;feed&gt;</code> and <code>&lt;entry&gt;</code> with ISO-8601 dates.</div>
        </details>
        <details class="faq-item">
          <summary>Where should I upload rss.xml on my website?</summary>
          <div class="faq-answer">Place <code>rss.xml</code> at your domain root (<code>https://yourdomain.com/rss.xml</code>). On GitHub Pages, Vite, Next.js, or React, save it inside the <code>public/</code> directory.</div>
        </details>
        <details class="faq-item">
          <summary>How do browsers and feed readers discover my RSS feed?</summary>
          <div class="faq-answer">Paste the <code>&lt;link rel="alternate" type="application/rss+xml" ...&gt;</code> snippet from the <strong>HTML &lt;head&gt; Tag</strong> tab inside your site's <code>&lt;head&gt;</code> section.</div>
        </details>
        <details class="faq-item">
          <summary>Why does Auto-Import pull dates from sitemap.xml?</summary>
          <div class="faq-answer">Most sitemaps include <code>&lt;lastmod&gt;</code> dates. The generator reuses those dates (and falls back to article meta tags when present) to produce valid <code>&lt;pubDate&gt;</code> entries automatically.</div>
        </details>
        <details class="faq-item">
          <summary>Does rss.xml help SEO and AI discovery?</summary>
          <div class="faq-answer">While not a direct ranking factor, a valid RSS feed helps aggregators, news tools, newsletter workflows, and AI crawlers discover freshly published pages quickly.</div>
        </details>
      </div>
    </div>
  </article>
</section>`
  })
);

// Tool 1: Fee Calculator
writeFile(
  'tools/fee-calculator/index.html',
  renderLayout({
    title: 'Consumer Court Fee Calculator (G.S.R. 892(E))',
    description: 'Instantly calculate official District, State, or National Consumer Commission filing fees in India under Gazette Notification G.S.R. 892(E).',
    route: 'tools/fee-calculator/',
    activeNav: 'tools',
    includeToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Consumer Court Fee Calculator (G.S.R. 892(E))',
        url: absoluteUrl('tools/fee-calculator/'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>Court Fee Calculator</span></nav>
    <span class="eyebrow">Official G.S.R. 892(E) Schedule</span>
    <h1>Consumer Court <span class="gradient-text">Fee Calculator</span></h1>
    <p>Enter the total value of goods or services paid as consideration to immediately see your commission tier and exact e-Jagriti filing fee.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px;max-width:920px">
  ${renderFeeCalculatorWidget(false)}
  <h2 style="font-family:var(--font-heading);margin:32px 0 12px">Full Official Fee Schedule Reference</h2>
  ${FEE_TABLE_HTML}
  <div class="doc-card glass" style="max-width:100%;margin-top:26px">
    <div class="prose">
      <h2>How Pecuniary Jurisdiction &amp; Consideration Paid Work</h2>
      <p>Under the <strong>Consumer Protection Act, 2019</strong> and Government of India Gazette Notification <strong>G.S.R. 892(E)</strong>, both your <strong>commission tier</strong> (District Commission / DCDRC, State Commission / SCDRC, or National Commission / NCDRC) and your statutory filing fee are determined by the <strong>value of goods or services paid as consideration</strong>, not by the extra compensation or mental-agony amount you claim.</p>
      <ul>
        <li><strong>Up to ₹5,00,000 (Five Lakh):</strong> NIL (zero rupee) filing fee at the District Commission.</li>
        <li><strong>₹5 Lakh to ₹50 Lakh:</strong> Nominal slab fee between ₹200 and ₹1,000 paid digitally via the e-Jagriti checkout gateway.</li>
        <li><strong>₹50 Lakh to ₹2 Crore:</strong> State Consumer Disputes Redressal Commission (₹2,000 to ₹2,500).</li>
        <li><strong>Above ₹2 Crore:</strong> National Consumer Disputes Redressal Commission (₹3,000 to ₹7,500).</li>
      </ul>
    </div>
  </div>
  <p style="margin-top:18px;color:var(--text-muted)">Need the complete written breakdown? Read <a href="${BASE}posts/consumer-court-fee-schedule-india/">Demystifying Consumer Court Fees in India →</a></p>
  <div class="tool-next-bar glass">
    <div><strong style="font-family:var(--font-heading)">Next Recommended Step</strong><div style="font-size:0.88rem;color:var(--text-muted)">Verify your District Commission locality and copy the exact court header.</div></div>
    <a href="${BASE}tools/jurisdiction-checker/" class="btn btn-primary btn-sm">Open Jurisdiction Checker →</a>
  </div>
  ${DISCLAIMER_HTML}
</section>`
  })
);

// Tool 2: Jurisdiction Checker
writeFile(
  'tools/jurisdiction-checker/index.html',
  renderLayout({
    title: 'Mumbai Suburban Consumer Court Jurisdiction Checker',
    description: 'Check whether your Mumbai locality falls under Mumbai Suburban (Bandra East) or South Mumbai Consumer Commission, and copy the exact court header.',
    route: 'tools/jurisdiction-checker/',
    activeNav: 'tools',
    includeToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Mumbai Suburban Consumer Court Jurisdiction Checker',
        url: absoluteUrl('tools/jurisdiction-checker/'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>Jurisdiction Checker</span></nav>
    <span class="eyebrow">Bandra East vs South Mumbai</span>
    <h1>Mumbai Suburban <span class="gradient-text">Jurisdiction Checker</span></h1>
    <p>Type or pick your locality to verify which District Commission to select on e-Jagriti and copy the properly formatted complaint header.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px;max-width:920px">
  <div class="tool-shell glass" id="jurisdiction-tool">
    <label class="tool-label" for="jur-input">Search Locality / Area Name</label>
    <input type="text" id="jur-input" class="input" placeholder="e.g., Andheri, Borivali, Ghatkopar, Chembur, Dadar, Colaba…" />
    <div class="chip-row">
      ${['Bandra East', 'Andheri', 'Borivali', 'Ghatkopar', 'Mulund', 'Chembur', 'Powai', 'Dadar', 'Colaba', 'Fort'].map((l) => `<button type="button" class="chip" data-locality="${l}">${l}</button>`).join('')}
    </div>
    <div id="jur-result"></div>
  </div>
  <figure class="article-figure">
    <button type="button" class="figure-zoom-btn" data-lightbox-src="${BASE}images/mumbai-suburban-court.jpg" data-lightbox-caption="Mumbai Suburban District Collector Office & Consumer Court complex, Bandra East">
      <img src="${BASE}images/mumbai-suburban-court.jpg" alt="Mumbai Suburban District Consumer Court building at Bandra East" loading="lazy" />
      <span class="zoom-hint">Click to zoom</span>
    </button>
    <figcaption>Mumbai Suburban District Collector Office administrative building, Bandra East</figcaption>
  </figure>
  <div class="doc-card glass" style="max-width:100%;margin-top:24px">
    <div class="prose">
      <h2>Territorial Jurisdiction Under the Consumer Protection Act, 2019</h2>
      <p>Choosing the right District Commission prevents immediate scrutiny reverts on e-Jagriti. Under Section 34 of the Act, you may generally file where the <strong>complainant resides or personally works for gain</strong>, where the <strong>opposite party's registered office or branch operates</strong>, or where the <strong>cause of action</strong> (purchase, payment, delivery, or deficiency) wholly or partly arose.</p>
      <p>In Greater Mumbai, the <strong>Mumbai Suburban District Commission (Bandra East)</strong> covers the Western Suburban line (Bandra to Dahisar), Eastern Suburban belt (Kurla to Mulund), and South-East Suburban zone (Chembur, Govandi, Mankhurd). Island city localities such as Colaba, Fort, CST, Byculla, Dadar, and Worli fall under the <strong>South Mumbai District Commission</strong>. Nearby cities such as Thane, Navi Mumbai, Kalyan, and Vasai-Virar have their own separate District Commissions.</p>
    </div>
  </div>
  <p style="color:var(--text-muted)">Read the full field guide: <a href="${BASE}posts/understanding-mumbai-suburban-consumer-court-jurisdiction/">Understanding Mumbai Suburban Consumer Court Jurisdiction →</a></p>
  <div class="tool-next-bar glass">
    <div><strong style="font-family:var(--font-heading)">Next Recommended Step</strong><div style="font-size:0.88rem;color:var(--text-muted)">Track all 5 mandatory PDFs and formatting checks before submitting on e-Jagriti.</div></div>
    <a href="${BASE}tools/filing-checklist/" class="btn btn-primary btn-sm">Open Filing Checklist →</a>
  </div>
  ${DISCLAIMER_HTML}
</section>`
  })
);

// Tool 3: Filing Checklist & Revert Reply Builder
const CHECKLIST_GROUPS = [
  {
    title: '1. The 5-Document Mandatory e-Jagriti Kit',
    items: [
      ['doc-index', 'Master Index Page', 'Lists every document packet with sub-section page numbers (e.g., Synopsis – Page 1, Proforma – 1–3).'],
      ['doc-proforma', 'Proforma for Filing Consumer Complaint', 'Filled completely with no blank lines (use "N/A" where not applicable) and accurate claim totals.'],
      ['doc-synopsis', 'Synopsis / Gist of Complaint (1 Page)', 'Concise chronological list of dates: purchase, defect, complaint, legal notice, and relief claimed.'],
      ['doc-memo', 'Memo of Parties (Address Sheet)', 'Verified legal names, postal addresses, PIN codes, emails, and mobile numbers for both sides.'],
      ['doc-complaint', 'Main Complaint + Notarised Affidavit', 'Includes First Page Half Sheet, Statement of Claim, Verification, and Notary-stamped Affidavit.']
    ]
  },
  {
    title: '2. Formatting & Scrutiny Compliance Checks',
    items: [
      ['fmt-font', 'Times New Roman, Font Size 14', 'Standard typography expected by Mumbai Suburban Commission registry.'],
      ['fmt-margins', 'Binding Margin & Top Stamp Blank Space', 'Sufficient left margin and top blank allocation on Page 1 for court stamps.'],
      ['fmt-size', 'Every PDF Under 10 MB & Legible', 'Compressed, clear, readable scans of invoices, receipts, and chat/email screenshots.'],
      ['fmt-prefix', 'Corner Prefix Tags Written', 'e.g., "Complaint – Page 1", "LOD – Page 1", "Exh. A – Page 1" instead of bare continuous numbers.'],
      ['fmt-juris', 'Exact Jurisdiction & Fee Verified', 'Header matches Bandra East (Suburban) and statutory fee paid online (₹0 up to ₹5 Lakh).']
    ]
  }
];

writeFile(
  'tools/filing-checklist/index.html',
  renderLayout({
    title: 'e-Jagriti Filing Checklist & Revert Reply Builder',
    description: 'Track your 5-document consumer complaint kit with persistent local progress and generate copy-ready scrutiny revert replies for the e-Jagriti portal.',
    route: 'tools/filing-checklist/',
    activeNav: 'tools',
    includeToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'e-Jagriti Filing Checklist & Revert Reply Builder',
        url: absoluteUrl('tools/filing-checklist/'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>Filing Checklist</span></nav>
    <span class="eyebrow">Auto-Saved Locally</span>
    <h1>e-Jagriti <span class="gradient-text">Filing Checklist &amp; Reply Builder</span></h1>
    <p>Check off every item before clicking submit on e-Jagriti. Your progress saves automatically in this browser.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px;max-width:920px" id="checklist-tool">
  <div class="tool-shell glass">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <h2 style="font-family:var(--font-heading);font-size:1.3rem">Pre-Submission Readiness</h2>
      <button type="button" class="btn btn-ghost btn-sm" id="chk-reset">Reset Checklist</button>
    </div>
    <div class="progress-wrap">
      <div class="progress-head">
        <span id="chk-count">0 of 10 completed</span>
        <span id="chk-pct" style="color:var(--cyan)">0%</span>
      </div>
      <div class="progress-track"><div class="progress-fill" id="chk-fill"></div></div>
    </div>
    ${CHECKLIST_GROUPS.map(
      (g) => `
    <div class="checklist-group">
      <h3>${g.title}</h3>
      ${g.items
        .map(
          ([id, title, desc]) => `
      <label class="check-item">
        <input type="checkbox" data-check-id="${id}" />
        <div>
          <div class="check-title">${title}</div>
          <div class="check-desc">${desc}</div>
        </div>
      </label>`
        )
        .join('\n')}
    </div>`
    ).join('\n')}
  </div>

  <div class="tool-shell glass">
    <span class="pill pill-amber" style="margin-bottom:10px">Bonus Utility</span>
    <h2 style="font-family:var(--font-heading);font-size:1.35rem;margin-bottom:8px">e-Jagriti Revert Reply Generator</h2>
    <p style="color:var(--text-muted);font-size:0.94rem">Got a "Reverted" status? Pick the scrutiny remark you received and copy a clean, polite reply template for the portal's Reply box.</p>
    <div class="chip-row">
      <button type="button" class="chip active" data-revert-type="format">Proper Format / Font 14</button>
      <button type="button" class="chip" data-revert-type="jurisdiction">Jurisdiction Clarification</button>
      <button type="button" class="chip" data-revert-type="legible">Blurry / Illegible Scans</button>
      <button type="button" class="chip" data-revert-type="affidavit">Notarised Affidavit Missing</button>
    </div>
    <div class="copy-box" id="revert-reply-out"></div>
    <button type="button" class="btn btn-primary btn-sm" id="copy-revert-reply" style="margin-top:12px">Copy Reply Text</button>
  </div>
  <div class="doc-card glass" style="max-width:100%;margin-top:24px">
    <div class="prose">
      <h2>Clearing e-Jagriti Scrutiny Objections as a Party-in-Person</h2>
      <p>When filing a consumer complaint online without an advocate (<strong>party-in-person / pro se filing</strong>), the registry's scrutiny cell verifies document readability, formatting standards (such as <strong>Times New Roman 14pt</strong>, left binding margin, and top stamp space), PDF file size limits (under <strong>10 MB</strong>), modular <strong>sub-section pagination prefix tags</strong>, and a properly stamped <strong>notarised verification affidavit</strong>.</p>
      <p>If your application status changes to <strong>Reverted</strong>, never create a duplicate filing. Edit your existing case, replace only the flagged PDF or field, paste a clear single-paragraph clarification into the portal Reply box, and resubmit cleanly.</p>
    </div>
  </div>
  <div class="tool-next-bar glass">
    <div><strong style="font-family:var(--font-heading)">Need Pre-Formatted Templates?</strong><div style="font-size:0.88rem;color:var(--text-muted)">Explore the optional 5-file Word (.docx) bundle or read our complete no-lawyer guide.</div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a href="${BASE}posts/file-ejagriti-consumer-complaint-mumbai-suburban-without-lawyer/" class="btn btn-secondary btn-sm">Read Full Guide</a>
      <a href="${SITE.bundleUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-emerald btn-sm">Get Word Bundle (${SITE.bundlePrice}) →</a>
    </div>
  </div>
  ${DISCLAIMER_HTML}
</section>`
  })
);

// Tool 4: Rescued & Upgraded India Pincode Finder
writeFile(
  'tools/pincode-finder/index.html',
  renderLayout({
    title: 'India Pincode Finder: Search Post Office by PIN or Area',
    description: 'Free India Pincode Finder tool. Instantly search any 6-digit Indian PIN code or area name to find post office branch, district, state, and delivery status.',
    route: 'tools/pincode-finder/',
    activeNav: 'tools',
    includeToolsJs: true,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'India Pincode Finder',
        url: absoluteUrl('tools/pincode-finder/'),
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }
      }
    ],
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><a href="${BASE}tools/">Tools</a><span class="sep">/</span><span>India Pincode Finder</span></nav>
    <span class="eyebrow">All India • Instant Lookup</span>
    <h1>India <span class="gradient-text">Pincode Finder</span></h1>
    <p>Search any 6-digit Indian PIN code or locality name for official post office branch, district, state, division, and delivery status. Handy for couriers, KYC forms, and official addresses.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px;max-width:940px">
  <div class="tool-shell glass" id="pincode-tool">
    <div class="po-tabs">
      <button type="button" class="po-tab active" id="po-tab-pin">Search by PIN Code</button>
      <button type="button" class="po-tab" id="po-tab-area">Search by Area / City</button>
    </div>
    <div class="po-search-row">
      <input type="text" id="po-query" class="input" maxlength="6" placeholder="Enter 6-digit PIN code (e.g., 400051)" />
      <button type="button" class="btn btn-primary" id="po-search-btn">Search</button>
    </div>
    <div class="chip-row" style="margin-bottom:8px">
      <span style="font-size:0.8rem;color:var(--text-soft);align-self:center">Try:</span>
      <button type="button" class="chip" data-preset-pin="400051" data-preset-mode="pin">400051 (Bandra E)</button>
      <button type="button" class="chip" data-preset-pin="400066" data-preset-mode="pin">400066 (Borivali E)</button>
      <button type="button" class="chip" data-preset-pin="400053" data-preset-mode="pin">400053 (Andheri W)</button>
      <button type="button" class="chip" data-preset-pin="110001" data-preset-mode="pin">110001 (New Delhi)</button>
      <button type="button" class="chip" data-preset-pin="560001" data-preset-mode="pin">560001 (Bengaluru)</button>
    </div>
    <div class="chip-row" id="po-recent" style="margin-top:4px;margin-bottom:0"></div>
    <div id="po-status"></div>
    <div class="po-results" id="po-results"></div>
  </div>

  <div class="doc-card glass" style="max-width:100%;margin-top:24px">
    <div class="prose">
      <h2>Indian Postal Zones Overview</h2>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>First Digit</th><th>Postal Zone</th><th>States / Union Territories Covered</th></tr></thead>
          <tbody>
            <tr><td><strong>1</strong></td><td>Northern Zone</td><td>Delhi, Haryana, Punjab, Himachal Pradesh, J&amp;K, Ladakh, Chandigarh</td></tr>
            <tr><td><strong>2</strong></td><td>Northern Zone</td><td>Uttar Pradesh, Uttarakhand</td></tr>
            <tr><td><strong>3</strong></td><td>Western Zone</td><td>Rajasthan, Gujarat, Daman &amp; Diu, Dadra &amp; Nagar Haveli</td></tr>
            <tr><td><strong>4</strong></td><td>Western Zone</td><td>Maharashtra, Goa, Madhya Pradesh, Chhattisgarh</td></tr>
            <tr><td><strong>5</strong></td><td>Southern Zone</td><td>Telangana, Andhra Pradesh, Karnataka</td></tr>
            <tr><td><strong>6</strong></td><td>Southern Zone</td><td>Tamil Nadu, Kerala, Puducherry, Lakshadweep</td></tr>
            <tr><td><strong>7</strong></td><td>Eastern Zone</td><td>West Bengal, Odisha, North-East States, Andaman &amp; Nicobar Islands</td></tr>
            <tr><td><strong>8</strong></td><td>Eastern Zone</td><td>Bihar, Jharkhand</td></tr>
            <tr><td><strong>9</strong></td><td>APS Zone</td><td>Army Postal Service (APS) &amp; Field Post Offices (FPO)</td></tr>
          </tbody>
        </table>
      </div>
      <h2>Understanding HO, SO &amp; BO</h2>
      <p><strong>HO</strong> stands for Head Office (the main district office), <strong>SO</strong> for Sub Office (reporting to a Head Office), and <strong>BO</strong> for Branch Office (serving rural areas). A <strong>Delivery</strong> office dispatches mail directly to recipients, whereas a <strong>Non-Delivery</strong> office accepts bookings while a nearby parent office handles delivery.</p>
      <h2>Why Accurate PIN Codes Matter for Official Forms &amp; Couriers</h2>
      <p>India's 6-digit <strong>Postal Index Number (PIN)</strong> directory prevents misrouted speed post deliveries, rejected banking KYC updates, GST/address mismatches, and incorrect <strong>Memo of Parties</strong> respondent addresses when serving legal notices or filing online consumer complaints. Every lookup includes postal division, region, district, state, and delivery branch type across all 28 states, 8 union territories, and the Army Postal Service (Zone 9).</p>
    </div>
  </div>
</section>`
  })
);

// =========================================================================
// 5. About, Contact & 4 Legal Policy Pages
// =========================================================================
const getPage = (route) => pages.find((p) => p.route === route);

writeFile(
  'about/index.html',
  renderLayout({
    title: 'About Us & Editorial Standards',
    description: 'Learn about CheckNetSolution, our mission, founder Balachandar Nadar, and our field-tested editorial verification standards.',
    route: 'about/',
    activeNav: 'about',
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><span>About Us</span></nav>
    <span class="eyebrow">Transparency &amp; Field Experience</span>
    <h1>Practical Guides Built from <span class="gradient-text">Real-World Experience</span></h1>
    <p>${SITE.tagline}</p>
  </div>
</section>
<section class="container">
  <div class="doc-card glass">
    <div class="prose">
      ${getPage('about')?.html || ''}
      <h2>Our Editorial Standards</h2>
      <div class="grid-2" style="margin:18px 0">
        <div class="result-tile"><strong>01. Field Tested</strong><p style="margin:6px 0 0;font-size:0.88rem;color:var(--text-muted)">Every guide is verified against real workflows, live tools, portal screenshots, and practical testing before publication.</p></div>
        <div class="result-tile"><strong>02. Actionable Formats</strong><p style="margin:6px 0 0;font-size:0.88rem;color:var(--text-muted)">We provide clear previews, copyable templates, checklists, and optional Word document kits.</p></div>
        <div class="result-tile"><strong>03. Clear Disclaimers</strong><p style="margin:6px 0 0;font-size:0.88rem;color:var(--text-muted)">We clearly distinguish educational guidance from formal legal advice by a registered advocate.</p></div>
        <div class="result-tile"><strong>04. Fast &amp; Accessible</strong><p style="margin:6px 0 0;font-size:0.88rem;color:var(--text-muted)">Static HTML hosted on GitHub Pages with Dark/Light reading modes, print support, and zero bloat.</p></div>
      </div>
      <h2>Editorial Scope &amp; Technical Methodology</h2>
      <p>CheckNetSolution is built as a long-term <strong>multi-domain digital resource</strong> spanning Indian civic and consumer rights workflows, free browser-based <strong>technical SEO and AI-discovery tools</strong> (<code>llms.txt</code>, <code>sitemap.xml</code>, <code>robots.txt</code>, <code>rss.xml</code>, JSON-LD Schema), postal lookup utilities, and practical software/networking troubleshooting. Guides prioritize primary sources, real screenshots, transparent disclaimers, and client-side privacy so readers can solve problems accurately without paywalls or cluttered pop-ups.</p>
      <h2>Meet the Founder</h2>
      <div class="result-tile" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <div class="author-avatar" style="width:52px;height:52px;font-size:1.1rem">BN</div>
        <div>
          <strong style="font-size:1.05rem">${SITE.author.name}</strong>
          <div style="font-size:0.84rem;color:var(--cyan)">${SITE.author.role} • ${SITE.author.location}</div>
          <p style="margin:6px 0 0;font-size:0.9rem;color:var(--text-muted)">${SITE.author.bio}</p>
          <a href="${SITE.author.linkedin}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="margin-top:10px">Connect on LinkedIn →</a>
        </div>
      </div>
    </div>
  </div>
</section>`
  })
);

writeFile(
  'contact/index.html',
  renderLayout({
    title: 'Contact Us',
    description: 'Reach CheckNetSolution for template delivery support, feedback, or guide corrections.',
    route: 'contact/',
    activeNav: 'contact',
    body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><span>Contact</span></nav>
    <span class="eyebrow">Direct Support</span>
    <h1>Get in <span class="gradient-text">Touch</span></h1>
    <p>Questions about a guide, spotted an error, need help with a download, or want to suggest a new topic (tech, networking, tools, or civic guides)? We respond within 24–48 business hours.</p>
  </div>
</section>
<section class="container" style="padding-bottom:64px">
  <div class="contact-grid">
    <div class="tool-shell glass">
      <span class="pill pill-cyan" style="margin-bottom:12px">Official Email</span>
      <h2 style="font-family:var(--font-heading);font-size:1.4rem;margin-bottom:10px">${SITE.email}</h2>
      <p style="color:var(--text-muted);font-size:0.94rem;margin-bottom:18px">For fastest support with bundle downloads, please include your Peerseek transaction receipt or email ID.</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px">
        <a href="mailto:${SITE.email}" class="btn btn-primary">Send Email Directly</a>
        <button type="button" class="btn btn-secondary" data-copy-email="${SITE.email}">Copy Email</button>
      </div>
      <div class="callout" style="margin-top:22px">
        <strong>📍 Based in:</strong> Mumbai, Maharashtra, India<br/>
        <strong>⏱ Typical reply:</strong> Within 24–48 business hours
      </div>
    </div>
    <div class="tool-shell glass">
      <h2 style="font-family:var(--font-heading);font-size:1.3rem;margin-bottom:14px">Compose a Message</h2>
      <form id="contact-form">
        <div class="form-field">
          <label for="c-name">Your Name</label>
          <input id="c-name" type="text" class="input" required placeholder="e.g., Rohan Deshmukh" />
        </div>
        <div class="form-field">
          <label for="c-email">Your Email</label>
          <input id="c-email" type="email" class="input" required placeholder="you@example.com" />
        </div>
        <div class="form-field">
          <label for="c-topic">Topic</label>
          <select id="c-topic" class="select">
            <option>Suggest a New Topic / Problem Guide</option>
            <option>e-Jagriti Guide Question</option>
            <option>Format Bundle / Download Support</option>
            <option>Report a Correction</option>
            <option>General / Partnership Inquiry</option>
          </select>
        </div>
        <div class="form-field">
          <label for="c-msg">Message</label>
          <textarea id="c-msg" rows="4" class="textarea" required placeholder="Describe your question or issue…"></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Open Prefilled Email →</button>
      </form>
    </div>
  </div>
</section>`
  })
);

for (const route of ['privacy-policy', 'terms', 'refund-policy', 'disclaimer']) {
  const pg = getPage(route);
  if (!pg) continue;

  let bodyHtml = pg.html.replaceAll('{{BASE}}', BASE).replace(/\[\[[A-Z_]+\]\]/g, '').trim();
  if (route === 'privacy-policy') {
    bodyHtml += `<h2>7. Google Analytics (GA4)</h2><p>We use Google Analytics 4 (Measurement ID: <code>${SITE.ga4Id}</code>) on the live domain to understand anonymous, aggregate traffic patterns such as page views and popular guides. Analytics helps us improve content quality and usability. You can block analytics tracking via your browser settings or the Google Analytics Opt-out Browser Add-on.</p>`;
  } else if (route === 'disclaimer') {
    bodyHtml = `
<p><strong>Effective Date:</strong> December 21, 2026</p>
<h2>1. General Informational &amp; Educational Purpose</h2>
<p>All articles, tutorials, checklists, calculators, and digital resources published on <strong>${SITE.name}</strong> across technology, networking, digital utilities, governance, consumer rights, and everyday problem solving are provided strictly for general educational and informational purposes. Nothing on this site constitutes formal legal, financial, statutory, or certified professional advice.</p>
<h2>2. No Official or Government Affiliation</h2>
<p><strong>${SITE.name}</strong> is an independent publisher. We are not a law firm, advocate, or agency, and we have no affiliation, partnership, or endorsement from the Mumbai Suburban District Consumer Disputes Redressal Commission, any District/State/National Commission, the e-Jagriti portal, India Post, or any government department.</p>
<h2>3. Accuracy of Tools, Third-Party APIs &amp; Technical Guides</h2>
<p>Free browser tools (such as the Fee Calculator, Jurisdiction Checker, Filing Checklist, and India Pincode Finder) and technical walkthroughs are provided on an "as-is" basis. Government fee notifications, portal interfaces, filing norms, software versions, and third-party public directories (such as India Post APIs) can change without notice. Always confirm current details with the official source before submitting forms, making payments, or applying system changes.</p>
<h2>4. Optional Digital Templates &amp; Outcome Limitations</h2>
<p>Any optional downloadable document bundles (such as e-Jagriti Word templates) are sold strictly as structural layout aids. Purchasing or using a template does not guarantee acceptance, admission, registration, or any specific outcome by a scrutiny officer, registry, or commission. Users remain responsible for verifying and customizing all facts, evidence, and applicable requirements for their own situation.</p>
<h2>5. Advertising, External Links &amp; Disclosures</h2>
<p>${SITE.name} may display contextual third-party advertisements served by Google AdSense and include links to external websites or payment gateways (such as Peerseek). We do not control the content, availability, privacy practices, or terms of external websites. Ad placements are managed separately from editorial content and optional digital products.</p>
<h2>6. Corrections, Copyright &amp; Grievance Contact</h2>
<p>If you spot an outdated step, factual error, broken tool, or believe any content infringes your copyright or privacy rights, please email <a href="mailto:${SITE.email}">${SITE.email}</a> or use our <a href="${BASE}contact/">Contact page</a>. We review correction notices within 24 to 48 business hours. Internal feedback notices are for editorial audit purposes and do not constitute formal legal service.</p>
<h2>7. Limitation of Liability</h2>
<p>To the maximum extent permitted by applicable law, ${SITE.name} and its maintainers shall not be liable for any direct, indirect, incidental, or consequential losses, filing delays, rejections, fees, or damages resulting from your use of, or reliance on, any guide, tool, external link, or downloadable template on this website.</p>`;
  }

  writeFile(
    `${route}/index.html`,
    renderLayout({
      title: pg.title,
      description: `${pg.title} for ${SITE.name}.`,
      route: `${route}/`,
      body: `
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb"><a href="${BASE}">Home</a><span class="sep">/</span><span>${pg.title}</span></nav>
    <span class="eyebrow">Policy Document</span>
    <h1>${pg.title}</h1>
    <p>Last updated ${route === 'disclaimer' ? '21 Dec 2026' : pg.updatedFormatted}</p>
  </div>
</section>
<section class="container">
  <div class="doc-card glass">
    <div class="prose">${bodyHtml}</div>
  </div>
</section>`
    })
  );
}

// =========================================================================
// 6. Custom 404 Page (for GitHub Pages)
// =========================================================================
writeFile(
  '404.html',
  renderLayout({
    title: 'Page Not Found (404)',
    description: 'The requested page could not be found on CheckNetSolution.',
    route: '404.html',
    robots: 'noindex',
    body: `
<section class="hero" style="min-height:60vh;display:flex;align-items:center">
  <div class="container">
    <span class="eyebrow">Error 404</span>
    <h1>Oops! Problem <span class="gradient-text">Not Found</span></h1>
    <p class="hero-sub">The page you are looking for may have moved during our migration from Blogger to GitHub Pages. Use search or jump back to our guides and tools.</p>
    <div class="hero-cta">
      <a href="${BASE}" class="btn btn-primary btn-lg">Return Home</a>
      <a href="${BASE}articles/" class="btn btn-secondary btn-lg">Browse All Guides</a>
      <button type="button" class="btn btn-ghost btn-lg" data-open-search>Search Site (Ctrl+K)</button>
    </div>
  </div>
</section>`
  })
);

// =========================================================================
// 7. Legacy Blogger & Old Vite Redirects (Zero Broken Links!)
// =========================================================================
function writeRedirect(relPath, targetRoute, label) {
  const dest = `${BASE}${targetRoute.replace(/^\/+/, '')}`;
  writeFile(
    relPath,
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Redirecting to ${escapeAttr(label)}…</title>
  <link rel="canonical" href="${absoluteUrl(targetRoute)}" />
  <meta http-equiv="refresh" content="0; url=${dest}" />
  <meta name="robots" content="noindex" />
  <script>location.replace(${JSON.stringify(dest)});</script>
</head>
<body style="font-family:sans-serif;padding:40px;text-align:center">
  <p>Moved to <a href="${dest}">${label}</a>…</p>
</body>
</html>`
  );
}

for (const post of posts) {
  const cleanLegacy = post.legacyPath.replace(/^\/+/, '');
  writeRedirect(cleanLegacy, `posts/${post.slug}/`, post.title);
}
for (const pg of pages) {
  const cleanLegacy = pg.legacyPath.replace(/^\/+/, '');
  writeRedirect(cleanLegacy, `${pg.route}/`, pg.title);
}
// Old Vite flat filenames -> new clean directory routes
writeRedirect('articles.html', 'articles/', 'All Guides');
writeRedirect('about.html', 'about/', 'About Us');
writeRedirect('article-ejagriti.html', 'posts/file-ejagriti-consumer-complaint-mumbai-suburban-without-lawyer/', 'e-Jagriti Complaint Guide');
writeRedirect('article-ejagriti-fees.html', 'posts/consumer-court-fee-schedule-india/', 'e-Jagriti Court Fees Guide');

// =========================================================================
// 8. Search Index, Sitemap, RSS Feed, Robots, llms.txt & llms-full.txt
// =========================================================================
const searchIndex = [
  ...posts.map((p) => ({
    title: p.title,
    description: p.excerpt,
    url: `posts/${p.slug}/`,
    type: 'Guide',
    tags: `${p.category} ${p.labels.join(' ')}`
  })),
  ...TOOLS.map((t) => ({
    title: t.title,
    description: t.shortDesc,
    url: `tools/${t.slug}/`,
    type: 'Tool',
    tags: `${t.badge} ${t.stats} calculator checker finder`
  })),
  { title: 'About Us & Editorial Standards', description: 'Mission, founder Balachandar Nadar, and editorial pillars.', url: 'about/', type: 'Page', tags: 'about author founder' },
  { title: 'Contact CheckNetSolution', description: `Email ${SITE.email} for support or feedback.`, url: 'contact/', type: 'Page', tags: 'contact email support' }
];
writeFile('public/search-index.json', JSON.stringify(searchIndex, null, 2));

const allRoutes = [
  { loc: '', priority: '1.0', lastmod: '2026-12-21' },
  { loc: 'articles/', priority: '0.9', lastmod: '2026-12-21' },
  { loc: 'tools/', priority: '0.9', lastmod: '2026-12-21' },
  ...TOOLS.map((t) => ({ loc: `tools/${t.slug}/`, priority: '0.85', lastmod: '2026-12-21' })),
  ...posts.map((p) => ({ loc: `posts/${p.slug}/`, priority: '0.85', lastmod: p.updated.slice(0, 10) })),
  { loc: 'about/', priority: '0.7', lastmod: '2026-12-21' },
  { loc: 'contact/', priority: '0.6', lastmod: '2026-12-21' },
  { loc: 'privacy-policy/', priority: '0.4', lastmod: '2026-11-04' },
  { loc: 'terms/', priority: '0.4', lastmod: '2026-11-04' },
  { loc: 'refund-policy/', priority: '0.4', lastmod: '2026-11-04' },
  { loc: 'disclaimer/', priority: '0.4', lastmod: '2026-11-04' }
];

writeFile(
  'public/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes.map((r) => `  <url><loc>${absoluteUrl(r.loc)}</loc><lastmod>${r.lastmod}</lastmod><priority>${r.priority}</priority></url>`).join('\n')}
</urlset>`
);

writeFile(
  'public/rss.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${SITE.name}</title>
    <link>${SITE.url}/</link>
    <description>${escapeAttr(SITE.description)}</description>
    <language>en-IN</language>
    <atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml"/>
${posts
  .slice()
  .sort((a, b) => new Date(b.published) - new Date(a.published))
  .map(
    (p) => `    <item>
      <title>${escapeAttr(p.title)}</title>
      <link>${absoluteUrl(`posts/${p.slug}/`)}</link>
      <guid>${absoluteUrl(`posts/${p.slug}/`)}</guid>
      <pubDate>${new Date(p.published).toUTCString()}</pubDate>
      <description>${escapeAttr(p.excerpt)}</description>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>`
);

writeFile(
  'public/robots.txt',
  `User-agent: *
Allow: /

Sitemap: ${SITE.url}/sitemap.xml

# LLM Discovery
# ${SITE.url}/llms.txt
# ${SITE.url}/llms-full.txt
`
);

writeFile(
  'public/llms.txt',
  `# ${SITE.name}

> ${SITE.description}

## Interactive Tools
${TOOLS.map((t) => `- [${t.title}](${absoluteUrl(`tools/${t.slug}/`)}): ${t.shortDesc}`).join('\n')}

## Guides (${posts.length})
${posts.map((p) => `- [${p.title}](${absoluteUrl(`posts/${p.slug}/`)}): ${p.excerpt}`).join('\n')}

## Policies & Info
- [About](${absoluteUrl('about/')})
- [Contact](${absoluteUrl('contact/')})
- [Full Corpus](${absoluteUrl('llms-full.txt')})
`
);

function htmlToPlainText(rawHtml = '') {
  return rawHtml
    .replace(/\[\[[A-Z_]+\]\]/g, '')
    .replace(/<span class="zoom-hint">[\s\S]*?<\/span>/gi, '')
    .replace(/<figure[\s\S]*?<figcaption>([\s\S]*?)<\/figcaption>[\s\S]*?<\/figure>/gi, '\n[Image: $1]\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n\n### $1\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n\n#### $1\n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '\n- $1')
    .replace(/<\/(p|blockquote|ul|ol|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

writeFile(
  'public/llms-full.txt',
  `# ${SITE.name} - Full Knowledge Corpus\n\n> ${SITE.description}\n\n${posts
    .map((p) => {
      const faqBlock = p.faqs.length
        ? `\n\n### Frequently Asked Questions\n` + p.faqs.map((f) => `\n**Q: ${f.q}**\nA: ${f.a}`).join('\n')
        : '';
      return `## ${p.title}\nURL: ${absoluteUrl(`posts/${p.slug}/`)}\nPublished: ${p.publishedFormatted}\nDescription: ${p.description}\n\n${htmlToPlainText(p.html)}${faqBlock}\n`;
    })
    .join('\n---\n\n')}`
);

console.log(`Generated complete site with BASE="${BASE}":`);
console.log(`  - ${posts.length} full article pages`);
console.log(`  - ${TOOLS.length} interactive tool pages + tools hub`);
console.log(`  - ${pages.length} info/legal pages + homepage + catalog + 404`);
console.log(`  - ${posts.length + pages.length + 4} legacy redirect pages`);
console.log(`  - search-index.json, sitemap.xml, rss.xml, robots.txt, llms.txt, llms-full.txt`);
