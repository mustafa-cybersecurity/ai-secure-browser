/**
 * address-bar.js
 * Controls the address bar: URL display, safety indicator, and Enter-to-navigate.
 */

class AddressBar {
  constructor() {
    /** @type {HTMLInputElement|null} */
    this._input = null;

    /** @type {HTMLElement|null} */
    this._statusEl = null;

    /** @type {Function|null} */
    this._onNavigateCallback = null;
  }

  /**
   * Initialise with the input and status elements.
   * @param {HTMLInputElement} inputElement
   * @param {HTMLElement} statusElement
   */
  init(inputElement, statusElement) {
    this._input = inputElement;
    this._statusEl = statusElement;
    this._bindEvents();
  }

  /** Wire up keyboard and button events. */
  _bindEvents() {
    if (!this._input) return;

    this._input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const url = this.getURL();
        if (url && typeof this._onNavigateCallback === 'function') {
          this._onNavigateCallback(url);
        }
      }
    });

    // Select all on focus for easy replacement
    this._input.addEventListener('focus', () => {
      this._input.select();
    });
  }

  /**
   * Update the displayed URL.
   * @param {string} url
   */
  setURL(url) {
    if (this._input) this._input.value = url || '';
  }

  /**
   * Get the current input value.
   * @returns {string}
   */
  getURL() {
    return this._input ? this._input.value.trim() : '';
  }

  /**
   * Update the safety colour indicator on the address bar.
   * @param {'safe'|'suspicious'|'dangerous'|'unknown'} level
   */
  setSafetyStatus(level) {
    if (!this._input) return;
    this._input.classList.remove('status-safe', 'status-suspicious', 'status-dangerous', 'status-unknown');
    this._input.classList.add(`status-${level || 'unknown'}`);

    if (this._statusEl) {
      this._statusEl.className = `address-status address-status-${level || 'unknown'}`;
    }
  }

  /**
   * Show or hide the HTTPS lock icon indicator.
   * @param {boolean} isSecure
   */
  showLockIcon(isSecure) {
    if (!this._statusEl) return;
    const lock = this._statusEl.querySelector('.lock-icon');
    if (lock) {
      lock.style.display = isSecure ? 'inline' : 'none';
      lock.setAttribute('aria-label', isSecure ? 'Secure connection' : '');
    }
  }

  /**
   * Register a callback invoked when the user initiates navigation.
   * @param {Function} callback - Receives the URL string.
   */
  onNavigate(callback) {
    this._onNavigateCallback = callback;
  }

  /** Focus the address bar input. */
  focus() {
    this._input?.focus();
  }

  /** Blur (defocus) the address bar input. */
  blur() {
    this._input?.blur();
  }
}

// Export as singleton
const addressBar = new AddressBar();
export default addressBar;
