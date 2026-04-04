/**
 * threat-analyzer.js
 * Self-contained URL threat analysis module for the renderer process.
 * All security rules are built-in — no external network calls are needed.
 */

// ---------------------------------------------------------------------------
// Rules database (mirrors chrome-extension/lib/rules-database.js)
// ---------------------------------------------------------------------------

const MALICIOUS_DOMAINS = new Set([
  'phishing-site.com', 'malware-download.net', 'fake-paypal.com',
  'paypal-secure-login.com', 'bankofamerica-secure.net', 'apple-id-verify.com',
  'microsoft-support-alert.com', 'google-account-recover.com',
  'amazon-prize-claim.com', 'irs-refund-online.com',
  'social-security-update.net', 'medicare-enrollment-form.com',
  'netflix-billing-update.net', 'wellsfargo-securelogin.com',
  'chase-bank-verify.com', 'login-facebook-verify.com',
  'secure-dropbox-login.com', 'icloud-account-locked.com',
  'crypto-wallet-verify.net', 'free-prize-winner.com',
  'account-suspended-alert.net', 'urgent-security-notice.com',
  'update-your-billing.net', 'confirm-identity-now.com',
  'limited-time-offer-click.com', 'virus-detected-callnow.com',
  'tech-support-scam.net', 'grandparent-scam-site.com',
  'lottery-winner-claim.com', 'romance-scam-portal.net',
]);

const SAFE_DOMAINS = new Set([
  'google.com', 'youtube.com', 'wikipedia.org', 'apple.com', 'microsoft.com',
  'amazon.com', 'facebook.com', 'twitter.com', 'instagram.com', 'linkedin.com',
  'github.com', 'stackoverflow.com', 'reddit.com', 'nytimes.com', 'bbc.com',
  'cnn.com', 'yahoo.com', 'bing.com', 'paypal.com', 'chase.com',
  'bankofamerica.com', 'wellsfargo.com', 'netflix.com', 'hulu.com',
  'spotify.com', 'dropbox.com', 'icloud.com', 'outlook.com', 'gmail.com',
  'live.com', 'office.com', 'zoom.us', 'webex.com', 'skype.com',
  'whatsapp.com', 'telegram.org', 'signal.org',
]);

const PHISHING_KEYWORDS = [
  'login', 'signin', 'verify', 'update', 'confirm', 'account', 'secure',
  'banking', 'password', 'credential', 'validate', 'authenticate', 'recover',
  'suspended', 'unlock', 'reset', 'urgent', 'alert', 'warning', 'prize',
  'winner', 'claim', 'lottery', 'refund',
];

const PHISHING_TLD_PATTERNS = [
  '.xyz', '.top', '.club', '.online', '.site', '.website', '.tech', '.info',
  '.biz', '.click', '.link', '.live', '.stream', '.download', '.win',
  '.loan', '.review', '.trade', '.party', '.date', '.faith', '.racing',
  '.cricket', '.science', '.gq', '.cf', '.ga', '.ml', '.tk',
];

const SUSPICIOUS_URL_PATTERNS = [
  { re: /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/, weight: 35, reason: 'The address uses a raw IP number instead of a real website name.' },
  { re: /https?:\/\/([a-zA-Z0-9-]+\.){4,}/, weight: 25, reason: 'The address has an unusually large number of dots (subdomains).' },
  { re: /https?:\/\/(.*)(paypal|apple|microsoft|google|amazon|facebook|netflix|chase|wellsfargo|bankofamerica)(.*)\.(net|info|biz|xyz|top|club|online|site|website|tech)/i, weight: 50, reason: 'The address impersonates a well-known company on a suspicious domain.' },
  { re: /https?:\/\/[a-zA-Z0-9-]{40,}\./, weight: 30, reason: 'The website name is unusually long — a common trick used by scammers.' },
  { re: /https?:\/\/[a-zA-Z0-9]*-[a-zA-Z0-9]*-[a-zA-Z0-9]*-[a-zA-Z0-9]*/, weight: 20, reason: 'The address has many hyphens, which scammers often use.' },
  { re: /^http:\/\/.*\/(login|signin|verify|account|secure)/i, weight: 40, reason: 'This page asks you to log in but does not use a secure connection.' },
  { re: /https?:\/\/[^/]*%[0-9a-fA-F]{2}/, weight: 30, reason: 'The address contains hidden characters, which is suspicious.' },
  { re: /[?&](token|key|auth|pass|pwd|password)=/i, weight: 25, reason: 'The address contains sensitive data in the web address itself.' },
  { re: /https?:\/\/(bit\.ly|tinyurl\.com|goo\.gl|ow\.ly|t\.co|is\.gd|buff\.ly|adf\.ly|short\.link)/i, weight: 15, reason: 'This is a shortened link that hides the real destination.' },
];

const BRAND_DOMAINS = ['paypal', 'apple', 'microsoft', 'google', 'amazon', 'facebook', 'netflix', 'chase', 'wellsfargo', 'bankofamerica', 'instagram', 'twitter', 'linkedin', 'dropbox', 'icloud'];

const SEVERITY_WEIGHTS = {
  maliciousDomain: 100,
  suspiciousPattern: 40,
  phishingKeywordInUrl: 15,
  suspiciousTld: 20,
  domainSimilarity: 50,
  noHttps: 20,
};

// ---------------------------------------------------------------------------
// Safety labels per language
// ---------------------------------------------------------------------------
const SAFETY_LABELS = {
  en: { safe: 'Safe', suspicious: 'Suspicious', dangerous: 'Dangerous', unknown: 'Unknown' },
  ar: { safe: 'آمن', suspicious: 'مشبوه', dangerous: 'خطير', unknown: 'غير معروف' },
};

class ThreatAnalyzer {
  /**
   * Perform a comprehensive analysis of a URL.
   * @param {string} url
   * @returns {{ level: 'safe'|'suspicious'|'dangerous', score: number, reasons: string[], details: object }}
   */
  analyzeURL(url) {
    const reasons = [];
    let score = 0;

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { level: 'dangerous', score: 100, reasons: ['This does not look like a valid web address.'], details: {} };
    }

    const hostname = parsed.hostname.replace(/^www\./, '');

    // Whitelist check — exit early if known-safe
    if (SAFE_DOMAINS.has(hostname)) {
      return { level: 'safe', score: 0, reasons: [], details: { hostname, whitelisted: true } };
    }

    // Malicious domain check
    if (MALICIOUS_DOMAINS.has(hostname)) {
      return { level: 'dangerous', score: 100, reasons: ['This website is on a known dangerous list. Do not proceed.'], details: { hostname } };
    }

    // HTTPS check
    if (parsed.protocol !== 'https:') {
      score += SEVERITY_WEIGHTS.noHttps;
      reasons.push('This website does not use a secure connection (no HTTPS padlock).');
    }

    // Pattern checks
    for (const { re, weight, reason } of SUSPICIOUS_URL_PATTERNS) {
      if (re.test(url)) {
        score += weight;
        reasons.push(reason);
      }
    }

    // Phishing keyword count
    const lowerUrl = url.toLowerCase();
    const kwHits = PHISHING_KEYWORDS.filter((kw) => lowerUrl.includes(kw));
    if (kwHits.length >= 2) {
      score += kwHits.length * 10;
      reasons.push(`The address contains words often used in scams: "${kwHits.slice(0, 3).join('", "')}".`);
    }

    // Suspicious TLD
    for (const tld of PHISHING_TLD_PATTERNS) {
      if (hostname.endsWith(tld)) {
        score += SEVERITY_WEIGHTS.suspiciousTld;
        reasons.push(`The website uses an unusual address ending (${tld}), which is common in scam sites.`);
        break;
      }
    }

    // Typosquatting / domain similarity
    const simResult = this.checkDomainSimilarity(hostname);
    if (simResult) {
      score += SEVERITY_WEIGHTS.domainSimilarity;
      reasons.push(`This address looks very similar to "${simResult}" — it might be an impersonation.`);
    }

    score = Math.min(score, 100);
    const level = score >= 70 ? 'dangerous' : score >= 30 ? 'suspicious' : 'safe';

    return { level, score, reasons, details: { hostname, protocol: parsed.protocol } };
  }

  /**
   * Check if a domain looks like a typosquat of a well-known brand.
   * @param {string} domain
   * @returns {string|null} The brand domain it resembles, or null.
   */
  checkDomainSimilarity(domain) {
    const base = domain.replace(/\.[^.]+$/, ''); // strip TLD
    for (const brand of BRAND_DOMAINS) {
      const dist = this.levenshteinDistance(base, brand);
      const maxLen = Math.max(base.length, brand.length);
      const similarity = 1 - dist / maxLen;
      if (similarity >= 0.75 && base !== brand) {
        return brand + '.com';
      }
    }
    return null;
  }

  /**
   * Detect phishing indicators in a URL.
   * @param {string} url
   * @returns {{ phishing: boolean, indicators: string[] }}
   */
  detectPhishingIndicators(url) {
    const indicators = [];
    const lowerUrl = url.toLowerCase();

    const kwHits = PHISHING_KEYWORDS.filter((kw) => lowerUrl.includes(kw));
    if (kwHits.length >= 2) {
      indicators.push(`Contains phishing keywords: ${kwHits.join(', ')}`);
    }

    try {
      const { hostname } = new URL(url);
      for (const brand of BRAND_DOMAINS) {
        if (hostname.includes(brand) && !hostname.endsWith(`${brand}.com`) && !hostname.endsWith(`${brand}.net`)) {
          indicators.push(`Impersonates brand: ${brand}`);
        }
      }
    } catch {
      indicators.push('Malformed URL');
    }

    return { phishing: indicators.length > 0, indicators };
  }

  /**
   * Compute the Levenshtein edit distance between two strings.
   * @param {string} a
   * @param {string} b
   * @returns {number}
   */
  levenshteinDistance(a, b) {
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) => {
      const row = new Array(n + 1).fill(0);
      row[0] = i;
      return row;
    });
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }

  /**
   * Get a human-readable safety label in the requested language.
   * @param {'safe'|'suspicious'|'dangerous'|'unknown'} level
   * @param {'en'|'ar'} [language='en']
   * @returns {string}
   */
  getSafetyLabel(level, language = 'en') {
    const labels = SAFETY_LABELS[language] || SAFETY_LABELS.en;
    return labels[level] || labels.unknown;
  }

  /**
   * Generate a full detailed report for a URL.
   * @param {string} url
   * @returns {object}
   */
  getDetailedReport(url) {
    const analysis = this.analyzeURL(url);
    const phishing = this.detectPhishingIndicators(url);

    let recommendation;
    if (analysis.level === 'dangerous') {
      recommendation = 'We strongly recommend you do NOT visit this website. It may try to steal your personal information.';
    } else if (analysis.level === 'suspicious') {
      recommendation = 'Be careful with this website. Check that you typed the address correctly and never enter personal information if you are unsure.';
    } else {
      recommendation = 'This website appears to be safe. Stay alert and never share your password or personal details unless you are sure.';
    }

    return { ...analysis, phishing, recommendation, analyzedAt: new Date().toISOString() };
  }
}

// Export as singleton
const threatAnalyzer = new ThreatAnalyzer();
export default threatAnalyzer;
