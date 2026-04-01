/* ============================================================
   NewsFlow — Application Logic v2
   ============================================================ */
(() => {
  'use strict';

  const API_BASE = window.location.origin + '/api';
  const PAGE_SIZE = 12;
  const DEBOUNCE_DELAY = 400;
  const FAVORITES_KEY = 'newsflow_favorites';
  const THEME_KEY = 'newsflow_theme';
  const LIKES_KEY = 'newsflow_likes';
  const LOCATION_KEY = 'newsflow_location';

  // ==================== STATE ====================
  const state = {
    currentCategory: 'general',
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    searchQuery: '',
    isSearchMode: false,
    isLocationMode: false,
    locationLabel: '',
    locationCountry: '',
    locationQuery: '',
    // Pending (not yet applied)
    pendingLabel: '',
    pendingCountry: '',
    pendingQuery: '',
    pendingQuery: '',
    isLoading: false,
    theme: 'dark'
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const dom = {
    navbar: $('#navbar'),
    searchInput: $('#search-input'),
    searchClear: $('#search-clear'),
    themeToggle: $('#theme-toggle'),
    themeIcon: $('#theme-icon'),
    newsGrid: $('#news-grid'),
    loader: $('#loader'),
    errorState: $('#error-state'),
    errorMessage: $('#error-message'),
    emptyState: $('#empty-state'),
    retryBtn: $('#btn-retry'),
    pagination: $('#pagination'),
    prevPage: $('#prev-page'),
    nextPage: $('#next-page'),
    currentPageEl: $('#current-page'),
    totalPagesEl: $('#total-pages'),
    resultsInfo: $('#results-info'),
    currentCategoryEl: $('#current-category'),
    sectionTitle: $('#section-title'),
    drawerOverlay: $('#drawer-overlay'),
    toastContainer: $('#toast-container'),
    footerTime: $('#footer-time'),
    navLogo: $('#nav-logo'),
    // Location drawer
    locToggleChip: $('#location-toggle-chip'),
    locDrawer: $('#location-drawer'),
    locDrawerClose: $('#loc-drawer-close'),
    locCountry: $('#loc-country'),
    locState: $('#loc-state'),
    locStateGroup: $('#loc-state-group'),
    locCitiesGrid: $('#loc-cities-grid'),
    locAutoDetect: $('#loc-auto-detect'),
    locClear: $('#loc-clear'),
    locDone: $('#loc-done'),
    locPendingPreview: $('#loc-pending-preview'),
    locPendingLabel: $('#loc-pending-label'),
    locActiveTag: $('#loc-active-tag'),
    locActiveLabel: $('#loc-active-label'),
    locActiveClear: $('#loc-active-clear'),
    // Modals
    aboutToggle: $('#about-toggle'),
    aboutModal: $('#about-modal'),
    aboutClose: $('#about-close'),
    contactToggle: $('#contact-toggle'),
    contactModal: $('#contact-modal'),
    contactClose: $('#contact-close'),
    contactForm: $('#contact-form'),
    // Auth
    navLoginBtn: $('#nav-login-btn'),
    navLogoutBtn: $('#nav-logout-btn'),
    navUserChip: $('#nav-user-chip'),
    navUserName: $('#nav-user-name'),
    navDashboard: $('#nav-dashboard')
  };

  // ==================== SAMPLE DATA ====================
  const SAMPLE_NEWS = {
    general: [
      { title: 'Global Climate Summit Reaches Historic Agreement', description: 'World leaders agree to ambitious new targets for reducing carbon emissions by 2030.', urlToImage: 'https://images.unsplash.com/photo-1611273426858-450d8e814323?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'New Public Transport Initiatives Announced in Major Cities', description: 'Several metropolitan areas have rolled out comprehensive plans to upgrade and expand their public transit systems.', urlToImage: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'Urban Development: The Rise of Smart Communities', description: 'How connected infrastructure is changing the way we live and work in the modern metropolis.', urlToImage: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } }
    ],
    sports: [
      { title: 'Championship Finals: A Historic Victory', description: 'The underdog team secures a surprising victory in last night’s thrilling final match.', urlToImage: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'Local Athlete Breaks National Record', description: 'A massive celebration ensued after the track star shattered a 10-year-old national record.', urlToImage: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'New Technologies in Sports Training', description: 'Teams are adopting advanced analytics and AI to improve their training regimens and injury prevention.', urlToImage: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } }
    ],
    technology: [
      { title: 'Next-Gen AI Models Show Human-Level Reasoning', description: 'Researchers unveil a new artificial intelligence system capable of solving complex logic puzzles without prior training.', urlToImage: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'The Future of Quantum Computing', description: 'Experts predict that the next decade will see quantum computers moving from laboratories to practical commercial applications.', urlToImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'Advances in Renewable Energy Tech', description: 'New solar panel efficiency milestones have been reached, promising cheaper and more sustainable energy grids.', urlToImage: 'https://images.unsplash.com/photo-1509391366360-1f9e2ed37b2d?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } }
    ],
    business: [
      { title: 'Stock Markets Hit All-Time Highs Amid Tech Boom', description: 'Investors remain optimistic as major tech companies post record quarterly earnings.', urlToImage: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'Global Supply Chain Bottlenecks Finally Easing', description: 'Major ports report significant reductions in backlog, signaling relief for international trade.', urlToImage: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'Small Businesses Adopting AI Tools', description: 'A recent survey shows that over 60% of local retailers are using artificial intelligence to streamline operations.', urlToImage: 'https://images.unsplash.com/photo-1556761175-5973dc0f32b7?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } }
    ],
    health: [
      { title: 'Breakthrough in Medical Research Offers New Hope', description: 'Scientists have discovered a novel pathway that could lead to new treatments for chronic illnesses.', urlToImage: 'https://images.unsplash.com/photo-1532187863486-abf9db093413?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'The Importance of Mental Health Days', description: 'More companies are officially recognizing mental health days as part of their standard employee wellness packages.', urlToImage: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } },
      { title: 'New Nutrition Guidelines Emphasize Whole Foods', description: 'Health experts are releasing updated dietary recommendations focusing on plant-based and minimally processed foods.', urlToImage: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800&q=80', publishedAt: new Date().toISOString(), source: { name: 'Demo News' } }
    ]
  };

  function getDemoArticles(category) {
    return SAMPLE_NEWS[(category || '').toLowerCase()] || SAMPLE_NEWS['general'];
  }

  // ==================== LOCATION DATA ====================
  const LOCATION_DATA = {
    in: {
      name: 'India',
      states: ['Andhra Pradesh','Assam','Bihar','Chhattisgarh','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'],
      cities: ['Mumbai','Delhi','Bangalore','Hyderabad','Chennai','Kolkata','Pune','Ahmedabad','Jaipur','Lucknow']
    },
    us: {
      name: 'USA',
      states: ['California','Texas','Florida','New York','Pennsylvania','Illinois','Ohio','Georgia','Michigan','Washington'],
      cities: ['New York','Los Angeles','Chicago','Houston','San Francisco','Miami','Seattle','Boston','Dallas','Denver']
    },
    gb: {
      name: 'UK',
      states: ['England','Scotland','Wales','Northern Ireland'],
      cities: ['London','Manchester','Birmingham','Liverpool','Edinburgh','Glasgow','Bristol','Leeds']
    },
    au: {
      name: 'Australia',
      states: ['New South Wales','Victoria','Queensland','Western Australia','South Australia','Tasmania'],
      cities: ['Sydney','Melbourne','Brisbane','Perth','Adelaide','Canberra']
    },
    ca: {
      name: 'Canada',
      states: ['Ontario','Quebec','British Columbia','Alberta','Manitoba','Saskatchewan'],
      cities: ['Toronto','Vancouver','Montreal','Calgary','Ottawa','Edmonton']
    },
    de: {
      name: 'Germany',
      states: ['Bavaria','Baden-Württemberg','North Rhine-Westphalia','Hesse','Saxony'],
      cities: ['Berlin','Munich','Hamburg','Frankfurt','Cologne','Stuttgart']
    },
    fr: {
      name: 'France',
      states: ['Île-de-France','Provence-Alpes-Côte d\'Azur','Nouvelle-Aquitaine','Occitanie'],
      cities: ['Paris','Marseille','Lyon','Toulouse','Nice','Bordeaux']
    },
    jp: {
      name: 'Japan',
      states: ['Tokyo','Osaka','Hokkaido','Kyoto','Fukuoka','Okinawa'],
      cities: ['Tokyo','Osaka','Kyoto','Yokohama','Nagoya','Sapporo']
    },
    ae: {
      name: 'UAE',
      states: ['Abu Dhabi','Dubai','Sharjah','Ajman','Ras Al Khaimah'],
      cities: ['Dubai','Abu Dhabi','Sharjah','Ajman']
    },
    sg: {
      name: 'Singapore',
      states: [],
      cities: ['Singapore']
    }
  };

  // ==================== INIT ====================
  function init() {
    loadTheme();
    initAuth();
    initLocation();
    bindEvents();
    updateFooterTime();
    setInterval(updateFooterTime, 60000);
    fetchHeadlines();
  }

  // ==================== AUTH ====================
  function initAuth() {
    const token = localStorage.getItem('newsflow_token');
    const user = JSON.parse(localStorage.getItem('newsflow_user') || 'null');
    if (token && user) {
      // Logged in
      if (dom.navLoginBtn) dom.navLoginBtn.style.display = 'none';
      if (dom.navLogoutBtn) dom.navLogoutBtn.style.display = '';
      if (dom.navUserChip) { dom.navUserChip.style.display = ''; dom.navUserName.textContent = user.name; }
      if (user.role === 'reporter' && dom.navDashboard) dom.navDashboard.style.display = '';
    } else {
      // Guest
      if (dom.navLoginBtn) dom.navLoginBtn.style.display = '';
      if (dom.navLogoutBtn) dom.navLogoutBtn.style.display = 'none';
      if (dom.navUserChip) dom.navUserChip.style.display = 'none';
      if (dom.navDashboard) dom.navDashboard.style.display = 'none';
    }
  }

  // ==================== THEME ====================
  function loadTheme() {
    state.theme = localStorage.getItem(THEME_KEY) || 'dark';
    applyTheme();
  }
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, state.theme);
    applyTheme();
    showToast(state.theme === 'dark' ? 'Dark mode enabled' : 'Light mode enabled', 'info');
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    dom.themeIcon.className = state.theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';

  }

  // ==================== EVENTS ====================
  function bindEvents() {
    dom.themeToggle.addEventListener('click', toggleTheme);
    dom.searchInput.addEventListener('input', debounce(handleSearch, DEBOUNCE_DELAY));
    dom.searchInput.addEventListener('input', () => {
      dom.searchClear.classList.toggle('visible', dom.searchInput.value.length > 0);
    });
    dom.searchClear.addEventListener('click', clearSearch);

    $$('.category-chip:not(.location-chip)').forEach(chip => {
      chip.addEventListener('click', () => handleCategoryClick(chip));
    });

    dom.prevPage.addEventListener('click', () => changePage(state.currentPage - 1));
    dom.nextPage.addEventListener('click', () => changePage(state.currentPage + 1));

    dom.retryBtn.addEventListener('click', () => {
      if (state.isLocationMode) fetchLocationNews();
      else if (state.isSearchMode) performSearch(state.searchQuery);
      else fetchHeadlines();
    });

    dom.drawerOverlay.addEventListener('click', () => { closeAllDrawers(); closeAllModals(); });

    // Location drawer
    dom.locToggleChip.addEventListener('click', () => openDrawer('location'));
    dom.locDrawerClose.addEventListener('click', closeAllDrawers);
    dom.locCountry.addEventListener('change', handleCountryChange);
    dom.locState.addEventListener('change', handleStateChange);
    dom.locAutoDetect.addEventListener('click', autoDetectLocation);
    dom.locClear.addEventListener('click', () => clearLocation());
    dom.locDone.addEventListener('click', applyLocation);
    dom.locActiveClear.addEventListener('click', () => clearLocation());

    // Modals
    dom.aboutToggle.addEventListener('click', () => openModal('about'));
    dom.aboutClose.addEventListener('click', closeAllModals);
    dom.contactToggle.addEventListener('click', () => openModal('contact'));
    dom.contactClose.addEventListener('click', closeAllModals);
    dom.contactForm.addEventListener('submit', handleContactSubmit);

    // Scroll
    window.addEventListener('scroll', () => {
      dom.navbar.classList.toggle('scrolled', window.scrollY > 20);
    });

    // Logo reset
    dom.navLogo.addEventListener('click', (e) => {
      e.preventDefault();
      clearSearch();
      clearLocation(true);
      setActiveCategory('general');
      state.currentPage = 1;
      fetchHeadlines();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeAllDrawers(); closeAllModals(); }
      if (e.key === '/' && document.activeElement !== dom.searchInput) {
        e.preventDefault();
        dom.searchInput.focus();
      }
    });

    // Close modals on overlay click
    [dom.aboutModal, dom.contactModal].forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeAllModals();
      });
    });
  }

  // ==================== DRAWERS ====================
  function openDrawer(type) {
    closeAllDrawers();
    closeAllModals();
    const drawer = dom.locDrawer;
    drawer.classList.add('open');
    dom.drawerOverlay.classList.add('visible');
    dom.locToggleChip.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeAllDrawers() {
    dom.locDrawer.classList.remove('open');
    dom.drawerOverlay.classList.remove('visible');
    dom.locToggleChip.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ==================== MODALS ====================
  function openModal(type) {
    closeAllDrawers();
    closeAllModals();
    const modal = type === 'about' ? dom.aboutModal : dom.contactModal;
    modal.classList.add('open');
  }
  function closeAllModals() {
    dom.aboutModal.classList.remove('open');
    dom.contactModal.classList.remove('open');
  }
  function handleContactSubmit(e) {
    e.preventDefault();
    const name = $('#contact-name').value.trim();
    showToast(`Thanks ${name}! Your message has been sent.`, 'success');
    dom.contactForm.reset();
    setTimeout(closeAllModals, 800);
  }

  // ==================== CATEGORY ====================
  function handleCategoryClick(chip) {
    const category = chip.dataset.category;
    if (category === state.currentCategory && !state.isSearchMode && !state.isLocationMode) return;
    clearSearch(true);
    clearLocation(true);
    setActiveCategory(category);
    state.currentPage = 1;
    fetchHeadlines();
  }
  function setActiveCategory(category) {
    state.currentCategory = category;
    $$('.category-chip:not(.location-chip)').forEach(c => c.classList.remove('active'));
    const target = $(`.category-chip[data-category="${category}"]`);
    if (target) target.classList.add('active');
    if (dom.currentCategoryEl) dom.currentCategoryEl.textContent = capitalize(category);
  }

  // ==================== SEARCH ====================
  function handleSearch() {
    const query = dom.searchInput.value.trim();
    if (query.length === 0) { clearSearch(); return; }
    if (query.length < 2) return;
    state.searchQuery = query;
    state.isSearchMode = true;
    state.currentPage = 1;
    clearLocation(true);
    dom.sectionTitle.innerHTML = `<i class="fas fa-search"></i> Results for "<span id="current-category">${escapeHtml(query)}</span>"`;
    dom.currentCategoryEl = $('#current-category');
    $$('.category-chip:not(.location-chip)').forEach(c => c.classList.remove('active'));
    performSearch(query);
  }
  function clearSearch(silent = false) {
    if (silent instanceof Event) silent = false;
    dom.searchInput.value = '';
    dom.searchClear.classList.remove('visible');
    if (state.isSearchMode) {
      state.isSearchMode = false;
      state.searchQuery = '';
      state.currentPage = 1;
      dom.sectionTitle.innerHTML = `<i class="fas fa-newspaper"></i> Top Headlines — <span id="current-category">${capitalize(state.currentCategory)}</span>`;
      dom.currentCategoryEl = $('#current-category');
      setActiveCategory(state.currentCategory);
      if (!silent) fetchHeadlines();
    }
  }
  async function performSearch(query) {
    showLoadingState();
    try {
      const params = new URLSearchParams({ q: query, page: state.currentPage, pageSize: PAGE_SIZE });
      const res = await fetch(`${API_BASE}/search?${params}`);
      if (!res.ok) throw await parseError(res);
      const data = await res.json();
      state.totalPages = data.totalPages || 1;
      state.totalResults = data.totalResults || 0;
      renderNewsCards(data.articles);
      updatePagination();
      dom.resultsInfo.textContent = `${data.totalResults.toLocaleString()} results found`;
    } catch (err) { showErrorState(err.message || 'Failed to search articles.'); }
  }


  async function fetchHeadlines() {
    showLoadingState();
    try {
      const params = new URLSearchParams({ country: 'in', category: state.currentCategory, page: state.currentPage, pageSize: PAGE_SIZE });
      const res = await fetch(`${API_BASE}/top-headlines?${params}`);
      if (!res.ok) throw await parseError(res);
      const data = await res.json();
      state.totalPages = data.totalPages || 1;
      state.totalResults = data.totalResults || 0;
      renderNewsCards(data.articles);
      updatePagination();
      dom.resultsInfo.textContent = `${data.totalResults.toLocaleString()} articles in ${capitalize(state.currentCategory)}`;
    } catch (err) { showErrorState(err.message || 'Failed to load headlines.'); }
  }
  async function parseError(res) {
    try { const d = await res.json(); return new Error(d.error || `HTTP Error ${res.status}`); }
    catch { return new Error(`HTTP Error ${res.status}`); }
  }

  // ==================== LOCATION (Drawer + Done pattern) ====================
  function initLocation() {
    renderCitiesForCountry('in');
  }

  function handleCountryChange() {
    const code = dom.locCountry.value;
    if (!code) {
      dom.locStateGroup.style.display = 'none';
      dom.locState.innerHTML = '<option value="">Select State</option>';
      renderCitiesForCountry('in');
      clearPending();
      return;
    }
    const data = LOCATION_DATA[code];
    if (!data) return;
    if (data.states && data.states.length > 0) {
      dom.locState.innerHTML = '<option value="">Select State</option>' +
        data.states.map(s => `<option value="${escapeAttr(s)}">${escapeHtml(s)}</option>`).join('');
      dom.locStateGroup.style.display = '';
    } else {
      dom.locStateGroup.style.display = 'none';
      dom.locState.innerHTML = '<option value="">Select State</option>';
    }
    renderCitiesForCountry(code);
    $$('.loc-city-btn').forEach(b => b.classList.remove('active'));
    setPending(data.name, code, '');
  }

  function handleStateChange() {
    const stateName = dom.locState.value;
    if (!stateName) return;
    const code = dom.locCountry.value;
    const name = LOCATION_DATA[code]?.name || '';
    $$('.loc-city-btn').forEach(b => b.classList.remove('active'));
    setPending(`${stateName}, ${name}`, '', stateName);
  }

  function handleCityClick(cityName) {
    const code = dom.locCountry.value || 'in';
    const name = LOCATION_DATA[code]?.name || 'India';
    $$('.loc-city-btn').forEach(b => b.classList.remove('active'));
    const btn = $$('.loc-city-btn').find(b => b.dataset.city === cityName);
    if (btn) btn.classList.add('active');
    dom.locState.value = '';
    setPending(`${cityName}, ${name}`, '', cityName);
  }

  function setPending(label, countryCode, query) {
    state.pendingLabel = label;
    state.pendingCountry = countryCode;
    state.pendingQuery = query;
    dom.locPendingPreview.style.display = '';
    dom.locPendingLabel.textContent = label;
    dom.locDone.disabled = false;
  }

  function clearPending() {
    state.pendingLabel = '';
    state.pendingCountry = '';
    state.pendingQuery = '';
    dom.locPendingPreview.style.display = 'none';
    dom.locPendingLabel.textContent = '';
    dom.locDone.disabled = true;
  }

  function applyLocation() {
    if (!state.pendingLabel) return;
    state.isLocationMode = true;
    state.isSearchMode = false;
    state.locationLabel = state.pendingLabel;
    state.locationCountry = state.pendingCountry;
    state.locationQuery = state.pendingQuery;
    state.currentPage = 1;

    dom.searchInput.value = '';
    dom.searchClear.classList.remove('visible');
    $$('.category-chip:not(.location-chip)').forEach(c => c.classList.remove('active'));

    dom.sectionTitle.innerHTML = `<i class="fas fa-map-marker-alt"></i> News from <span id="current-category">${escapeHtml(state.locationLabel)}</span>`;
    dom.currentCategoryEl = $('#current-category');

    dom.locActiveTag.style.display = '';
    dom.locActiveLabel.textContent = state.locationLabel;

    localStorage.setItem(LOCATION_KEY, JSON.stringify({
      label: state.locationLabel,
      countryCode: state.locationCountry,
      query: state.locationQuery
    }));

    closeAllDrawers();
    showToast(`Showing news from ${state.locationLabel}`, 'success');
    fetchLocationNews();
  }

  async function fetchLocationNews() {
    showLoadingState();
    try {
      const params = new URLSearchParams({ page: state.currentPage, pageSize: PAGE_SIZE });
      if (state.locationCountry && !state.locationQuery) params.set('country', state.locationCountry);
      else if (state.locationQuery) params.set('location', state.locationQuery);
      const res = await fetch(`${API_BASE}/news?${params}`);
      if (!res.ok) throw await parseError(res);
      const data = await res.json();
      state.totalPages = data.totalPages || 1;
      state.totalResults = data.totalResults || 0;
      renderNewsCards(data.articles);
      updatePagination();
      dom.resultsInfo.textContent = `${data.totalResults.toLocaleString()} articles from ${state.locationLabel}`;
    } catch (err) { showErrorState(err.message || 'Failed to load location news.'); }
  }

  function clearLocation(silent = false) {
    state.isLocationMode = false;
    state.locationLabel = '';
    state.locationCountry = '';
    state.locationQuery = '';
    clearPending();
    dom.locCountry.value = '';
    dom.locState.innerHTML = '<option value="">Select State</option>';
    dom.locStateGroup.style.display = 'none';
    $$('.loc-city-btn').forEach(b => b.classList.remove('active'));
    dom.locActiveTag.style.display = 'none';
    dom.locToggleChip.classList.remove('active');
    localStorage.removeItem(LOCATION_KEY);

    dom.sectionTitle.innerHTML = `<i class="fas fa-newspaper"></i> Top Headlines — <span id="current-category">${capitalize(state.currentCategory)}</span>`;
    dom.currentCategoryEl = $('#current-category');
    setActiveCategory(state.currentCategory);
    renderCitiesForCountry('in');

    if (!silent) {
      closeAllDrawers();
      state.currentPage = 1;
      fetchHeadlines();
      showToast('Location filter cleared', 'info');
    }
  }

  function renderCitiesForCountry(code) {
    const data = LOCATION_DATA[code];
    if (!data || !data.cities.length) { dom.locCitiesGrid.innerHTML = ''; return; }
    dom.locCitiesGrid.innerHTML = data.cities.map(city =>
      `<button class="loc-city-btn" data-city="${escapeAttr(city)}" onclick="window.__locCity(this)">
        <i class="fas fa-map-pin"></i> ${escapeHtml(city)}
      </button>`
    ).join('');
  }

  async function autoDetectLocation() {
    if (!navigator.geolocation) { showToast('Geolocation not supported', 'error'); return; }
    dom.locAutoDetect.classList.add('detecting');
    dom.locAutoDetect.innerHTML = '<i class="fas fa-crosshairs"></i> Detecting...';
    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
      });
      const { latitude, longitude } = pos.coords;
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10&addressdetails=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      if (!geoRes.ok) throw new Error('Geocoding failed');
      const geoData = await geoRes.json();
      const city = geoData.address?.city || geoData.address?.town || geoData.address?.village || '';
      const stateRegion = geoData.address?.state || '';
      const countryCode = (geoData.address?.country_code || '').toLowerCase();
      if (countryCode && dom.locCountry.querySelector(`option[value="${countryCode}"]`)) {
        dom.locCountry.value = countryCode;
        handleCountryChange();
      }
      const locationName = city || stateRegion;
      if (locationName) {
        const countryName = LOCATION_DATA[countryCode]?.name || geoData.address?.country || '';
        setPending(`${locationName}, ${countryName}`, '', locationName);
        showToast(`Location detected: ${locationName}`, 'success');
      } else {
        showToast('Could not determine city. Try selecting manually.', 'error');
      }
    } catch (err) {
      showToast(err.code === 1 ? 'Location access denied' : 'Failed to detect location', 'error');
    } finally {
      dom.locAutoDetect.classList.remove('detecting');
      dom.locAutoDetect.innerHTML = '<i class="fas fa-crosshairs"></i> Detect My Location';
    }
  }

  // ==================== RENDERING ====================

  function renderNewsCards(articles, isDemo = false) {
    hideAllStates();
    if (!articles || articles.length === 0) { 
      if (!isDemo) {
        const demoArticles = getDemoArticles(state.currentCategory);
        renderNewsCards(demoArticles, true);
        setTimeout(() => { dom.resultsInfo.innerHTML = `Showing Sample Content`; }, 10);
        return;
      }
      dom.newsGrid.innerHTML = '';
      dom.emptyState.style.display = ''; 
      return; 
    }
    dom.newsGrid.innerHTML = articles.map((article, i) => {
      const hasImg = !!article.urlToImage;
      const tagLabel = state.isLocationMode ? 'location' : state.isSearchMode ? 'article' : state.currentCategory;
      const demoBadge = isDemo ? `<div style="position: absolute; top: 12px; right: 12px; background: rgba(0,0,0,0.7); color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: bold; z-index: 10; backdrop-filter: blur(4px); box-shadow: 0 2px 4px rgba(0,0,0,0.2); border: 1px solid rgba(255,255,255,0.2);"><i class="fas fa-info-circle"></i> Sample Content</div>` : '';
      const styleExt = isDemo ? `animation-delay:${i * 0.04}s; opacity: 0.95; filter: saturate(0.85);` : `animation-delay:${i * 0.04}s`;
      return `
        <article class="news-card" style="${styleExt}">
          <div class="card-image-wrapper">
            ${demoBadge}
            ${hasImg
              ? `<img src="${escapeAttr(article.urlToImage)}" alt="${escapeAttr(article.title)}" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling && (this.nextElementSibling.style.display='flex');" />
                 <div class="card-image-placeholder" style="display:none;"><i class="fas fa-newspaper"></i></div>`
              : `<div class="card-image-placeholder"><i class="fas fa-newspaper"></i></div>`}
            <span class="card-source-badge">${escapeHtml(article.source?.name||'')}</span>
          </div>
          <div class="card-body">
            <span class="card-category-tag"><i class="fas fa-tag"></i> ${capitalize(tagLabel)}</span>
            <h3 class="card-title">${escapeHtml(article.title)}</h3>
            <p class="card-description">${escapeHtml(article.description)}</p>
            <div class="card-footer">
              <span class="card-meta"><i class="far fa-clock"></i> ${formatDate(article.publishedAt)}</span>
              <div style="display:flex; gap:16px; align-items:center;">
                <button class="btn-comment" title="Comments" onclick="window.__toggleComments(this, '${btoaSafe(article.url)}')"><i class="far fa-comments"></i> <span id="comment-count-${btoaSafe(article.url)}"></span></button>
                <a class="card-read-more" href="${escapeAttr(article.url)}" target="_blank" rel="noopener">Read More <i class="fas fa-arrow-right"></i></a>
              </div>
            </div>
          </div>
          <div class="comments-section hidden" id="comments-section-${btoaSafe(article.url)}">
            <div class="comments-container" id="comments-list-${btoaSafe(article.url)}"></div>
            ${renderCommentInput(btoaSafe(article.url))}
          </div>
        </article>`;
    }).join('');
  }



  function renderCommentInput(safeId) {
    const user = JSON.parse(localStorage.getItem('newsflow_user') || 'null');
    if (!user) {
      return `<div style="text-align:center; padding: 10px; font-size:0.85rem; color:var(--text-muted);"><a href="/login" style="color:var(--accent-primary); font-weight:600;">Log in</a> to join the conversation.</div>`;
    }
    return `
      <div class="comment-input-area">
        <div style="flex:1; display:flex; flex-direction:column;">
          <span class="comment-replying-to" id="replying-to-${safeId}" style="display:none;" data-parent-id=""></span>
          <textarea id="comment-input-${safeId}" placeholder="Write a comment..." class="comment-input-field" rows="1"></textarea>
        </div>
        <button class="comment-submit-btn" onclick="window.__postComment('${safeId}')" id="comment-btn-${safeId}"><i class="fas fa-paper-plane"></i></button>
      </div>`;
  }

  // ==================== COMMENTS API ====================
  async function fetchComments(safeId) {
    try {
      const res = await fetch(`${API_BASE}/comments/${safeId}`);
      if (res.ok) {
        const comments = await res.json();
        renderCommentsList(safeId, comments);
      }
    } catch (err) { console.error('Failed to load comments'); }
  }

  function renderCommentsList(safeId, comments) {
    const container = document.getElementById(`comments-list-${safeId}`);
    const countBadge = document.getElementById(`comment-count-${safeId}`);
    if (!container) return;
    
    if (countBadge) countBadge.textContent = comments.length > 0 ? comments.length : '';

    const parents = comments.filter(c => !c.parentCommentId).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const children = comments.filter(c => c.parentCommentId);
    
    const user = JSON.parse(localStorage.getItem('newsflow_user') || 'null');
    
    let html = '';
    parents.forEach(p => {
      html += createCommentHtml(p, user, false, safeId);
      const replies = children.filter(c => c.parentCommentId === p.id).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      replies.forEach(r => {
        html += createCommentHtml(r, user, true, safeId);
      });
    });
    
    if (html === '') html = `<div style="text-align:center;color:var(--text-muted);font-size:0.85rem;padding:10px;">No comments yet.</div>`;
    
    container.innerHTML = html;
  }

  function createCommentHtml(comment, currentUser, isReply, safeId) {
    const isOwner = currentUser && currentUser.id === comment.userId;
    const canModerate = currentUser && (currentUser.role === 'admin' || currentUser.role === 'reporter');
    const canReply = currentUser && (currentUser.role === 'admin' || currentUser.role === 'reporter');
    
    const badgeMap = { 'admin': 'Admin', 'reporter': 'Reporter', 'user': '' };
    const badge = badgeMap[comment.userRole] ? `<span class="comment-badge ${comment.userRole}">${badgeMap[comment.userRole]}</span>` : '';
    
    let actions = '';
    if (canReply && !isReply) {
      actions += `<button class="comment-action-btn" onclick="window.__setReply('${safeId}', '${comment.id}', '${escapeAttr(comment.userName)}')"><i class="fas fa-reply"></i> Reply</button>`;
    }
    if (isOwner || canModerate) {
      actions += `<button class="comment-action-btn delete" onclick="window.__deleteComment('${safeId}', '${comment.id}')"><i class="fas fa-trash"></i> Delete</button>`;
    }

    return `
      <div class="comment-item ${isReply ? 'reply' : ''}">
        <div class="comment-header">
          <div class="comment-author-info">
            <span class="comment-author">${escapeHtml(comment.userName)}</span>
            ${badge}
          </div>
          <span class="comment-time">${formatDate(comment.createdAt)}</span>
        </div>
        <div class="comment-text">${escapeHtml(comment.text)}</div>
        ${actions ? `<div class="comment-actions">${actions}</div>` : ''}
      </div>
    `;
  }

  // ==================== PAGINATION ====================
  function changePage(page) {
    if (page < 1 || page > state.totalPages || state.isLoading) return;
    state.currentPage = page;
    window.scrollTo({ top: dom.newsGrid.offsetTop - 160, behavior: 'smooth' });
    if (state.isLocationMode) fetchLocationNews();
    else if (state.isSearchMode) performSearch(state.searchQuery);
    else fetchHeadlines();
  }
  function updatePagination() {
    if (state.totalPages <= 1) { dom.pagination.style.display = 'none'; return; }
    dom.pagination.style.display = '';
    dom.currentPageEl.textContent = state.currentPage;
    dom.totalPagesEl.textContent = state.totalPages;
    dom.prevPage.disabled = state.currentPage <= 1;
    dom.nextPage.disabled = state.currentPage >= state.totalPages;
  }

  // ==================== UI STATES ====================
  function showLoadingState() {
    state.isLoading = true;
    dom.newsGrid.innerHTML = generateSkeletons(PAGE_SIZE);
    dom.loader.classList.remove('hidden');
    dom.errorState.style.display = 'none';
    dom.emptyState.style.display = 'none';
    dom.pagination.style.display = 'none';
  }
  function hideAllStates() {
    state.isLoading = false;
    dom.loader.classList.add('hidden');
    dom.errorState.style.display = 'none';
    dom.emptyState.style.display = 'none';
  }
  function showErrorState(message) {
    console.warn('API Error/Failed, loading fallback:', message);
    renderNewsCards([], false);
    dom.pagination.style.display = 'none';
  }
  function generateSkeletons(count) {
    return Array.from({ length: count }, () => `
      <div class="skeleton-card"><div class="skeleton-img"></div><div class="skeleton-body">
        <div class="skeleton-line short"></div><div class="skeleton-line"></div>
        <div class="skeleton-line"></div><div class="skeleton-line" style="width:75%"></div>
      </div></div>`).join('');
  }

  // ==================== TOAST ====================
  function showToast(message, type = 'info') {
    const icons = { success: 'fas fa-check-circle', error: 'fas fa-exclamation-circle', info: 'fas fa-info-circle' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${escapeHtml(message)}</span>`;
    dom.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  }

  // ==================== UTILITIES ====================
  function debounce(fn, delay) { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), delay); }; }
  function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr), now = new Date(), ms = now - d;
    const min = Math.floor(ms / 60000), hr = Math.floor(ms / 3600000), day = Math.floor(ms / 86400000);
    if (min < 1) return 'Just now';
    if (min < 60) return `${min}m ago`;
    if (hr < 24) return `${hr}h ago`;
    if (day < 7) return `${day}d ago`;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  }
  function escapeHtml(str) { if (!str) return ''; const d = document.createElement('div'); d.textContent = str; return d.innerHTML; }
  function escapeAttr(str) { if (!str) return ''; return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function btoaSafe(str) { try { return btoa(encodeURIComponent(str || '')).replace(/=/g, '').replace(/[^a-zA-Z0-9]/g, ''); } catch(e) { return 'c'+Math.random().toString(36).substr(2,9); }}
  function updateFooterTime() {
    dom.footerTime.textContent = new Date().toLocaleString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }


  // ==================== GLOBAL EXPOSE ====================

  window.__locCity = function (btn) { handleCityClick(btn.dataset.city); };
  window.__logout = function () {
    localStorage.removeItem('newsflow_token');
    localStorage.removeItem('newsflow_user');
    initAuth();
    showToast('Logged out successfully', 'info');
  };

  window.__toggleComments = function(btn, safeId) {
    const section = document.getElementById(`comments-section-${safeId}`);
    if (!section) return;
    
    if (section.classList.contains('hidden')) {
      section.classList.remove('hidden');
      btn.classList.add('active');
      fetchComments(safeId);
    } else {
      section.classList.add('hidden');
      btn.classList.remove('active');
    }
  };

  window.__setReply = function(safeId, parentId, authorName) {
    const replyTag = document.getElementById(`replying-to-${safeId}`);
    if (replyTag) {
      replyTag.style.display = 'block';
      replyTag.innerHTML = `Replying to <strong>${escapeHtml(authorName)}</strong> <button style="margin-left:8px;color:red;" onclick="this.parentNode.style.display='none'; this.parentNode.dataset.parentId=''">x</button>`;
      replyTag.dataset.parentId = parentId;
    }
    const input = document.getElementById(`comment-input-${safeId}`);
    if (input) input.focus();
  };

  window.__postComment = async function(safeId) {
    const token = localStorage.getItem('newsflow_token');
    if (!token) return showToast('Please login to comment', 'error');

    const input = document.getElementById(`comment-input-${safeId}`);
    const replyTag = document.getElementById(`replying-to-${safeId}`);
    const btn = document.getElementById(`comment-btn-${safeId}`);
    
    const text = input ? input.value.trim() : '';
    const parentCommentId = replyTag && replyTag.style.display !== 'none' ? replyTag.dataset.parentId : null;

    if (!text) return showToast('Comment cannot be empty', 'error');

    try {
      btn.disabled = true;
      const res = await fetch(`${API_BASE}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ articleId: safeId, text, parentCommentId })
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Failed to post comment');
      }
      
      input.value = '';
      if (replyTag) {
        replyTag.style.display = 'none';
        replyTag.dataset.parentId = '';
      }
      showToast('Comment posted', 'success');
      fetchComments(safeId);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  window.__deleteComment = async function(safeId, commentId) {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    const token = localStorage.getItem('newsflow_token');
    if (!token) return;

    try {
      const res = await fetch(`${API_BASE}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete comment');
      
      showToast('Comment deleted', 'success');
      fetchComments(safeId);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    init();
  });
})();
