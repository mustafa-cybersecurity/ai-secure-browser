/**
 * tips-ui.js
 * Controls tip display: sliding notifications, sidebar panel, and auto-rotation.
 */

class TipsUI {
  constructor() {
    /** @type {HTMLElement|null} */
    this._notificationEl = null;

    /** @type {HTMLElement|null} */
    this._sidebarEl = null;

    /** @type {number|null} Auto-rotation interval ID. */
    this._rotationTimer = null;

    /** @type {Function|null} Callback fired when user dismisses a tip. */
    this._onDismiss = null;
  }

  /**
   * Initialise with DOM elements.
   * @param {HTMLElement} notificationElement - The sliding notification container.
   * @param {HTMLElement} sidebarElement - The sidebar tip panel.
   */
  init(notificationElement, sidebarElement) {
    this._notificationEl = notificationElement;
    this._sidebarEl = sidebarElement;
    this.bindDismissButton();
  }

  /**
   * Show a sliding tip notification.
   * @param {object} tip - Tip object from tips-database.
   * @param {'en'|'ar'} [language='en']
   */
  showTipNotification(tip, language = 'en') {
    if (!this._notificationEl || !tip) return;

    const lang = language === 'ar' ? 'ar' : 'en';
    const title = tip.title?.[lang] || tip.title?.en || '';
    const content = tip.content?.[lang] || tip.content?.en || '';
    const icon = tip.icon || '💡';

    const titleEl = this._notificationEl.querySelector('.tip-title');
    const contentEl = this._notificationEl.querySelector('.tip-content');
    const iconEl = this._notificationEl.querySelector('.tip-icon');

    if (titleEl) titleEl.textContent = title;
    if (contentEl) contentEl.textContent = content;
    if (iconEl) iconEl.textContent = icon;

    this._notificationEl.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    this._notificationEl.classList.remove('tip-hidden');
    this._notificationEl.classList.add('tip-visible');

    // Auto-hide after 12 seconds
    clearTimeout(this._autoHideTimer);
    this._autoHideTimer = setTimeout(() => this.hideTipNotification(), 12000);
  }

  /**
   * Hide the tip notification panel.
   */
  hideTipNotification() {
    if (!this._notificationEl) return;
    this._notificationEl.classList.remove('tip-visible');
    this._notificationEl.classList.add('tip-hidden');
    clearTimeout(this._autoHideTimer);
  }

  /**
   * Update the tip displayed in the sidebar panel.
   * @param {object} tip
   * @param {'en'|'ar'} [language='en']
   */
  updateSidebarTip(tip, language = 'en') {
    if (!this._sidebarEl || !tip) return;

    const lang = language === 'ar' ? 'ar' : 'en';
    const title = tip.title?.[lang] || tip.title?.en || '';
    const content = tip.content?.[lang] || tip.content?.en || '';
    const icon = tip.icon || '💡';

    const titleEl = this._sidebarEl.querySelector('.sidebar-tip-title');
    const contentEl = this._sidebarEl.querySelector('.sidebar-tip-content');
    const iconEl = this._sidebarEl.querySelector('.sidebar-tip-icon');

    if (titleEl) titleEl.textContent = title;
    if (contentEl) contentEl.textContent = content;
    if (iconEl) iconEl.textContent = icon;

    this._sidebarEl.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  }

  /**
   * Populate the tip history section in the sidebar.
   * @param {object[]} tips - Array of tip objects.
   * @param {'en'|'ar'} [language='en']
   */
  showTipHistory(tips, language = 'en') {
    if (!this._sidebarEl) return;

    const historyEl = this._sidebarEl.querySelector('.tip-history-list');
    if (!historyEl) return;

    const lang = language === 'ar' ? 'ar' : 'en';
    historyEl.innerHTML = '';

    if (!tips || tips.length === 0) {
      historyEl.innerHTML = `<li class="tip-history-empty">${lang === 'ar' ? 'لا توجد نصائح سابقة.' : 'No previous tips yet.'}</li>`;
      return;
    }

    for (const tip of tips) {
      const li = document.createElement('li');
      li.className = 'tip-history-item';
      li.textContent = `${tip.icon || '💡'} ${tip.title?.[lang] || tip.title?.en || ''}`;
      historyEl.appendChild(li);
    }
  }

  /**
   * Wire up the dismiss/close button inside the notification.
   */
  bindDismissButton() {
    if (!this._notificationEl) return;

    const btn = this._notificationEl.querySelector('.tip-dismiss-btn');
    if (btn) {
      btn.addEventListener('click', () => {
        this.hideTipNotification();
        if (typeof this._onDismiss === 'function') this._onDismiss();
      });
    }
  }

  /**
   * Register a callback to be called when the user dismisses a tip.
   * @param {Function} callback
   */
  onDismiss(callback) {
    this._onDismiss = callback;
  }

  /**
   * Start auto-rotating tip notifications at the given interval.
   * @param {number} intervalMs - Milliseconds between tips.
   * @param {Function} getTipFn - Zero-arg function that returns the next tip to show.
   * @param {string} [language='en']
   */
  startAutoRotation(intervalMs, getTipFn, language = 'en') {
    this.stopAutoRotation();
    this._rotationTimer = setInterval(() => {
      const tip = getTipFn();
      if (tip) this.showTipNotification(tip, language);
    }, intervalMs);
  }

  /**
   * Stop the auto-rotation timer.
   */
  stopAutoRotation() {
    if (this._rotationTimer !== null) {
      clearInterval(this._rotationTimer);
      this._rotationTimer = null;
    }
  }
}

// Export as singleton
const tipsUI = new TipsUI();
export default tipsUI;
