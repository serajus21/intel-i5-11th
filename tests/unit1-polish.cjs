// Stage E regression checks. Real Three.js objects; DOM/GPU are test doubles.
const assert = require('node:assert/strict');
const { harness } = require('./explorer-harness.cjs');

(async () => {
  const { drawingSize, RENDER_QUALITY } = await import('../src/visualization/render-quality.mjs');
  const { mountExplorer } = await import('../src/visualization/explorer.mjs');
  let sizes = 0;
  for (const [width, height] of [[390, 280], [900, 550], [1366, 768], [1920, 1080], [3840, 2160], [7680, 4320]]) {
    for (const deviceRatio of [.75, 1, 1.25, 1.5, 2, 3]) for (const quality of Object.keys(RENDER_QUALITY)) {
      const result = drawingSize(width, height, deviceRatio, quality), limits = RENDER_QUALITY[quality];
      assert.ok(result.pixelWidth > 0 && result.pixelHeight > 0);
      assert.ok(result.pixelWidth * result.pixelHeight <= limits.maxPixels);
      assert.ok(result.ratio <= Math.min(limits.maxRatio, deviceRatio));
      assert.equal(result.pixelWidth, Math.floor(width * result.ratio));
      assert.equal(result.pixelHeight, Math.floor(height * result.ratio));
      sizes++;
    }
  }
  for (const dimensions of [[0, 10], [10, 0], [-2, 10], [NaN, 10], [10, Infinity]]) assert.equal(drawingSize(...dimensions), null);
  for (const ratio of [NaN, Infinity, 0, -1]) assert.equal(drawingSize(900, 550, ratio).ratio, 1);
  for (const quality of ['missing', 'toString', '__proto__']) assert.throws(() => drawingSize(900, 550, 1, quality), RangeError);

  const h = harness(), api = mountExplorer(h), snap = () => api.snapshot(), node = id => h.nodes.get('#' + id);
  const change = (id, value) => { node(id).value = value; node(id).emit('change'); };
  h.flush(); assert.equal(h.renderer.resizeCalls, 1, 'One atomic drawing-buffer allocation on initialization');
  assert.deepEqual(snap().drawingBuffer, { width: 1350, height: 825, pixels: 1113750 });
  for (let i = 0; i < 100; i++) api.refresh();
  h.flush(); assert.equal(h.renderer.resizeCalls, 1, 'Unchanged dimensions never resize the buffer');
  const cameraBefore = snap().camera;
  change('render-quality', 'efficient'); h.flush();
  assert.equal(snap().quality, 'efficient'); assert.equal(snap().pixelRatio, 1);
  assert.equal(h.renderer.resizeCalls, 2); assert.deepEqual(snap().camera, cameraBefore, 'Quality changes preserve the camera');
  change('render-quality', '__proto__'); h.flush(); assert.equal(snap().quality, 'efficient'); assert.equal(h.renderer.resizeCalls, 2);
  node('scene').rect = { width: 3840, height: 2160, left: 0, top: 0 };
  api.refresh(); h.flush(); assert.ok(snap().drawingBuffer.pixels <= 1250000);
  change('render-quality', 'balanced'); h.flush(); assert.ok(snap().drawingBuffer.pixels <= 2500000);
  const allocations = h.renderer.resizeCalls;
  h.panel.hidden = true; api.refresh();
  node('scene').rect.width = 900; node('scene').rect.height = 550;
  change('render-quality', 'efficient');
  assert.equal(h.renderer.resizeCalls, allocations, 'Hidden view defers resize work'); assert.equal(h.queue.size, 0);
  h.panel.hidden = false; api.refresh(); h.flush(); assert.equal(h.renderer.resizeCalls, allocations + 1);
  assert.equal(snap().pixelRatio, 1);
  node('scene').emit('webglcontextlost'); node('scene').emit('webglcontextrestored'); h.flush();
  assert.equal(h.renderer.resizeCalls, allocations + 2, 'Restoration reapplies the drawing buffer once');

  h.select('controller'); h.click('focus-part'); assert.ok(snap().transitioning);
  h.frame(); change('motion-preference', 'reduced'); h.flush();
  assert.equal(snap().transitioning, false); assert.equal(snap().reducedMotion, true);
  h.select('processor'); assert.equal(snap().transitioning, false);
  change('motion-preference', 'system'); h.motion.matches = true; h.motion.emit('change');
  h.select('controller'); assert.equal(snap().transitioning, false, 'System preference cannot be overridden');
  h.motion.matches = false; h.motion.emit('change');
  h.select('processor'); assert.ok(snap().transitioning); h.flush();
  h.click('open-internals'); h.flush(); assert.equal(snap().quality, 'efficient');
  h.select('core0'); h.click('open-internals'); h.flush();
  h.select('integer'); assert.match(node('exploration-status').textContent, /selected/);
  const eye = h.eye('integer'), name = eye.attrs['aria-label'];
  eye.emit('click'); h.flush(); assert.equal(eye.attrs['aria-label'], name); assert.equal(eye.attrs['aria-pressed'], 'false');
  eye.emit('click'); h.flush(); assert.equal(eye.attrs['aria-label'], name); assert.equal(eye.attrs['aria-pressed'], 'true');
  assert.ok(node('components').querySelectorAll('button').filter(button => button.dataset.id).every(button => button.attrs['aria-controls'] === 'component-details'));
  const label = node('component-labels').children.find(button => !button.hidden);
  assert.ok(label); label.focus(); label.emit('click'); h.flush();
  assert.equal(h.doc.activeElement, node('scene'), 'Label selection transfers focus to the stable canvas');
  node('view-options').open = true; node('render-quality').focus();
  node('view-options').emit('keydown', { key: 'Escape' });
  assert.equal(node('view-options').open, false); assert.equal(h.doc.activeElement, node('options-summary'));
  node('view-options').open = true; h.click('close-view-options');
  assert.equal(node('view-options').open, false); assert.equal(h.doc.activeElement, node('options-summary'));
  assert.ok(!/<article id="component-details"[^>]*aria-live/.test(h.html), 'Selection does not announce the entire inspector');
  console.log(`PASS: ${sizes} pixel-budget configurations, allocation reuse/deferred resize, quality retention, context recovery, motion preferences, stable toggle names, concise selection announcements and options/label keyboard focus.`);

  // Deterministic mixed actions exercise retention and resource bounds beyond
  // isolated happy paths. Reusing these resources is more informative than a
  // mock memory number; no browser performance claim is made.
  const resourceSet = () => {
    const set = new Set();
    h.renderer.scene.traverse(object => {
      if (object.geometry) set.add(object.geometry);
      if (object.material) for (const material of [object.material].flat()) set.add(material);
    });
    return set;
  };
  const resources = resourceSet();
  let seed = 1135, operations = 0;
  const random = max => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % max; };
  const press = id => { if (!node(id).disabled && !node(id).hidden) h.click(id); };
  for (let i = 0; i < 600; i++) {
    switch (random(15)) {
      case 0: {
        const buttons = node('components').querySelectorAll('button').filter(button => button.dataset.id);
        buttons[random(buttons.length)].emit('click'); break;
      }
      case 1: press('focus-part'); break;
      case 2: press('isolate-part'); break;
      case 3: {
        const eyes = node('components').querySelectorAll('button').filter(button => button.dataset.visibilityId && !button.disabled);
        if (eyes.length) eyes[random(eyes.length)].emit('click'); break;
      }
      case 4: press('open-internals'); break;
      case 5: press('back-level'); break;
      case 6: h.click('path-package'); break;
      case 7: h.key(['ArrowLeft', 'ArrowUp', '+', '-', 'Escape', 'R'][random(6)]); break;
      case 8: change('render-quality', ['balanced', 'efficient'][random(2)]); break;
      case 9: change('motion-preference', ['system', 'reduced'][random(2)]); break;
      case 10:
        h.panel.hidden = true; api.refresh(); assert.equal(h.queue.size, 0);
        h.frame(5000); h.panel.hidden = false; api.refresh(); break;
      case 11:
        node('scene').emit('webglcontextlost'); assert.equal(h.queue.size, 0);
        node('scene').emit('webglcontextrestored'); break;
      case 12:
        node('scene').rect.width = [390, 900, 1920, 3840][random(4)];
        node('scene').rect.height = [280, 550, 1080][random(3)]; api.refresh(); break;
      case 13: press('show-all'); break;
      case 14:
        if (snap().level === 'package') { node('assembly-range').value = String(random(101)); node('assembly-range').emit('input'); }
        else press('top-view'); break;
    }
    h.flush(); const state = snap();
    assert.equal(state.state, 'ready'); assert.equal(state.modelCount, 3); assert.ok(state.visible.length >= 1);
    assert.ok([...state.camera.position, ...state.camera.target, state.camera.aspect].every(Number.isFinite));
    assert.ok(state.drawingBuffer.pixels <= RENDER_QUALITY[state.quality].maxPixels);
    assert.deepEqual(resourceSet(), resources, 'Navigation retains the same cached model resources');
    assert.equal(state.pendingFrame, false); operations++;
  }
  const frames = snap().frames; h.frame(60000); assert.equal(snap().frames, frames, 'Idle time requests no new frame');
  h.win.emit('pagehide', { persisted: false }); assert.equal(h.queue.size, 0);
  assert.equal(snap().state, 'disposed'); assert.equal(snap().modelCount, 0);
  for (const id of ['render-quality', 'motion-preference', 'close-view-options', 'view-options']) {
    assert.ok([...node(id).handlers.values()].every(handlers => handlers.size === 0), 'Options listeners are released');
  }
  const fallback = harness({ fail: true }), unavailable = mountExplorer(fallback);
  fallback.nodes.get('#render-quality').value = 'efficient'; fallback.nodes.get('#render-quality').emit('change');
  fallback.nodes.get('#motion-preference').value = 'reduced'; fallback.nodes.get('#motion-preference').emit('change');
  fallback.click('open-internals'); assert.equal(unavailable.snapshot().level, 'die');
  assert.equal(unavailable.snapshot().state, 'unavailable'); assert.equal(fallback.queue.size, 0);
  console.log(`PASS: ${operations} mixed actions keep finite cameras, visible components, bounded resources, idle suspension and all options usable in the no-WebGL guide.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
