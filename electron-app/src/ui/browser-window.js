/**
 * browser-window.js
 * Main BrowserController — wires all UI components together and coordinates
 * the navigation flow with security checks and tips.
 */

import config from '../utils/config.js';
import logger from '../utils/logger.js';
import securityChecker from '../security/security-checker.js';
import tipsEngine from '../tips/tips-engine.js';
import tipsUI from '../tips/tips-ui.js';
import addressBar from './address-bar.js';
import navigationControls from './navigation-controls.js';
import safetyStatus from './safety-status.js';
import tabManager from './tab-manager.js';
import i18n from '../i18n/i18n.js';

class BrowserController {
  constructor() {
    /** @type {HTMLElement|null} Electron <webview> element. */
    this._webview = null;

    /** @type {Function[]} URL-change listeners. */
    this._urlChangeCallbacks = [];

    /** @type {Function[]} Page-load listeners. */
    this._pageLoadCallbacks = [];

    /** @type {HTMLElement|null} Warning overlay element. */
    this._warningOverlay = null;

    /** @type {HTMLElement|null} Settings modal. */
    this._settingsModal = null;

    /** @type {HTMLElement|null} Password strength popup. */
    this._passwordPopup = null;

    /** @type {string} Current URL. */
    this._currentUrl = '';
  }

  /**
   * Initialise the controller by binding all UI elements.
   * Call this once the DOM is fully loaded.
   */
  async init() {
    logger.info('BrowserController: initialising');

    // Load persisted settings and apply theme/language
    const settings = config.getAll();
    this._applySettings(settings);

    // Grab DOM references
    this._webview = document.getElementById('main-webview');
    this._warningOverlay = document.getElementById('warning-overlay');
    this._settingsModal = document.getElementById('settings-modal');
    this._passwordPopup = document.getElementById('password-popup');

    // Wire address bar
    const addrInput = document.getElementById('address-input');
    const addrStatus = document.getElementById('address-status');
    addressBar.init(addrInput, addrStatus);
    addressBar.onNavigate((url) => this.navigate(url));

    // Wire navigation controls
    navigationControls.init(
      document.getElementById('btn-back'),
      document.getElementById('btn-forward'),
      document.getElementById('btn-refresh'),
      document.getElementById('btn-home'),
    );
    navigationControls.onBack(() => this.goBack());
    navigationControls.onForward(() => this.goForward());
    navigationControls.onRefresh(() => this.reload());
    navigationControls.onHome(() => this.goHome());
    navigationControls.setBackEnabled(false);
    navigationControls.setForwardEnabled(false);

    // Wire safety badge
    safetyStatus.init(
      document.getElementById('safety-badge'),
      document.getElementById('safety-details'),
    );
    safetyStatus.update('unknown', [], 0, i18n.getCurrentLanguage());

    // Wire tab manager
    tabManager.init(
      document.getElementById('tab-bar'),
      document.getElementById('content-area'),
    );
    const firstTabId = tabManager.addTab(config.get('homeUrl'), 'Home');
    tabManager.onTabChange((tab) => {
      if (tab.url && tab.url !== 'about:blank') {
        this.navigate(tab.url);
      }
    });

    // Wire tips UI
    tipsUI.init(
      document.getElementById('tip-notification'),
      document.getElementById('sidebar-tips'),
    );
    tipsEngine.init();

    // Webview events
    this._bindWebviewEvents();

    // Settings button
    const settingsBtn = document.getElementById('btn-settings');
    if (settingsBtn) settingsBtn.addEventListener('click', () => this._openSettings());

    // Warning overlay close button
    const warnClose = document.getElementById('warning-go-back');
    if (warnClose) warnClose.addEventListener('click', () => this._hideWarning());

    const warnProceed = document.getElementById('warning-proceed');
    if (warnProceed) warnProceed.addEventListener('click', () => this._proceedDespiteWarning());

    // Language toggle
    const langBtn = document.getElementById('btn-language');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        const next = i18n.getCurrentLanguage() === 'en' ? 'ar' : 'en';
        i18n.setLanguage(next);
        config.set('language', next);
        this._refreshTipsLanguage();
      });
    }

    // Settings modal save/cancel
    const saveBtn = document.getElementById('settings-save');
    if (saveBtn) saveBtn.addEventListener('click', () => this._saveSettings());

    const cancelBtn = document.getElementById('settings-cancel');
    if (cancelBtn) cancelBtn.addEventListener('click', () => this._closeSettings());

    // Settings modal close on overlay click
    if (this._settingsModal) {
      this._settingsModal.addEventListener('click', (e) => {
        if (e.target === this._settingsModal) this._closeSettings();
      });
    }

    // Password checker UI
    const pwInput = document.getElementById('password-check-input');
    if (pwInput) {
      pwInput.addEventListener('input', () => this._checkPasswordStrength(pwInput.value));
    }

    // Listen for safety updates from main process (if available)
    if (window.electronAPI?.onSafetyUpdate) {
      window.electronAPI.onSafetyUpdate((data) => {
        safetyStatus.update(data.level, data.reasons, data.score, i18n.getCurrentLanguage());
      });
    }

    // Start tip auto-rotation
    this._startTipRotation();

    // Navigate to home
    this.navigate(config.get('homeUrl'));

    logger.info('BrowserController: ready');
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  /**
   * Navigate to a URL, performing security checks first.
   * @param {string} url
   */
  async navigate(url) {
    const validated = this.validateURL(url);
    if (!validated) {
      logger.warn('BrowserController: invalid URL', url);
      return;
    }

    logger.info('BrowserController: navigating to', validated);

    // Quick security check
    const check = securityChecker.getQuickCheck(validated);

    if (check.level === 'dangerous' && config.get('blockDangerous')) {
      this._showWarning(validated, check);
      return;
    }

    if (check.level === 'suspicious' && config.get('warnSuspicious')) {
      this._showSuspiciousWarning(validated, check);
    }

    // Update UI
    addressBar.setURL(validated);
    addressBar.setSafetyStatus(check.level);
    addressBar.showLockIcon(validated.startsWith('https://'));
    safetyStatus.update(check.level, check.reasons, check.score, i18n.getCurrentLanguage());

    this._currentUrl = validated;

    // Navigate the webview
    if (this._webview) {
      try {
        this._webview.src = validated;
      } catch (err) {
        logger.error('BrowserController: webview navigation failed', err.message);
      }
    }

    // Update current tab
    const tab = tabManager.getCurrentTab();
    if (tab) tabManager.updateTab(tab.id, validated, validated, check.level);

    // Contextual tip
    if (tipsEngine.shouldShowTip()) {
      const tip = tipsEngine.getContextualTip(validated, check.level);
      if (tip) {
        tipsEngine.markTipShown(tip.id);
        tipsUI.showTipNotification(tip, i18n.getCurrentLanguage());
        tipsUI.updateSidebarTip(tip, i18n.getCurrentLanguage());
      }
    }

    // Log visit
    this._logVisit(validated);

    // Notify listeners
    this._urlChangeCallbacks.forEach((cb) => cb(validated));
  }

  /** Navigate back in webview history. */
  goBack() {
    if (this._webview?.canGoBack()) {
      this._webview.goBack();
    }
  }

  /** Navigate forward in webview history. */
  goForward() {
    if (this._webview?.canGoForward()) {
      this._webview.goForward();
    }
  }

  /** Reload the current page. */
  reload() {
    this._webview?.reload();
  }

  /** Navigate to the configured home URL. */
  goHome() {
    this.navigate(config.get('homeUrl'));
  }

  /**
   * Return the current URL.
   * @returns {string}
   */
  getCurrentURL() {
    return this._currentUrl;
  }

  // ---------------------------------------------------------------------------
  // URL validation
  // ---------------------------------------------------------------------------

  /**
   * Validate and normalise a URL string.
   * Prepends https:// if no protocol is present.
   * @param {string} input
   * @returns {string|null} Normalised URL, or null if invalid.
   */
  validateURL(input) {
    if (!input || typeof input !== 'string') return null;
    let url = input.trim();

    // Search query fallback
    if (!url.includes('.') && !url.startsWith('http')) {
      url = `https://www.google.com/search?q=${encodeURIComponent(url)}`;
    } else if (!/^https?:\/\//i.test(url)) {
      url = `https://${url}`;
    }

    try {
      new URL(url);
      return url;
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------------------
  // Event registration
  // ---------------------------------------------------------------------------

  /**
   * Register a callback invoked when the URL changes.
   * @param {Function} callback
   */
  onURLChange(callback) {
    this._urlChangeCallbacks.push(callback);
  }

  /**
   * Register a callback invoked when a page finishes loading.
   * @param {Function} callback
   */
  onPageLoad(callback) {
    this._pageLoadCallbacks.push(callback);
  }

  // ---------------------------------------------------------------------------
  // Warning overlays
  // ---------------------------------------------------------------------------

  /**
   * Show the full-screen dangerous-site warning.
   * @param {string} url
   * @param {{ level: string, reasons: string[] }} check
   */
  _showWarning(url, check) {
    if (!this._warningOverlay) return;

    const lang = i18n.getCurrentLanguage();
    const urlEl = this._warningOverlay.querySelector('#warning-url');
    const reasonsEl = this._warningOverlay.querySelector('#warning-reasons');

    if (urlEl) urlEl.textContent = url;
    if (reasonsEl) {
      reasonsEl.innerHTML = check.reasons.map((r) => `<li>${r}</li>`).join('');
    }

    this._warningOverlay.hidden = false;
    this._warningOverlay.classList.add('overlay-visible');

    // Store the blocked URL so "proceed anyway" can use it
    this._blockedUrl = url;

    safetyStatus.update('dangerous', check.reasons, check.score, lang);
  }

  /**
   * Show an inline banner for suspicious sites.
   * @param {string} url
   * @param {{ level: string, reasons: string[] }} check
   */
  _showSuspiciousWarning(url, check) {
    const banner = document.getElementById('suspicious-banner');
    if (!banner) return;

    const msgEl = banner.querySelector('.suspicious-banner-msg');
    if (msgEl) {
      msgEl.textContent = check.reasons[0] || i18n.t('warnSuspicious');
    }

    banner.hidden = false;
    setTimeout(() => { banner.hidden = true; }, 8000);
  }

  /** Hide the dangerous-site overlay. */
  _hideWarning() {
    if (this._warningOverlay) {
      this._warningOverlay.hidden = true;
      this._warningOverlay.classList.remove('overlay-visible');
    }
    this._blockedUrl = null;
    this.goBack();
  }

  /** Proceed to a blocked site despite the warning. */
  _proceedDespiteWarning() {
    const url = this._blockedUrl;
    if (!this._warningOverlay) return;
    this._warningOverlay.hidden = true;
    this._warningOverlay.classList.remove('overlay-visible');
    this._blockedUrl = null;

    if (url && this._webview) {
      this._webview.src = url;
      this._currentUrl = url;
      addressBar.setURL(url);
    }
  }

  // ---------------------------------------------------------------------------
  // Webview binding
  // ---------------------------------------------------------------------------

  /** Attach event listeners to the <webview> element. */
  _bindWebviewEvents() {
    const wv = this._webview;
    if (!wv) return;

    wv.addEventListener('did-navigate', (e) => {
      const url = e.url;
      if (url && url !== 'about:blank') {
        this._currentUrl = url;
        addressBar.setURL(url);
        addressBar.showLockIcon(url.startsWith('https://'));

        // Re-run security check after actual navigation
        const check = securityChecker.getQuickCheck(url);
        addressBar.setSafetyStatus(check.level);
        safetyStatus.update(check.level, check.reasons, check.score, i18n.getCurrentLanguage());

        const tab = tabManager.getCurrentTab();
        if (tab) tabManager.updateTab(tab.id, url, url, check.level);
      }
      navigationControls.setBackEnabled(wv.canGoBack?.() ?? false);
      navigationControls.setForwardEnabled(wv.canGoForward?.() ?? false);
    });

    wv.addEventListener('did-navigate-in-page', (e) => {
      if (e.isMainFrame) {
        this._currentUrl = e.url;
        addressBar.setURL(e.url);
      }
      navigationControls.setBackEnabled(wv.canGoBack?.() ?? false);
      navigationControls.setForwardEnabled(wv.canGoForward?.() ?? false);
    });

    wv.addEventListener('page-title-updated', (e) => {
      const tab = tabManager.getCurrentTab();
      if (tab) tabManager.updateTab(tab.id, this._currentUrl, e.title, tab.safety);
    });

    wv.addEventListener('did-fail-load', (e) => {
      if (e.errorCode !== -3) { // -3 is ERR_ABORTED (user navigation)
        logger.warn('Webview load failed', { code: e.errorCode, desc: e.errorDescription });
      }
    });

    wv.addEventListener('dom-ready', () => {
      this._pageLoadCallbacks.forEach((cb) => cb(this._currentUrl));
      navigationControls.setBackEnabled(wv.canGoBack?.() ?? false);
      navigationControls.setForwardEnabled(wv.canGoForward?.() ?? false);
    });

    // Guard webview-initiated navigations
    wv.addEventListener('will-navigate', (e) => {
      const check = securityChecker.getQuickCheck(e.url);
      if (check.level === 'dangerous' && config.get('blockDangerous')) {
        e.preventDefault();
        this._showWarning(e.url, check);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Settings
  // ---------------------------------------------------------------------------

  /** Open the settings modal and populate fields. */
  _openSettings() {
    if (!this._settingsModal) return;
    const settings = config.getAll();

    const fields = {
      'setting-language': settings.language,
      'setting-text-size': settings.textSize,
      'setting-home-url': settings.homeUrl,
    };
    for (const [id, value] of Object.entries(fields)) {
      const el = document.getElementById(id);
      if (el) el.value = value;
    }

    const checkboxes = {
      'setting-show-tips': settings.showTips,
      'setting-block-dangerous': settings.blockDangerous,
      'setting-warn-suspicious': settings.warnSuspicious,
      'setting-high-contrast': settings.highContrast,
    };
    for (const [id, value] of Object.entries(checkboxes)) {
      const el = document.getElementById(id);
      if (el) el.checked = !!value;
    }

    this._settingsModal.hidden = false;
  }

  /** Read form values and save settings. */
  _saveSettings() {
    const updates = {
      language: document.getElementById('setting-language')?.value || 'en',
      textSize: document.getElementById('setting-text-size')?.value || 'large',
      homeUrl: document.getElementById('setting-home-url')?.value || 'https://www.google.com',
      showTips: document.getElementById('setting-show-tips')?.checked ?? true,
      blockDangerous: document.getElementById('setting-block-dangerous')?.checked ?? true,
      warnSuspicious: document.getElementById('setting-warn-suspicious')?.checked ?? true,
      highContrast: document.getElementById('setting-high-contrast')?.checked ?? false,
    };

    config.setAll(updates);
    this._applySettings(updates);
    this._closeSettings();

    // Persist to main process if available
    window.electronAPI?.saveSettings(updates);
  }

  /** Close the settings modal without saving. */
  _closeSettings() {
    if (this._settingsModal) this._settingsModal.hidden = true;
  }

  /**
   * Apply settings to the UI.
   * @param {object} settings
   */
  _applySettings(settings) {
    if (settings.language) i18n.setLanguage(settings.language);
    if (settings.textSize) {
      document.documentElement.dataset.textSize = settings.textSize;
    }
    if (settings.highContrast !== undefined) {
      document.documentElement.classList.toggle('high-contrast', !!settings.highContrast);
    }
  }

  // ---------------------------------------------------------------------------
  // Password checker
  // ---------------------------------------------------------------------------

  /**
   * Check password strength and update the popup display.
   * @param {string} password
   */
  async _checkPasswordStrength(password) {
    if (!password) return;

    let result;
    try {
      result = await window.electronAPI?.checkPassword(password);
    } catch {
      result = null;
    }

    if (!result) {
      result = this._localPasswordCheck(password);
    }

    const popup = this._passwordPopup;
    if (!popup) return;

    const labelEl = popup.querySelector('.pw-strength-label');
    const scoreEl = popup.querySelector('.pw-strength-bar-fill');
    const feedbackEl = popup.querySelector('.pw-feedback');

    if (labelEl) labelEl.textContent = result.label;
    if (scoreEl) {
      const pct = (result.score / 5) * 100;
      scoreEl.style.width = `${pct}%`;
      scoreEl.className = `pw-strength-bar-fill pw-score-${result.score}`;
    }
    if (feedbackEl) {
      feedbackEl.innerHTML = result.feedback.map((f) => `<li>${f}</li>`).join('');
    }

    popup.hidden = false;
  }

  /**
   * Simple client-side password strength check as fallback.
   * @param {string} pw
   * @returns {{ score: number, label: string, feedback: string[] }}
   */
  _localPasswordCheck(pw) {
    const feedback = [];
    let score = 0;
    if (pw.length >= 8) score++; else feedback.push('Use at least 8 characters.');
    if (pw.length >= 12) score++; else if (pw.length >= 8) feedback.push('12+ characters is even better.');
    if (/[A-Z]/.test(pw)) score++; else feedback.push('Add an uppercase letter.');
    if (/[0-9]/.test(pw)) score++; else feedback.push('Add a number.');
    if (/[^A-Za-z0-9]/.test(pw)) score++; else feedback.push('Add a special character.');
    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    return { score, label: labels[Math.min(score, labels.length - 1)], feedback };
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /** Log a visit to IPC (best-effort). */
  _logVisit(url) {
    try {
      window.electronAPI?.logVisit({ url, visitedAt: new Date().toISOString() });
    } catch {
      // Non-fatal
    }
  }

  /** Restart tip auto-rotation with current language and frequency. */
  _startTipRotation() {
    const freq = config.get('tipsFrequency') || 'medium';
    const intervals = { low: 300000, medium: 120000, high: 60000 };
    const ms = intervals[freq] ?? 120000;

    tipsUI.startAutoRotation(ms, () => {
      const tip = tipsEngine.getNextTip();
      if (tip) tipsEngine.markTipShown(tip.id);
      return tip;
    }, i18n.getCurrentLanguage());
  }

  /** Refresh tips language after language switch. */
  _refreshTipsLanguage() {
    tipsUI.stopAutoRotation();
    this._startTipRotation();
    const tip = tipsEngine.getNextTip();
    if (tip) tipsUI.updateSidebarTip(tip, i18n.getCurrentLanguage());
  }
}

// Export as singleton
const browserController = new BrowserController();
export default browserController;
