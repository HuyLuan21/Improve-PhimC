const State = {
  currentPage: 1,
  totalPages: 1,
  favorites: [],
  itemsPerPage: 10
};

const DOM = {
  movieGrid: document.getElementById('movie-grid'),
  paginationWrapper: document.getElementById('pagination-wrapper'),
  prevPageBtn: document.getElementById('prev-page-btn'),
  nextPageBtn: document.getElementById('next-page-btn'),
  pageInfo: document.getElementById('page-info'),
  clearFavsBtn: document.getElementById('clear-favs-btn')
};

document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  setupEventListeners();
  renderFavoritesList();
});

function initStorage() {
  try {
    State.favorites = JSON.parse(localStorage.getItem('cinema_favorites')) || [];
    if (!Array.isArray(State.favorites)) {
      State.favorites = [];
    }
  } catch (e) {
    State.favorites = [];
  }
}

function saveStorage() {
  localStorage.setItem('cinema_favorites', JSON.stringify(State.favorites));
}

function setupEventListeners() {
  DOM.prevPageBtn.addEventListener('click', () => {
    if (State.currentPage > 1) {
      State.currentPage--;
      renderFavoritesList();
    }
  });

  DOM.nextPageBtn.addEventListener('click', () => {
    if (State.currentPage < State.totalPages) {
      State.currentPage++;
      renderFavoritesList();
    }
  });

  if (DOM.clearFavsBtn) {
    DOM.clearFavsBtn.addEventListener('click', () => {
      if (confirm('Bạn có chắc chắn muốn xóa toàn bộ tủ phim yêu thích?')) {
        State.favorites = [];
        saveStorage();
        renderFavoritesList();
      }
    });
  }
}

function renderFavoritesList() {
  if (State.favorites.length === 0) {
    renderEmptyState("Tủ phim yêu thích của bạn trống! Hãy bấm Lưu Phim khi đang xem.");
    if (DOM.clearFavsBtn) DOM.clearFavsBtn.style.display = 'none';
    return;
  }

  if (DOM.clearFavsBtn) DOM.clearFavsBtn.style.display = 'inline-flex';

  // Compute pagination
  State.totalPages = Math.ceil(State.favorites.length / State.itemsPerPage);
  if (State.currentPage > State.totalPages) {
    State.currentPage = State.totalPages;
  }
  if (State.currentPage < 1) {
    State.currentPage = 1;
  }

  const start = (State.currentPage - 1) * State.itemsPerPage;
  const pageItems = State.favorites.slice(start, start + State.itemsPerPage);

  renderMovieGrid(pageItems);
  renderPagination();
}

function getSafeImageUrl(url, isPoster = false, slug = '') {
  if (slug === 'super-no-ura-de-yani-suu-futari') {
    return isPoster 
      ? 'https://phim.nguonc.com/public/images/Post/2/super-no-ura-de-yani-suu-futari-1.jpg'
      : 'https://phim.nguonc.com/public/images/Post/2/super-no-ura-de-yani-suu-futari.jpg';
  }

  let cleanUrl = '';
  if (url && typeof url === 'string') {
    cleanUrl = url.trim();
  } else if (url && typeof url === 'object' && url.url && typeof url.url === 'string') {
    cleanUrl = url.url.trim();
  }
  
  if (!cleanUrl) {
    return isPoster 
      ? 'https://placehold.co/1200x520/121214/ffffff?text=NGUONC+CINEMA'
      : 'https://placehold.co/300x450/121214/ffffff?text=NGUONC+CINEMA';
  }
  
  // Extract URL from HTML if the API returned an img tag instead of a raw URL string
  if (cleanUrl.includes('<img') || cleanUrl.includes('data-src=')) {
    const match = cleanUrl.match(/data-src=["']([^"']+)["']/) || cleanUrl.match(/src=["']([^"']+)["']/);
    if (match && match[1]) {
      cleanUrl = match[1].trim();
    }
  }
  
  // Reject base64 loading placeholders
  if (cleanUrl.startsWith('data:image') || cleanUrl.includes('base64')) {
    return isPoster 
      ? 'https://placehold.co/1200x520/121214/ffffff?text=NGUONC+CINEMA'
      : 'https://placehold.co/300x450/121214/ffffff?text=NGUONC+CINEMA';
  }
  
  return cleanUrl.startsWith('http') ? cleanUrl : `https://phim.nguonc.com${cleanUrl}`;
}

function renderMovieGrid(items) {
  DOM.movieGrid.innerHTML = '';
  items.forEach(item => {
    const card = document.createElement('div');
    card.className = 'relative bg-zinc-900/40 rounded-xl overflow-hidden border border-white/5 backdrop-blur-md transition-all duration-300 hover:-translate-y-2 hover:border-violet-500/50 hover:shadow-2xl hover:shadow-violet-500/10 flex flex-col group cursor-pointer';
    card.setAttribute('data-slug', item.slug);
    
    const thumbUrl = getSafeImageUrl(item.thumb_url, false, item.slug);
    const qualityBadge = item.quality ? `<span class="bg-emerald-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">${item.quality}</span>` : '';
    const langBadge = item.language ? `<span class="bg-violet-600/90 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase">${item.language}</span>` : '';
    const episodeBadge = item.current_episode ? `<span class="absolute bottom-2.5 right-2.5 bg-black/75 backdrop-blur-xs text-white text-[11px] px-2 py-0.5 rounded border border-white/10 z-10">${item.current_episode}</span>` : '';

    card.innerHTML = `
      <div class="relative w-full aspect-[3/4] overflow-hidden bg-zinc-800">
        <img class="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 group-hover:brightness-75" src="${thumbUrl}" alt="${item.name}" loading="lazy" onerror="this.onerror=null; this.src='https://placehold.co/300x450/121214/ffffff?text=NGUONC+CINEMA';">
        <div class="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          ${qualityBadge}
          ${langBadge}
        </div>
        ${episodeBadge}
        <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 scale-75 w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-white flex items-center justify-center text-lg opacity-0 transition-all duration-300 shadow-lg group-hover:opacity-100 group-hover:scale-100 group-hover:shadow-violet-500/50 z-10"><i class="fa-solid fa-play"></i></div>
      </div>
      <div class="p-3.5 flex flex-col flex-grow justify-between bg-gradient-to-t from-zinc-950 to-zinc-900/90 border-t border-white/5">
        <div>
          <h3 class="text-sm font-semibold text-white truncate mb-0.5" title="${item.name}">${item.name}</h3>
          <p class="text-xs text-slate-400 truncate" title="${item.original_name}">${item.original_name || ''}</p>
        </div>
        <div class="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[11px] text-slate-500">
          <span>${item.time || 'N/A'}</span>
          <span><i class="fa-solid fa-star text-amber-500 mr-1"></i>HD</span>
        </div>
      </div>
    `;

    card.addEventListener('click', () => {
      window.location.href = `watch.html?slug=${item.slug}`;
    });
    DOM.movieGrid.appendChild(card);
  });
}

function renderEmptyState(message) {
  DOM.movieGrid.innerHTML = `
    <div class="flex flex-col items-center justify-center text-center p-12 bg-zinc-900/20 rounded-2xl border border-white/5 w-full" style="grid-column: 1 / -1;">
      <i class="fa-regular fa-folder-open text-4xl mb-3 text-slate-500"></i>
      <h3 class="text-lg font-bold text-white mb-1">Rất tiếc!</h3>
      <p class="text-sm text-slate-400">${message}</p>
    </div>
  `;
  DOM.paginationWrapper.style.display = 'none';
}

function renderPagination() {
  if (State.totalPages <= 1) {
    DOM.paginationWrapper.style.display = 'none';
    return;
  }
  
  DOM.paginationWrapper.style.display = 'flex';
  DOM.pageInfo.innerText = `Trang ${State.currentPage} / ${State.totalPages}`;
  DOM.prevPageBtn.disabled = State.currentPage <= 1;
  DOM.nextPageBtn.disabled = State.currentPage >= State.totalPages;
}
