/**
 * keyword-filter.js
 * URL, title, and page-content keyword filtering for AI Secure Browser.
 *
 * Scans for security-threat keywords and restricted terms in:
 *   - URLs
 *   - Page titles
 *   - Visible page content (text passed from content-script)
 *
 * Depends on: lib/rules-database.js (must be loaded first)
 */

class KeywordFilter {
  constructor(rulesDatabase) {
    if (!rulesDatabase) {
      throw new Error('KeywordFilter requires a RulesDatabase instance.');
    }
    this.db = rulesDatabase;

    // Working copy of restricted keywords (allows runtime additions/removals).
    this._restrictedKeywords = [...this.db.RESTRICTED_KEYWORDS];
    this._threatKeywords = [...this.db.SECURITY_THREAT_KEYWORDS];
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Scan a URL for phishing keywords and restricted terms.
   * @param {string} url
   * @returns {{ found: boolean, keywords: string[], severity: 'low'|'medium'|'high' }}
   */
  scanURL(url) {
    const result = { found: false, keywords: [], severity: 'low', source: 'url' };
    try {
      if (!url || typeof url !== 'string') return result;
      const lower = url.toLowerCase();

      // Check phishing-specific URL keywords.
      for (const kw of this.db.PHISHING_KEYWORDS) {
        if (lower.includes(kw) && !result.keywords.includes(kw)) {
          result.keywords.push(kw);
        }
      }

      // Check general restricted keywords.
      for (const kw of this._restrictedKeywords) {
        if (lower.includes(kw) && !result.keywords.includes(kw)) {
          result.keywords.push(kw);
        }
      }

      result.found = result.keywords.length > 0;
      result.severity = this._calculateSeverity(result.keywords.length);
    } catch (err) {
      console.error('[KeywordFilter] scanURL error:', err);
    }
    return result;
  }

  /**
   * Scan a page title for security threat keywords and restricted terms.
   * @param {string} title
   * @returns {{ found: boolean, keywords: string[], severity: 'low'|'medium'|'high' }}
   */
  scanTitle(title) {
    const result = { found: false, keywords: [], severity: 'low', source: 'title' };
    try {
      if (!title || typeof title !== 'string') return result;
      const lower = title.toLowerCase();

      for (const kw of this._threatKeywords) {
        if (lower.includes(kw.toLowerCase()) && !result.keywords.includes(kw)) {
          result.keywords.push(kw);
        }
      }

      for (const kw of this._restrictedKeywords) {
        if (lower.includes(kw.toLowerCase()) && !result.keywords.includes(kw)) {
          result.keywords.push(kw);
        }
      }

      result.found = result.keywords.length > 0;
      result.severity = this._calculateSeverity(result.keywords.length);
    } catch (err) {
      console.error('[KeywordFilter] scanTitle error:', err);
    }
    return result;
  }

  /**
   * Scan visible page content text for security threat keywords.
   * Designed to handle large strings efficiently.
   * @param {string} content  Visible text extracted from the page DOM.
   * @returns {{ found: boolean, keywords: string[], severity: 'low'|'medium'|'high', matchCount: number }}
   */
  scanContent(content) {
    const result = { found: false, keywords: [], severity: 'low', matchCount: 0, source: 'content' };
    try {
      if (!content || typeof content !== 'string') return result;

      // Truncate very long content to avoid performance issues.
      const lower = content.toLowerCase().substring(0, 100000);

      for (const kw of this._threatKeywords) {
        const kwLower = kw.toLowerCase();
        if (lower.includes(kwLower)) {
          if (!result.keywords.includes(kw)) {
            result.keywords.push(kw);
          }
          // Count total occurrences for scoring.
          let idx = 0;
          while ((idx = lower.indexOf(kwLower, idx)) !== -1) {
            result.matchCount++;
            idx += kwLower.length;
          }
        }
      }

      for (const kw of this._restrictedKeywords) {
        const kwLower = kw.toLowerCase();
        if (lower.includes(kwLower) && !result.keywords.includes(kw)) {
          result.keywords.push(kw);
          result.matchCount++;
        }
      }

      result.found = result.keywords.length > 0;
      result.severity = this._calculateContentSeverity(result.keywords.length, result.matchCount);
    } catch (err) {
      console.error('[KeywordFilter] scanContent error:', err);
    }
    return result;
  }

  /**
   * Run all three scans and return a combined verdict.
   * @param {string} url
   * @param {string} title
   * @param {string} content
   * @returns {{
   *   found: boolean,
   *   severity: 'low'|'medium'|'high',
   *   urlResult: object,
   *   titleResult: object,
   *   contentResult: object,
   *   allKeywords: string[],
   *   summary: string
   * }}
   */
  getFilterResult(url, title, content) {
    const urlResult = this.scanURL(url);
    const titleResult = this.scanTitle(title);
    const contentResult = this.scanContent(content);

    const allKeywords = [
      ...new Set([
        ...urlResult.keywords,
        ...titleResult.keywords,
        ...contentResult.keywords
      ])
    ];

    const found = urlResult.found || titleResult.found || contentResult.found;

    // Overall severity is the highest of the three.
    const severityRank = { low: 1, medium: 2, high: 3 };
    const highestSeverity = [urlResult.severity, titleResult.severity, contentResult.severity]
      .reduce((best, current) =>
        severityRank[current] > severityRank[best] ? current : best, 'low');

    const summary = found
      ? this._buildSummary(allKeywords, highestSeverity)
      : 'No suspicious keywords were found on this page.';

    return {
      found,
      severity: highestSeverity,
      urlResult,
      titleResult,
      contentResult,
      allKeywords,
      summary
    };
  }

  /**
   * Dynamically add a keyword to the restricted list (persists in memory only).
   * @param {string} keyword
   * @returns {boolean} true if added, false if already present
   */
  addRestrictedKeyword(keyword) {
    try {
      if (!keyword || typeof keyword !== 'string') return false;
      const kw = keyword.trim().toLowerCase();
      if (this._restrictedKeywords.includes(kw)) return false;
      this._restrictedKeywords.push(kw);
      return true;
    } catch (err) {
      console.error('[KeywordFilter] addRestrictedKeyword error:', err);
      return false;
    }
  }

  /**
   * Remove a keyword from the restricted list.
   * @param {string} keyword
   * @returns {boolean} true if removed, false if not found
   */
  removeRestrictedKeyword(keyword) {
    try {
      if (!keyword || typeof keyword !== 'string') return false;
      const kw = keyword.trim().toLowerCase();
      const idx = this._restrictedKeywords.indexOf(kw);
      if (idx === -1) return false;
      this._restrictedKeywords.splice(idx, 1);
      return true;
    } catch (err) {
      console.error('[KeywordFilter] removeRestrictedKeyword error:', err);
      return false;
    }
  }

  /**
   * Return a copy of the current restricted keywords list.
   * @returns {string[]}
   */
  getRestrictedKeywords() {
    return [...this._restrictedKeywords];
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  /** Map keyword count to severity for URL / title scans. */
  _calculateSeverity(count) {
    if (count >= 4) return 'high';
    if (count >= 2) return 'medium';
    if (count >= 1) return 'low';
    return 'low';
  }

  /** Map keyword count + match frequency to severity for content scans. */
  _calculateContentSeverity(uniqueCount, totalMatches) {
    if (uniqueCount >= 3 || totalMatches >= 6) return 'high';
    if (uniqueCount >= 2 || totalMatches >= 3) return 'medium';
    if (uniqueCount >= 1) return 'low';
    return 'low';
  }

  /** Build a plain-language summary of filter findings. */
  _buildSummary(keywords, severity) {
    const severityLabel = {
      high: 'very suspicious',
      medium: 'somewhat suspicious',
      low: 'mildly suspicious'
    }[severity] || 'suspicious';

    if (keywords.length === 0) return 'No suspicious keywords found.';

    const sample = keywords.slice(0, 3).map(k => `"${k}"`).join(', ');
    const more = keywords.length > 3 ? ` and ${keywords.length - 3} more` : '';

    return `This page looks ${severityLabel}. It contains phrases like ${sample}${more} that are commonly used in scam or phishing websites.`;
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = KeywordFilter;
} else if (typeof window !== 'undefined') {
  window.KeywordFilter = KeywordFilter;
}
