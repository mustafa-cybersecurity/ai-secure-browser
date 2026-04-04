/**
 * tips-engine.js
 * Manages the selection, cycling, and frequency control of security tips.
 */

import tipsDatabase from './tips-database.js';
import config from '../utils/config.js';

/** Frequency settings → minimum milliseconds between tip displays. */
const FREQUENCY_INTERVALS = {
  low: 5 * 60 * 1000,    // 5 minutes
  medium: 2 * 60 * 1000, // 2 minutes
  high: 60 * 1000,       // 1 minute
};

/** Maps a threat level to the most relevant tip category. */
const THREAT_TO_CATEGORY = {
  phishing: 'phishing',
  dangerous: 'phishing',
  suspicious: 'scams',
  safe: 'general',
  password: 'password',
  login: 'login',
  malware: 'malware',
  scams: 'scams',
};

class TipsEngine {
  constructor() {
    /** @type {Set<string>} Tip IDs shown in this session. */
    this._shownTipIds = new Set();

    /** @type {string[]} Tip IDs shown in order (history). */
    this._tipHistory = [];

    /** @type {number} Index for sequential cycling. */
    this._cycleIndex = 0;

    /** @type {number|null} Timestamp of last shown tip. */
    this._lastShownAt = null;
  }

  /**
   * Initialise the engine, loading any persisted state.
   */
  init() {
    try {
      const raw = localStorage.getItem('tipsEngineHistory');
      if (raw) {
        this._tipHistory = JSON.parse(raw).slice(-100);
        this._shownTipIds = new Set(this._tipHistory);
      }
    } catch {
      // Start fresh if storage is unavailable
    }
  }

  /**
   * Get a random tip, optionally filtered by category.
   * Prefers tips not yet shown in this session.
   * @param {string} [category]
   * @returns {import('./tips-database.js').default[0]|null}
   */
  getRandomTip(category) {
    const pool = category && category !== 'all'
      ? tipsDatabase.filter((t) => t.category === category)
      : [...tipsDatabase];

    if (pool.length === 0) return null;

    const unseen = pool.filter((t) => !this._shownTipIds.has(t.id));
    const candidates = unseen.length > 0 ? unseen : pool;

    const index = Math.floor(Math.random() * candidates.length);
    return candidates[index];
  }

  /**
   * Get a contextually relevant tip based on the current URL and threat level.
   * @param {string} url
   * @param {string} threatLevel - 'safe' | 'suspicious' | 'dangerous'
   * @returns {object|null}
   */
  getContextualTip(url, threatLevel) {
    let category = 'general';

    if (threatLevel === 'dangerous' || threatLevel === 'suspicious') {
      category = THREAT_TO_CATEGORY[threatLevel] || 'phishing';
    } else {
      // Pick category based on URL keywords
      const lower = url.toLowerCase();
      if (lower.includes('bank') || lower.includes('finance') || lower.includes('pay')) {
        category = 'login';
      } else if (lower.includes('login') || lower.includes('signin') || lower.includes('account')) {
        category = 'password';
      } else if (lower.includes('shop') || lower.includes('buy') || lower.includes('store')) {
        category = 'scams';
      } else if (lower.includes('download') || lower.includes('install') || lower.includes('software')) {
        category = 'malware';
      }
    }

    return this.getRandomTip(category);
  }

  /**
   * Return the next tip in a round-robin cycle across all tips.
   * @returns {object}
   */
  getNextTip() {
    const tip = tipsDatabase[this._cycleIndex % tipsDatabase.length];
    this._cycleIndex = (this._cycleIndex + 1) % tipsDatabase.length;
    return tip;
  }

  /**
   * Mark a tip as shown, updating session history.
   * @param {string} tipId
   */
  markTipShown(tipId) {
    this._shownTipIds.add(tipId);
    this._tipHistory.push(tipId);
    this._lastShownAt = Date.now();

    // Persist history (keep last 100 entries).
    // Only tip IDs (e.g. "ph1", "pw2") are stored — these are public tip
    // identifiers, not user-sensitive data.
    try {
      const toSave = this._tipHistory.slice(-100);
      localStorage.setItem('tipsEngineHistory', JSON.stringify(toSave));
    } catch {
      // Non-fatal
    }
  }

  /**
   * Return a copy of the tip-ID history array.
   * @returns {string[]}
   */
  getTipHistory() {
    return [...this._tipHistory];
  }

  /**
   * Clear the shown-tip history (resets "seen" tracking).
   */
  clearHistory() {
    this._shownTipIds.clear();
    this._tipHistory = [];
    this._lastShownAt = null;
    try {
      localStorage.removeItem('tipsEngineHistory');
    } catch {
      // Non-fatal
    }
  }

  /**
   * Check whether enough time has passed to show another tip,
   * based on the user's frequency preference.
   * @returns {boolean}
   */
  shouldShowTip() {
    const showTips = config.get('showTips');
    if (!showTips) return false;

    if (this._lastShownAt === null) return true;

    const frequency = config.get('tipsFrequency') || 'medium';
    const interval = FREQUENCY_INTERVALS[frequency] ?? FREQUENCY_INTERVALS.medium;
    return Date.now() - this._lastShownAt >= interval;
  }
}

// Export as singleton
const tipsEngine = new TipsEngine();
export default tipsEngine;
