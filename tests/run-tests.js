/**
 * run-tests.js
 * Simple test runner for AI Secure Browser.
 *
 * Discovers and runs all test-*.js files in subdirectories,
 * reports results, and exits with code 0 on success or 1 on failure.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;

/** Recursively find all files matching test-*.js under a directory. */
function findTestFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findTestFiles(fullPath));
    } else if (entry.isFile() && /^test-.+\.js$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

async function main() {
  console.log('Running AI Secure Browser Tests');
  console.log('================================\n');

  const testFiles = findTestFiles(ROOT).filter(f => !f.includes('node_modules'));

  if (testFiles.length === 0) {
    console.log('No test files found.');
    process.exit(0);
  }

  let totalPassed = 0;
  let totalFailed = 0;

  for (const testFile of testFiles) {
    const relPath = path.relative(ROOT, testFile);
    console.log(`Running: ${relPath}`);

    try {
      const mod = require(testFile);
      if (typeof mod.runTests !== 'function') {
        console.warn(`  ⚠ Skipped — no runTests() export found in ${relPath}`);
        continue;
      }

      const { passed, failed } = await mod.runTests();
      totalPassed += passed;
      totalFailed += failed;

      const status = failed === 0 ? '✓ All passed' : `✗ ${failed} failed`;
      console.log(`  → ${status} (${passed}/${passed + failed})\n`);
    } catch (err) {
      console.error(`  ✗ Error running ${relPath}:`);
      console.error(`    ${err.message}`);
      if (err.stack) {
        console.error(err.stack.split('\n').slice(1).map(l => `    ${l}`).join('\n'));
      }
      totalFailed++;
      console.log();
    }
  }

  const total = totalPassed + totalFailed;
  console.log('================================');
  if (totalFailed === 0) {
    console.log(`✅ All tests passed (${totalPassed}/${total})`);
    process.exit(0);
  } else {
    console.error(`❌ ${totalFailed} test(s) failed (${totalPassed}/${total} passed)`);
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Test runner crashed:', err);
  process.exit(1);
});
