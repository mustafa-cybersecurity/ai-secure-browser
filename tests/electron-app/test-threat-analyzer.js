/**
 * test-threat-analyzer.js
 * Tests for the Electron ThreatAnalyzer module.
 *
 * The original threat-analyzer.js uses ES module syntax (export default),
 * so this test file inlines the core logic (rules + class) to run under
 * Node.js CommonJS without a build step.
 */

'use strict';

// ---------------------------------------------------------------------------
// Inlined rules (mirrors electron-app/src/security/threat-analyzer.js)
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
];

const SEVERITY_WEIGHTS = {
  maliciousDomain: 100,
  suspiciousPattern: 40,
  phishingKeywordInUrl: 15,
  suspiciousTld: 20,
  domainSimilarity: 50,
  noHttps: 20,
};

// ---------------------------------------------------------------------------
// Minimal ThreatAnalyzer class for testing
// ---------------------------------------------------------------------------

class ThreatAnalyzer {
  analyzeURL(url) {
    const result = { level: 'safe', score: 0, reasons: [], url };

    if (!url || typeof url !== 'string' || url.trim() === '') return result;
    if (/^(chrome|chrome-extension|about|data):/.test(url)) return result;

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { ...result, level: 'suspicious', score: 30, reasons: ['Malformed URL'] };
    }

    const domain = parsed.hostname.toLowerCase().replace(/^www\./, '');

    if (SAFE_DOMAINS.has(domain) || [...SAFE_DOMAINS].some(s => domain.endsWith('.' + s))) {
      return result;
    }

    let score = 0;

    if (MALICIOUS_DOMAINS.has(domain) || [...MALICIOUS_DOMAINS].some(d => domain.endsWith('.' + d))) {
      score += SEVERITY_WEIGHTS.maliciousDomain;
      result.reasons.push(`Known malicious domain: ${domain}`);
    }

    if (parsed.protocol !== 'https:') {
      score += SEVERITY_WEIGHTS.noHttps;
      result.reasons.push('No HTTPS');
    }

    const urlLower = url.toLowerCase();
    const kwHits = PHISHING_KEYWORDS.filter(k => urlLower.includes(k)).slice(0, 3);
    if (kwHits.length > 0) {
      score += SEVERITY_WEIGHTS.phishingKeywordInUrl * kwHits.length;
      result.reasons.push(`Phishing keywords: ${kwHits.join(', ')}`);
    }

    const suspTld = PHISHING_TLD_PATTERNS.find(t => domain.endsWith(t));
    if (suspTld) {
      score += SEVERITY_WEIGHTS.suspiciousTld;
      result.reasons.push(`Suspicious TLD: ${suspTld}`);
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
      score += 35;
      result.reasons.push('IP address used as hostname');
    }

    result.score = Math.min(100, score);
    result.level = result.score >= 60 ? 'dangerous' : result.score >= 25 ? 'suspicious' : 'safe';

    return result;
  }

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

  detectPhishingIndicators(url) {
    const urlLower = url.toLowerCase();
    const indicators = PHISHING_KEYWORDS.filter(k => urlLower.includes(k));
    return { phishing: indicators.length > 0, indicators };
  }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

async function runTests() {
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ ${message}`);
      failed++;
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual === expected) {
      console.log(`  ✓ ${message}`);
      passed++;
    } else {
      console.error(`  ✗ ${message} (expected: ${JSON.stringify(expected)}, got: ${JSON.stringify(actual)})`);
      failed++;
    }
  }

  const analyzer = new ThreatAnalyzer();

  // ── Safe domains ──────────────────────────────────────────────────────────────

  assertEqual(analyzer.analyzeURL('https://www.google.com').level, 'safe', 'google.com is safe');
  assertEqual(analyzer.analyzeURL('https://github.com/login').level, 'safe', 'github.com is safe (whitelisted)');
  assertEqual(analyzer.analyzeURL('https://www.wikipedia.org').level, 'safe', 'wikipedia.org is safe');

  // ── Known malicious domains ───────────────────────────────────────────────────

  const maliciousTests = [
    'https://phishing-site.com',
    'https://fake-paypal.com/login',
    'http://irs-refund-online.com',
    'https://tech-support-scam.net',
  ];

  for (const url of maliciousTests) {
    const r = analyzer.analyzeURL(url);
    assertEqual(r.level, 'dangerous', `Malicious domain is dangerous: ${url}`);
    assert(r.score >= 60, `Score >= 60 for: ${url}`);
  }

  // ── Suspicious signals ────────────────────────────────────────────────────────

  const r_http = analyzer.analyzeURL('http://unknown-site.com/verify-account');
  assert(r_http.level === 'suspicious' || r_http.level === 'dangerous',
    'HTTP + phishing keywords is at least suspicious');

  const r_tld = analyzer.analyzeURL('http://some-site.xyz');
  assert(r_tld.level === 'suspicious' || r_tld.level === 'dangerous',
    'Suspicious TLD (.xyz) with HTTP is at least suspicious');

  const r_ip = analyzer.analyzeURL('http://192.168.0.1/login');
  assert(r_ip.level === 'suspicious' || r_ip.level === 'dangerous',
    'IP address URL is at least suspicious');

  // ── Edge cases ────────────────────────────────────────────────────────────────

  assertEqual(analyzer.analyzeURL('').level, 'safe', 'Empty string returns safe');
  assertEqual(analyzer.analyzeURL(null).level, 'safe', 'null returns safe');
  assertEqual(analyzer.analyzeURL('chrome://newtab').level, 'safe', 'chrome:// is safe');
  assertEqual(analyzer.analyzeURL('about:blank').level, 'safe', 'about:blank is safe');

  // ── Levenshtein distance ──────────────────────────────────────────────────────

  assertEqual(analyzer.levenshteinDistance('', ''), 0, 'Empty strings have distance 0');
  assertEqual(analyzer.levenshteinDistance('kitten', 'kitten'), 0, 'Identical strings have distance 0');
  assertEqual(analyzer.levenshteinDistance('kitten', 'sitting'), 3, 'kitten→sitting = 3 edits');
  assertEqual(analyzer.levenshteinDistance('paypal', 'paypa1'), 1, 'paypal→paypa1 = 1 edit');
  assert(analyzer.levenshteinDistance('paypal', 'google') > 3, 'Unrelated words have high distance');

  // ── Phishing indicator detection ──────────────────────────────────────────────

  const phi = analyzer.detectPhishingIndicators('https://evil.com/verify?account=reset&password=x');
  assert(phi.phishing, 'Phishing indicators detected');
  assert(phi.indicators.includes('verify'), '"verify" keyword detected');
  assert(phi.indicators.includes('account'), '"account" keyword detected');

  const noPhi = analyzer.detectPhishingIndicators('https://www.weather.com/forecast');
  assert(!noPhi.phishing, 'No phishing indicators in weather URL');

  // ── Result shape ──────────────────────────────────────────────────────────────

  const shape = analyzer.analyzeURL('https://www.google.com');
  assert('level' in shape, 'Result has level');
  assert('score' in shape, 'Result has score');
  assert('reasons' in shape, 'Result has reasons');
  assert(Array.isArray(shape.reasons), 'reasons is an array');
  assert(typeof shape.score === 'number', 'score is a number');
  assert(['safe', 'suspicious', 'dangerous'].includes(shape.level), 'level is valid');

  return { passed, failed, total: passed + failed };
}

module.exports = { runTests };
