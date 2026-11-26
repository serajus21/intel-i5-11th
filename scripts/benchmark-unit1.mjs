// Reproducible CPU-only microbenchmark. No DOM, WebGL, browser or laptop claims.
// Usage: node scripts/benchmark-unit1.mjs [output.json]
import { performance } from 'node:perf_hooks';
import { cpus, platform, arch } from 'node:os';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { PerspectiveCamera, Vector3 } from 'three';
import { createPackage } from '../src/visualization/package-model.mjs';
import { createInternalModel } from '../src/visualization/internal-model.mjs';
import { fitDistance } from '../src/visualization/camera.mjs';
import { projectLabelAnchors, layoutLabels } from '../src/visualization/component-labels.mjs';
import { drawingSize } from '../src/visualization/render-quality.mjs';

function measure(operation, samples, warmup = 10) {
  for (let i = 0; i < warmup; i++) operation(i);
  const values = [];
  for (let i = 0; i < samples; i++) {
    const start = performance.now(); operation(i); values.push(performance.now() - start);
  }
  values.sort((a, b) => a - b);
  const rounded = number => Math.round(number * 10000) / 10000;
  return { samples, warmup, medianMs: rounded(values[Math.floor(samples / 2)]), p95Ms: rounded(values[Math.ceil(samples * .95) - 1]), maxMs: rounded(values.at(-1)) };
}
const constructors = { package: () => createPackage(), die: () => createInternalModel('die'), core: () => createInternalModel('core') };
const models = Object.fromEntries(Object.entries(constructors).map(([key, build]) => [key, build()]));
const geometry = {}, construction = {}, labels = {};
for (const [kind, model] of Object.entries(models)) {
  let triangles = 0, meshes = 0;
  model.root.traverse(object => {
    if (!object.isMesh) return;
    meshes++; triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3 * (object.count ?? 1);
  });
  geometry[kind] = { triangles, meshes };
  construction[kind] = measure(() => { const fresh = constructors[kind](); fresh.dispose(); }, 25, 5);
  for (const [width, height] of [[900, 550], [390, 280]]) {
    if (kind === 'package') model.setExplosion(.65);
    const camera = new PerspectiveCamera(38, width / height, .1, 4000), center = model.bounds.getCenter(new Vector3());
    const entries = model.labelEntries(), blockers = model.blockerBounds(), selected = entries[0].id;
    const direction = new Vector3();
    labels[`${kind}-${width}x${height}`] = measure(index => {
      const angle = (index % 72) * Math.PI / 36;
      direction.set(Math.sin(angle), 1.4, Math.cos(angle)).normalize();
      camera.position.copy(center).addScaledVector(direction, fitDistance(model.bounds, center, direction, 38, camera.aspect));
      camera.lookAt(center); camera.updateMatrixWorld();
      layoutLabels(projectLabelAnchors(entries, camera, blockers, () => true, width, height, selected), width, height);
    }, 720, 72);
  }
}
const assembly = measure(index => {
  models.package.setExplosion((index % 201 <= 100 ? index % 201 : 200 - index % 201) / 100);
  models.package.getBounds();
}, 1000, 202);
Object.values(models).forEach(model => model.dispose());
const root = fileURLToPath(new URL('../', import.meta.url)), bundle = resolve(root, 'public/cpu-explorer.js');
const result = {
  measuredAt: new Date().toISOString(),
  method: 'Single Node.js process; wall-clock CPU microbenchmarks with warmup. Construction includes disposal. Labels include camera fit/projection/occlusion/layout, but exclude DOM updates. Package silkscreen texture is excluded.',
  limits: 'Not browser FPS, WebGL/GPU time, browser load time, memory, battery use, or an ASUS laptop measurement. Host scheduling and garbage collection affect timings. No pass/fail threshold is inferred from these timings.',
  environment: { node: process.version, platform: platform(), architecture: arch(), cpu: cpus()[0]?.model ?? 'unknown', three: JSON.parse(readFileSync(resolve(root, 'node_modules/three/package.json'), 'utf8')).version },
  bundle: { bytes: statSync(bundle).size, sha256: createHash('sha256').update(readFileSync(bundle)).digest('hex') },
  geometry, constructionAndDisposal: construction, labelMath: labels, assemblyAndBounds: assembly,
  drawingBuffers: Object.fromEntries(['balanced', 'efficient'].map(quality => [quality, drawingSize(3840, 2160, 2, quality)])),
};
const output = JSON.stringify(result, null, 2) + '\n';
if (process.argv[2]) writeFileSync(resolve(process.argv[2]), output);
process.stdout.write(output);
