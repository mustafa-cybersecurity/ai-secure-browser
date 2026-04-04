/**
 * config.js
 * Application configuration utility.
 * Stores and retrieves settings using localStorage.
 */

const CONFIG_KEY = 'aiSecureBrowserSettings';

/** Default application settings. */
const DEFAULT_SETTINGS = {
  language: 'en',
  showTips: true,
  tipsFrequency: 'medium',
  blockDangerous: true,
  warnSuspicious: true,
  textSize: 'large',
  highContrast: false,
  homeUrl: 'https://www.google.com',
};

class Config {
  constructor() {
    /** @type {object} */
    this._settings = { ...DEFAULT_SETTINGS };
    this.load();
  }

  /**
   * Load settings from localStorage, merging with defaults.
   */
  load() {
    try {
      const raw = localStorage.getItem(CONFIG_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        this._settings = { ...DEFAULT_SETTINGS, ...saved };
      }
    } catch (err) {
      console.warn('[Config] Could not load settings:', err.message);
      this._settings = { ...DEFAULT_SETTINGS };
    }
  }

  /**
   * Persist current settings to localStorage.
   */
  save() {
    try {
      localStorage.setItem(CONFIG_KEY, JSON.stringify(this._settings));
    } catch (err) {
      console.warn('[Config] Could not save settings:', err.message);
    }
  }

  /**
   * Get a setting value by key.
   * @param {string} key
   * @returns {*}
   */
  get(key) {
    return key in this._settings ? this._settings[key] : DEFAULT_SETTINGS[key];
  }

  /**
   * Set a setting value and immediately persist.
   * @param {string} key
   * @param {*} value
   */
  set(key, value) {
    this._settings[key] = value;
    this.save();
  }

  /**
   * Return a copy of all settings.
   * @returns {object}
   */
  getAll() {
    return { ...this._settings };
  }

  /**
   * Merge an object of settings and persist.
   * @param {object} updates
   */
  setAll(updates) {
    this._settings = { ...this._settings, ...updates };
    this.save();
  }

  /**
   * Reset all settings to defaults and persist.
   */
  reset() {
    this._settings = { ...DEFAULT_SETTINGS };
    this.save();
  }
}

// Export as singleton
const config = new Config();
export default config;
