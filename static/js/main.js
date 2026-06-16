// State Management
let state = {
  items: [],
  lastFetched: null,
  activeCategory: 'All',
  searchQuery: '',
  selectedItem: null
};

// DOM Elements
const elements = {
  refreshBtn: document.getElementById('refresh-btn'),
  spinner: document.querySelector('.spinner-svg'),
  refreshIcon: document.querySelector('.refresh-icon-svg'),
  lastUpdatedText: document.getElementById('last-updated-text'),
  searchInput: document.getElementById('search-input'),
  categoryFilters: document.getElementById('category-filters-container'),
  notesContainer: document.getElementById('notes-container'),
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  
  // Stats
  statTotal: document.getElementById('stat-total'),
  statFeatures: document.getElementById('stat-features'),
  statIssues: document.getElementById('stat-issues'),
  
  // Dialog
  tweetDialog: document.getElementById('tweet-dialog'),
  closeDialogBtn: document.getElementById('close-dialog-btn'),
  cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
  submitTweetBtn: document.getElementById('submit-tweet-btn'),
  tweetTextarea: document.getElementById('tweet-textarea'),
  tweetPreviewText: document.getElementById('tweet-preview-text'),
  charCounter: document.getElementById('char-counter')
};

// Category Configs for Badges & Icons
const CATEGORIES = {
  'Feature': { class: 'badge-feature', color: '#10b981' },
  'Issue': { class: 'badge-issue', color: '#f59e0b' },
  'Announcement': { class: 'badge-announcement', color: '#06b6d4' },
  'Breaking': { class: 'badge-breaking', color: '#f43f5e' },
  'Changed': { class: 'badge-general', color: '#8b5cf6' },
  'General': { class: 'badge-general', color: '#8b5cf6' }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  fetchNotes();
  setupEventListeners();
  setupDialogLightDismiss();
});

// Fetch Release Notes
async function fetchNotes(refresh = false) {
  setLoadingState(true);
  hideError();

  try {
    const url = `/api/release-notes${refresh ? '?refresh=true' : ''}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch notes (HTTP ${response.status})`);
    }

    const data = await response.json();
    state.items = data.items || [];
    state.lastFetched = data.last_fetched;

    updateLastUpdatedDisplay();
    renderDashboard();
  } catch (error) {
    console.error('Fetch error:', error);
    showError(error.message || 'Unable to retrieve release notes. Check your server connection.');
  } finally {
    setLoadingState(false);
  }
}

// Event Listeners
function setupEventListeners() {
  // Refresh Button Click
  elements.refreshBtn.addEventListener('click', () => {
    fetchNotes(true);
  });

  // Search Input Handler (Debounced)
  let searchTimeout;
  elements.searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      renderDashboard();
    }, 200);
  });

  // Dialog Close Event Listeners
  elements.closeDialogBtn.addEventListener('click', closeTweetDialog);
  elements.cancelTweetBtn.addEventListener('click', closeTweetDialog);
  
  // Dialog Live Preview Textarea Handler
  elements.tweetTextarea.addEventListener('input', (e) => {
    updateTweetPreview(e.target.value);
  });

  // Share to X Handler
  elements.submitTweetBtn.addEventListener('click', () => {
    const tweetText = elements.tweetTextarea.value.trim();
    if (tweetText.length > 0 && tweetText.length <= 280) {
      const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
      window.open(xUrl, '_blank', 'noopener,noreferrer');
      closeTweetDialog();
    }
  });
}

// Dialog Declarative & Fallback Light Dismiss Setup
function setupDialogLightDismiss() {
  const dialog = elements.tweetDialog;
  if (!dialog) return;

  // Fallback for browsers without closedby support
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;

      const rect = dialog.getBoundingClientRect();
      const isDialogContent = (
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      );

      if (!isDialogContent) {
        closeTweetDialog();
      }
    });
  }

  // Handle standard 'cancel' event (e.g. Esc key pressed) to apply proper exit classes if needed
  dialog.addEventListener('cancel', (e) => {
    // Esc is handled natively, but we can reset modal states here if necessary
  });
}

// UI State Toggles
function setLoadingState(isLoading) {
  if (isLoading) {
    elements.refreshBtn.disabled = true;
    elements.spinner.classList.remove('hidden');
    elements.refreshIcon.classList.add('hidden');
    
    // Display Skeleton Screen
    elements.notesContainer.innerHTML = Array(3).fill(0).map(() => `
      <div class="skeleton-card">
        <div class="skeleton-header">
          <div class="skeleton-date"></div>
          <div class="skeleton-badge"></div>
        </div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>
    `).join('');
  } else {
    elements.refreshBtn.disabled = false;
    elements.spinner.classList.add('hidden');
    elements.refreshIcon.classList.remove('hidden');
  }
}

function showError(msg) {
  elements.errorMessage.textContent = msg;
  elements.errorBanner.classList.remove('hidden');
}

function hideError() {
  elements.errorBanner.classList.add('hidden');
}

function updateLastUpdatedDisplay() {
  if (state.lastFetched) {
    elements.lastUpdatedText.textContent = `Last updated: ${state.lastFetched}`;
  } else {
    elements.lastUpdatedText.textContent = 'Last updated: Never';
  }
}

// Render Dashboard (Feed, Sidebar Filters, & Snapshot Counts)
function renderDashboard() {
  const filtered = filterItems();
  
  renderNotesFeed(filtered);
  renderCategoryFilters();
  renderSnapshotStats();
}

// Filter Logic
function filterItems() {
  return state.items.filter(item => {
    // Category match
    const categoryMatch = state.activeCategory === 'All' || item.category === state.activeCategory;
    
    // Search match (checks title/date, category, or body content)
    const matchesSearch = !state.searchQuery || 
      item.date.toLowerCase().includes(state.searchQuery) ||
      item.category.toLowerCase().includes(state.searchQuery) ||
      item.text.toLowerCase().includes(state.searchQuery);
      
    return categoryMatch && matchesSearch;
  });
}

// Render release note cards
function renderNotesFeed(items) {
  if (items.length === 0) {
    elements.notesContainer.innerHTML = `
      <div class="no-notes-found">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="8" y1="12" x2="16" y2="12"></line>
        </svg>
        <p>No release notes found matching the selected filters.</p>
      </div>
    `;
    return;
  }

  elements.notesContainer.innerHTML = items.map(item => {
    const categoryConfig = CATEGORIES[item.category] || CATEGORIES['General'];
    const accentStyle = `--card-accent: ${categoryConfig.color}`;
    
    return `
      <article class="note-card" style="${accentStyle}">
        <div class="card-meta">
          <span class="card-date">${item.date}</span>
          <span class="badge ${categoryConfig.class}">${item.category}</span>
        </div>
        <div class="card-content">
          ${item.html}
        </div>
        <div class="card-actions">
          <button class="btn btn-secondary btn-tweet-action" onclick="openTweetModal('${item.id}')">
            <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14" style="margin-right: 4px;">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
            Tweet Update
          </button>
        </div>
      </article>
    `;
  }).join('');
}

// Render category pills dynamically with item counters
function renderCategoryFilters() {
  const categoryCounts = { 'All': state.items.length };
  
  state.items.forEach(item => {
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
  });

  const categoriesList = ['All', ...Object.keys(categoryCounts).filter(c => c !== 'All')];
  
  elements.categoryFilters.innerHTML = categoriesList.map(cat => {
    const isActive = state.activeCategory === cat;
    const count = categoryCounts[cat] || 0;
    
    return `
      <button class="filter-pill ${isActive ? 'active' : ''}" onclick="setCategoryFilter('${cat}')">
        <span>${cat}</span>
        <span class="pill-count">${count}</span>
      </button>
    `;
  }).join('');
}

// Render Sidebar Stats snapshot
function renderSnapshotStats() {
  const total = state.items.length;
  
  const features = state.items.filter(item => item.category === 'Feature').length;
  const issues = state.items.filter(item => item.category === 'Issue' || item.category === 'Breaking').length;

  elements.statTotal.textContent = total;
  elements.statFeatures.textContent = features;
  elements.statIssues.textContent = issues;
}

// Filter Actions
window.setCategoryFilter = function(cat) {
  state.activeCategory = cat;
  renderDashboard();
};

// Tweet Composer Modal Controls
window.openTweetModal = function(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;

  state.selectedItem = item;
  
  // Format intelligent default Tweet text fitting X's limit
  const baseText = `BigQuery ${item.category} (${item.date}): `;
  const linkText = `\n\nRead more: ${item.link}`;
  
  // Calculate remaining characters for description
  const reservedLen = baseText.length + linkText.length;
  const maxDescLen = 280 - reservedLen - 5; // 5 characters buffer for safety & "..."
  
  let description = item.text;
  if (description.length > maxDescLen) {
    description = description.substring(0, maxDescLen).trim() + '...';
  }
  
  const defaultTweet = `${baseText}${description}${linkText}`;
  
  elements.tweetTextarea.value = defaultTweet;
  updateTweetPreview(defaultTweet);

  // Open HTMLDialog modal natively
  elements.tweetDialog.showModal();
};

function closeTweetDialog() {
  elements.tweetDialog.close();
  state.selectedItem = null;
}

function updateTweetPreview(val) {
  elements.tweetPreviewText.textContent = val;
  
  const len = val.length;
  elements.charCounter.textContent = `${len} / 280`;

  // Visual warnings based on character counts
  elements.charCounter.className = 'char-limit-indicator';
  elements.submitTweetBtn.disabled = false;

  if (len > 280) {
    elements.charCounter.classList.add('danger');
    elements.submitTweetBtn.disabled = true;
  } else if (len >= 250) {
    elements.charCounter.classList.add('warning');
  }
}
