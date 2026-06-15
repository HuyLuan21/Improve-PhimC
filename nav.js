document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav menu toggle
  const mobileToggle = document.getElementById('mobile-toggle');
  const navLinksContainer = document.querySelector('.nav-links');
  if (mobileToggle && navLinksContainer) {
    mobileToggle.addEventListener('click', () => {
      navLinksContainer.classList.toggle('mobile-active');
    });
  }

  // Header scroll shadow effect
  const header = document.querySelector('header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 50) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    });
  }

  // Handle Search Input redirects on all pages
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    let searchDebounceTimer = null;
    
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim();
      if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
      
      if (query.length >= 3) {
        searchDebounceTimer = setTimeout(() => {
          window.location.href = `category.html?search=${encodeURIComponent(query)}`;
        }, 1000); // Redirect after 1s pause
      }
    });

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query) {
          if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
          window.location.href = `category.html?search=${encodeURIComponent(query)}`;
        }
      }
    });
  }

  // Auto styling of active tab based on URL
  const currentPath = window.location.pathname;
  const urlParams = new URLSearchParams(window.location.search);
  const activeTabElements = document.querySelectorAll('.nav-links .nav-item');

  activeTabElements.forEach(item => item.classList.remove('active'));

  if (currentPath.includes('index.html') || currentPath.endsWith('/')) {
    const homeTab = document.querySelector('.nav-links [data-tab="phim-moi"]');
    if (homeTab) homeTab.classList.add('active');
  } else if (currentPath.includes('favorites.html')) {
    const favTab = document.querySelector('.nav-links [data-tab="favorites"]');
    if (favTab) favTab.classList.add('active');
  } else if (currentPath.includes('history.html')) {
    const histTab = document.querySelector('.nav-links [data-tab="history"]');
    if (histTab) histTab.classList.add('active');
  } else if (currentPath.includes('category.html')) {
    const tabParam = urlParams.get('tab');
    if (tabParam === 'phim-le') {
      const tabEl = document.querySelector('.nav-links [data-tab="phim-le"]');
      if (tabEl) tabEl.classList.add('active');
    } else if (tabParam === 'phim-bo') {
      const tabEl = document.querySelector('.nav-links [data-tab="phim-bo"]');
      if (tabEl) tabEl.classList.add('active');
    }
  }
});
