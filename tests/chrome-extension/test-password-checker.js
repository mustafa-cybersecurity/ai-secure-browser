/**
 * test-password-checker.js
 * Tests for PasswordChecker — password strength evaluation module.
 *
 * Runs in Node.js without any external test framework.
 */

'use strict';

const path = require('path');
const RulesDatabase = require(path.join(__dirname, '../../chrome-extension/lib/rules-database.js'));
const PasswordChecker = require(path.join(__dirname, '../../chrome-extension/lib/password-checker.js'));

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

  const checker = new PasswordChecker(RulesDatabase);

  // ── Construction ─────────────────────────────────────────────────────────────

  try {
    new PasswordChecker(null);
    console.error('  ✗ Constructor should throw when no RulesDatabase is provided');
    failed++;
  } catch {
    console.log('  ✓ Constructor throws when no RulesDatabase is provided');
    passed++;
  }

  // ── Weak passwords ────────────────────────────────────────────────────────────

  const weakPasswords = ['123456', 'password', 'qwerty', 'abc', '111111', 'letmein'];

  for (const pw of weakPasswords) {
    const result = checker.evaluateStrength(pw);
    assertEqual(result.strength, 'weak', `"${pw}" is rated weak`);
    assert(result.score < 40, `"${pw}" has score < 40`);
  }

  // ── Medium passwords ──────────────────────────────────────────────────────────

  const mediumPasswords = ['Hello123!', 'MyDog2024', 'Sunshine7#'];

  for (const pw of mediumPasswords) {
    const result = checker.evaluateStrength(pw);
    assert(
      result.strength === 'medium' || result.strength === 'strong',
      `"${pw}" is rated at least medium`
    );
    assert(result.score >= 40, `"${pw}" has score >= 40`);
  }

  // ── Strong passwords ──────────────────────────────────────────────────────────

  const strongPasswords = [
    'Tr0ub4dor&3xample!',
    'P@ssw0rd#SecureLong99!',
    'X7$mQ!kLpR2@nW8v',
  ];

  for (const pw of strongPasswords) {
    const result = checker.evaluateStrength(pw);
    assertEqual(result.strength, 'strong', `"${pw}" is rated strong`);
    assert(result.score >= 70, `"${pw}" has score >= 70`);
  }

  // ── Edge cases ────────────────────────────────────────────────────────────────

  const resultNull = checker.evaluateStrength(null);
  assertEqual(resultNull.strength, 'weak', 'null input returns weak (no crash)');
  assert(resultNull.suggestions.length > 0, 'null input has a suggestion');

  const resultEmpty = checker.evaluateStrength('');
  assertEqual(resultEmpty.strength, 'weak', 'empty string returns weak');

  // ── Entropy calculation ───────────────────────────────────────────────────────

  const entropyLow = checker.calculateEntropy('aaaa');
  assert(entropyLow < 30, 'Short all-lowercase password has low entropy');

  const entropyHigh = checker.calculateEntropy('X7$mQ!kLpR2@nW8v');
  assert(entropyHigh > 80, 'Complex 16-char password has high entropy');

  const entropyEmpty = checker.calculateEntropy('');
  assertEqual(entropyEmpty, 0, 'Empty string has entropy 0');

  assert(typeof checker.calculateEntropy('test') === 'number', 'calculateEntropy returns a number');

  // ── Common password detection ─────────────────────────────────────────────────

  assert(checker.checkCommonPasswords('123456'), '"123456" is a common password');
  assert(checker.checkCommonPasswords('password'), '"password" is a common password');
  assert(!checker.checkCommonPasswords('X7$mQ!kLpR2@nW8v'), 'Complex password is not common');
  assert(!checker.checkCommonPasswords(null), 'null returns false for common check');

  // ── Character class predicates ────────────────────────────────────────────────

  assert(checker.hasUpperCase('Hello'), 'hasUpperCase detects "H"');
  assert(!checker.hasUpperCase('hello'), 'hasUpperCase false for all lowercase');

  assert(checker.hasLowerCase('Hello'), 'hasLowerCase detects "ello"');
  assert(!checker.hasLowerCase('HELLO'), 'hasLowerCase false for all uppercase');

  assert(checker.hasNumbers('abc123'), 'hasNumbers detects "123"');
  assert(!checker.hasNumbers('abcdef'), 'hasNumbers false for no digits');

  assert(checker.hasSpecialChars('abc!'), 'hasSpecialChars detects "!"');
  assert(!checker.hasSpecialChars('abc123'), 'hasSpecialChars false for alphanumeric');

  // ── Warning messages ──────────────────────────────────────────────────────────

  const warnWeak = checker.getWarningMessage('weak', 'en');
  assert(typeof warnWeak === 'string' && warnWeak.length > 0, 'getWarningMessage returns string for weak/en');
  assert(warnWeak.includes('⚠️'), 'Weak password warning contains warning emoji');

  const warnStrong = checker.getWarningMessage('strong', 'en');
  assert(warnStrong.includes('✅'), 'Strong password message contains checkmark emoji');

  const warnAr = checker.getWarningMessage('weak', 'ar');
  assert(typeof warnAr === 'string' && warnAr.length > 0, 'getWarningMessage works for Arabic');

  const warnUnknownLang = checker.getWarningMessage('weak', 'xx');
  assert(typeof warnUnknownLang === 'string', 'getWarningMessage falls back gracefully for unknown language');

  // ── Suggestions ───────────────────────────────────────────────────────────────

  const weakResult = checker.evaluateStrength('abc');
  assert(weakResult.suggestions.length > 0, 'Weak password has suggestions');
  assert(weakResult.suggestions.some(s => s.includes('short') || s.includes('characters')),
    'Short password suggestion mentions length');

  const strongResult = checker.evaluateStrength('Tr0ub4dor&3xample!');
  assert(strongResult.suggestions.some(s => s.includes('✅')),
    'Strong password gets a congratulatory suggestion');

  // ── Result shape ──────────────────────────────────────────────────────────────

  const shape = checker.evaluateStrength('Test1234!');
  assert('strength' in shape, 'Result has strength field');
  assert('score' in shape, 'Result has score field');
  assert('entropy' in shape, 'Result has entropy field');
  assert('suggestions' in shape, 'Result has suggestions field');
  assert('checks' in shape, 'Result has checks field');
  assert(typeof shape.score === 'number', 'score is a number');
  assert(Array.isArray(shape.suggestions), 'suggestions is an array');
  assert(typeof shape.checks === 'object', 'checks is an object');

  return { passed, failed, total: passed + failed };
}

module.exports = { runTests };
