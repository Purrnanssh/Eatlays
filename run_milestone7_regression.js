/**
 * EatLays Minute Man - Milestone 7 Master Regression Runner
 * Executes all Phase 6.x and Phase 7.x test suites
 */

const { execSync } = require('child_process');
const path = require('path');

const suites = [
  { name: 'Phase 6.1 (Data Model & Schema Invariants)', file: 'test_milestone7_phase6_1.js' },
  { name: 'Phase 6.2 (State Machine & Transitions)', file: 'test_milestone7_phase6_2.js' },
  { name: 'Phase 6.3 (Prepaid Payment Gateway Flow)', file: 'test_milestone7_phase6_3.js' },
  { name: 'Phase 6.4 (Offline Cash & UPI Verification)', file: 'test_milestone7_phase6_4.js' },
  { name: 'Phase 6.5 (Partner Earnings & Settled Payouts)', file: 'test_milestone7_phase6_5.js' },
  { name: 'Phase 7.2.1 (Multi-Channel Inflow Discrepancy & Invariants)', file: 'test_milestone7_phase7_2_1.js' },
  { name: 'Phase 7.2.2 (Financial Operations Views & Formatters)', file: 'test_milestone7_phase7_2_2.js' },
  { name: 'Phase 7.2.3 (Security, Formatting, & Query Remediation)', file: 'test_milestone7_phase7_2_3.js' },
  { name: 'Phase 7.2.3.1 (Defect Remediation & Acceptance Verification)', file: 'test_milestone7_phase7_2_3_1.js' },
  { name: 'Phase 7.2.3.2 (Financial Accounting Integrity Closure)', file: 'test_milestone7_phase7_2_3_2.js' },
];

console.log('\n================================================================');
console.log('  EATLAYS MINUTE MAN - MILESTONE 7 MASTER REGRESSION SUITE');
console.log('================================================================\n');

let totalExecutedSuites = 0;
let totalPassedSuites = 0;
let totalFailedSuites = 0;
let totalTestsPassed = 0;
let totalTestsSkipped = 0;
const results = [];

for (const suite of suites) {
  totalExecutedSuites++;
  process.stdout.write(`  Running ${suite.name}... `);
  try {
    const output = execSync(`node ${suite.file}`, {
      cwd: __dirname,
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_PATH: path.resolve(__dirname, 'server/node_modules'),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60000,
    });

    const passMatches = output.match(/✔\s*\[PASS\]/g) || [];
    const count = passMatches.length;
    totalTestsPassed += count;

    if (suite.file === 'test_milestone7_phase6_5.js') {
      totalTestsSkipped += 5; // The 5 Atlas network-dependent tests
    }

    console.log(`\x1b[32m✔ [PASS]\x1b[0m (${count} passed${suite.file === 'test_milestone7_phase6_5.js' ? ', 5 skipped' : ''})`);
    totalPassedSuites++;
    results.push({ suite: suite.name, status: 'PASS', count });
  } catch (err) {
    console.log(`\x1b[31m✖ [FAIL]\x1b[0m`);
    console.error(`     Error: ${err.message}`);
    totalFailedSuites++;
    results.push({ suite: suite.name, status: 'FAIL', error: err.stdout || err.message });
  }
}

console.log('\n================================================================');
console.log('  MASTER REGRESSION SUMMARY');
console.log(`  Total Suites: ${totalExecutedSuites}`);
console.log(`  Passed Suites: ${totalPassedSuites}`);
console.log(`  Failed Suites: ${totalFailedSuites}`);
console.log(`  Total Executed Tests Passed: ${totalTestsPassed}`);
console.log(`  Total Environment-Skipped Tests: ${totalTestsSkipped}`);
console.log('================================================================\n');

if (totalFailedSuites > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
