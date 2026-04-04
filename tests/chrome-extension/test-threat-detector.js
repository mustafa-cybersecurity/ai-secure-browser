/**
 * test-threat-detector.js
 * Tests for ThreatDetector — the core URL threat-analysis engine.
 *
 * Runs in Node.js without any external test framework.
 * Uses the real RulesDatabase and ThreatDetector modules.
 */

'use strict';

const path = require('path');
const RulesDatabase = require(path.join(__dirname, '../../chrome-extension/lib/rules-database.js'));
const ThreatDetector = require(path.join(__dirname, '../../chrome-extension/lib/threat-detector.js'));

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

  const db = RulesDatabase;
  const detector = new ThreatDetector(db);

  // ── Construction ────────────────────────────────────────────────────────────

  try {
    new ThreatDetector(null);
    console.error('  ✗ Constructor should throw when no RulesDatabase is provided');
    failed++;
  } catch {
    console.log('  ✓ Constructor throws when no RulesDatabase is provided');
    passed++;
  }

  // ── Safe URLs ───────────────────────────────────────────────────────────────

  const safeUrls = [
    'https://www.google.com',
    'https://www.wikipedia.org',
    'https://github.com',
    'https://stackoverflow.com',
    'https://www.bbc.com',
  ];

  for (const url of safeUrls) {
    const result = detector.analyzeURL(url);
    assertEqual(result.level, 'safe', `Known trusted domain is safe: ${url}`);
  }

  // ── Known malicious domains ──────────────────────────────────────────────────

  const dangerousUrls = [
    'https://phishing-site.com',
    'http://fake-paypal.com/login',
    'https://malware-download.net',
    'https://irs-refund-online.com/form',
  ];

  for (const url of dangerousUrls) {
    const result = detector.analyzeURL(url);
    assertEqual(result.level, 'dangerous', `Known malicious domain is dangerous: ${url}`);
    assert(result.score >= 60, `Score >= 60 for dangerous URL: ${url}`);
    assert(result.reasons.length > 0, `Has reasons for dangerous URL: ${url}`);
  }

  // ── Suspicious URLs ──────────────────────────────────────────────────────────

  const result_http_login = detector.analyzeURL('http://example.com/login');
  assert(
    result_http_login.level === 'suspicious' || result_http_login.level === 'dangerous',
    'HTTP login page is at least suspicious'
  );

  const result_ip = detector.analyzeURL('http://192.168.1.1/login');
  assert(
    result_ip.level === 'suspicious' || result_ip.level === 'dangerous',
    'IP address URL is at least suspicious'
  );

  // ── Edge cases ───────────────────────────────────────────────────────────────

  const resultEmpty = detector.analyzeURL('');
  assertEqual(resultEmpty.level, 'safe', 'Empty string returns safe (no crash)');

  const resultNull = detector.analyzeURL(null);
  assertEqual(resultNull.level, 'safe', 'null input returns safe (no crash)');

  const resultChrome = detector.analyzeURL('chrome://extensions');
  assertEqual(resultChrome.level, 'safe', 'chrome:// URL is safe');

  const resultAbout = detector.analyzeURL('about:blank');
  assertEqual(resultAbout.level, 'safe', 'about:blank is safe');

  // ── Phishing indicator detection ─────────────────────────────────────────────

  const phishing = detector.detectPhishingIndicators('https://evil.com/verify-account?password=reset');
  assert(phishing.found, 'Phishing indicators detected in URL with "verify", "account", "password"');
  assert(phishing.keywords.length >= 2, 'At least 2 phishing keywords found');
  assert(phishing.keywords.includes('verify'), 'Keyword "verify" detected');
  assert(phishing.keywords.includes('password'), 'Keyword "password" detected');

  const noPhishing = detector.detectPhishingIndicators('https://www.weather.com/forecast');
  assert(!noPhishing.found || noPhishing.keywords.length === 0, 'No phishing keywords in weather URL');

  // ── Malicious domain check ────────────────────────────────────────────────────

  const malCheck = detector.checkMaliciousDomain('phishing-site.com');
  assert(malCheck.found, 'phishing-site.com found in malicious list');

  const safeCheck = detector.checkMaliciousDomain('google.com');
  assert(!safeCheck.found, 'google.com not in malicious list');

  const subdomainMal = detector.checkMaliciousDomain('sub.phishing-site.com');
  assert(subdomainMal.found, 'Subdomain of malicious domain is also flagged');

  // ── Domain similarity / Levenshtein ──────────────────────────────────────────

  const identical = detector.checkDomainSimilarity('paypal', 'paypal');
  assertEqual(identical, 1, 'Identical strings have similarity 1.0');

  const similar = detector.checkDomainSimilarity('paypa1', 'paypal');
  assert(similar >= 0.8, 'paypa1 vs paypal similarity >= 0.8 (typosquat)');

  const different = detector.checkDomainSimilarity('xyz', 'paypal');
  assert(different < 0.5, 'xyz vs paypal similarity < 0.5 (unrelated)');

  const emptyA = detector.checkDomainSimilarity('', 'paypal');
  assertEqual(emptyA, 0, 'Empty string vs paypal similarity is 0');

  // ── calculateThreatScore ──────────────────────────────────────────────────────

  const scoreSafe = detector.calculateThreatScore('https://www.google.com');
  assertEqual(scoreSafe, 0, 'Threat score for google.com is 0');

  const scoreDangerous = detector.calculateThreatScore('https://phishing-site.com');
  assert(scoreDangerous >= 60, 'Threat score for phishing-site.com is >= 60');

  // ── Result shape ──────────────────────────────────────────────────────────────

  const shape = detector.analyzeURL('https://www.google.com');
  assert('level' in shape, 'Result has level field');
  assert('score' in shape, 'Result has score field');
  assert('reasons' in shape, 'Result has reasons field');
  assert('url' in shape, 'Result has url field');
  assert(Array.isArray(shape.reasons), 'reasons is an array');
  assert(typeof shape.score === 'number', 'score is a number');

  return { passed, failed, total: passed + failed };
}

module.exports = { runTests };
