const State = {
  activeMovie: null,
  activeServerIndex: 0,
  activeEpisodeIndex: -1,
  favorites: [],
  history: []
};

let watchHistoryTimer = null;

const API_BASE = 'https://phim.nguonc.com/api';

const DOM = {
  playerPlaceholder: document.getElementById('player-placeholder'),
  playerIframe: document.getElementById('player-iframe'),
  resumeBanner: document.getElementById('resume-banner'),
  resumeBannerText: document.getElementById('resume-banner-text'),
  resumeBannerBtn: document.getElementById('resume-banner-btn'),
  drawerPoster: document.getElementById('drawer-poster'),
  drawerMovieName: document.getElementById('drawer-movie-name'),
  drawerMovieOriginalName: document.getElementById('drawer-movie-original-name'),
  drawerBadges: document.getElementById('drawer-badges'),
  drawerDirector: document.getElementById('drawer-director'),
  drawerYear: document.getElementById('drawer-year'),
  drawerTime: document.getElementById('drawer-time'),
  drawerCountry: document.getElementById('drawer-country'),
  drawerGenres: document.getElementById('drawer-genres'),
  drawerCasts: document.getElementById('drawer-casts'),
  drawerDescription: document.getElementById('drawer-description'),
  serverSelectorContainer: document.getElementById('server-selector-container'),
  serverTabs: document.getElementById('server-tabs'),
  episodesCountLabel: document.getElementById('episodes-count-label'),
  episodesGrid: document.getElementById('episodes-grid'),
  favoriteToggle: document.getElementById('drawer-favorite-toggle'),
  shareBtn: document.getElementById('drawer-share-btn'),
  toastContainer: document.getElementById('toast-container')
};

// --- LocalStorage Logic ---
function loadLocalStorageData() {
  try {
    State.favorites = JSON.parse(localStorage.getItem('cinema_favorites') || '[]');
    State.history = JSON.parse(localStorage.getItem('cinema_history') || '[]');
    if (!Array.isArray(State.favorites)) State.favorites = [];
    if (!Array.isArray(State.history)) State.history = [];
  } catch (e) {
    State.favorites = [];
    State.history = [];
  }
}

function saveStorage(key) {
  try {
    if (key === 'favorites') {
      localStorage.setItem('cinema_favorites', JSON.stringify(State.favorites));
    } else if (key === 'history') {
      localStorage.setItem('cinema_history', JSON.stringify(State.history));
    }
  } catch (e) {
    console.error("Storage error:", e);
  }
}

// --- Image URL Sanitization ---
function getSafeImageUrl(imgObj, isPoster = false, slug = '') {
  if (slug === 'super-no-ura-de-yani-suu-futari') {
    return isPoster 
      ? 'https://phim.nguonc.com/public/images/Post/2/super-no-ura-de-yani-suu-futari-1.jpg'
      : 'https://phim.nguonc.com/public/images/Post/2/super-no-ura-de-yani-suu-futari.jpg';
  }

  let url = '';
  if (imgObj && typeof imgObj === 'string' && imgObj.trim() !== '') {
    url = imgObj.trim();
  } else if (imgObj && typeof imgObj === 'object' && imgObj.url && typeof imgObj.url === 'string' && imgObj.url.trim() !== '') {
    url = imgObj.url.trim();
  }
  
  // Extract URL from HTML if the API returned an img tag instead of a raw URL string
  if (url.includes('<img') || url.includes('data-src=')) {
    const match = url.match(/data-src=["']([^"']+)["']/) || url.match(/src=["']([^"']+)["']/);
    if (match && match[1]) {
      url = match[1].trim();
    }
  }
  
  if (!url || url.startsWith('data:image') || url.includes('base64')) {
    return isPoster 
      ? 'https://placehold.co/1200x520/121214/ffffff?text=NGUONC+CINEMA'
      : 'https://placehold.co/300x450/121214/ffffff?text=NGUONC+CINEMA';
  }
  
  return url.startsWith('http') ? url : `https://phim.nguonc.com${url}`;
}

// --- Dynamic Episode Title Parser ---
function cleanEpisodeTitle(episode, index) {
  if (!episode) return `Tập ${index + 1}`;
  
  const name = String(episode.name || '').trim();
  const slug = String(episode.slug || '').trim();
  
  if (slug) {
    const match = slug.match(/tap-(\d+)/);
    if (match) {
      return `Tập ${match[1]}`;
    }
    const genericMatch = slug.match(/(\d+)/);
    if (genericMatch) {
      return `Tập ${genericMatch[1]}`;
    }
    return `Tập ${index + 1}`;
  }
  
  if (/^\d+$/.test(name)) {
    const num = parseInt(name);
    return `Tập ${num < 10 ? '0' + num : num}`;
  }
  
  if (name.toLowerCase().includes('tập') || name.toLowerCase().includes('tap')) {
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  
  if (name.toLowerCase() === 'full') return 'Tập Full';
  if (name.toLowerCase() === 'trailer') return 'Trailer';
  
  return name;
}

// --- Glassmorphic Toast Notification System ---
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

// --- Initialize Page ---
async function init() {
  loadLocalStorageData();
  
  const urlParams = new URLSearchParams(window.location.search);
  const slug = urlParams.get('slug');
  
  if (!slug) {
    window.location.href = 'index.html';
    return;
  }
  
  // Setup favorite listener
  DOM.favoriteToggle.addEventListener('click', () => {
    if (State.activeMovie) {
      toggleFavorite(State.activeMovie);
    }
  });
  
  // Setup share listener
  DOM.shareBtn.addEventListener('click', () => {
    if (navigator.share && State.activeMovie) {
      navigator.share({
        title: State.activeMovie.name,
        text: State.activeMovie.description || 'Xem phim cùng NGUONC Cinema!',
        url: window.location.href
      }).catch(err => console.log(err));
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('Đã sao chép liên kết xem phim!', 'success');
    }
  });
  
  await fetchMovieDetails(slug);
}

// --- Fetch movie details from PHIM.NGUONC ---
async function fetchMovieDetails(slug) {
  try {
    const response = await fetch(`${API_BASE}/film/${slug}`);
    const data = await response.json();
    
    if (data && data.status === 'success' && data.movie) {
      State.activeMovie = data.movie;
      renderMovieDetails(data.movie);
      renderServerTabs(data.movie);
      syncFavoriteButton();
      checkHistoryResume(data.movie);
    } else {
      showToast('Không tìm thấy thông tin phim!', 'error');
      setTimeout(() => { window.location.href = 'index.html'; }, 2000);
    }
  } catch (err) {
    console.error(err);
    showToast('Lỗi kết nối máy chủ phim!', 'error');
  }
}

// --- Render Movie Details ---
function renderMovieDetails(movie) {
  document.title = `${movie.name} - NGUONC Cinema`;
  
  DOM.drawerMovieName.textContent = movie.name;
  DOM.drawerMovieOriginalName.textContent = movie.original_name || '';
  DOM.drawerPoster.src = getSafeImageUrl(movie.poster_url, true, movie.slug);
  DOM.drawerPoster.alt = movie.name;
  
  // Badges
  DOM.drawerBadges.innerHTML = '';
  const badges = [
    { text: movie.quality || 'HD', class: 'card-badge quality bg-emerald-600 px-2 py-0.5 rounded text-xs text-white' },
    { text: movie.language || 'Vietsub', class: 'card-badge lang bg-violet-600 px-2 py-0.5 rounded text-xs text-white' },
    { text: movie.category && movie.category['1'] ? movie.category['1'].name : null, class: 'card-badge bg-zinc-800 px-2 py-0.5 rounded text-xs text-slate-300' }
  ];
  
  badges.forEach(b => {
    if (b.text) {
      const badge = document.createElement('span');
      badge.className = b.class;
      badge.textContent = b.text;
      DOM.drawerBadges.appendChild(badge);
    }
  });
  
  // Metadata fields
  DOM.drawerDirector.textContent = movie.director || 'Chưa rõ';
  DOM.drawerYear.textContent = movie.publish_year || 'N/A';
  DOM.drawerTime.textContent = movie.time || 'N/A';
  DOM.drawerCountry.textContent = movie.country && movie.country['1'] ? movie.country['1'].name : 'N/A';
  DOM.drawerDescription.textContent = movie.description || 'Nội dung phim đang được cập nhật...';
  
  // Genres list
  if (movie.genres && typeof movie.genres === 'object') {
    const genreNames = Object.values(movie.genres).map(g => g.name);
    DOM.drawerGenres.textContent = genreNames.join(', ') || 'Đang cập nhật';
  } else {
    DOM.drawerGenres.textContent = 'Đang cập nhật';
  }
  
  // Casts list
  DOM.drawerCasts.textContent = movie.casts || 'Đang cập nhật';
}

// --- Check and Prompt for Watch History Resume ---
function checkHistoryResume(movie) {
  const historyItem = State.history.find(h => h.slug === movie.slug);
  if (historyItem && historyItem.episodeSlug) {
    const serverIndex = historyItem.serverIndex || 0;
    const server = movie.episodes[serverIndex];
    if (server) {
      const epIndex = server.items.findIndex(item => item.slug === historyItem.episodeSlug);
      if (epIndex !== -1) {
        DOM.resumeBannerText.textContent = `Bạn đã xem ${historyItem.episodeName} trước đó.`;
        DOM.resumeBanner.style.display = 'flex';
        
        DOM.resumeBannerBtn.onclick = () => {
          DOM.resumeBanner.style.display = 'none';
          playEpisode(serverIndex, epIndex);
        };
      }
    }
  }
}

// --- Render Server Selection Tabs ---
function renderServerTabs(movie) {
  DOM.serverTabs.innerHTML = '';
  if (!movie.episodes || movie.episodes.length === 0) {
    DOM.serverSelectorContainer.style.display = 'none';
    DOM.episodesGrid.innerHTML = '<div class="col-span-full text-center text-sm text-slate-500 py-4">Chưa có tập phim nào.</div>';
    return;
  }
  
  DOM.serverSelectorContainer.style.display = 'block';
  
  movie.episodes.forEach((server, index) => {
    const tab = document.createElement('button');
    tab.className = `server-tab text-xs px-3 py-1.5 rounded-lg font-semibold transition-all border border-white/10 cursor-pointer ${index === State.activeServerIndex ? 'active' : ''}`;
    tab.textContent = server.server_name || `Nguồn #${index + 1}`;
    tab.addEventListener('click', () => {
      DOM.serverTabs.querySelectorAll('.server-tab').forEach((btn, idx) => {
        btn.classList.toggle('active', idx === index);
      });
      State.activeServerIndex = index;
      renderEpisodeList(movie, index);
    });
    DOM.serverTabs.appendChild(tab);
  });
  
  renderEpisodeList(movie, State.activeServerIndex);
}

// --- Render Episode List Grid ---
function renderEpisodeList(movie, serverIndex) {
  DOM.episodesGrid.innerHTML = '';
  const server = movie.episodes[serverIndex];
  if (!server || !server.items || server.items.length === 0) {
    DOM.episodesGrid.innerHTML = '<div class="col-span-full text-center text-sm text-slate-500 py-4">Chưa có tập phim nào cho máy chủ này.</div>';
    return;
  }
  
  DOM.episodesCountLabel.textContent = `Danh Sách Tập Phim (${server.items.length} tập)`;
  
  const historyItem = State.history.find(h => h.slug === movie.slug);
  const watchedSlugs = historyItem ? (historyItem.watchedEpisodes || []) : [];
  
  server.items.forEach((episode, index) => {
    const epBtn = document.createElement('button');
    const isCurrent = (serverIndex === State.activeServerIndex && index === State.activeEpisodeIndex);
    const isWatched = watchedSlugs.includes(episode.slug);
    
    epBtn.className = `episode-btn text-xs font-semibold py-2 px-3 rounded-lg border text-center transition-all cursor-pointer select-none border-white/5 bg-zinc-900/50 hover:bg-zinc-800/80 text-slate-300 hover:text-white relative overflow-hidden ${isCurrent ? 'active' : ''} ${isWatched ? 'watched' : ''}`;
    
    if (isWatched) {
      epBtn.classList.add('watched');
    }
    if (isCurrent) {
      epBtn.classList.add('active');
    }
    
    const cleanTitle = cleanEpisodeTitle(episode, index);
    epBtn.textContent = cleanTitle;
    
    epBtn.addEventListener('click', () => {
      playEpisode(serverIndex, index);
    });
    
    DOM.episodesGrid.appendChild(epBtn);
  });
}

// --- Play Episode (Iframe direct embed) ---
function playEpisode(serverIndex, epIndex) {
  const movie = State.activeMovie;
  if (!movie || !movie.episodes || !movie.episodes[serverIndex]) return;
  
  const server = movie.episodes[serverIndex];
  const episode = server.items[epIndex];
  if (!episode) return;
  
  State.activeServerIndex = serverIndex;
  State.activeEpisodeIndex = epIndex;
  
  DOM.playerPlaceholder.style.display = 'none';
  DOM.playerIframe.src = episode.embed;
  DOM.playerIframe.style.display = 'block';
  
  // Highlight active button
  const cleanTitle = cleanEpisodeTitle(episode, epIndex);
  const epButtons = DOM.episodesGrid.querySelectorAll('.episode-btn');
  epButtons.forEach((btn, idx) => {
    btn.classList.toggle('active', idx === epIndex);
    if (idx === epIndex) {
      btn.classList.add('watched');
    }
  });
  
  DOM.resumeBanner.style.display = 'none';
  
  showToast(`Đang phát: ${cleanTitle}`, 'info');
  
  // Save history state immediately
  saveHistoryState(movie, server.server_name, serverIndex, episode.slug, cleanTitle);
}

// --- Save watch progress ---
function saveHistoryState(movie, serverName, serverIndex, episodeSlug, episodeName) {
  const existingIndex = State.history.findIndex(h => h.slug === movie.slug);
  let watchedEpisodes = [];
  
  if (existingIndex !== -1) {
    watchedEpisodes = State.history[existingIndex].watchedEpisodes || [];
    State.history.splice(existingIndex, 1);
  }
  
  if (!watchedEpisodes.includes(episodeSlug)) {
    watchedEpisodes.push(episodeSlug);
  }
  
  const record = {
    name: movie.name,
    original_name: movie.original_name,
    slug: movie.slug,
    thumb_url: movie.thumb_url,
    quality: movie.quality,
    language: movie.language,
    time: movie.time,
    serverName: serverName,
    serverIndex: serverIndex,
    episodeSlug: episodeSlug,
    episodeName: episodeName,
    watchedEpisodes: watchedEpisodes,
    timestamp: Date.now()
  };
  
  State.history.unshift(record);
  if (State.history.length > 20) {
    State.history.pop();
  }
  
  saveStorage('history');
}

// --- Bookmark Toggle ---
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
  
  saveStorage('favorites');
  syncFavoriteButton();
}

function syncFavoriteButton() {
  if (!State.activeMovie) return;
  const isFav = State.favorites.some(f => f.slug === State.activeMovie.slug);
  
  if (isFav) {
    DOM.favoriteToggle.classList.add('active');
    DOM.favoriteToggle.innerHTML = `<i class="fa-solid fa-bookmark mr-1.5"></i> Đã lưu phim`;
    DOM.favoriteToggle.className = "px-3.5 py-1.5 text-xs font-semibold rounded-lg border bg-violet-500/10 text-violet-400 border-violet-500/30 transition-all flex items-center gap-1.5";
  } else {
    DOM.favoriteToggle.classList.remove('active');
    DOM.favoriteToggle.innerHTML = `<i class="fa-regular fa-bookmark mr-1.5"></i> Lưu phim`;
    DOM.favoriteToggle.className = "px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer";
  }
}

// Run init on load
window.addEventListener('DOMContentLoaded', init);
