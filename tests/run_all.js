import { execFileSync } from 'child_process';
import path from 'path';

const testFiles = [
  'check_imports.js',
  'verify_bootstrap.js',
  'verify_bridge.js',
  'verify_engineer.js',
  'verify_engineer_ui.js',
  'verify_frontend.js',
  'verify_ignition.js',
  'verify_integration.js',
  'verify_learnos_ui.js',
  'verify_persistence.js',
  'verify_research_layer.js',
  'verify_research_startup.js',
  'verify_research_ui.js',
  'verify_app_ui.js',
  'verify_system.js',
  'verify_system_final.js',
  'verify_workspace_observation.js'
];

const loaderPath = path.resolve(import.meta.dirname, 'tsx_loader.js');
let passed = 0;
let failed = 0;

console.log(`=== AI-OS UNIFIED TEST SUITE (${testFiles.length} suites) ===`);

for (const file of testFiles) {
  const fullPath = path.resolve(import.meta.dirname, file);
  try {
    execFileSync(
      process.execPath,
      ['--experimental-strip-types', '--import', loaderPath, fullPath],
      { stdio: 'pipe', encoding: 'utf8' }
    );
    console.log(`✔ PASS: tests/${file}`);
    passed++;
  } catch (err) {
    console.error(`✖ FAIL: tests/${file}`);
    if (err.stdout) console.error(err.stdout);
    if (err.stderr) console.error(err.stderr);
    failed++;
  }
}

console.log(`\nSummary: ${passed}/${testFiles.length} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
