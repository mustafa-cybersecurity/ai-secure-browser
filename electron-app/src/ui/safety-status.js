/**
 * safety-status.js
 * Manages the safety badge and details panel in the toolbar.
 */

const STATUS_ICONS = { safe: '✅', suspicious: '⚠️', dangerous: '🚫', unknown: '❓' };

const STATUS_TEXT = {
  en: { safe: 'Safe', suspicious: 'Caution', dangerous: 'Dangerous', unknown: 'Unknown' },
  ar: { safe: 'آمن', suspicious: 'تنبّه', dangerous: 'خطير', unknown: 'غير معروف' },
};

class SafetyStatus {
  constructor() {
    /** @type {HTMLElement|null} */
    this._badgeEl = null;

    /** @type {HTMLElement|null} */
    this._detailsEl = null;

    /** @type {string} */
    this._currentLevel = 'unknown';
  }

  /**
   * Initialise with DOM elements.
   * @param {HTMLElement} badgeElement - The safety badge element.
   * @param {HTMLElement} [detailsElement] - Optional expandable details panel.
   */
  init(badgeElement, detailsElement = null) {
    this._badgeEl = badgeElement;
    this._detailsEl = detailsElement;

    if (this._badgeEl) {
      this._badgeEl.addEventListener('click', () => {
        if (this._detailsEl) {
          const isVisible = !this._detailsEl.hidden;
          if (isVisible) this.hideDetails(); else this.showDetails();
        }
      });
    }
  }

  /**
   * Update the safety badge and details panel.
   * @param {'safe'|'suspicious'|'dangerous'|'unknown'} level
   * @param {string[]} [reasons=[]]
   * @param {number} [score=0]
   * @param {'en'|'ar'} [language='en']
   */
  update(level, reasons = [], score = 0, language = 'en') {
    this._currentLevel = level || 'unknown';

    if (this._badgeEl) {
      const icon = this.getSafetyIcon(this._currentLevel);
      const text = this.getStatusText(this._currentLevel, language);
      this._badgeEl.textContent = `${icon} ${text}`;
      this._badgeEl.className = `safety-badge safety-${this._currentLevel}`;
      this._badgeEl.setAttribute('aria-label', `Safety status: ${text}`);
      this._badgeEl.setAttribute('role', 'status');
    }

    if (this._detailsEl) {
      const scoreText = language === 'ar' ? `نقاط الخطر: ${score}` : `Risk score: ${score}`;
      let html = `<p class="safety-score">${scoreText}</p>`;
      if (reasons.length > 0) {
        html += '<ul class="safety-reasons">';
        for (const reason of reasons) {
          html += `<li>${reason}</li>`;
        }
        html += '</ul>';
      }
      this._detailsEl.innerHTML = html;
    }

    this.animate(level);
  }

  /** Show the details panel. */
  showDetails() {
    if (this._detailsEl) {
      this._detailsEl.hidden = false;
      this._detailsEl.classList.add('details-visible');
    }
  }

  /** Hide the details panel. */
  hideDetails() {
    if (this._detailsEl) {
      this._detailsEl.hidden = true;
      this._detailsEl.classList.remove('details-visible');
    }
  }

  /**
   * Return the emoji icon for a given safety level.
   * @param {string} level
   * @returns {string}
   */
  getSafetyIcon(level) {
    return STATUS_ICONS[level] || STATUS_ICONS.unknown;
  }

  /**
   * Return the translated status text.
   * @param {string} level
   * @param {'en'|'ar'} [language='en']
   * @returns {string}
   */
  getStatusText(level, language = 'en') {
    const texts = STATUS_TEXT[language] || STATUS_TEXT.en;
    return texts[level] || texts.unknown;
  }

  /**
   * Play a brief CSS animation when safety level changes.
   * @param {string} level
   */
  animate(level) {
    if (!this._badgeEl) return;
    this._badgeEl.classList.remove('badge-pulse');
    // Trigger reflow so the animation restarts
    void this._badgeEl.offsetWidth;
    this._badgeEl.classList.add('badge-pulse');
  }
}

// Export as singleton
const safetyStatus = new SafetyStatus();
export default safetyStatus;
