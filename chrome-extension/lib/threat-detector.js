/**
 * threat-detector.js
 * Core threat-detection engine for AI Secure Browser.
 *
 * Analyses URLs for phishing indicators, typosquatting, malicious patterns,
 * and calculates an overall threat score (0–100) with a human-readable level.
 *
 * Depends on: lib/rules-database.js (must be loaded/imported first)
 */

class ThreatDetector {
  constructor(rulesDatabase) {
    if (!rulesDatabase) {
      throw new Error('ThreatDetector requires a RulesDatabase instance.');
    }
    this.db = rulesDatabase;
  }

  // ---------------------------------------------------------------------------
  // Public API
  // ---------------------------------------------------------------------------

  /**
   * Analyse a URL and return a structured threat assessment.
   * @param {string} url
   * @returns {{ level: 'safe'|'suspicious'|'dangerous', reasons: string[], score: number }}
   */
  analyzeURL(url) {
    const result = {
      level: 'safe',
      reasons: [],
      score: 0,
      url
    };

    try {
      // Reject clearly invalid URLs early.
      if (!url || typeof url !== 'string' || url.trim() === '') {
        return result;
      }

      // Chrome internal and extension pages are always safe.
      if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') ||
          url.startsWith('about:') || url.startsWith('data:')) {
        return result;
      }

      let parsed;
      try {
        parsed = new URL(url);
      } catch {
        // Unparseable URL — treat as suspicious.
        result.score = 30;
        result.level = 'suspicious';
        result.reasons.push('The web address could not be read properly.');
        return result;
      }

      const domain = parsed.hostname.toLowerCase().replace(/^www\./, '');

      // Short-circuit: whitelisted trusted domains.
      if (this._isSafeDomain(domain)) {
        result.level = 'safe';
        return result;
      }

      const weights = this.db.SEVERITY_WEIGHTS;
      let score = 0;

      // ---- Check 1: Known malicious domain --------------------------------
      const maliciousCheck = this.checkMaliciousDomain(domain);
      if (maliciousCheck.found) {
        score += weights.maliciousDomain;
        result.reasons.push(`This website (${domain}) is on the known dangerous sites list.`);
      }

      // ---- Check 2: No HTTPS ----------------------------------------------
      if (parsed.protocol !== 'https:') {
        score += weights.noHttps;
        result.reasons.push('This website does not use a secure connection (HTTPS).');
      }

      // ---- Check 3: IP address as hostname --------------------------------
      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
        score += weights.ipAddress;
        result.reasons.push('This website uses a raw IP address instead of a proper name — a common trick used by scammers.');
      }

      // ---- Check 4: Suspicious URL structure patterns ---------------------
      const patternCheck = this.analyzeSuspiciousPatterns(url);
      if (patternCheck.found) {
        score += weights.suspiciousPattern * patternCheck.matchCount;
        patternCheck.details.forEach(d => result.reasons.push(d));
      }

      // ---- Check 5: Phishing keywords in URL path/query ------------------
      const phishingCheck = this.detectPhishingIndicators(url);
      if (phishingCheck.found) {
        score += weights.phishingKeywordInUrl * phishingCheck.keywords.length;
        result.reasons.push(`The address contains words often used in scam websites: ${phishingCheck.keywords.join(', ')}.`);
      }

      // ---- Check 6: Suspicious TLD ----------------------------------------
      const tldCheck = this._checkSuspiciousTLD(domain);
      if (tldCheck.found) {
        score += weights.suspiciousTld;
        result.reasons.push(`The website ending (.${tldCheck.tld}) is commonly used in scam and phishing websites.`);
      }

      // ---- Check 7: Excessive subdomains ----------------------------------
      const subdCount = domain.split('.').length - 2;
      if (subdCount >= 3) {
        score += weights.excessiveSubdomains;
        result.reasons.push('This web address has an unusual number of parts — scammers sometimes do this to look like a real website.');
      }

      // ---- Check 8: Domain similarity to trusted brands -------------------
      const similarityCheck = this._checkBrandImpersonation(domain);
      if (similarityCheck.found) {
        score += weights.domainSimilarity;
        result.reasons.push(`This website name looks very similar to "${similarityCheck.trustedDomain}" — it may be pretending to be that website.`);
      }

      // Clamp score to 0–100.
      result.score = Math.min(100, score);

      // Map score to threat level.
      if (result.score >= 60) {
        result.level = 'dangerous';
      } else if (result.score >= 25) {
        result.level = 'suspicious';
      } else {
        result.level = 'safe';
      }
    } catch (err) {
      // Never crash the caller — degrade gracefully.
      console.error('[ThreatDetector] analyzeURL error:', err);
      result.level = 'suspicious';
      result.score = 30;
      result.reasons.push('We could not fully check this website. Please be careful.');
    }

    return result;
  }

  /**
   * Calculate the Levenshtein (edit) distance between two strings
   * and return a normalised similarity ratio (0 = nothing in common, 1 = identical).
   * @param {string} a
   * @param {string} b
   * @returns {number} similarity 0.0 – 1.0
   */
  checkDomainSimilarity(a, b) {
    if (!a || !b) return 0;
    a = a.toLowerCase();
    b = b.toLowerCase();
    if (a === b) return 1;

    const lenA = a.length;
    const lenB = b.length;

    // Build DP matrix.
    const matrix = Array.from({ length: lenA + 1 }, (_, i) =>
      Array.from({ length: lenB + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
    );

    for (let i = 1; i <= lenA; i++) {
      for (let j = 1; j <= lenB; j++) {
        if (a[i - 1] === b[j - 1]) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = 1 + Math.min(
            matrix[i - 1][j],     // deletion
            matrix[i][j - 1],     // insertion
            matrix[i - 1][j - 1]  // substitution
          );
        }
      }
    }

    const distance = matrix[lenA][lenB];
    const maxLen = Math.max(lenA, lenB);
    return maxLen === 0 ? 1 : 1 - distance / maxLen;
  }

  /**
   * Detect phishing-related keywords inside a URL's path and query string.
   * @param {string} url
   * @returns {{ found: boolean, keywords: string[] }}
   */
  detectPhishingIndicators(url) {
    const result = { found: false, keywords: [] };
    try {
      const lower = url.toLowerCase();
      for (const keyword of this.db.PHISHING_KEYWORDS) {
        if (lower.includes(keyword)) {
          result.keywords.push(keyword);
        }
      }
      result.found = result.keywords.length > 0;
    } catch (err) {
      console.error('[ThreatDetector] detectPhishingIndicators error:', err);
    }
    return result;
  }

  /**
   * Check whether a domain appears in the known malicious domains list.
   * Also checks if the domain ends with any listed malicious domain.
   * @param {string} domain
   * @returns {{ found: boolean, matchedDomain: string|null }}
   */
  checkMaliciousDomain(domain) {
    const result = { found: false, matchedDomain: null };
    try {
      const d = domain.toLowerCase().replace(/^www\./, '');
      for (const bad of this.db.MALICIOUS_DOMAINS) {
        if (d === bad || d.endsWith('.' + bad)) {
          result.found = true;
          result.matchedDomain = bad;
          return result;
        }
      }
    } catch (err) {
      console.error('[ThreatDetector] checkMaliciousDomain error:', err);
    }
    return result;
  }

  /**
   * Run all SUSPICIOUS_URL_PATTERNS regex checks against the URL.
   * @param {string} url
   * @returns {{ found: boolean, matchCount: number, details: string[] }}
   */
  analyzeSuspiciousPatterns(url) {
    const result = { found: false, matchCount: 0, details: [] };
    try {
      const patterns = this.db.SUSPICIOUS_URL_PATTERNS;
      const descriptions = [
        'This address uses a raw IP number instead of a website name.',
        'This address has too many sub-parts, which is unusual for legitimate websites.',
        'This address looks like it is pretending to be a well-known brand.',
        'This website address is unusually long — a common trick in scam websites.',
        'This website address has many hyphens, which is unusual.',
        'This website does not use a secure connection for a sensitive page.',
        'This web address contains hidden/encoded characters.',
        'This address contains sensitive terms like "password" or "token" — be careful.',
        'This address points to a link-shortening service that may hide a dangerous destination.'
      ];

      for (let i = 0; i < patterns.length; i++) {
        if (patterns[i].test(url)) {
          result.matchCount++;
          result.details.push(descriptions[i] || 'This web address contains a suspicious pattern.');
        }
      }
      result.found = result.matchCount > 0;
    } catch (err) {
      console.error('[ThreatDetector] analyzeSuspiciousPatterns error:', err);
    }
    return result;
  }

  /**
   * Produce a comprehensive threat score (0–100) for a URL.
   * This is a lightweight version used when a full analyzeURL result is not needed.
   * @param {string} url
   * @returns {number}
   */
  calculateThreatScore(url) {
    try {
      const analysis = this.analyzeURL(url);
      return analysis.score;
    } catch {
      return 0;
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  _isSafeDomain(domain) {
    for (const safe of this.db.SAFE_DOMAINS) {
      if (domain === safe || domain.endsWith('.' + safe)) {
        return true;
      }
    }
    return false;
  }

  _checkSuspiciousTLD(domain) {
    const result = { found: false, tld: null };
    for (const tld of this.db.PHISHING_TLD_PATTERNS) {
      if (domain.endsWith(tld)) {
        result.found = true;
        result.tld = tld.replace('.', '');
        return result;
      }
    }
    return result;
  }

  /**
   * Compare the visited domain against the core of every trusted brand domain
   * to detect typosquatting (e.g. "paypa1.com" vs "paypal.com").
   */
  _checkBrandImpersonation(domain) {
    const result = { found: false, trustedDomain: null, similarity: 0 };
    try {
      // Strip the TLD for comparison so "paypa1.net" still matches "paypal.com".
      const domainCore = domain.split('.')[0];

      for (const safe of this.db.SAFE_DOMAINS) {
        const safeCore = safe.split('.')[0];
        // Skip very short names — too many false positives.
        if (safeCore.length < 4) continue;
        // Skip exact matches — already handled by _isSafeDomain.
        if (domainCore === safeCore) continue;

        const similarity = this.checkDomainSimilarity(domainCore, safeCore);
        if (similarity >= this.db.DOMAIN_SIMILARITY_THRESHOLD && similarity < 1) {
          result.found = true;
          result.trustedDomain = safe;
          result.similarity = similarity;
          return result;
        }
      }
    } catch (err) {
      console.error('[ThreatDetector] _checkBrandImpersonation error:', err);
    }
    return result;
  }
}

// Export for both module environments and plain script loading.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ThreatDetector;
} else if (typeof window !== 'undefined') {
  window.ThreatDetector = ThreatDetector;
}
