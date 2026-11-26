const { execFileSync } = require('node:child_process');
const path = require('node:path');
const root = path.join(__dirname, '..');
for (const suite of ['unit1', 'unit1-internals', 'unit1-polish', 'unit2', 'unit3', 'unit4', 'unit5', 'unit6', 'unit7', 'workspace']) {
  execFileSync(process.execPath, [path.join(__dirname, suite + '.cjs')], { cwd: root, stdio: 'inherit' });
}
