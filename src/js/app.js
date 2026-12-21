/* CheckNetSolution - Global Interactive App Controller */

const BASE = document.querySelector('meta[name="cns-base"]')?.content || '/';
const BOOKMARK_KEY = 'cns_bookmarks_v1';
const THEME_KEY = 'cns_theme_v1';
const FONT_KEY = 'cns_prose_scale_v1';

// Toast Helper
let toastTimer;
export function showToast(msg) {
  let el = document.getElementById('cns-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cns-toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// Copy to Clipboard Helper
export async function copyText(text, successMsg = 'Copied to clipboard!') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(successMsg);
  }
}

// Theme Toggle
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') {
    document.documentElement.setAttribute('data-theme', saved);
  }
  const btn = document.getElementById('theme-toggle');
  const syncIcon = () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (btn) {
      btn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
      btn.innerHTML = isLight
        ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
        : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
    }
  };
  syncIcon();
  btn?.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    syncIcon();
  });
}

// Mobile Menu
function initMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const drawer = document.getElementById('mobile-nav');
  if (!toggle || !drawer) return;
  toggle.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}

// Bookmarks
function getBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveBookmarks(list) {
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify([...new Set(list)]));
  updateBookmarkUI();
}

function toggleBookmark(slug) {
  const list = getBookmarks();
  const exists = list.includes(slug);
  const next = exists ? list.filter((s) => s !== slug) : [...list, slug];
  saveBookmarks(next);
  showToast(exists ? 'Removed from Saved Guides' : 'Saved for later reading!');
}

function updateBookmarkUI() {
  const list = getBookmarks();
  document.querySelectorAll('[data-bookmark]').forEach((btn) => {
    const slug = btn.getAttribute('data-bookmark');
    const saved = list.includes(slug);
    btn.classList.toggle('saved', saved);
    btn.setAttribute('aria-pressed', String(saved));
    if (btn.classList.contains('bookmark-text-btn')) {
      btn.textContent = saved ? '★ Saved' : '☆ Save';
    } else {
      btn.title = saved ? 'Remove from Saved Guides' : 'Save for later';
      btn.innerHTML = saved
        ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`
        : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
    }
  });
  document.querySelectorAll('.bookmark-count').forEach((el) => {
    el.textContent = String(list.length);
    el.style.display = list.length > 0 ? 'inline-flex' : 'none';
  });
}

function initBookmarks() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-bookmark]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(btn.getAttribute('data-bookmark'));
    // Re-run catalog filter if "Saved" pill is active
    if (window.__cnsApplyCatalogFilter) window.__cnsApplyCatalogFilter();
  });
  updateBookmarkUI();
}

// Global Search Modal (Ctrl+K / Cmd+K / '/')
let searchDataCache = null;
async function loadSearchData() {
  if (searchDataCache) return searchDataCache;
  try {
    const res = await fetch(`${BASE}search-index.json`);
    if (res.ok) {
      searchDataCache = await res.json();
      return searchDataCache;
    }
  } catch {}
  return [];
}

function initSearchModal() {
  const modal = document.getElementById('search-modal');
  const input = document.getElementById('global-search-input');
  const resultsEl = document.getElementById('global-search-results');
  if (!modal || !input || !resultsEl) return;

  let focusedIdx = -1;

  const renderResults = (items, query) => {
    if (!items.length) {
      resultsEl.innerHTML = `<div style="padding:28px;text-align:center;color:var(--text-muted)">No matches found for "<strong>${query.replace(/[<>&]/g, '')}</strong>".</div>`;
      return;
    }
    resultsEl.innerHTML = items
      .map(
        (it, i) => `
      <a class="search-hit ${i === 0 ? 'focused' : ''}" href="${BASE}${it.url}">
        <div>
          <div class="search-hit-title">${it.title}</div>
          <div class="search-hit-desc">${it.description}</div>
        </div>
        <span class="pill pill-${it.type === 'Tool' ? 'emerald' : 'cyan'}">${it.type}</span>
      </a>`
      )
      .join('');
    focusedIdx = 0;
  };

  const openModal = async () => {
    modal.classList.add('open');
    input.value = '';
    input.focus();
    const data = await loadSearchData();
    renderResults(data.slice(0, 8), '');
  };

  const closeModal = () => modal.classList.remove('open');

  document.querySelectorAll('[data-open-search]').forEach((b) => b.addEventListener('click', openModal));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  input.addEventListener('input', async () => {
    const q = input.value.trim().toLowerCase();
    const data = await loadSearchData();
    if (!q) return renderResults(data.slice(0, 8), '');
    const filtered = data.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.tags || '').toLowerCase().includes(q)
    );
    renderResults(filtered, q);
  });

  input.addEventListener('keydown', (e) => {
    const hits = [...resultsEl.querySelectorAll('.search-hit')];
    if (e.key === 'ArrowDown' && hits.length) {
      e.preventDefault();
      hits[focusedIdx]?.classList.remove('focused');
      focusedIdx = (focusedIdx + 1) % hits.length;
      hits[focusedIdx]?.classList.add('focused');
      hits[focusedIdx]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp' && hits.length) {
      e.preventDefault();
      hits[focusedIdx]?.classList.remove('focused');
      focusedIdx = (focusedIdx - 1 + hits.length) % hits.length;
      hits[focusedIdx]?.classList.add('focused');
      hits[focusedIdx]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && hits[focusedIdx]) {
      e.preventDefault();
      window.location.href = hits[focusedIdx].href;
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      modal.classList.contains('open') ? closeModal() : openModal();
    } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      openModal();
    } else if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });
}

// Article Reading Progress + ScrollSpy TOC
function initArticleEnhancements() {
  const articleBody = document.querySelector('.article-surface');
  const progressBar = document.getElementById('reading-progress');
  if (articleBody && progressBar) {
    const updateProgress = () => {
      const rect = articleBody.getBoundingClientRect();
      const total = Math.max(1, articleBody.offsetHeight - window.innerHeight * 0.55);
      const passed = Math.min(total, Math.max(0, -rect.top + 80));
      progressBar.style.width = `${(passed / total) * 100}%`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // Heading anchor copy buttons
  document.querySelectorAll('.prose h2[id]').forEach((h2) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'heading-anchor';
    btn.title = 'Copy link to section';
    btn.textContent = '#';
    btn.addEventListener('click', () => {
      const url = `${window.location.origin}${window.location.pathname}#${h2.id}`;
      copyText(url, 'Section link copied!');
    });
    h2.appendChild(btn);
  });

  // ScrollSpy for sidebar TOC
  const tocLinks = [...document.querySelectorAll('.toc-list a')];
  if (tocLinks.length) {
    const targets = tocLinks
      .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
      .filter(Boolean);
    const onScroll = () => {
      let current = targets[0]?.id;
      for (const el of targets) {
        if (el.getBoundingClientRect().top <= 140) current = el.id;
      }
      tocLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${current}`));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Font size comfort controls
  const scales = [0.95, 1.04, 1.15];
  let scaleIdx = Number(localStorage.getItem(FONT_KEY) ?? 1);
  const applyScale = () => {
    document.documentElement.style.setProperty('--prose-size', `${scales[scaleIdx]}rem`);
  };
  applyScale();
  document.getElementById('font-dec')?.addEventListener('click', () => {
    scaleIdx = Math.max(0, scaleIdx - 1);
    localStorage.setItem(FONT_KEY, String(scaleIdx));
    applyScale();
  });
  document.getElementById('font-inc')?.addEventListener('click', () => {
    scaleIdx = Math.min(scales.length - 1, scaleIdx + 1);
    localStorage.setItem(FONT_KEY, String(scaleIdx));
    applyScale();
  });

  // Print button
  document.getElementById('print-guide-btn')?.addEventListener('click', () => window.print());

  // Copy Synopsis template button
  document.getElementById('copy-synopsis-btn')?.addEventListener('click', () => {
    const sheet = document.getElementById('synopsis-template-text');
    if (sheet) copyText(sheet.innerText.trim(), 'Synopsis template copied!');
  });

  // Copy Share Link
  document.querySelectorAll('[data-copy-url]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(window.location.href, 'Article link copied!'));
  });
  document.querySelectorAll('[data-native-share]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, url: window.location.href });
        } catch {}
      } else {
        copyText(window.location.href, 'Article link copied!');
      }
    });
  });
}

// Lightbox for Zoomable Images
function initLightbox() {
  const backdrop = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-img');
  const caption = document.getElementById('lightbox-caption');
  if (!backdrop || !img) return;

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-lightbox-src]');
    if (!trigger) return;
    img.src = trigger.getAttribute('data-lightbox-src');
    img.alt = trigger.getAttribute('data-lightbox-caption') || '';
    if (caption) caption.textContent = trigger.getAttribute('data-lightbox-caption') || '';
    backdrop.classList.add('open');
  });

  const close = () => {
    backdrop.classList.remove('open');
    img.src = '';
  };
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop || e.target.id === 'lightbox-close') close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('open')) close();
  });
}

// Articles Catalog Filtering
function initCatalogFilter() {
  const grid = document.getElementById('catalog-grid');
  if (!grid) return;
  const searchInput = document.getElementById('catalog-search');
  const buttons = [...document.querySelectorAll('.filter-btn')];
  const emptyState = document.getElementById('catalog-empty');
  const countEl = document.getElementById('catalog-count');
  let activeCat = 'all';

  const params = new URLSearchParams(window.location.search);
  const qParam = params.get('q');
  const catParam = params.get('cat');
  if (qParam && searchInput) searchInput.value = qParam;
  if (catParam) activeCat = catParam;

  const apply = () => {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const savedList = getBookmarks();
    let visible = 0;

    grid.querySelectorAll('.post-card').forEach((card) => {
      const cat = card.getAttribute('data-category') || '';
      const slug = card.getAttribute('data-slug') || '';
      const text = (card.getAttribute('data-search') || card.textContent).toLowerCase();

      const catOk =
        activeCat === 'all' ||
        (activeCat === 'saved' ? savedList.includes(slug) : cat.toLowerCase() === activeCat.toLowerCase());
      const qOk = !q || text.includes(q);
      const show = catOk && qOk;
      card.style.display = show ? 'flex' : 'none';
      if (show) visible++;
    });

    buttons.forEach((b) => b.classList.toggle('active', b.getAttribute('data-filter') === activeCat));
    if (emptyState) emptyState.style.display = visible === 0 ? 'block' : 'none';
    if (countEl) countEl.textContent = `${visible} guide${visible === 1 ? '' : 's'} shown`;
  };

  window.__cnsApplyCatalogFilter = apply;
  searchInput?.addEventListener('input', apply);
  buttons.forEach((b) => {
    b.addEventListener('click', () => {
      activeCat = b.getAttribute('data-filter') || 'all';
      apply();
    });
  });
  apply();
}

// Contact Form Composer (mailto + copy email)
function initContactPage() {
  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.getAttribute('data-copy-email'), 'Email copied!'));
  });
  const form = document.getElementById('contact-form');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('c-name').value.trim();
    const email = document.getElementById('c-email').value.trim();
    const topic = document.getElementById('c-topic').value;
    const message = document.getElementById('c-msg').value.trim();
    const subject = encodeURIComponent(`[CheckNetSolution] ${topic} - ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nReply Email: ${email}\nTopic: ${topic}\n\n${message}`);
    window.location.href = `mailto:balachandar.app@gmail.com?subject=${subject}&body=${body}`;
    showToast('Opening your email app…');
  });
}

// Reveal Animations & Scroll-to-Top
function initPolish() {
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  const topBtn = document.getElementById('scroll-top-btn');
  if (topBtn) {
    const toggle = () => topBtn.classList.toggle('show', window.scrollY > 360);
    window.addEventListener('scroll', toggle, { passive: true });
    toggle();
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initMobileMenu();
  initBookmarks();
  initSearchModal();
  initArticleEnhancements();
  initLightbox();
  initCatalogFilter();
  initContactPage();
  initPolish();
});
