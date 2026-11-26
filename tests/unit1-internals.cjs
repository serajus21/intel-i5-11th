// Stage D: real internal geometry/cameras/raycasts, mocked DOM and renderer.
// No browser pixel, physical floorplan, or laptop performance claims.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { harness } = require('./explorer-harness.cjs');

(async () => {
  const { Box3, Vector3, PerspectiveCamera, Raycaster } = await import('three');
  const { createInternalModel, INTERNAL_RELATIONS } = await import('../src/visualization/internal-model.mjs');
  const { DIE_PARTS, coreGuide, internalView } = await import('../src/data/internals.mjs');
  const { mountExplorer } = await import('../src/visualization/explorer.mjs');
  const { fitDistance, VIEWS } = await import('../src/visualization/camera.mjs');
  const { projectLabelAnchors, layoutLabels } = await import('../src/visualization/component-labels.mjs');
  assert.equal(DIE_PARTS.filter(part => /^core[0-3]$/.test(part.id)).length, 4);
  assert.equal(new Set(DIE_PARTS.map(part => part.id)).size, DIE_PARTS.length);
  assert.throws(() => coreGuide(4), RangeError); assert.throws(() => internalView('controller'), RangeError);
  const report = fs.readFileSync(path.join(__dirname, '../docs/evidence/lscpu.txt'), 'utf8');
  assert.match(report, /192 KiB.*4 instances/); assert.match(report, /128 KiB.*4 instances/);
  assert.match(report, /5 MiB.*4 instances/); assert.match(report, /8 MiB.*1 instance/);
  for (let index = 0; index < 4; index++) {
    const guide = coreGuide(index);
    assert.match(guide[0].title, new RegExp('Core ' + index));
    assert.ok(guide.find(part => part.id === 'front-end').facts.some(row => row[1] === '32 KiB'));
    assert.ok(guide.find(part => part.id === 'l1-data').facts.some(row => row[1] === '48 KiB per core'));
    assert.ok(guide.find(part => part.id === 'l2').facts.some(row => row[1] === '1.25 MiB per core'));
  }

  let fits = 0, picks = 0, layouts = 0;
  const budgets = [];
  for (const kind of ['die', 'core']) {
    const model = createInternalModel(kind), ids = [...model.parts.keys()];
    const guide = kind === 'die' ? DIE_PARTS : coreGuide(0);
    assert.deepEqual([...ids].sort(), guide.slice(1).map(part => part.id).sort());
    for (const [a, b] of INTERNAL_RELATIONS[kind]) assert.ok(ids.includes(a) && ids.includes(b));
    let triangles = 0, meshes = 0;
    model.root.traverse(object => {
      if (!object.isMesh) return;
      meshes++; triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3 * (object.count ?? 1);
      assert.ok(object.geometry.attributes.position.array.every(Number.isFinite));
      assert.equal(object.material.depthTest, true);
    });
    assert.ok(triangles < 30000); assert.ok(meshes <= 30); budgets.push({ kind, triangles, meshes });
    const raycaster = new Raycaster();
    for (const id of ids) {
      const expected = new Box3().setFromObject(model.parts.get(id)), box = model.getBounds([id]);
      assert.ok(box.equals(expected), 'Per-component fit follows actual block geometry');
      const center = box.getCenter(new Vector3());
      for (const aspect of [.4, .75, 1.6, 2.5]) for (const view of Object.values(VIEWS)) {
        const direction = new Vector3(...view).normalize(), camera = new PerspectiveCamera(38, aspect, .1, 4000);
        camera.position.copy(center).addScaledVector(direction, fitDistance(box, center, direction, 38, aspect));
        camera.lookAt(center); camera.updateMatrixWorld();
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          const point = new Vector3(x, y, z).project(camera);
          assert.ok(Math.abs(point.x) <= 1 / 1.23 + 1e-6 && Math.abs(point.y) <= 1 / 1.23 + 1e-6);
        }
        fits++;
      }
      const point = new Vector3(center.x, box.max.y - .02, center.z);
      for (let step = 0; step < 24; step++) {
        const angle = step * Math.PI / 12, origin = point.clone().add(new Vector3(Math.cos(angle) * 20, 60, Math.sin(angle) * 20));
        raycaster.set(origin, point.clone().sub(origin).normalize());
        assert.equal(raycaster.intersectObjects(model.pickables, false)[0]?.object.userData.component, id); picks++;
      }
      model.setVisibleParts([id]); assert.ok(!model.root.children.find(child => child.name === 'Illustrative layout surface').visible);
      assert.ok(model.root.children.filter(child => child.isLine).every(line => !line.visible), 'Isolation removes relationship lines');
      model.setVisibleParts(ids);
    }
    assert.throws(() => model.setVisibleParts([]), RangeError);
    assert.throws(() => model.setVisibleParts(['missing']), RangeError);
    const camera = new PerspectiveCamera(38, 900 / 550, .1, 4000), target = model.bounds.getCenter(new Vector3());
    for (const [width, height] of [[900, 550], [500, 400], [390, 280]]) for (let angle = 0; angle < 24; angle++) {
      camera.aspect = width / height; camera.updateProjectionMatrix();
      const direction = new Vector3(Math.sin(angle * Math.PI / 12), 1.4, Math.cos(angle * Math.PI / 12)).normalize();
      camera.position.copy(target).addScaledVector(direction, fitDistance(model.bounds, target, direction, 38, camera.aspect));
      camera.lookAt(target); camera.updateMatrixWorld();
      const placements = layoutLabels(projectLabelAnchors(model.labelEntries(), camera, model.blockerBounds(), () => true, width, height, ids[0]), width, height);
      assert.ok(placements.length > 0, 'Internal view has readable projected labels');
      for (const [index, a] of placements.entries()) for (const b of placements.slice(index + 1)) {
        assert.ok(a.x + a.width + 5 <= b.x || b.x + b.width + 5 <= a.x || a.y + a.height + 5 <= b.y || b.y + b.height + 5 <= a.y);
      }
      layouts++;
    }
    camera.position.set(0, -90, .001); camera.lookAt(target); camera.updateMatrixWorld();
    const below = projectLabelAnchors(model.labelEntries(), camera, model.blockerBounds(), id => ids.includes(id), 900, 550, ids[0]);
    assert.ok(below.every(item => item.anchors.length === 0), 'Layout surface occludes labels from below');
    raycaster.set(new Vector3(-13, -40, -6), new Vector3(0, 1, 0));
    assert.equal(raycaster.intersectObjects(model.pickables, false)[0]?.object.userData.backdrop, true, 'Underside picking hits the layout surface first');
    model.setSelection(ids[0]);
    assert.ok(model.root.children.filter(child => child.isLine).some(line => line.material.opacity === .95));
    model.setVisibleParts(ids.slice(1));
    assert.ok(model.root.children.filter(child => child.isLine && child.name.includes(ids[0] + ' ↔')).every(line => !line.visible));
    model.dispose(); assert.equal(model.root.children.length, 0);
  }
  console.log(`PASS: internal content/cache evidence, ${fits} block fits, ${picks} orbit picks, ${layouts} label layouts, backdrop occlusion, relationship visibility and disposal. Budgets: ${JSON.stringify(budgets)}.`);

  const h = harness(), explorer = mountExplorer(h), snap = () => explorer.snapshot(), node = id => h.nodes.get('#' + id);
  h.flush(); assert.equal(snap().modelCount, 1);
  node('assembly-range').value = '73'; node('assembly-range').emit('input'); h.flush();
  h.eye('contacts').emit('click'); h.select('processor'); h.click('focus-part'); h.flush();
  h.key('ArrowLeft'); h.key('ArrowUp', { shiftKey: true }); h.flush();
  const packageState = snap(), oldGuideButton = node('components').querySelectorAll('button')[0];
  h.click('open-internals'); h.flush();
  assert.equal(snap().level, 'die'); assert.equal(snap().state, 'ready'); assert.equal(snap().modelCount, 2);
  assert.equal(node('components').children.length, 9); assert.equal(node('model-scale').textContent, 'NOT TO SCALE');
  assert.ok(node('assembly-controls').hidden); assert.ok(node('assembly-range').disabled); assert.ok(!node('internal-controls').hidden);
  assert.equal(oldGuideButton.handlers.get('click').size, 0, 'Replaced guides release their event listeners');
  h.click('assemble'); assert.equal(snap().explosion, 73, 'Internal views cannot change package separation');
  assert.equal(h.renderer.scene.children.filter(child => /^Functional|^Representative/.test(child.name) && child.visible).length, 1);
  h.select('graphics'); assert.ok(node('open-internals').hidden, 'Do not promise unimplemented GPU detail');
  h.select('core2'); h.click('focus-part'); h.flush(); h.eye('graphics').emit('click'); h.flush();
  const dieState = snap(); h.click('open-internals'); h.flush();
  assert.equal(snap().level, 'core2'); assert.equal(snap().modelCount, 3); assert.match(node('title').textContent, /Core 2/);
  assert.equal(node('components').children.length, 10); assert.ok(node('open-internals').hidden);
  const coreRoot = h.renderer.scene.children.find(child => child.name === 'Functional core architecture');
  function fitSelected(id) {
    const box = new Box3().setFromObject(coreRoot.children.find(child => child.name === id));
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = new Vector3(x, y, z).project(h.renderer.camera);
      assert.ok(Math.abs(p.x) <= 1 / 1.23 + 1e-5 && Math.abs(p.y) <= 1 / 1.23 + 1e-5, 'Live internal focus fits its geometry');
    }
  }
  for (const part of coreGuide(2).slice(1)) {
    h.select(part.id); h.click('focus-part'); h.flush(); fitSelected(part.id);
    assert.equal(node('title').textContent, part.title);
    const idle = snap().frames; h.flush(); assert.equal(snap().frames, idle);
  }
  h.select('integer'); h.click('isolate-part'); h.flush(); assert.deepEqual(snap().visible, ['integer']); fitSelected('integer');
  h.click('labels-toggle'); h.flush();
  const coreState = snap();
  function sameView(expected) {
    const actual = snap();
    for (const key of ['selected', 'focused', 'isolated', 'hidden', 'visible', 'level', 'explosion']) assert.deepEqual(actual[key], expected[key], key + ' is preserved');
    for (const key of ['position', 'target']) assert.ok(new Vector3(...actual.camera[key]).distanceTo(new Vector3(...expected.camera[key])) < 1e-8, key + ' is preserved');
  }
  h.click('back-level'); h.flush(); sameView(dieState); assert.equal(snap().labelsEnabled, false, 'Labels preference applies across levels');
  h.click('path-package'); h.flush(); sameView(packageState);
  h.click('open-internals'); h.flush(); sameView(dieState);
  h.select('core1'); h.click('open-internals'); h.flush(); assert.equal(snap().level, 'core1');
  assert.equal(snap().isolated, null, 'Core views have independent inspection choices');
  h.eye('vector').emit('click'); h.select('registers'); h.click('focus-part'); h.flush();
  const core1State = snap();
  h.click('back-level'); h.flush(); h.select('core2'); h.click('open-internals'); h.flush(); sameView(coreState);
  // Revisit every core repeatedly: reuse one core model and a bounded number of
  // view states, with no new material/geometry objects after the first visit.
  const resources = [];
  coreRoot.traverse(object => { if (object.geometry) resources.push([object, object.geometry, object.material]); });
  for (let pass = 0; pass < 4; pass++) for (let index = 0; index < 4; index++) {
    h.click('back-level'); h.flush(); h.select('core' + index); h.click('open-internals'); h.flush();
    assert.equal(snap().modelCount, 3); assert.equal(snap().level, 'core' + index);
  }
  for (const [object, geometry, material] of resources) { assert.equal(object.geometry, geometry); assert.equal(object.material, material); }
  h.click('back-level'); h.flush(); h.select('core1'); h.click('open-internals'); h.flush(); sameView(core1State);
  h.panel.hidden = true; explorer.refresh(); assert.equal(h.queue.size, 0);
  h.panel.hidden = false; explorer.refresh(); h.flush(); sameView(core1State);

  // Context loss preserves current internals; metadata navigation also works
  // while graphics are paused and restores the newly requested level afterward.
  node('scene').emit('webglcontextlost'); assert.equal(h.queue.size, 0);
  h.click('path-package'); assert.equal(snap().level, 'package'); assert.equal(snap().state, 'context-lost');
  node('scene').emit('webglcontextrestored'); h.flush(); sameView(packageState);
  h.click('open-internals'); h.flush(); h.select('core1'); h.click('open-internals'); h.flush(); sameView(core1State);
  node('scene').rect.width = 390; node('scene').rect.height = 280; explorer.refresh(); h.flush(); fitSelected('registers');
  h.click('path-package'); h.flush(); assert.equal(snap().camera.aspect, 390 / 280);
  h.click('open-internals'); h.flush(); h.select('core1'); h.click('open-internals'); h.flush(); fitSelected('registers');
  const allResources = new Set(); h.renderer.scene.traverse(object => { if (object.geometry) allResources.add(object.geometry); });
  let disposed = 0; allResources.forEach(geometry => geometry.addEventListener('dispose', () => disposed++));
  h.win.emit('pagehide', { persisted: false }); assert.equal(disposed, allResources.size); assert.equal(snap().modelCount, 0);

  const fallback = harness({ fail: true }), noGL = mountExplorer(fallback);
  fallback.click('open-internals'); assert.equal(noGL.snapshot().level, 'die');
  fallback.select('core3'); fallback.click('open-internals'); fallback.select('integer');
  assert.equal(noGL.snapshot().level, 'core3'); assert.match(fallback.nodes.get('#title').textContent, /Arithmetic/);
  assert.ok(fallback.nodes.get('#focus-part').disabled); assert.equal(noGL.snapshot().modelCount, 0);
  fallback.click('path-package'); assert.equal(noGL.snapshot().level, 'package');
  const lazy = harness({ hidden: true }), lazyExplorer = mountExplorer(lazy);
  lazy.click('open-internals'); assert.equal(lazyExplorer.snapshot().state, 'waiting'); assert.equal(lazyExplorer.snapshot().modelCount, 0);
  lazy.panel.hidden = false; lazyExplorer.refresh(); lazy.flush(); assert.equal(lazyExplorer.snapshot().state, 'ready');
  assert.equal(lazyExplorer.snapshot().level, 'die'); assert.equal(lazyExplorer.snapshot().modelCount, 1);
  lazy.win.emit('pagehide', { persisted: false });
  console.log('PASS: package/die/core navigation, exact state return, per-core visibility/isolation, focus, lazy bounded model reuse, listener/resource disposal, resize, hidden scheduling, context recovery and navigable no-WebGL guide.');
})().catch(error => { console.error(error); process.exitCode = 1; });
