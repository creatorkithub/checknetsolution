export const SITE = {
  name: 'CheckNetSolution',
  tagline: 'Your digital hub for multi-domain problem solving.',
  heroTitleLine1: 'Actionable Solutions for',
  heroTitleLine2: 'Real-Life Challenges',
  description:
    'CheckNetSolution is a multi-domain problem-solving hub offering field-tested guides, practical templates, and free browser tools for everyday tech, networking, digital utilities, governance, and consumer rights.',
  url: 'https://checknetsolution.com',
  email: 'balachandar.app@gmail.com',
  author: {
    name: 'Balachandar Nadar',
    role: 'Founder & Lead Editor',
    location: 'Mumbai, Maharashtra, India',
    linkedin: 'https://www.linkedin.com/in/balachandar-nadar',
    bio: 'Multidisciplinary problem solver bridging consumer legal procedures, practical web tools, and clear step-by-step documentation for Indian citizens.'
  },
  ga4Id: 'G-N5M98SBL68',
  gtmId: 'GTM-WHRGP4SP',
  adsensePubId: 'pub-4032375955420309',
  bundleUrl:
    'https://peerseek.io/balachandar/products/Fvxgcg/consumer-complaint-format--document-filing-bundle',
  bundlePrice: '₹299',
  ejagritiPortalUrl: 'https://e-jagriti.gov.in/',
  year: 2026
};

// Ordered learning path for the 8 core e-Jagriti filing guides
export const SERIES_ORDER = [
  'understanding-mumbai-suburban-consumer-court-jurisdiction',
  'consumer-court-fee-schedule-india',
  'file-ejagriti-consumer-complaint-mumbai-suburban-without-lawyer',
  'consumer-court-index-pagination-logic',
  'how-to-fill-proforma-for-filing-consumer-complaint',
  'gist-of-complaint-guide-beginners',
  'consumer-complaint-notarised-affidavit-guide',
  'fix-ejagriti-please-file-your-consumer-complaint-in-proper-format-error',
  'e-jagriti-application-reverted-how-to-fix-scrutiny-remarks',
  'district-consumer-court-e-jagriti-download-format-bundle'
];

export const POST_META_OVERRIDES = {
  'understanding-mumbai-suburban-consumer-court-jurisdiction': {
    shortTitle: 'Mumbai Suburban Jurisdiction Guide',
    category: 'Jurisdiction',
    cover: 'images/mumbai-suburban-court.jpg',
    coverAlt: 'Mumbai Suburban District Collector Office administrative building at Bandra East',
    seriesLabel: 'Part 1 • Jurisdiction',
    badgeColor: 'cyan',
    summary: 'Confirm whether your locality falls under the Mumbai Suburban District Commission (Bandra East) before uploading, so your complaint is not reverted for wrong jurisdiction.',
    toolCta: {
      slug: 'jurisdiction-checker',
      badge: 'Free Interactive Tool',
      title: 'Verify Your Mumbai Locality in 2 Seconds',
      desc: 'Check Western, Eastern, or South-East Suburban vs South Mumbai jurisdiction and copy the exact court header.',
      button: 'Open Jurisdiction Checker →'
    }
  },
  'consumer-court-fee-schedule-india': {
    shortTitle: 'Consumer Court Fee Schedule (G.S.R. 892(E))',
    category: 'Court Fees',
    cover: 'images/consumer-court-infographic.jpg',
    coverAlt: 'Consumer Court of India rights and protection infographic',
    seriesLabel: 'Part 2 • Court Fees',
    badgeColor: 'emerald',
    embedTool: 'fee-calculator',
    summary: 'Under Gazette Notification G.S.R. 892(E), consumer court filing fees are calculated on the consideration paid, and claims up to ₹5,00,000 (Five Lakh) are completely free (₹0).',
    toolCta: {
      slug: 'filing-checklist',
      badge: 'Next Step',
      title: 'Ready to File? Verify Your 5-Document Kit',
      desc: 'Check off every required PDF, formatting rule, and corner prefix tag before clicking submit on e-Jagriti.',
      button: 'Open Free Filing Checklist →'
    }
  },
  'file-ejagriti-consumer-complaint-mumbai-suburban-without-lawyer': {
    shortTitle: 'File e-Jagriti Without a Lawyer',
    category: 'Complete Guide',
    cover: 'card_legal_ejagriti.png',
    coverAlt: 'Illustration of e-Jagriti online consumer complaint filing dashboard',
    seriesLabel: 'Part 3 • Full Walkthrough',
    badgeColor: 'indigo',
    featured: true,
    summary: 'Under the Consumer Protection Act, 2019, you can file and argue as a party-in-person on e-Jagriti without hiring a lawyer, as long as your 5-document packet follows court formatting norms.',
    toolCta: {
      slug: 'filing-checklist',
      badge: 'Free Interactive Tool',
      title: 'Track Every Step with Our Saved Checklist',
      desc: 'Make sure your Index, Proforma, Synopsis, Memo of Parties, and Notarised Affidavit are all ready before uploading.',
      button: 'Launch Pre-Filing Checklist →'
    }
  },
  'consumer-court-index-pagination-logic': {
    title: 'How to Set Up Your Consumer Court Index and Pagination Logic (e-Jagriti)',
    shortTitle: 'Index & Pagination Logic',
    category: 'Document Formats',
    cover: 'images/ejagriti-format-screenshot.png',
    coverAlt: 'e-Jagriti portal document upload sequence screenshot showing all 5 mandatory PDFs',
    seriesLabel: 'Part 4 • Index & Pages',
    badgeColor: 'cyan',
    summary: 'Consumer courts use sub-section (packet) pagination rather than continuous book numbering, with prefix tags like "Complaint - Page 1" so you can swap any packet without ruining your index.',
    toolCta: {
      slug: 'filing-checklist',
      badge: 'Free Interactive Tool',
      title: 'Double-Check Your Packet Assembly',
      desc: 'Use our auto-saved 10-point checklist to verify prefix tags, separators, and PDF size limits before filing.',
      button: 'Open Filing Checklist →'
    }
  },
  'how-to-fill-proforma-for-filing-consumer-complaint': {
    title: 'How to Fill a Proforma for Filing a Consumer Complaint (e-Jagriti)',
    shortTitle: 'How to Fill the Filing Proforma',
    category: 'Document Formats',
    cover: 'card_legal_fees.png',
    coverAlt: 'Digital legal document filing illustration',
    seriesLabel: 'Part 5 • Proforma',
    badgeColor: 'cyan',
    summary: 'The Proforma is a self-contained intake form starting on its own Page 1. Fill every block clearly (write "N/A" instead of leaving blanks) and match claim totals with your main complaint.',
    toolCta: {
      slug: 'pincode-finder',
      badge: 'Free Lookup Tool',
      title: 'Verify Party Addresses & Official PIN Codes',
      desc: 'Look up any 6-digit Indian PIN code or locality name before entering complainant or respondent details.',
      button: 'Open India Pincode Finder →'
    }
  },
  'gist-of-complaint-guide-beginners': {
    title: 'How to Write a Gist of Complaint / Synopsis (e-Jagriti)',
    shortTitle: 'Write a Gist / Synopsis Page',
    category: 'Document Formats',
    cover: 'card_legal_ejagriti.png',
    coverAlt: 'Structured synopsis and complaint summary illustration',
    seriesLabel: 'Part 6 • Synopsis',
    badgeColor: 'indigo',
    summary: 'A Synopsis (or Gist of Complaint) is a concise one-page summary covering Who vs. Who, the core problem, chronological dates, and relief claimed so the bench understands your case in under 60 seconds.',
    toolCta: {
      slug: 'jurisdiction-checker',
      badge: 'Free Interactive Tool',
      title: 'Grab the Exact Court Header for Your Synopsis',
      desc: 'Confirm Bandra East vs South Mumbai jurisdiction and copy the properly formatted title block.',
      button: 'Open Jurisdiction Checker →'
    }
  },
  'consumer-complaint-notarised-affidavit-guide': {
    title: 'How to File a Consumer Complaint with a Notarised Affidavit (e-Jagriti Guide)',
    shortTitle: 'Notarised Affidavit Guide',
    category: 'Document Formats',
    cover: 'card_legal_fees.png',
    coverAlt: 'Legal verification and notarised affidavit guide illustration',
    seriesLabel: 'Part 7 • Affidavit',
    badgeColor: 'emerald',
    summary: 'Every consumer complaint packet needs 4 core parts: the First Page Half Sheet, Statement of Claim, Verification clause, and a Notary-attested Affidavit scanned clearly for upload.',
    toolCta: {
      slug: 'filing-checklist',
      badge: 'Free Interactive Tool',
      title: 'Check Off Your Affidavit & Final Upload Packet',
      desc: 'Confirm all 5 mandatory documents and formatting rules are complete before paying or submitting.',
      button: 'Open Filing Checklist →'
    }
  },
  'fix-ejagriti-please-file-your-consumer-complaint-in-proper-format-error': {
    title: 'How to Fix "Please file your consumer complaint in proper format" on e-Jagriti',
    shortTitle: 'Fix "Proper Format" Revert Error',
    category: 'Troubleshooting',
    cover: 'images/commission-revert-notice.jpg',
    coverAlt: 'Commission revert remarks showing proper format error message',
    seriesLabel: 'Part 8 • Format Errors',
    badgeColor: 'amber',
    summary: 'When e-Jagriti says "Format is available in office," scrutiny officers check Times New Roman 14pt typography, left binding margins, top stamp space, packet order, and physical filing sets.',
    toolCta: {
      slug: 'filing-checklist',
      badge: 'Bonus Free Tool',
      title: 'Copy a Ready-Made e-Jagriti Revert Reply',
      desc: 'Select your exact scrutiny remark and paste a clean, polite reply paragraph directly into the portal reply box.',
      button: 'Open Revert Reply Builder →'
    }
  },
  'e-jagriti-application-reverted-how-to-fix-scrutiny-remarks': {
    shortTitle: 'Fix Reverted Applications & Remarks',
    category: 'Troubleshooting',
    cover: 'images/ejagriti-revert-email.png',
    coverAlt: 'e-Jagriti case reverted notification email screenshot',
    seriesLabel: 'Part 9 • Scrutiny Fixes',
    badgeColor: 'amber',
    featured: true,
    summary: 'A "Reverted" status is not a rejection. Open History / Scrutiny Remarks in your existing application, fix the listed errors without filing a duplicate case, and resubmit cleanly.',
    toolCta: {
      slug: 'filing-checklist',
      badge: 'Free Interactive Tool',
      title: 'Generate Your Portal Resubmission Reply',
      desc: 'Get copy-ready response templates for format, jurisdiction, blurry scans, and missing notarised affidavit remarks.',
      button: 'Use Revert Reply Builder →'
    }
  },
  'district-consumer-court-e-jagriti-download-format-bundle': {
    shortTitle: 'e-Jagriti Format Bundle (Word Templates)',
    category: 'Templates',
    cover: 'images/ejagriti-format-screenshot.png',
    coverAlt: 'e-Jagriti portal 5-document approved upload layout screenshot',
    seriesLabel: 'Toolkit • Ready Templates',
    badgeColor: 'emerald',
    description: 'Download 5 editable Word (.docx) templates structured for e-Jagriti consumer court filing in Mumbai Suburban & Maharashtra: Index, Proforma, Synopsis, Memo of Parties, and Complaint with Affidavit.',
    summary: 'This optional Word (.docx) bundle gives you all 5 portal-ready document templates pre-aligned with clean margins and placeholders, helping you avoid hours of manual layout work.',
    toolCta: {
      slug: 'fee-calculator',
      badge: 'Free Pre-Check',
      title: 'Check Your Exact Court Fee Before Downloading',
      desc: 'Verify whether your claim qualifies for ₹0 free filing under G.S.R. 892(E) before you start drafting.',
      button: 'Calculate Court Fee →'
    }
  }
};

export const TOOLS = [
  {
    slug: 'seo-audit-suite',
    group: 'seo',
    title: 'All-in-One SEO & AI File Checker',
    shortDesc: 'Check llms.txt, llms-full.txt, robots.txt, sitemap.xml, and rss.xml in one click by URL or pasted text with a 0-100 readiness score.',
    icon: '◎',
    accent: 'cyan',
    badge: '5-in-1 Checker',
    stats: 'URL + Paste Mode'
  },
  {
    slug: 'llms-generator',
    group: 'seo',
    title: 'llms.txt & llms-full.txt Generator',
    shortDesc: 'Generate spec-compliant llms.txt, llms-full.txt, and robots.txt discovery snippets with live token counts and sitemap auto-import.',
    icon: '✦',
    accent: 'indigo',
    badge: 'AI Discovery',
    stats: 'Auto-import sitemap'
  },
  {
    slug: 'schema-generator',
    group: 'seo',
    title: 'Schema.org JSON-LD Generator',
    shortDesc: 'Build valid Article, FAQPage, WebApplication, HowTo, Organization, and BreadcrumbList JSON-LD markup with instant copy and download.',
    icon: '{ }',
    accent: 'emerald',
    badge: '6 Schema Types',
    stats: 'Copy & .jsonld export'
  },
  {
    slug: 'rss-generator',
    group: 'seo',
    title: 'RSS 2.0 & Atom Feed Generator',
    shortDesc: 'Create valid rss.xml and atom.xml feeds from any website URL or sitemap.xml with auto-fetched descriptions, dates, and live 0-100 validation.',
    icon: '◉',
    accent: 'amber',
    badge: 'RSS + Atom',
    stats: 'Auto-import + validator'
  },
  {
    slug: 'fee-calculator',
    group: 'utility',
    title: 'Consumer Court Fee Calculator',
    shortDesc: 'Calculate exact District, State, or National Commission filing fees under official G.S.R. 892(E) rules.',
    icon: '₹',
    accent: 'emerald',
    badge: 'G.S.R. 892(E)',
    stats: 'Free under ₹5 Lakh'
  },
  {
    slug: 'jurisdiction-checker',
    group: 'utility',
    title: 'Mumbai Suburban Jurisdiction Checker',
    shortDesc: 'Search any Mumbai locality to confirm Bandra East vs South Mumbai jurisdiction & copy the exact court header.',
    icon: '⚖',
    accent: 'cyan',
    badge: 'Bandra East',
    stats: '45+ localities mapped'
  },
  {
    slug: 'filing-checklist',
    group: 'utility',
    title: 'Filing Checklist & Revert Reply Builder',
    shortDesc: 'Track your 5-document e-Jagriti kit with saved progress and generate copy-ready replies for scrutiny remarks.',
    icon: '✓',
    accent: 'indigo',
    badge: 'Interactive',
    stats: 'Auto-saved locally'
  },
  {
    slug: 'pincode-finder',
    group: 'utility',
    title: 'India Pincode Finder',
    shortDesc: 'Instantly look up any 6-digit Indian PIN code or area name for official post office branch, district & delivery status.',
    icon: '〒',
    accent: 'amber',
    badge: 'All India',
    stats: 'India Post Directory'
  }
];
