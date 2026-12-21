// Scroll Reveal Animation
const fadeElements = document.querySelectorAll('.fade-in');

const revealOnScroll = () => {
  const windowHeight = window.innerHeight;
  fadeElements.forEach((el) => {
    const elementTop = el.getBoundingClientRect().top;
    const elementVisible = 100;

    if (elementTop < windowHeight - elementVisible) {
      el.classList.add('visible');
    }
  });
};

window.addEventListener('scroll', revealOnScroll);
// Trigger once on load
revealOnScroll();

// Cursor/Glow Effect & Full Card Click on Cards
const cards = document.querySelectorAll('.article-card');

cards.forEach(card => {
  card.addEventListener('mousemove', e => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // We update a CSS variable for the gradient position mask
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  });

  card.addEventListener('click', e => {
    // If the click directly originated on an anchor or button, native action handles it
    if (e.target.closest('a')) return;
    const link = card.querySelector('a.read-more') || card.querySelector('a');
    if (link && link.href) {
      window.location.href = link.href;
    }
  });
});

// Mobile menu toggle (simple version)
const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

if (hamburger) {
  hamburger.addEventListener('click', () => {
    if (navLinks.style.display === 'flex') {
      navLinks.style.display = 'none';
      hamburger.style.opacity = '1';
    } else {
      navLinks.style.display = 'flex';
      navLinks.style.flexDirection = 'column';
      navLinks.style.position = 'absolute';
      navLinks.style.top = '70px';
      navLinks.style.right = '5%';
      navLinks.style.background = 'rgba(20, 20, 30, 0.95)';
      navLinks.style.backdropFilter = 'blur(10px)';
      navLinks.style.padding = '20px';
      navLinks.style.borderRadius = '8px';
      navLinks.style.border = '1px solid rgba(255,255,255,0.1)';
      hamburger.style.opacity = '0.5';
    }
  });
}

// Smooth scroll to top for Home links when on homepage
document.querySelectorAll('a[href="/"]').forEach(link => {
  link.addEventListener('click', (e) => {
    const isHomePage = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html') || window.location.pathname === '';
    if (isHomePage) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (window.location.hash) {
        history.pushState(null, '', window.location.pathname);
      }
    }
  });
});

// Catalog Search & Category Filter (for articles.html)
const searchInput = document.getElementById('article-search');
const filterPills = document.querySelectorAll('.filter-pill');
const catalogCards = document.querySelectorAll('#catalog-grid .article-card');
const noResults = document.getElementById('no-results');

if (searchInput || filterPills.length > 0) {
  let activeCategory = 'all';
  let searchQuery = '';

  const applyFilters = () => {
    let matchCount = 0;
    catalogCards.forEach(card => {
      const category = card.getAttribute('data-category') || '';
      const title = (card.getAttribute('data-title') || '').toLowerCase();
      const text = card.textContent.toLowerCase();

      const categoryMatches = activeCategory === 'all' || category.toLowerCase() === activeCategory.toLowerCase();
      const queryMatches = !searchQuery || title.includes(searchQuery) || text.includes(searchQuery);

      if (categoryMatches && queryMatches) {
        card.style.display = 'flex';
        matchCount++;
      } else {
        card.style.display = 'none';
      }
    });

    if (noResults) {
      noResults.style.display = matchCount === 0 ? 'block' : 'none';
    }
  };

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim().toLowerCase();
      applyFilters();
    });
  }

  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeCategory = pill.getAttribute('data-category') || 'all';
      applyFilters();
    });
  });
}

// Scroll-to-Top Button (injected globally — works on every page)
const scrollBtn = document.createElement('button');
scrollBtn.id = 'scroll-top-btn';
scrollBtn.setAttribute('aria-label', 'Scroll to top');
scrollBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>`;
document.body.appendChild(scrollBtn);

const toggleScrollBtn = () => {
  if (window.scrollY > 300) {
    scrollBtn.classList.add('visible');
  } else {
    scrollBtn.classList.remove('visible');
  }
};

window.addEventListener('scroll', toggleScrollBtn, { passive: true });
toggleScrollBtn();

scrollBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

