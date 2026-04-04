/**
 * security-checker.js
 * Unified security checker that combines URL threat analysis and
 * page content analysis into a single, easy-to-use API.
 */

import threatAnalyzer from './threat-analyzer.js';
import contentAnalyzer from './content-analyzer.js';

/**
 * Merge two threat levels and return the more severe one.
 * @param {'safe'|'suspicious'|'dangerous'} a
 * @param {'safe'|'suspicious'|'dangerous'} b
 * @returns {'safe'|'suspicious'|'dangerous'}
 */
function worstLevel(a, b) {
  const order = { safe: 0, suspicious: 1, dangerous: 2 };
  return (order[a] ?? 0) >= (order[b] ?? 0) ? a : b;
}

class SecurityChecker {
  /**
   * Perform a full security check combining URL and content analysis.
   * @param {string} url
   * @param {string} [content=''] - Raw HTML content of the page.
   * @returns {{ level: string, score: number, reasons: string[], urlReport: object, contentReport: object }}
   */
  performFullCheck(url, content = '') {
    const urlReport = threatAnalyzer.analyzeURL(url);
    const contentReport = content
      ? contentAnalyzer.analyzeContent(content, url)
      : { level: 'safe', reasons: [], details: {} };

    const level = worstLevel(urlReport.level, contentReport.level);
    const reasons = [
      ...urlReport.reasons,
      ...contentReport.reasons,
    ];

    // Re-score: use max of the two scores (both already capped at 100)
    const contentScore = contentReport.level === 'dangerous' ? 70
      : contentReport.level === 'suspicious' ? 30 : 0;
    const score = Math.max(urlReport.score, contentScore);

    return { level, score, reasons, urlReport, contentReport };
  }

  /**
   * Quick URL-only security check (no content analysis).
   * @param {string} url
   * @returns {{ level: string, score: number, reasons: string[] }}
   */
  getQuickCheck(url) {
    const { level, score, reasons } = threatAnalyzer.analyzeURL(url);
    return { level, score, reasons };
  }

  /**
   * Build a full human-readable safety report suitable for the UI.
   * @param {string} url
   * @param {string} [content='']
   * @returns {{ level: string, score: number, reasons: string[], recommendation: string, icon: string }}
   */
  getSafetyReport(url, content = '') {
    const check = this.performFullCheck(url, content);

    const icons = { safe: '✅', suspicious: '⚠️', dangerous: '🚫' };
    const recommendations = {
      safe: 'This website appears to be safe. Always stay alert and never share your password.',
      suspicious: 'Be careful with this website. Double-check the address and do not enter personal information unless you are certain.',
      dangerous: 'This website is dangerous. We strongly recommend you go back immediately.',
    };

    return {
      level: check.level,
      score: check.score,
      reasons: check.reasons,
      recommendation: recommendations[check.level] ?? recommendations.safe,
      icon: icons[check.level] ?? '❓',
    };
  }

  /**
   * Determine whether a URL should be blocked entirely.
   * @param {string} url
   * @returns {boolean}
   */
  shouldBlockURL(url) {
    const { level } = this.getQuickCheck(url);
    return level === 'dangerous';
  }

  /**
   * Determine whether the user should see a warning about a URL.
   * @param {string} url
   * @returns {boolean}
   */
  shouldWarnAboutURL(url) {
    const { level } = this.getQuickCheck(url);
    return level === 'suspicious' || level === 'dangerous';
  }
}

// Export as singleton
const securityChecker = new SecurityChecker();
export default securityChecker;
