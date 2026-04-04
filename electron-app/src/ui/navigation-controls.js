/**
 * navigation-controls.js
 * Manages back, forward, refresh, and home button behaviours.
 */

class NavigationControls {
  constructor() {
    this._backBtn = null;
    this._forwardBtn = null;
    this._refreshBtn = null;
    this._homeBtn = null;

    this._callbacks = {
      back: null,
      forward: null,
      refresh: null,
      home: null,
    };
  }

  /**
   * Bind the navigation buttons and attach event listeners.
   * @param {HTMLElement} backBtn
   * @param {HTMLElement} forwardBtn
   * @param {HTMLElement} refreshBtn
   * @param {HTMLElement} homeBtn
   */
  init(backBtn, forwardBtn, refreshBtn, homeBtn) {
    this._backBtn = backBtn;
    this._forwardBtn = forwardBtn;
    this._refreshBtn = refreshBtn;
    this._homeBtn = homeBtn;

    this._bindButton(backBtn, 'back');
    this._bindButton(forwardBtn, 'forward');
    this._bindButton(refreshBtn, 'refresh');
    this._bindButton(homeBtn, 'home');
  }

  /**
   * Attach a click listener to a button.
   * @param {HTMLElement|null} btn
   * @param {string} action
   */
  _bindButton(btn, action) {
    if (!btn) return;
    btn.addEventListener('click', () => {
      if (typeof this._callbacks[action] === 'function') {
        this._callbacks[action]();
      }
    });
  }

  /**
   * Register a callback for the Back button.
   * @param {Function} callback
   */
  onBack(callback) { this._callbacks.back = callback; }

  /**
   * Register a callback for the Forward button.
   * @param {Function} callback
   */
  onForward(callback) { this._callbacks.forward = callback; }

  /**
   * Register a callback for the Refresh button.
   * @param {Function} callback
   */
  onRefresh(callback) { this._callbacks.refresh = callback; }

  /**
   * Register a callback for the Home button.
   * @param {Function} callback
   */
  onHome(callback) { this._callbacks.home = callback; }

  /**
   * Enable or disable the back button.
   * @param {boolean} enabled
   */
  setBackEnabled(enabled) {
    if (this._backBtn) {
      this._backBtn.disabled = !enabled;
      this._backBtn.setAttribute('aria-disabled', String(!enabled));
    }
  }

  /**
   * Enable or disable the forward button.
   * @param {boolean} enabled
   */
  setForwardEnabled(enabled) {
    if (this._forwardBtn) {
      this._forwardBtn.disabled = !enabled;
      this._forwardBtn.setAttribute('aria-disabled', String(!enabled));
    }
  }
}

// Export as singleton
const navigationControls = new NavigationControls();
export default navigationControls;
