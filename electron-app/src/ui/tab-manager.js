/**
 * tab-manager.js
 * Lightweight tab management for the browser UI.
 */

/** @typedef {{ id: string, url: string, title: string, safety: string }} Tab */

let _tabCounter = 0;

/** Generate a unique tab ID. */
function newTabId() {
  _tabCounter += 1;
  return `tab-${_tabCounter}`;
}

class TabManager {
  constructor() {
    /** @type {HTMLElement|null} */
    this._tabBarEl = null;

    /** @type {HTMLElement|null} */
    this._contentEl = null;

    /** @type {Tab[]} */
    this._tabs = [];

    /** @type {string|null} */
    this._activeTabId = null;

    /** @type {Function|null} */
    this._onTabChangeCallback = null;
  }

  /**
   * Initialise with the tab bar and content area elements.
   * @param {HTMLElement} tabBarElement
   * @param {HTMLElement} contentElement
   */
  init(tabBarElement, contentElement) {
    this._tabBarEl = tabBarElement;
    this._contentEl = contentElement;
  }

  /**
   * Add a new tab.
   * @param {string} [url='about:blank']
   * @param {string} [title='New Tab']
   * @returns {string} The new tab's ID.
   */
  addTab(url = 'about:blank', title = 'New Tab') {
    const id = newTabId();
    const tab = { id, url, title, safety: 'unknown' };
    this._tabs.push(tab);
    this._renderTab(tab);
    this.switchTab(id);
    return id;
  }

  /**
   * Close a tab by ID.
   * @param {string} tabId
   */
  removeTab(tabId) {
    const idx = this._tabs.findIndex((t) => t.id === tabId);
    if (idx === -1) return;

    this._tabs.splice(idx, 1);
    const tabEl = this._tabBarEl?.querySelector(`[data-tab-id="${tabId}"]`);
    tabEl?.remove();

    if (this._activeTabId === tabId) {
      const next = this._tabs[Math.max(0, idx - 1)];
      if (next) this.switchTab(next.id);
      else this._activeTabId = null;
    }
  }

  /**
   * Make a tab active.
   * @param {string} tabId
   */
  switchTab(tabId) {
    const tab = this._tabs.find((t) => t.id === tabId);
    if (!tab) return;

    this._activeTabId = tabId;

    // Update tab bar visual state
    this._tabBarEl?.querySelectorAll('.tab-item').forEach((el) => {
      el.classList.toggle('tab-active', el.dataset.tabId === tabId);
      el.setAttribute('aria-selected', String(el.dataset.tabId === tabId));
    });

    if (typeof this._onTabChangeCallback === 'function') {
      this._onTabChangeCallback(tab);
    }
  }

  /**
   * Update a tab's URL, title, and safety level.
   * @param {string} tabId
   * @param {string} url
   * @param {string} title
   * @param {string} [safety='unknown']
   */
  updateTab(tabId, url, title, safety = 'unknown') {
    const tab = this._tabs.find((t) => t.id === tabId);
    if (!tab) return;

    tab.url = url;
    tab.title = title || url;
    tab.safety = safety;

    const tabEl = this._tabBarEl?.querySelector(`[data-tab-id="${tabId}"]`);
    if (tabEl) {
      const titleEl = tabEl.querySelector('.tab-title');
      if (titleEl) titleEl.textContent = this._truncate(tab.title, 20);
      tabEl.className = `tab-item tab-safety-${safety}`;
      if (this._activeTabId === tabId) tabEl.classList.add('tab-active');
      tabEl.dataset.tabId = tabId;
      tabEl.setAttribute('title', tab.title);
    }
  }

  /**
   * Get the currently active tab.
   * @returns {Tab|null}
   */
  getCurrentTab() {
    return this._tabs.find((t) => t.id === this._activeTabId) || null;
  }

  /**
   * Get all tabs.
   * @returns {Tab[]}
   */
  getAllTabs() {
    return [...this._tabs];
  }

  /**
   * Register a callback for tab-switch events.
   * @param {Function} callback - Receives the newly active Tab object.
   */
  onTabChange(callback) {
    this._onTabChangeCallback = callback;
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  /**
   * Create and insert a tab DOM element.
   * @param {Tab} tab
   */
  _renderTab(tab) {
    if (!this._tabBarEl) return;

    const el = document.createElement('div');
    el.className = `tab-item tab-safety-${tab.safety}`;
    el.dataset.tabId = tab.id;
    el.setAttribute('role', 'tab');
    el.setAttribute('aria-selected', 'false');
    el.setAttribute('tabindex', '0');
    el.setAttribute('title', tab.title);
    el.innerHTML = `
      <span class="tab-title">${this._truncate(tab.title, 20)}</span>
      <button class="tab-close-btn" aria-label="Close tab" title="Close tab">×</button>
    `;

    el.addEventListener('click', (e) => {
      if (!e.target.classList.contains('tab-close-btn')) {
        this.switchTab(tab.id);
      }
    });

    el.querySelector('.tab-close-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      this.removeTab(tab.id);
    });

    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') this.switchTab(tab.id);
    });

    this._tabBarEl.appendChild(el);
  }

  /**
   * Truncate a string to a maximum length.
   * @param {string} str
   * @param {number} max
   * @returns {string}
   */
  _truncate(str, max) {
    if (!str) return '';
    return str.length <= max ? str : str.slice(0, max - 1) + '…';
  }
}

// Export as singleton
const tabManager = new TabManager();
export default tabManager;
