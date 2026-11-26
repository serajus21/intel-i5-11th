// Real Three.js geometry, raycasting and OrbitControls; mocked DOM and GPU.
// These checks do not claim rendered browser pixels or laptop performance.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');

const { harness } = require('./explorer-harness.cjs');

(async () => {
  const THREE = await import('three');
  const { createPackage } = await import('../src/visualization/package-model.mjs');
  const { clearSolidObstacles, fitDistance, safeDistance, VIEWS } = await import('../src/visualization/camera.mjs');
  const { createExploration, createFocusTransition } = await import('../src/visualization/exploration.mjs');
  const { layoutLabels, projectLabelAnchors } = await import('../src/visualization/component-labels.mjs');
  const { mountExplorer } = await import('../src/visualization/explorer.mjs');
  const { createRenderLoop } = await import('../src/visualization/render-loop.mjs');
  const { Box3, Vector3, Sphere, PerspectiveCamera, Raycaster } = THREE;
  const model = createPackage(), bounds = model.bounds, center = bounds.getCenter(new Vector3());
  const sphere = bounds.getBoundingSphere(new Sphere());
  const size = bounds.getSize(new Vector3());
  assert.equal(size.x, 45.5); assert.equal(size.z, 25);
  let triangles = 0, meshes = 0;
  model.root.traverse(object => {
    if (!object.isMesh) return;
    meshes++;
    triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3 * (object.count ?? 1);
    const positions = object.geometry.attributes.position.array;
    assert.ok(positions.every(Number.isFinite), 'Geometry must contain finite coordinates');
    assert.equal(object.material.depthTest, true, 'All opaque package surfaces use depth testing');
  });
  assert.ok(triangles < 180000); assert.ok(meshes <= 26);

  // Project actual 3D box corners at many angles/aspects, rather than only
  // checking that the fit function returns a positive number.
  let fittedViews = 0;
  for (const aspect of [.35, .6, 1, 1.7, 2.6, 4]) {
    for (const elevation of [-1.55, -.8, -.15, .15, .8, 1.55]) {
      for (let angle = 0; angle < 12; angle++) {
        const azimuth = angle * Math.PI / 6;
        const direction = new Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));
        const distance = fitDistance(bounds, center, direction, 38, aspect);
        const camera = new PerspectiveCamera(38, aspect, .1, 4000);
        camera.position.copy(center).addScaledVector(direction, distance);
        camera.lookAt(center); camera.updateMatrixWorld();
        for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
          const p = new Vector3(x, y, z).project(camera);
          assert.ok(Math.abs(p.x) <= 1 / 1.23 + 1e-6 && Math.abs(p.y) <= 1 / 1.23 + 1e-6, 'Fitted corner must stay inside the view with padding');
          assert.ok(p.z > -1 && p.z < 1);
        }
        const target = center.clone().add(new Vector3(9, 4, -5));
        const minimum = safeDistance(target, direction, center, sphere.radius + 1);
        const safePosition = target.clone().addScaledVector(direction, minimum);
        assert.ok(Math.abs(safePosition.distanceTo(center) - sphere.radius - 1) < 1e-6);
        fittedViews++;
      }
    }
  }

  // Regression for the old painter-order bug: the substrate cannot cover
  // either die top at far-side viewing angles. Also verify underside contacts.
  const raycaster = new Raycaster();
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24;
    for (const [id, point] of [['processor', new Vector3(-7.5, 1.16, 0)], ['controller', new Vector3(10.3, 1.1, 0)]]) {
      const origin = point.clone().add(new Vector3(Math.cos(angle) * 30, 45, Math.sin(angle) * 30));
      raycaster.set(origin, point.clone().sub(origin).normalize());
      const hit = raycaster.intersectObjects(model.pickables, false)[0];
      assert.equal(hit?.object.userData.component, id, 'Die must be the first visible hit through the orbit');
    }
  }
  raycaster.set(new Vector3(-20.67, -20, -10.71), new Vector3(0, 1, 0));
  assert.equal(raycaster.intersectObjects(model.pickables, false)[0]?.object.userData.component, 'contacts');

  // Assembly is deterministic and reversible. Scrubbing changes transforms,
  // not geometry, materials, or instance buffers. Cached bounds must agree
  // with an independent walk of every physical mesh at every percentage.
  const assembledBounds = bounds.clone(), assembledLayers = model.layerPositions();
  const resources = [];
  model.root.traverse(object => { if (object.geometry) resources.push([object, object.geometry, object.material, object.instanceMatrix?.array, object.geometry.attributes.lineDistance?.array]); });
  let previousHeight = 0;
  for (let percent = 0; percent <= 100; percent++) {
    model.setExplosion(percent / 100);
    assert.equal(model.explosion, percent / 100);
    const actualBounds = new Box3().setFromObject(model.root.children[0]);
    assert.ok(actualBounds.min.distanceTo(bounds.min) < 1e-9 && actualBounds.max.distanceTo(bounds.max) < 1e-9, 'Cached camera bounds must follow every layer (within floating-point precision)');
    const dimensions = bounds.getSize(new Vector3());
    assert.equal(dimensions.x, 45.5); assert.equal(dimensions.z, 25);
    assert.ok(dimensions.y >= previousHeight); previousHeight = dimensions.y;
    const positions = model.layerPositions();
    const ordered = ['processor-die', 'die-attach', 'top-substrate', 'upper-routing', 'middle-substrate', 'lower-routing', 'bottom-substrate', 'solder-balls'];
    for (let i = 1; i < ordered.length; i++) assert.ok(positions[ordered[i - 1]] >= positions[ordered[i]], 'Layer order cannot reverse');
    assert.equal(positions['die-lands'], positions['top-substrate']);
    assert.equal(positions['ball-lands'], positions['bottom-substrate']);
    assert.equal(positions['top-passives'], positions['top-substrate']);
    assert.equal(positions['bottom-passives'], positions['bottom-substrate']);
  }
  const fullyExploded = model.layerPositions();
  for (const value of [NaN, Infinity, -1, 1.01, '0.5']) {
    assert.throws(() => model.setExplosion(value), RangeError);
    assert.deepEqual(model.layerPositions(), fullyExploded);
  }
  for (let percent = 100; percent >= 0; percent--) model.setExplosion(percent / 100);
  assert.deepEqual(model.layerPositions(), assembledLayers); assert.ok(bounds.equals(assembledBounds));
  for (const [object, geometry, material, instances, distances] of resources) {
    assert.equal(object.geometry, geometry); assert.equal(object.material, material);
    assert.equal(object.instanceMatrix?.array, instances); assert.equal(object.geometry.attributes.lineDistance?.array, distances);
  }
  for (const fraction of [.25, .5, 1]) {
    model.setExplosion(fraction);
    const target = bounds.getCenter(new Vector3());
    for (const aspect of [.35, .6, 1, 1.7, 2.6, 4]) for (const directionArray of Object.values(VIEWS)) {
      const direction = new Vector3(...directionArray).normalize();
      const camera = new PerspectiveCamera(38, aspect, .1, 4000);
      camera.position.copy(target).addScaledVector(direction, fitDistance(bounds, target, direction, 38, aspect));
      camera.lookAt(target); camera.updateMatrixWorld();
      for (const x of [bounds.min.x, bounds.max.x]) for (const y of [bounds.min.y, bounds.max.y]) for (const z of [bounds.min.z, bounds.max.z]) {
        const point = new Vector3(x, y, z).project(camera);
        assert.ok(Math.abs(point.x) <= 1 / 1.23 + 1e-6 && Math.abs(point.y) <= 1 / 1.23 + 1e-6, 'Exploded bounds must fit in each preset');
      }
    }
  }
  // Each focused scope must fit its actual physical meshes, including groups
  // split across several layers. Isolation cannot change geometry or bounds.
  const componentIds = [...model.parts.keys()];
  let componentFits = 0, labelLayouts = 0;
  function assertLabelsClear(placements, width, height) {
    for (const [i, a] of placements.entries()) {
      assert.ok(a.x >= 12 && a.y >= 54 && a.x + a.width <= width - 12 && a.y + a.height <= height - 36, 'Labels stay clear of viewport edges and header');
      for (const b of placements.slice(i + 1)) assert.ok(a.x + a.width + 5 <= b.x || b.x + b.width + 5 <= a.x || a.y + a.height + 5 <= b.y || b.y + b.height + 5 <= a.y, 'Label rectangles cannot overlap');
      assert.ok(a.x >= (width < 500 ? 160 : 255) + 5 || a.y + a.height + 5 <= height - 126, 'Labels avoid the package caption');
    }
  }
  for (const amount of [0, .5, 1]) {
    model.setExplosion(amount);
    for (const id of componentIds) {
      const box = model.getBounds([id]);
      const actual = new Box3().setFromObject(model.parts.get(id));
      assert.ok(box.min.distanceTo(actual.min) < 1e-9 && box.max.distanceTo(actual.max) < 1e-9, 'Focused bounds agree with independently traversed geometry');
      model.setVisibleParts([id]);
      for (const [partId, group] of model.parts) assert.equal(group.visible, partId === id);
      assert.equal(model.root.children[1].visible, false, 'Alignment guides cannot remain around an isolated part');
      for (const aspect of [.6, 1.7, 3]) for (const view of Object.values(VIEWS)) {
        const target = box.getCenter(new Vector3()), direction = new Vector3(...view).normalize();
        const camera = new PerspectiveCamera(38, aspect, .1, 4000);
        camera.position.copy(target).addScaledVector(direction, fitDistance(box, target, direction, 38, aspect));
        camera.lookAt(target); camera.updateMatrixWorld();
        for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
          const p = new Vector3(x, y, z).project(camera);
          assert.ok(Math.abs(p.x) <= 1 / 1.23 + 1e-6 && Math.abs(p.y) <= 1 / 1.23 + 1e-6);
        }
        componentFits++;
      }
    }
    model.setVisibleParts(componentIds);
    for (const [width, height] of [[900, 550], [540, 400], [390, 280]]) {
      for (let angle = 0; angle < 12; angle++) for (const elevation of [-.8, .8]) {
        const target = model.bounds.getCenter(new Vector3()), camera = new PerspectiveCamera(38, width / height, .1, 4000);
        const direction = new Vector3(Math.sin(angle * Math.PI / 6), Math.sin(elevation), Math.cos(angle * Math.PI / 6)).normalize();
        camera.position.copy(target).addScaledVector(direction, fitDistance(model.bounds, target, direction, 38, width / height));
        camera.lookAt(target); camera.updateMatrixWorld();
        const items = projectLabelAnchors(model.labelEntries(), camera, model.blockerBounds(), () => true, width, height, 'processor');
        assertLabelsClear(layoutLabels(items, width, height), width, height); labelLayouts++;
      }
    }
  }
  assert.throws(() => model.setVisibleParts([]), RangeError);
  assert.throws(() => model.setVisibleParts(['invented']), RangeError);
  model.setExplosion(0);
  const labelCamera = new PerspectiveCamera(38, 900 / 550, .1, 4000);
  labelCamera.position.set(0, 90, .001); labelCamera.lookAt(center); labelCamera.updateMatrixWorld();
  const topLabels = projectLabelAnchors(model.labelEntries(), labelCamera, model.blockerBounds(), () => true, 900, 550, 'processor');
  assert.ok(topLabels.find(item => item.id === 'processor').anchors.length > 0);
  assert.equal(topLabels.find(item => item.id === 'contacts').anchors.length, 0, 'Substrate occludes underside contact labels');
  assert.equal(topLabels.find(item => item.id === 'routing').anchors.length, 0, 'Substrate occludes embedded copper labels');
  const unmasked = projectLabelAnchors(model.labelEntries(), labelCamera, model.blockerBounds(), id => id !== 'substrate', 900, 550, 'routing');
  assert.ok(unmasked.find(item => item.id === 'routing').anchors.length > 0, 'Hidden substrate no longer occludes routing labels');
  assert.ok(!unmasked.some(item => item.id === 'substrate'));
  const crowded = Array.from({ length: 7 }, (_, i) => ({ id: String(i), selected: i === 6, anchors: [{ x: 200, y: 150 }] }));
  const crowdedLayout = layoutLabels(crowded, 400, 300);
  assert.equal(crowdedLayout[0].id, '6', 'Selected label has placement priority'); assert.ok(crowdedLayout.length < 7);
  assertLabelsClear(crowdedLayout, 400, 300);
  const obstacles = model.blockerBounds().map(({ box }) => box.clone().expandByScalar(.22));
  for (const box of obstacles) {
    const position = box.getCenter(new Vector3()), target = position.clone().add(new Vector3(0, -10, -10));
    assert.ok(clearSolidObstacles(position, target, obstacles));
    assert.ok(obstacles.every(other => !other.containsPoint(position)), 'Camera clearance escapes overlapping solid slabs');
  }
  model.dispose();
  console.log(`PASS: ${fittedViews} fitted camera orientations/aspects, 96 far-side die picks, underside contacts, collision clearance and bounded geometry (${triangles} triangles / ${meshes} meshes).`);
  console.log('PASS: 202 reversible assembly states, fixed layer order, attachment relationships, independently checked bounds, stable GPU resources, invalid-state rejection and 54 exploded preset/aspect fits.');

  const preferences = createExploration(componentIds);
  preferences.toggle('substrate'); preferences.isolate('substrate');
  assert.deepEqual(preferences.visibleIds(), ['substrate']); assert.deepEqual(preferences.hidden, ['substrate']);
  assert.equal(preferences.toggle('processor'), false); assert.equal(preferences.isolate('unknown'), false);
  preferences.isolate(null); assert.equal(preferences.visible('substrate'), false);
  preferences.showAll();
  for (const id of componentIds.slice(1)) assert.equal(preferences.toggle(id), true);
  assert.equal(preferences.toggle(componentIds[0]), false, 'Last visible component cannot be hidden');
  preferences.showAll(); assert.equal(preferences.visibleIds().length, 7);
  const transition = createFocusTransition();
  const startPose = { position: new Vector3(0, 50, 50), target: new Vector3() };
  const endPose = { position: new Vector3(-7.5, 20, 20), target: new Vector3(-7.5, 1, 0) };
  transition.start(startPose, endPose); assert.deepEqual(transition.sample(0), startPose);
  transition.sample(32); const partial = transition.sample(64); transition.pause();
  assert.deepEqual(transition.sample(10000), partial, 'Hidden time must not jump the camera');
  assert.ok(transition.active); assert.deepEqual(transition.finish(), endPose); assert.ok(!transition.active);
  transition.start(startPose, endPose); transition.cancel(); assert.ok(!transition.active);
  transition.start({ position: new Vector3(0, 50, .01), target: new Vector3() }, { position: new Vector3(0, -50, .01), target: new Vector3() });
  for (let time = 0; time <= 432; time += 16) {
    const current = transition.sample(time);
    assert.ok(current.position.distanceTo(current.target) >= 50 - 1e-9, 'Top-to-underside transition goes around the package, not through its center');
  }
  console.log(`PASS: ${componentFits} component fits, ${labelLayouts} label layouts, surface occlusion, visibility/isolation restoration, solid collision clearance and pausable focus transitions.`);

  const h = harness({ hidden: true });
  const api = mountExplorer(h);
  assert.equal(api.snapshot().state, 'waiting'); assert.equal(h.initialized, 0, 'Hidden Unit 1 must not initialize WebGL');
  h.panel.hidden = false; api.refresh(); h.flush();
  assert.equal(api.snapshot().state, 'ready'); assert.equal(h.initialized, 1);
  assert.equal(api.snapshot().pixelRatio, 1.5);
  const nav = h.nodes.get('#components'); assert.equal(nav.children.length, 8);
  for (const button of nav.querySelectorAll('button').filter(button => button.dataset.id)) { button.emit('click'); assert.equal(api.snapshot().selected, button.dataset.id); assert.equal(button.attrs['aria-pressed'], 'true'); }
  h.flush();
  const idleFrames = api.snapshot().frames; h.flush(); assert.equal(api.snapshot().frames, idleFrames);
  h.click('top-view'); h.flush(); assert.equal(h.nodes.get('#view-label').textContent, 'Top view'); assert.ok(api.snapshot().camera.position[1] > 0);
  h.click('bottom-view'); h.flush(); assert.ok(api.snapshot().camera.position[1] < 0); assert.equal(h.nodes.get('#package-side').textContent, 'CONTACT SIDE');
  h.click('reset'); h.flush(); const initial = api.snapshot().camera;
  h.key('ArrowLeft'); h.flush(); assert.notDeepEqual(api.snapshot().camera.position, initial.position);
  h.key('ArrowRight', { shiftKey: true }); h.flush(); assert.notDeepEqual(api.snapshot().camera.target, initial.target);
  for (let i = 0; i < 50; i++) h.click('zoom-in'); h.flush();
  assert.ok(new Vector3(...api.snapshot().camera.position).distanceTo(center) >= sphere.radius + .99);
  for (let i = 0; i < 60; i++) h.click('zoom-out'); h.flush();
  assert.ok(new Vector3(...api.snapshot().camera.position).distanceTo(new Vector3(...api.snapshot().camera.target)) <= sphere.radius * 9 + .01);
  h.click('reset'); h.flush(); assert.deepEqual(api.snapshot().camera, initial);

  // Actual OrbitControls pointer/touch event handlers, with DOM event bubbling.
  const canvas = h.nodes.get('#scene');
  function pointer(type, x, y, options = {}) {
    canvas.emit(type, { button: 0, pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y, pageX: x, pageY: y, ...options });
  }
  const beforeDrag = api.snapshot().camera.position;
  pointer('pointerdown', 200, 200); pointer('pointermove', 310, 240); pointer('pointerup', 310, 240); h.flush();
  assert.notDeepEqual(api.snapshot().camera.position, beforeDrag);
  const beforePan = api.snapshot().camera.target;
  pointer('pointerdown', 200, 200, { button: 2 }); pointer('pointermove', 240, 210, { button: 2 }); pointer('pointerup', 240, 210, { button: 2 }); h.flush();
  assert.notDeepEqual(api.snapshot().camera.target, beforePan);
  const beforePinch = api.snapshot().camera.position;
  pointer('pointerdown', 200, 200, { pointerType: 'touch' });
  pointer('pointerdown', 300, 200, { pointerType: 'touch', pointerId: 2 });
  pointer('pointermove', 370, 210, { pointerType: 'touch', pointerId: 2 });
  pointer('pointerup', 370, 210, { pointerType: 'touch', pointerId: 2 });
  pointer('pointerup', 200, 200, { pointerType: 'touch' }); h.flush();
  assert.notDeepEqual(api.snapshot().camera.position, beforePinch);
  h.click('reset'); h.flush();
  const p = new Vector3(-7.5, 1.16, 0).project(h.renderer.camera);
  const x = (p.x + 1) * canvas.clientWidth / 2, y = (1 - p.y) * canvas.clientHeight / 2;
  pointer('pointerdown', x, y); pointer('pointerup', x, y); h.flush(); assert.equal(api.snapshot().selected, 'processor');

  // Drive the actual range input/controller, including intermediate values.
  const assemblyRange = h.nodes.get('#assembly-range');
  function separate(value) { assemblyRange.value = String(value); assemblyRange.emit('input'); h.flush(); }
  const displayedModel = h.renderer.scene.children.find(object => object.name === 'Representative i5-1135G7 package');
  const selection = h.renderer.scene.children.find(object => object.type === 'Box3Helper');
  function assertDisplayFit() {
    const box = new Box3().setFromObject(displayedModel.children[0]);
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const corner = new Vector3(x, y, z).project(h.renderer.camera);
      assert.ok(Math.abs(corner.x) <= 1 / 1.23 + .00001 && Math.abs(corner.y) <= 1 / 1.23 + .00001, 'Controller must refit as geometry separates');
    }
  }
  const assembledCamera = api.snapshot().camera;
  const assembledDirection = new Vector3(...assembledCamera.position).sub(new Vector3(...assembledCamera.target)).normalize();
  for (const amount of [1, 13, 37, 50, 73, 99, 100, 62, 28, 0]) {
    separate(amount);
    assert.equal(api.snapshot().explosion, amount); assert.equal(api.snapshot().selected, 'processor');
    assert.equal(h.nodes.get('#assembly-value').textContent, amount + '%');
    assert.equal(assemblyRange.style['--assembly-progress'], amount + '%');
    const current = api.snapshot().camera;
    const orientation = new Vector3(...current.position).sub(new Vector3(...current.target)).normalize();
    assert.ok(orientation.distanceTo(assembledDirection) < 1e-10, 'Separation preserves orbit orientation');
    assertDisplayFit();
    const die = displayedModel.children[0].children.find(object => object.name === 'processor');
    assert.ok(selection.box.equals(new Box3().setFromObject(die).expandByScalar(.09)), 'Selection must follow the moving part');
    const frameCount = api.snapshot().frames; h.flush(); assert.equal(api.snapshot().frames, frameCount);
  }
  for (let i = 0; i < 3; i++) { h.click('explode'); h.flush(); h.click('assemble'); h.flush(); }
  assert.equal(api.snapshot().explosion, 0);
  assert.ok(new Vector3(...api.snapshot().camera.position).distanceTo(new Vector3(...assembledCamera.position)) < 1e-8, 'Assembly cycling must not cause camera drift');
  h.click('explode'); h.flush(); assert.equal(api.snapshot().explosion, 100);
  assert.equal(h.nodes.get('#explode').attrs['aria-pressed'], 'true');
  h.click('reset'); h.flush(); assert.equal(api.snapshot().explosion, 100, 'Reset view must retain separation'); assertDisplayFit();
  const explodedDie = new Vector3(-7.5, 29.16, 0).project(h.renderer.camera);
  pointer('pointerdown', (explodedDie.x + 1) * canvas.clientWidth / 2, (1 - explodedDie.y) * canvas.clientHeight / 2);
  pointer('pointerup', (explodedDie.x + 1) * canvas.clientWidth / 2, (1 - explodedDie.y) * canvas.clientHeight / 2);
  h.flush(); assert.equal(api.snapshot().selected, 'processor', 'Visible parts remain pickable when separated');
  for (const name of ['top-view', 'bottom-view', 'reset']) { h.click(name); h.flush(); assertDisplayFit(); assert.equal(api.snapshot().explosion, 100); }
  separate('invalid'); assert.equal(api.snapshot().explosion, 100); assert.equal(assemblyRange.value, '100');
  separate(-3); assert.equal(api.snapshot().explosion, 100);
  separate(101); assert.equal(api.snapshot().explosion, 100);
  separate(37);

  const preserved = api.snapshot().camera;
  h.panel.hidden = true; api.refresh(); assert.equal(h.queue.size, 0);
  h.panel.hidden = false; api.refresh(); h.flush(); assert.deepEqual(api.snapshot().camera, preserved); assert.equal(h.initialized, 1);
  assert.equal(api.snapshot().explosion, 37);
  h.doc.hidden = true; h.doc.emit('visibilitychange'); assert.equal(h.queue.size, 0);
  h.doc.hidden = false; h.doc.emit('visibilitychange'); h.flush();
  canvas.rect.width = 390; canvas.rect.height = 340; api.refresh(); h.flush();
  assert.equal(api.snapshot().camera.aspect, 390 / 340); assert.ok(api.snapshot().camera.position.every(Number.isFinite));
  assertDisplayFit();
  h.motion.matches = true; h.motion.emit('change'); h.flush(); h.key('ArrowRight'); assert.ok(h.flush() <= 2, 'Reduced motion removes inertia');

  const contextCamera = api.snapshot().camera;
  canvas.emit('webglcontextlost'); assert.equal(api.snapshot().state, 'context-lost'); assert.equal(h.queue.size, 0);
  assert.equal(assemblyRange.disabled, true); assert.equal(h.nodes.get('#explode').disabled, true);
  assert.equal(h.nodes.get('#scene-status').hidden, false); assert.equal(h.nodes.get('#top-view').disabled, true);
  h.select('substrate'); assert.equal(api.snapshot().selected, 'substrate', 'Guide works during context loss');
  canvas.emit('webglcontextrestored'); h.flush(); assert.equal(api.snapshot().state, 'ready'); assert.equal(h.environments, 2);
  assert.deepEqual(api.snapshot().camera, contextCamera); assert.equal(h.nodes.get('#scene-status').hidden, true);
  assert.equal(api.snapshot().explosion, 37); assert.equal(assemblyRange.disabled, false);
  h.win.emit('pagehide', { persisted: false }); assert.equal(api.snapshot().state, 'disposed'); assert.equal(h.queue.size, 0); assert.ok(h.renderer.disposed);
  console.log('PASS: lazy initialization, guide selection, camera presets, zoom limits, mouse/touch/keyboard navigation, picking, resize, idle/hidden scheduling, reduced motion, context recovery and disposal.');
  console.log('PASS: assembly slider and endpoints, automatic framing without orbit drift, moving selection, exploded picking/presets, camera-only reset, validation and separation retention across tabs/context recovery.');

  const c = harness(), explorer = mountExplorer(c); c.flush();
  const node = id => c.nodes.get('#' + id), snap = () => explorer.snapshot();
  const scenePackage = c.renderer.scene.children.find(object => object.name === 'Representative i5-1135G7 package');
  const partGroup = id => scenePackage.children[0].children.find(object => object.name === id);
  function fittedPart(id) {
    const box = new Box3().setFromObject(partGroup(id));
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
      const p = new Vector3(x, y, z).project(c.renderer.camera);
      assert.ok(Math.abs(p.x) <= 1 / 1.23 + .00001 && Math.abs(p.y) <= 1 / 1.23 + .00001, 'Selected component fits the live camera');
    }
  }
  assert.equal(node('focus-part').disabled, true); assert.equal(node('isolate-part').disabled, true);
  assert.equal(node('component-labels').hidden, false);
  assert.ok(node('component-labels').children.some(button => !button.hidden), 'Some visible surfaces have projected labels');
  c.select('processor'); const beforeFocus = snap().camera;
  c.click('focus-part'); assert.equal(snap().transitioning, true); c.frame(); c.frame();
  assert.notDeepEqual(snap().camera, beforeFocus); c.flush();
  assert.equal(snap().focused, 'processor'); fittedPart('processor'); assert.equal(snap().transitioning, false);
  assert.ok(new Vector3(...snap().camera.position).distanceTo(new Vector3(...snap().camera.target)) < new Vector3(...beforeFocus.position).distanceTo(new Vector3(...beforeFocus.target)), 'Focus zooms to the die');
  c.select('controller'); c.flush(); assert.equal(snap().focused, 'controller'); fittedPart('controller');
  c.click('top-view'); c.flush(); fittedPart('controller'); assert.equal(snap().focused, 'controller');
  c.select('contacts'); c.flush(); assert.ok(snap().camera.position[1] < snap().camera.target[1], 'Contact focus chooses the underside');
  c.click('show-all'); c.flush(); assert.equal(snap().focused, null);

  // Restore manual visibility exactly after a temporary isolation, including
  // when the isolated component was previously hidden.
  c.eye('substrate').emit('click'); c.flush(); assert.ok(!partGroup('substrate').visible);
  c.select('substrate'); assert.equal(node('focus-part').disabled, true);
  c.click('isolate-part'); c.flush(); assert.deepEqual(snap().visible, ['substrate']); fittedPart('substrate');
  assert.ok(componentIds.every(id => c.eye(id).disabled));
  c.select('routing'); c.flush(); assert.deepEqual(snap().visible, ['routing']); fittedPart('routing');
  c.click('explode'); c.flush(); fittedPart('routing'); assert.equal(snap().isolated, 'routing');
  c.click('reset'); c.flush(); assert.equal(snap().isolated, 'routing'); assert.equal(snap().explosion, 100);
  c.click('isolate-part'); c.flush(); assert.equal(snap().isolated, null); assert.deepEqual(snap().hidden, ['substrate']);
  assert.ok(!partGroup('substrate').visible); assert.equal(snap().visible.length, 6);
  c.click('show-all'); c.flush(); assert.equal(snap().visible.length, 7); assert.equal(snap().explosion, 100);
  c.click('assemble'); c.flush();
  c.select('processor'); c.click('focus-part'); c.flush();
  c.eye('processor').emit('click'); c.flush(); assert.equal(snap().focused, null); assert.equal(node('focus-part').disabled, true);
  assert.equal(c.renderer.scene.children.find(object => object.type === 'Box3Helper').visible, false);

  // Hit the former die position with the actual camera/raycaster. Its hidden
  // mesh must not intercept clicks meant for the substrate/connections below.
  const hiddenPoint = new Vector3(-7.5, 1.16, 0).project(c.renderer.camera);
  const screenX = (hiddenPoint.x + 1) * 450, screenY = (1 - hiddenPoint.y) * 275;
  node('scene').emit('pointerdown', { button: 0, pointerId: 8, pointerType: 'mouse', clientX: screenX, clientY: screenY });
  node('scene').emit('pointerup', { button: 0, pointerId: 8, pointerType: 'mouse', clientX: screenX, clientY: screenY });
  c.flush(); assert.notEqual(snap().selected, 'processor', 'Hidden mesh cannot be picked');
  assert.equal(node('component-labels').children.find(button => button.dataset.labelId === 'processor').hidden, true);
  c.click('show-all'); c.flush();
  for (const id of componentIds.slice(1)) c.eye(id).emit('click');
  c.flush(); assert.equal(snap().visible.length, 1); assert.ok(c.eye(componentIds[0]).disabled);
  c.eye(componentIds[0]).emit('click'); assert.equal(snap().visible.length, 1);
  c.click('show-all'); c.flush();

  // A pointer gesture or navigation key takes over an in-flight camera. No
  // latent interpolation may resume after the gesture ends.
  c.select('processor'); c.click('focus-part'); c.frame(); c.frame();
  c.key('ArrowLeft'); assert.equal(snap().transitioning, false); c.flush();
  c.click('focus-part'); c.frame(); c.frame();
  node('scene').emit('wheel', { deltaY: 80, deltaMode: 0, clientX: 400, clientY: 250 });
  assert.equal(snap().transitioning, false); c.flush();
  c.click('show-all'); c.flush();
  c.select('controller'); c.key('f'); c.frame(); c.frame();
  const midFlight = snap().camera;
  c.panel.hidden = true; explorer.refresh(); c.frame(5000);
  assert.deepEqual(snap().camera, midFlight); assert.equal(c.queue.size, 0); assert.equal(node('component-labels').hidden, true);
  c.panel.hidden = false; explorer.refresh(); c.frame(5000); assert.deepEqual(snap().camera, midFlight);
  c.flush(); fittedPart('controller');
  c.key('i'); c.flush(); assert.equal(snap().isolated, 'controller');
  c.key('Escape'); c.flush(); assert.equal(snap().isolated, null);
  c.select('processor'); c.click('focus-part'); c.frame();
  c.motion.matches = true; c.motion.emit('change'); c.flush(); assert.equal(snap().transitioning, false); fittedPart('processor');
  c.select('controller'); assert.equal(snap().transitioning, false); c.flush(); fittedPart('controller');
  c.click('labels-toggle'); c.flush(); assert.equal(node('component-labels').hidden, true);
  c.click('labels-toggle'); c.flush(); assert.equal(node('component-labels').hidden, false);
  const visibleLabel = node('component-labels').children.find(button => !button.hidden);
  visibleLabel.emit('click'); c.flush(); assert.equal(snap().selected, visibleLabel.dataset.labelId);

  c.eye('substrate').emit('click'); c.select('connections'); c.click('isolate-part'); c.flush();
  c.click('explode'); c.flush(); c.click('labels-toggle'); c.flush();
  const retained = snap();
  node('scene').emit('webglcontextlost'); assert.ok(c.eye('connections').disabled); assert.equal(c.queue.size, 0);
  node('scene').emit('webglcontextrestored'); c.flush();
  for (const key of ['position', 'target']) assert.ok(new Vector3(...snap().camera[key]).distanceTo(new Vector3(...retained.camera[key])) < 1e-10, key + ' survives context restoration');
  for (const key of ['selected', 'focused', 'isolated', 'hidden', 'visible', 'labelsEnabled', 'explosion']) assert.deepEqual(snap()[key], retained[key], key + ' survives context restoration');
  assert.ok(componentIds.every(id => c.eye(id).disabled), 'Restoration cannot enable visibility toggles during isolation');
  c.click('show-all'); c.flush();
  c.motion.matches = false; c.motion.emit('change');
  c.select('processor'); c.click('focus-part'); c.frame();
  node('scene').rect.width = 390; node('scene').rect.height = 280; explorer.refresh(); c.flush();
  assert.equal(snap().transitioning, false); fittedPart('processor');
  c.click('show-all'); c.flush(); c.select('controller');
  const doublePoint = new Vector3(10.3, 29.1, 0).project(c.renderer.camera);
  node('scene').emit('dblclick', { button: 0, clientX: (doublePoint.x + 1) * 195, clientY: (1 - doublePoint.y) * 140 });
  c.flush(); assert.equal(snap().focused, 'controller'); fittedPart('controller');
  c.win.emit('pagehide', { persisted: false }); assert.equal(c.queue.size, 0);
  console.log('PASS: component focus/following, per-part visibility, isolation/restoration, last-visible safeguard, hidden hit filtering, label selection/toggle, interrupted/paused flights, reduced motion, resize and context-state retention.');

  const fallback = harness({ fail: true });
  const noGL = mountExplorer(fallback);
  assert.equal(noGL.snapshot().state, 'unavailable'); assert.equal(fallback.queue.size, 0);
  fallback.select('controller'); assert.equal(noGL.snapshot().selected, 'controller');
  assert.equal(fallback.nodes.get('#top-view').disabled, true);
  assert.equal(fallback.nodes.get('#assembly-range').disabled, true);
  assert.equal(fallback.nodes.get('#focus-part').disabled, true);
  assert.equal(fallback.nodes.get('#isolate-part').disabled, true);
  assert.equal(fallback.nodes.get('#labels-toggle').disabled, true);
  assert.equal(fallback.eye('controller').disabled, true);
  assert.equal(fallback.nodes.get('#component-labels').hidden, true);
  assert.match(fallback.nodes.get('#scene-status-detail').textContent, /WebGL 2/);

  // Smoke the shipped classic bundle (not only its module source). The fallback
  // must initialize without network access even when no WebGL context exists.
  const shipped = harness();
  const log = { log() {}, warn() {}, error() {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'public/cpu-explorer.js'), 'utf8'), {
    window: shipped.win, document: shipped.doc, console: log,
    fetch() { throw Error('Unexpected network access'); },
  });
  assert.equal(shipped.win.cpuExplorer.snapshot().state, 'unavailable');
  assert.equal(shipped.nodes.get('#components').children.length, 8);
  for (const [, src] of shipped.html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
    assert.ok(!/^https?:/.test(src)); assert.ok(fs.existsSync(path.join(root, src)), src);
  }
  assert.ok(!/type="module"/.test(shipped.html));
  assert.ok(fs.statSync(path.join(root, 'public/cpu-explorer.js')).size < 800000);

  let active = true, rendered = 0, failed = 0; const callbacks = new Map(); let id = 0;
  const loop = createRenderLoop({ active: () => active, update: () => false, render: () => rendered++, fail: () => failed++, raf: fn => { callbacks.set(++id, fn); return id; }, cancel: key => callbacks.delete(key) });
  loop.invalidate(); loop.invalidate(); assert.equal(callbacks.size, 1);
  active = false; [...callbacks.values()][0](); callbacks.clear(); assert.equal(rendered, 0);
  active = true; loop.invalidate(); loop.dispose(); assert.equal(callbacks.size, 0); loop.invalidate(); assert.equal(callbacks.size, 0); assert.equal(failed, 0);
  console.log('PASS: graceful no-WebGL fallback, offline bundle bootstrap, local asset references and coalesced/cancelled frame requests.');
})().catch(error => { console.error(error); process.exitCode = 1; });
