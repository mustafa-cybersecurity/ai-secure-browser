/**
 * content-analyzer.js
 * Analyzes page HTML content for threats such as fake login pages,
 * suspicious scripts, and threat keywords.
 */

const THREAT_KEYWORDS = [
  'verify your account', 'your account has been suspended', 'click here immediately',
  'confirm your identity', 'enter your social security', 'enter your credit card',
  'your password has expired', 'unusual activity detected', 'win a free gift',
  'you have been selected', 'claim your prize', 'limited time offer expires',
  'act now or lose access', 'your computer is infected', 'call microsoft support',
  'call apple support', 'your bank account is at risk', 'update payment method',
  'verify billing information', 'download required', 'install required plugin',
  'security certificate error', 'your session has expired click to renew',
];

const SUSPICIOUS_SCRIPT_PATTERNS = [
  /eval\s*\(/i,
  /document\.write\s*\(/i,
  /unescape\s*\(/i,
  /fromCharCode/i,
  /String\.fromCharCode/i,
  /window\.location\s*=\s*['"]/i,
  /\.readyState\s*===?\s*['"]/i,
  /setTimeout\s*\(\s*['"`]/i,
  /setInterval\s*\(\s*['"`]/i,
];

const FAKE_LOGIN_INDICATORS = [
  'type="password"',
  'name="password"',
  'name="passwd"',
  'name="pass"',
  'name="pwd"',
  'id="password"',
  'id="passwd"',
];

class ContentAnalyzer {
  /**
   * Full content analysis combining all sub-checks.
   * @param {string} html - Raw HTML of the page.
   * @param {string} url - URL of the page.
   * @returns {{ level: 'safe'|'suspicious'|'dangerous', reasons: string[], details: object }}
   */
  analyzeContent(html, url) {
    const reasons = [];
    let score = 0;

    if (!html || typeof html !== 'string') {
      return { level: 'safe', reasons: [], details: {} };
    }

    // Fake login page detection
    const fakeLogin = this.detectFakeLoginPage(html, url);
    if (fakeLogin.detected) {
      score += 60;
      reasons.push('This page appears to contain a login form that may be fake.');
    }

    // Threat keyword scan
    const text = this.extractTextContent(html);
    const kwHits = this.scanForThreatKeywords(text);
    if (kwHits.length > 0) {
      score += Math.min(kwHits.length * 15, 40);
      reasons.push(`The page content contains alarming phrases: "${kwHits[0]}"`);
    }

    // Suspicious scripts
    const scriptIssues = this.detectSuspiciousScripts(html);
    if (scriptIssues.length > 0) {
      score += Math.min(scriptIssues.length * 10, 30);
      reasons.push('The page contains code that behaves in a suspicious way.');
    }

    score = Math.min(score, 100);
    const level = this.getContentThreatLevel(score);

    return {
      level,
      reasons,
      details: {
        fakeLoginDetected: fakeLogin.detected,
        threatKeywords: kwHits,
        suspiciousScripts: scriptIssues,
      },
    };
  }

  /**
   * Detect whether a page appears to be a fake login form.
   * @param {string} html
   * @param {string} [url='']
   * @returns {{ detected: boolean, indicators: string[] }}
   */
  detectFakeLoginPage(html, url = '') {
    const lower = html.toLowerCase();
    const indicators = [];

    const hasPasswordField = FAKE_LOGIN_INDICATORS.some((ind) => lower.includes(ind.toLowerCase()));
    if (!hasPasswordField) return { detected: false, indicators: [] };

    // A login form on a non-HTTPS URL is suspicious
    if (url.startsWith('http://')) {
      indicators.push('Password field on non-HTTPS page');
    }

    // Form action points to a different domain
    const actionMatch = lower.match(/action\s*=\s*["']([^"']+)["']/);
    if (actionMatch) {
      try {
        const actionHost = new URL(actionMatch[1]).hostname;
        const pageHost = url ? new URL(url).hostname : '';
        if (pageHost && actionHost && actionHost !== pageHost) {
          indicators.push(`Form submits to a different domain: ${actionHost}`);
        }
      } catch {
        // Relative URL or parse failure — not suspicious
      }
    }

    // Lookalike brand names in the page
    const brands = ['paypal', 'apple', 'microsoft', 'google', 'amazon', 'facebook', 'netflix', 'chase', 'bank'];
    for (const brand of brands) {
      if (lower.includes(brand)) {
        indicators.push(`Page mentions brand: ${brand}`);
        break;
      }
    }

    return { detected: indicators.length > 0, indicators };
  }

  /**
   * Strip HTML tags to get visible text content.
   * @param {string} html
   * @returns {string}
   */
  extractTextContent(html) {
    return html
      // Use \s* to tolerate whitespace inside closing tags (e.g. </script >)
      .replace(/<script[\s\S]*?<\/\s*script\s*>/gi, ' ')
      .replace(/<style[\s\S]*?<\/\s*style\s*>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .toLowerCase()
      .trim();
  }

  /**
   * Scan text for known threat keywords.
   * @param {string} text - Visible page text (lowercase).
   * @returns {string[]} Matched keywords/phrases.
   */
  scanForThreatKeywords(text) {
    return THREAT_KEYWORDS.filter((kw) => text.includes(kw.toLowerCase()));
  }

  /**
   * Check for suspicious JavaScript patterns in raw HTML.
   * @param {string} html
   * @returns {string[]} Description of suspicious patterns found.
   */
  detectSuspiciousScripts(html) {
    const found = [];
    for (const pattern of SUSPICIOUS_SCRIPT_PATTERNS) {
      if (pattern.test(html)) {
        found.push(pattern.source);
      }
    }
    return found;
  }

  /**
   * Convert a numeric score to a threat level string.
   * @param {number} score
   * @returns {'safe'|'suspicious'|'dangerous'}
   */
  getContentThreatLevel(score) {
    if (score >= 70) return 'dangerous';
    if (score >= 30) return 'suspicious';
    return 'safe';
  }
}

// Export as singleton
const contentAnalyzer = new ContentAnalyzer();
export default contentAnalyzer;
