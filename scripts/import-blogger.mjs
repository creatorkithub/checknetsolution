import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { POST_META_OVERRIDES, SERIES_ORDER } from '../src/data/site.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const exportDir =
  'C:\\Users\\Lenovo\\.gemini\\antigravity\\brain\\94d0e028-9436-45dd-bc09-0f1f12ce6395\\scratch\\exported_posts';

const manifest = JSON.parse(
  fs.readFileSync(path.join(exportDir, 'manifest.json'), 'utf8').replace(/^\uFEFF/, '')
);

// Map Blogger CDN image URLs -> local optimized image assets
const IMAGE_MAP = [
  {
    match: /IMG_20261019_102558_2732\.jpg/i,
    src: 'images/mumbai-suburban-court.jpg',
    alt: 'Mumbai Suburban District Consumer Disputes Redressal Commission building at Bandra East',
    caption: 'Mumbai Suburban District Collector Office & Consumer Court complex, Bandra East'
  },
  {
    match: /Revert(%20|\s)mail\.PNG/i,
    src: 'images/ejagriti-revert-email.png',
    alt: 'e-Jagriti Case Reverted notification email from helpdesk-ejagriti@nic.in',
    caption: 'Example e-Jagriti "Case Reverted" notification email sent by the NIC helpdesk'
  },
  {
    match: /Consumer(%20|\s)Court(%20|\s)of(%20|\s)India(%20|\s)Infographic\.png/i,
    src: 'images/consumer-court-infographic.jpg',
    alt: 'Consumer Court of India infographic summarizing key consumer rights',
    caption: 'Consumer Court of India — Key consumer rights under the Consumer Protection Act, 2019'
  },
  {
    match: /Commission(%20|\s)revert\.jpg/i,
    src: 'images/commission-revert-notice.jpg',
    alt: 'Commission revert remarks dialog stating complaint must be filed in proper standard format',
    caption: 'Common scrutiny remark displayed on e-Jagriti when formatting rules are not met'
  },
  {
    match: /Screenshot\.PNG/i,
    src: 'images/ejagriti-format-screenshot.png',
    alt: 'e-Jagriti portal document list showing all 5 mandatory uploaded PDFs',
    caption: 'e-Jagriti portal Documents tab displaying the 5-document approved upload sequence'
  }
];

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/&amp;|&/g, 'and')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
}

function stripTags(html) {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function estimateReadingTime(html) {
  const words = stripTags(html).split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 210));
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata'
  });
}

function extractFaqs(html) {
  const faqs = [];
  const labelRe = /<label[^>]*class="cns-faq-label"[^>]*>([\s\S]*?)<\/label>\s*<div[^>]*class="cns-faq-content"[^>]*>([\s\S]*?)<\/div>/gi;
  let m;
  while ((m = labelRe.exec(html)) !== null) {
    faqs.push({
      q: stripTags(m[1]),
      a: stripTags(m[2])
    });
  }
  return faqs;
}

function cleanBloggerHtml(raw, slug, entryType = 'POST') {
  let html = raw.replace(/^\uFEFF/, '');

  // Extract FAQs before stripping embedded widgets
  const faqs = extractFaqs(html);

  // Remove embedded <style> and <script> tags
  html = html.replace(/<style[\s\S]*?<\/style>/gi, '');
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '');

  // Remove Blogger inline FAQ accordion widget (we render a sleek native accordion from `faqs`)
  html = html.replace(/<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<!--\s*CheckNetSolution Premium Accordion FAQ Section\s*-->[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="separator"|$)/i, '');
  html = html.replace(/<!--\s*CheckNetSolution Premium Accordion FAQ Section\s*-->[\s\S]*?(<div class="separator"|$)/i, '$1');

  // Remove Blogger inline Legal Disclaimer snippet (rendered uniformly by template)
  html = html.replace(/<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<hr[^>]*>\s*<div[^>]*>[\s\S]*?Legal Disclaimer[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '');

  // Remove Blogger Peerseek product banner snippet (rendered cleanly by template)
  html = html.replace(/<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<!--\s*START PEERSEEK PRODUCT BANNER SNIPPET\s*-->[\s\S]*?<!--\s*END PEERSEEK PRODUCT BANNER SNIPPET\s*-->\s*<\/div>\s*<\/div>/gi, '\n[[BUNDLE_CARD]]\n');
  html = html.replace(/<div class="BLOG_html_snippet">\s*<!--\s*START PEERSEEK PRODUCT BANNER SNIPPET\s*-->[\s\S]*?<!--\s*END PEERSEEK PRODUCT BANNER SNIPPET\s*-->\s*<\/div>/gi, '\n[[BUNDLE_CARD]]\n');
  html = html.replace(/<!--\s*START PEERSEEK PRODUCT BANNER SNIPPET\s*-->[\s\S]*?<!--\s*END PEERSEEK PRODUCT BANNER SNIPPET\s*-->/gi, '\n[[BUNDLE_CARD]]\n');

  // Replace standalone blue download button box with clean marker
  html = html.replace(/<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<div style="margin:\s*30px 0;\s*text-align:\s*center;">[\s\S]*?Download Court Format Bundle[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '\n[[BUNDLE_CARD]]\n');
  html = html.replace(/<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<div style="box-sizing:\s*border-box;\s*margin:\s*35px auto;[\s\S]*?Click Here to Download[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '\n[[BUNDLE_CARD]]\n');
  html = html.replace(/<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<a[^>]*peerseek\.io[^>]*>Get the Consumer Complaint &amp; Affidavit Bundle<\/a>\s*<\/div>\s*<\/div>/gi, '\n[[BUNDLE_CARD]]\n');

  // Replace Synopsis preview snippet with clean styled preview template
  html = html.replace(
    /<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*<!--\s*START EMBEDDABLE LEGAL SYNOPSIS SNIPPET\s*-->[\s\S]*?<!--\s*END EMBEDDABLE LEGAL SYNOPSIS SNIPPET\s*-->\s*<\/div>\s*<\/div>/gi,
    `\n[[SYNOPSIS_TEMPLATE]]\n`
  );
  html = html.replace(
    /<!--\s*START EMBEDDABLE LEGAL SYNOPSIS SNIPPET\s*-->[\s\S]*?<!--\s*END EMBEDDABLE LEGAL SYNOPSIS SNIPPET\s*-->/gi,
    `\n[[SYNOPSIS_TEMPLATE]]\n`
  );

  // Replace Index Table snippet with clean styled table
  html = html.replace(
    /(?:<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*)?<!--\s*START RESPONSIVE INDEX TABLE SNIPPET\s*-->[\s\S]*?<!--\s*END RESPONSIVE INDEX TABLE SNIPPET\s*-->(?:\s*<\/div>\s*<\/div>)?/gi,
    `\n[[INDEX_TABLE]]\n`
  );

  // Replace Consumer Court Fee table snippet with clean styled table
  html = html.replace(
    /(?:<div class="separator"[^>]*>\s*<div class="BLOG_html_snippet">\s*)?<!--\s*Checknet Solution Consumer Court Fees Table Begin\s*-->[\s\S]*?<\/table>\s*<\/div>(?:\s*<\/div>\s*<\/div>)?/i,
    `\n[[FEE_TABLE]]\n[[FEE_CALCULATOR_EMBED]]\n`
  );

  // Convert Blogger image tables / separator image blocks into clean <figure>
  html = html.replace(/<table[^>]*class="tr-caption-container"[^>]*>[\s\S]*?<img[^>]+src="([^"]+)"[^>]*>[\s\S]*?(?:class="tr-caption"[^>]*>([\s\S]*?)<\/td>)?[\s\S]*?<\/table>/gi, (_, src, cap) => {
    const mapped = IMAGE_MAP.find((im) => im.match.test(src));
    if (!mapped) return '';
    const captionText = stripTags(cap || '') || mapped.caption;
    return `\n<figure class="article-figure"><button type="button" class="figure-zoom-btn" data-lightbox-src="{{BASE}}${mapped.src}" data-lightbox-caption="${captionText.replace(/"/g, '&quot;')}"><img src="{{BASE}}${mapped.src}" alt="${mapped.alt.replace(/"/g, '&quot;')}" loading="lazy" /><span class="zoom-hint">Click to zoom</span></button><figcaption>${captionText}</figcaption></figure>\n`;
  });

  // Standalone Blogger separator images
  html = html.replace(/<div class="separator"[^>]*>\s*(?:<a[^>]*>)?\s*<img[^>]+src="([^"]+)"[^>]*>\s*(?:<\/a>)?\s*<\/div>/gi, (_, src) => {
    const mapped = IMAGE_MAP.find((im) => im.match.test(src));
    if (!mapped) return '';
    return `\n<figure class="article-figure"><button type="button" class="figure-zoom-btn" data-lightbox-src="{{BASE}}${mapped.src}" data-lightbox-caption="${mapped.caption.replace(/"/g, '&quot;')}"><img src="{{BASE}}${mapped.src}" alt="${mapped.alt.replace(/"/g, '&quot;')}" loading="lazy" /><span class="zoom-hint">Click to zoom</span></button><figcaption>${mapped.caption}</figcaption></figure>\n`;
  });

  // Rewrite internal checknetsolution.com post links to local relative routes
  html = html.replace(
    /https?:\/\/(?:www\.)?checknetsolution\.com\/2026\/11\/([a-z0-9-]+)\.html/gi,
    '{{BASE}}posts/$1/'
  );
  html = html.replace(
    /https?:\/\/(?:www\.)?checknetsolution\.com\/p\/([a-z0-9-]+)\.html/gi,
    (_, pslug) => {
      if (pslug === 'about-us') return '{{BASE}}about/';
      if (pslug === 'contact-us') return '{{BASE}}contact/';
      if (pslug === 'privacy-policy') return '{{BASE}}privacy-policy/';
      if (pslug === 'terms-conditions-terms-of-service') return '{{BASE}}terms/';
      if (pslug === 'refund-payment-policy') return '{{BASE}}refund-policy/';
      if (pslug === 'disclaimer') return '{{BASE}}disclaimer/';
      return '{{BASE}}';
    }
  );

  // Clean minor legacy typos/artifacts
  html = html.replace(/\bsecurely securely\b/gi, 'securely');
  html = html.replace(/₹5,000,000\s*\(Five Lakh\)/gi, '₹5,00,000 (Five Lakh)');
  html = html.replace(/scratch-costing/gi, 'scratch, costing');
  html = html.replace(/services-we/gi, 'services, we');
  html = html.replace(/download-such/gi, 'download, such');
  html = html.replace(/complex biometric calculations/gi, 'complex calculations');
  html = html.replace(/billing bill details/gi, 'billing details');
  html = html.replace(/looks for\s*"upper-upper"/gi, 'checks at a high level');
  html = html.replace(/CheckNetSolution Layout Tools/g, '<a href="{{BASE}}tools/">CheckNetSolution Free Tools</a>');
  html = html.replace(/drop a line to our technical hub at Contact Support/gi, 'reach out via our <a href="{{BASE}}contact/">Contact page</a>');
  html = html.replace(/<span style="background-color:\s*white;">/gi, '<span>');

  // Clean all remaining Blogger layout divs & stray closing divs
  html = html.replace(/<\/?div(?:\s[^>]*)?>/gi, (tag) => {
    return '\n';
  });
  html = html.replace(/\sstyle="[^"]*"/gi, '');
  html = html.replace(/<p>\s*<\/p>/gi, '');
  html = html.replace(/<h4>\s*<b>\s*([\s\S]*?)\s*<\/b>\s*<\/h4>/gi, '<h3>$1</h3>');

  // Promote h3 -> h2 and h4 -> h3 for clean semantic article outline (single H1 is the title)
  html = html.replace(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi, '<h2>$1</h2>');
  html = html.replace(/<h4\b[^>]*>([\s\S]*?)<\/h4>/gi, '<h3>$1</h3>');

  // Deduplicate adjacent [[BUNDLE_CARD]] markers
  html = html.replace(/(?:\s*\[\[BUNDLE_CARD\]\]\s*)+/g, '\n[[BUNDLE_CARD]]\n');

  // Convert bare leftover / duplicate CTA lines right above [[BUNDLE_CARD]]
  html = html.replace(/Get Your Format Bundle Now/gi, '');
  html = html.replace(/<h3>\s*Get instant access to the ready-to-edit format bundle below:\s*<\/h3>/gi, '');
  html = html.replace(/<h3>\s*<a[^>]*peerseek\.io[^>]*>Download the Mumbai Suburban Consumer Filing Format Bundle<\/a>\s*<\/h3>/gi, '');
  html = html.replace(/<h3>\s*Below is the quick link to access and download the complete bundle:\s*<\/h3>/gi, '');
  html = html.replace(/<h3>\s*<a[^>]*peerseek\.io[^>]*>[\s\S]*?Secure Your Court-Ready Format Bundle<\/a>\s*<\/h3>/gi, '');
  html = html.replace(/<p>\s*Avoid common scrutiny rejections\. Get instant access to the exact templates needed to file your case successfully on your own\.\s*<\/p>/gi, '');

  // Fix awkward heading hierarchy in specific posts
  if (slug === 'consumer-court-fee-schedule-india') {
    html = html.replace(/<h2>\s*(1\. Small Claims|2\. Know Where|3\. Escalating)([\s\S]*?)<\/h2>/gi, '<h3>$1$2</h3>');
  }

  // Wrap orphan standalone inline text lines (e.g., "<b>File 1: Index Page</b>") cleanly in <p>
  html = html
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && line !== '<br />' && line !== '<br/>')
    .map((line) => {
      if (line.startsWith('[[')) return line;
      if (/^<(?:h2|h3|p|ul|ol|li|figure|blockquote|hr|table|tr|td|th|\/)/i.test(line)) return line;
      return `<p>${line}</p>`;
    })
    .join('\n');

  // In Affidavit guide, clean orphan "in the image above" references
  if (slug === 'consumer-complaint-notarised-affidavit-guide') {
    html = html.replace(/as shown in the file folder in the image:/gi, 'arranged cleanly inside your filing folder:');
    html = html.replace(/shown in the image above\./gi, 'structured for e-Jagriti upload.');
  }

  // Ensure external links open safely with rel="noopener noreferrer"
  html = html.replace(/<a\s+([^>]*href="https?:\/\/[^"]+"[^>]*)>/gi, (m, attrs) => {
    let updated = attrs;
    if (!/target=/i.test(updated)) updated += ' target="_blank"';
    if (!/rel=/i.test(updated)) updated += ' rel="noopener noreferrer"';
    return `<a ${updated}>`;
  });

  // Ensure "Get the Bundle" appears cleanly once on relevant POSTs only (never on policy/info pages)
  if (entryType === 'POST' && !html.includes('[[BUNDLE_CARD]]') && slug !== 'consumer-court-fee-schedule-india') {
    html += '\n[[BUNDLE_CARD]]\n';
  }

  if (slug === 'district-consumer-court-e-jagriti-download-format-bundle') {
    html = html.replace(/<h3>[\s\S]*?Portal-Ready Formatting Features:?[\s\S]*?<\/h3>/gi, '<h2>Portal-Ready Formatting Features</h2>');
    html = html.replace(/<p>\s*<i><b>Secure Instant Download<\/b><\/i>\s*<\/p>/gi, '<h2>Secure Instant Download</h2>');
    html = html.replace(/<p>\s*⚠️\s*<b><i>Important Notice &amp; Scrutiny Guidance[\s\S]*?<\/p>/gi, '<h2>Important Notice &amp; Scrutiny Guidance</h2>');
    html = html.replace(/<b>File (\d+:[^<]+)<\/b>/gi, '<h3>File $1</h3>');
  }

  // Strip redundant empty tags and clean spacing
  html = html.replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, '');
  html = html.replace(/<p>\s*<\/p>/gi, '');
  html = html.replace(/<b>\s*<\/b>/gi, '');
  html = html.replace(/<span>\s*<span>\s*<\/span>\s*<\/span>/gi, '');
  html = html.replace(/<span>([\s\S]*?)<\/span>/gi, (m, inner) => (inner.trim() ? inner : ''));
  html = html.replace(/&nbsp;/g, ' ');
  html = html.replace(/\n{3,}/g, '\n\n').trim();

  // Assign deterministic IDs to all <h2> headings and extract TOC
  const toc = [];
  const usedIds = new Set();
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/gi, (_, inner) => {
    const cleanText = stripTags(inner).replace(/^[🔍💡🚀📥⚖️]+\s*/u, '').trim();
    let id = slugifyHeading(cleanText) || `section-${toc.length + 1}`;
    let n = 2;
    while (usedIds.has(id)) {
      id = `${slugifyHeading(cleanText)}-${n++}`;
    }
    usedIds.add(id);
    toc.push({ id, text: cleanText });
    return `<h2 id="${id}">${inner}</h2>`;
  });

  return { html, toc, faqs };
}

function buildExcerpt(html, metaDesc) {
  if (metaDesc && metaDesc.trim().length > 40) return metaDesc.trim();
  const clean = stripTags(
    html
      .replace(/\[\[BUNDLE_CARD\]\]|\[\[SYNOPSIS_TEMPLATE\]\]|\[\[FEE_CALCULATOR_EMBED\]\]/g, '')
  );
  return clean.length > 155 ? clean.slice(0, 152).replace(/\s+\S*$/, '') + '…' : clean;
}

const posts = [];
const pages = [];

for (const item of manifest) {
  if (item.status !== 'LIVE') continue;
  const raw = fs.readFileSync(item.file, 'utf8');
  const { html, toc, faqs } = cleanBloggerHtml(raw, item.slug, item.type);
  const readingTime = estimateReadingTime(html);
  const excerpt = buildExcerpt(html, item.metaDesc);

  if (item.type === 'POST') {
    const override = POST_META_OVERRIDES[item.slug] || {};
    posts.push({
      slug: item.slug,
      legacyPath: item.filename,
      title: override.title || item.title,
      shortTitle: override.shortTitle || item.title,
      summary: override.summary || '',
      toolCta: override.toolCta || null,
      excerpt: override.description || excerpt,
      description: override.description || item.metaDesc || excerpt,
      category: override.category || 'Legal Guide',
      labels: (item.labels || []).filter(Boolean),
      published: item.published,
      publishedFormatted: formatDate(item.published),
      updated: item.updated,
      updatedFormatted: formatDate(item.updated),
      readingTime,
      cover: override.cover || 'card_legal_ejagriti.png',
      coverAlt: override.coverAlt || item.title,
      seriesLabel: override.seriesLabel || 'Guide',
      seriesIndex: SERIES_ORDER.indexOf(item.slug),
      badgeColor: override.badgeColor || 'cyan',
      featured: Boolean(override.featured),
      embedTool: override.embedTool || null,
      toc,
      faqs,
      html
    });
  } else if (item.type === 'PAGE') {
    const routeMap = {
      'about-us': 'about',
      'contact-us': 'contact',
      'privacy-policy': 'privacy-policy',
      'terms-conditions-terms-of-service': 'terms',
      'refund-payment-policy': 'refund-policy',
      'disclaimer': 'disclaimer'
    };
    pages.push({
      slug: item.slug,
      route: routeMap[item.slug] || item.slug,
      legacyPath: item.filename,
      title: item.title,
      updated: item.updated,
      updatedFormatted: formatDate(item.updated),
      toc,
      html
    });
  }
}

// Sort posts by series order first, then newest
posts.sort((a, b) => {
  if (a.seriesIndex !== -1 && b.seriesIndex !== -1) return a.seriesIndex - b.seriesIndex;
  return new Date(b.published) - new Date(a.published);
});

fs.mkdirSync(path.join(rootDir, 'src', 'data'), { recursive: true });
fs.writeFileSync(path.join(rootDir, 'src', 'data', 'posts.json'), JSON.stringify(posts, null, 2), 'utf8');
fs.writeFileSync(path.join(rootDir, 'src', 'data', 'pages.json'), JSON.stringify(pages, null, 2), 'utf8');

console.log(`Imported ${posts.length} live posts and ${pages.length} live pages.`);
for (const p of posts) {
  console.log(`  [${p.seriesIndex + 1}] ${p.slug} (${p.readingTime} min, ${p.toc.length} H2s, ${p.faqs.length} FAQs)`);
}
