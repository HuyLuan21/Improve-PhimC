const State = {
  currentPage: 1,
  totalPages: 1,
  favorites: [],
  searchDebounceTimer: null
};

const API_ROUTES = {
  'phim-moi': 'https://phim.nguonc.com/api/films/phim-moi-cap-nhat',
  'detail': 'https://phim.nguonc.com/api/film'
};

const DOM = {
  heroBanner: document.getElementById('hero-banner'),
  contentTitle: document.getElementById('content-title'),
  movieGrid: document.getElementById('movie-grid'),
  paginationWrapper: document.getElementById('pagination-wrapper'),
  prevPageBtn: document.getElementById('prev-page-btn'),
  nextPageBtn: document.getElementById('next-page-btn'),
  pageInfo: document.getElementById('page-info'),
  toastContainer: document.getElementById('toast-container')
};

document.addEventListener('DOMContentLoaded', () => {
  initStorage();
  setupEventListeners();
  loadPage(1);
});

// Safe helper to normalize image URLs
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

function initStorage() {
  try {
    State.favorites = JSON.parse(localStorage.getItem('cinema_favorites')) || [];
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
      loadPage(State.currentPage - 1);
    }
  });

  DOM.nextPageBtn.addEventListener('click', () => {
    if (State.currentPage < State.totalPages) {
      loadPage(State.currentPage + 1);
    }
  });
}

async function loadPage(page) {
  State.currentPage = page;
  renderSkeletons();
  
  try {
    const response = await fetch(`${API_ROUTES['phim-moi']}?page=${State.currentPage}`);
    if (!response.ok) throw new Error("Network response error");
    const data = await response.json();
    
    if (data.status === 'success' || data.items) {
      const items = data.items || [];
      
      if (data.paginate) {
        State.currentPage = parseInt(data.paginate.current_page) || 1;
        State.totalPages = parseInt(data.paginate.total_page) || 1;
      } else {
        State.currentPage = 1;
        State.totalPages = 1;
      }

      renderMovieGrid(items);
      renderPagination();

      if (State.currentPage === 1 && items.length > 0) {
        renderHeroBanner(items[0]);
      } else {
        DOM.heroBanner.style.display = 'none';
      }
    } else {
      renderEmptyState("Không tìm thấy bộ phim nào!");
    }
  } catch (error) {
    console.error("API Error:", error);
    renderEmptyState("Lỗi kết nối máy chủ! Vui lòng thử lại sau.");
  }
}

function renderMovieGrid(items) {
  if (!items || items.length === 0) {
    DOM.movieGrid.innerHTML = '<div class="flex flex-col items-center justify-center text-center p-12 bg-zinc-900/20 rounded-2xl border border-white/5 w-full" style="grid-column: 1 / -1;"><i class="fa-regular fa-folder-open text-4xl mb-3 text-slate-500"></i><h3 class="text-lg font-bold text-white mb-1">Danh sách phim trống!</h3></div>';
    return;
  }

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

function renderSkeletons() {
  DOM.movieGrid.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const skeleton = document.createElement('div');
    skeleton.className = 'rounded-xl border border-white/5 bg-zinc-900/20 flex flex-col overflow-hidden animate-pulse';
    skeleton.innerHTML = `
      <div class="w-full aspect-[3/4] bg-zinc-800/50"></div>
      <div class="p-3.5 flex-grow flex flex-col gap-2 bg-gradient-to-t from-zinc-950 to-zinc-900/90 border-t border-white/5">
        <div class="h-4 bg-zinc-855/40 bg-zinc-800 rounded w-3/4"></div>
        <div class="h-3 bg-zinc-855/40 bg-zinc-800 rounded w-1/2"></div>
        <div class="h-3 bg-zinc-855/40 bg-zinc-800 rounded w-1/3 mt-2"></div>
      </div>
    `;
    DOM.movieGrid.appendChild(skeleton);
  }
  DOM.paginationWrapper.style.display = 'none';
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
  DOM.heroBanner.style.display = 'none';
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

function renderHeroBanner(movie) {
  DOM.heroBanner.style.display = 'flex';
  
  // Fallback to thumb_url if poster_url is invalid, empty, or a base64 placeholder
  let posterSource = movie.poster_url;
  if (!posterSource || typeof posterSource !== 'string' || posterSource.startsWith('data:image') || posterSource.includes('base64')) {
    posterSource = movie.thumb_url;
  }
  
  const posterUrl = getSafeImageUrl(posterSource, true, movie.slug);
  DOM.heroBanner.style.backgroundImage = `url('${posterUrl}')`;
  
  const tags = [];
  if (movie.quality) tags.push(`<span class="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded bg-gradient-to-r from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/25 border-none">${movie.quality}</span>`);
  if (movie.language) tags.push(`<span class="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded bg-white/10 backdrop-blur-md border border-white/10 text-slate-300">${movie.language}</span>`);
  if (movie.current_episode) tags.push(`<span class="px-2.5 py-1 text-xs font-semibold uppercase tracking-wider rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">${movie.current_episode}</span>`);

  DOM.heroBanner.innerHTML = `
    <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/85 to-transparent z-10"></div>
    <div class="relative z-20 p-6 md:p-10 max-w-3xl space-y-4 text-left">
      <div class="flex flex-wrap gap-2">
        ${tags.join('')}
      </div>
      <h1 class="text-3xl md:text-5xl font-extrabold text-white leading-tight tracking-tight">${movie.name}</h1>
      <div class="flex flex-wrap gap-4 text-sm text-slate-400 items-center">
        <span><i class="fa-regular fa-clock mr-1"></i> ${movie.time || 'N/A'}</span>
        <span><i class="fa-regular fa-calendar mr-1"></i> 2026</span>
        <span><i class="fa-solid fa-clapperboard mr-1"></i> ${movie.director || 'Đang cập nhật'}</span>
      </div>
      <p class="text-sm md:text-base text-slate-300 line-clamp-3 leading-relaxed max-w-2xl">${movie.description || 'Chưa có tóm tắt chi tiết cho bộ phim này.'}</p>
      <div class="flex flex-wrap gap-3">
        <button class="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-500 to-indigo-600 hover:from-violet-600 hover:to-indigo-700 text-white font-semibold rounded-xl transition-all duration-300 hover:-translate-y-0.5 shadow-lg shadow-violet-500/20 hover:shadow-violet-500/40 text-sm md:text-base cursor-pointer" id="hero-watch-btn"><i class="fa-solid fa-circle-play"></i> Xem Ngay</button>
        <button class="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold rounded-xl transition-all duration-300 hover:-translate-y-0.5 text-sm md:text-base cursor-pointer" id="hero-fav-btn"><i class="fa-regular fa-bookmark"></i> Lưu Phim</button>
      </div>
    </div>
  `;

  document.getElementById('hero-watch-btn').addEventListener('click', () => {
    window.location.href = `watch.html?slug=${movie.slug}`;
  });
  
  const favBtn = document.getElementById('hero-fav-btn');
  const isFav = State.favorites.some(f => f.slug === movie.slug);
  if (isFav) {
    favBtn.innerHTML = `<i class="fa-solid fa-bookmark" style="color: var(--accent);"></i> Đã Lưu`;
  }
  
  favBtn.addEventListener('click', () => {
    toggleFavorite(movie);
    const updatedFav = State.favorites.some(f => f.slug === movie.slug);
    favBtn.innerHTML = updatedFav ? `<i class="fa-solid fa-bookmark" style="color: var(--accent);"></i> Đã Lưu` : `<i class="fa-regular fa-bookmark"></i> Lưu Phim`;
  });
}

function toggleFavorite(movie) {
  const existingIndex = State.favorites.findIndex(f => f.slug === movie.slug);
  
  if (existingIndex !== -1) {
    State.favorites.splice(existingIndex, 1);
    showToast(`Đã xóa "${movie.name}" khỏi Tủ Phim!`, 'info');
  } else {
    const record = {
      name: movie.name,
      original_name: movie.original_name,
      slug: movie.slug,
      thumb_url: movie.thumb_url,
      poster_url: movie.poster_url,
      quality: movie.quality,
      language: movie.language,
      current_episode: movie.current_episode,
      time: movie.time
    };
    State.favorites.unshift(record);
    showToast(`Đã lưu "${movie.name}" vào Tủ Phim!`, 'success');
  }
  
  saveStorage();
}

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  
  // Base classes for toast
  let baseClasses = 'flex items-center gap-3 px-4 py-3 rounded-xl backdrop-blur-md border shadow-lg text-sm text-white font-medium transition-all duration-300 transform scale-95 opacity-0';
  let typeClasses = '';
  let icon = '<i class="fa-solid fa-circle-info"></i>';
  
  if (type === 'success') {
    typeClasses = 'bg-emerald-950/90 border-emerald-500/30 text-emerald-300';
    icon = '<i class="fa-solid fa-circle-check text-emerald-400"></i>';
  } else if (type === 'error') {
    typeClasses = 'bg-rose-950/90 border-rose-500/30 text-rose-300';
    icon = '<i class="fa-solid fa-circle-exclamation text-rose-400"></i>';
  } else {
    typeClasses = 'bg-zinc-900/95 border-white/10 text-slate-200';
    icon = '<i class="fa-solid fa-circle-info text-violet-400"></i>';
  }
  
  toast.className = `${baseClasses} ${typeClasses}`;
  toast.innerHTML = `${icon}<span>${message}</span>`;

  if (DOM.toastContainer) {
    DOM.toastContainer.appendChild(toast);
    
    // Trigger slide-in animation using requestAnimationFrame
    requestAnimationFrame(() => {
      toast.classList.remove('scale-95', 'opacity-0');
      toast.classList.add('scale-100', 'opacity-100');
    });

    setTimeout(() => {
      // Fade out
      toast.classList.remove('scale-100', 'opacity-100');
      toast.classList.add('scale-95', 'opacity-0');
      toast.addEventListener('transitionend', () => toast.remove());
    }, 3000);
  }
}
