// The checked-in output is a classic script: index.html still opens via file://.
const { buildSync } = require('esbuild');
const { copyFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..');
buildSync({
  absWorkingDir: root,
  entryPoints: ['src/visualization/explorer.js'],
  outfile: 'public/cpu-explorer.js',
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  legalComments: 'eof',
  logLevel: 'info',
});
copyFileSync(join(root, 'node_modules/three/LICENSE'), join(root, 'public/THREE-LICENSE.txt'));
