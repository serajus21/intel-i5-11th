import {
  ACESFilmicToneMapping, Box3, Box3Helper, CanvasTexture, DirectionalLight,
  HemisphereLight, PerspectiveCamera, PMREMGenerator, Raycaster, Scene,
  Sphere, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PARTS } from '../data/package.mjs';
import { createPackage } from './package-model.mjs';
import { internalView } from '../data/internals.mjs';
import { createInternalModel } from './internal-model.mjs';
import { clearSolidObstacles, fitDistance, safeDistance, VIEWS } from './camera.mjs';
import { createRenderLoop } from './render-loop.mjs';
import { createExploration, createFocusTransition } from './exploration.mjs';
import { layoutLabels, projectLabelAnchors } from './component-labels.mjs';
import { drawingSize, RENDER_QUALITY } from './render-quality.mjs';

function studioEnvironment(renderer) {
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  try { return generator.fromScene(room, .04); }
  finally { room.dispose(); generator.dispose(); }
}

function makeSilkscreen(doc) {
  const surface = doc.createElement('canvas');
  surface.width = 1024;
  surface.height = 128;
  const context = surface.getContext('2d');
  if (!context) return null;
  context.fillStyle = '#c6dfd3';
  context.font = '500 39px sans-serif';
  context.fillText('CORE i5  /  1135G7', 8, 49);
  context.fillStyle = '#8ab4a3';
  context.font = '23px sans-serif';
  context.fillText('TIGER LAKE   ·   REPRESENTATIVE PACKAGE', 8, 93);
  const texture = new CanvasTexture(surface);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// Dependency seams permit lifecycle/fallback tests without pretending that a
// mock renderer verifies real WebGL pixels. Runtime always uses Three.js.
export function mountExplorer({
  doc = document, win = window,
  createRenderer = canvas => new WebGLRenderer({
    canvas, antialias: true, alpha: true, powerPreference: 'low-power', stencil: false,
  }),
  createEnvironment = studioEnvironment,
} = {}) {
  const $ = selector => doc.querySelector(selector);
  const canvas = $('#scene');
  const nav = $('#components');
  const status = $('#scene-status');
  const viewButtons = [$('#zoom-in'), $('#zoom-out'), $('#top-view'), $('#bottom-view'), $('#reset')];
  const assemblyRange = $('#assembly-range');
  const options = $('#view-options'), qualitySelect = $('#render-quality'), motionSelect = $('#motion-preference');
  const graphicsControls = [...viewButtons, assemblyRange, $('#assemble'), $('#explode'), $('#focus-part'), $('#isolate-part'), $('#show-all'), $('#labels-toggle')];
  const packageView = { key: 'package', kind: 'package', overview: 'package', title: 'TIGER LAKE / MOBILE PACKAGE', guide: 'PACKAGE GUIDE', parent: null,
    parts: PARTS.map(part => ['package', 'processor'].includes(part.id) ? { ...part, opens: 'die' } : part) };
  let view = packageView, viewParts = view.parts;
  let partIds = viewParts.filter(part => part.id !== view.overview).map(part => part.id);
  let exploration = createExploration(partIds);
  const flight = createFocusTransition(), viewStates = new Map(), models = new Map();
  let mountedLevel = null;
  const partButtons = new Map(), visibilityButtons = new Map(), labelNodes = new Map();
  const labelLayer = $('#component-labels'), leaderLayer = $('#label-leaders');
  const listeners = [];
  let guideListeners = [];
  const onGuide = (target, event, callback) => {
    target.addEventListener(event, callback);
    guideListeners.push(() => target.removeEventListener(event, callback));
  };
  const on = (target, event, callback, options) => {
    target.addEventListener(event, callback, options);
    listeners.push(() => target.removeEventListener(event, callback, options));
  };
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
  let quality = 'balanced', motionPreference = 'system', appliedSize = null;
  const reducedMotion = () => motion.matches || motionPreference === 'reduced';
  let renderer, scene, camera, controls, model, environment, outline;
  let state = 'waiting', selected = 'package', frames = 0, width = 0, height = 0, dpr = 1;
  let preset = 'perspective', pointer = null, explosion = 0;
  let focused = null, labelsEnabled = true, labelEntries = [], blockers = [], collisionBoxes = [], visiblePickables = [];
  const activeBounds = new Box3();
  const center = new Vector3(), sphere = new Sphere();
  const direction = new Vector3();
  const raycaster = new Raycaster(), mouse = new Vector2();

  function visible() {
    const panel = canvas.closest('[role="tabpanel"]');
    // Workspace owns mounting and calls refresh after hiding/showing panels.
    return !!panel && !panel.hidden && !doc.hidden && width > 0 && height > 0;
  }
  const loop = createRenderLoop({
    active: () => state === 'ready' && visible(),
    update: time => {
      const wasFlying = flight.active;
      if (wasFlying) {
        const pose = flight.sample(time);
        camera.position.copy(pose.position); controls.target.copy(pose.target);
      }
      const changed = controls.update();
      if (wasFlying && !flight.active) { controls.enableDamping = !reducedMotion(); setControlLimits(); }
      return keepOutsidePackage() || changed || flight.active;
    },
    render: () => {
      renderer.render(scene, camera);
      frames++;
      status.hidden = true;
      updateReadout();
      updateLabels();
    },
    fail: () => unavailable('The 3D view could not be drawn. The component guide and the other learning units are still available.'),
    raf: callback => win.requestAnimationFrame(callback),
    cancel: id => win.cancelAnimationFrame(id),
  });

  function message(title, text) {
    $('#scene-status-title').textContent = title;
    $('#scene-status-detail').textContent = text;
    status.hidden = false;
  }
  function unavailable(text) {
    state = 'unavailable';
    flight.cancel();
    hideLabels();
    loop.suspend();
    if (controls) controls.enabled = false;
    graphicsControls.forEach(control => { control.disabled = true; });
    updateExplorationUI();
    $('#view-label').textContent = '3D unavailable';
    message('The component guide is still available.', text);
  }

  function select(id, follow = true) {
    const part = viewParts.find(item => item.id === id);
    if (!part) return;
    const followFocus = follow && (focused !== null || exploration.isolated !== null);
    selected = id;
    partButtons.forEach((button, key) => button.setAttribute('aria-pressed', String(key === id)));
    $('#category').textContent = part.category;
    $('#title').textContent = part.title;
    $('#description').textContent = part.description;
    $('#connection').textContent = part.connection;
    $('#component-count').textContent = String(viewParts.indexOf(part) + 1).padStart(2, '0') + ' / ' + String(viewParts.length).padStart(2, '0');
    $('#selected-part').textContent = part.label;
    const facts = $('#facts');
    facts.replaceChildren();
    for (const [key, value] of part.facts) {
      const row = doc.createElement('div'), term = doc.createElement('dt'), definition = doc.createElement('dd');
      term.textContent = key;
      definition.textContent = value;
      row.append(term, definition);
      facts.append(row);
    }
    if (state === 'ready' && followFocus) {
      if (id === view.overview) { exploration.isolate(null); focused = null; syncScene(); frameTarget(null); }
      else {
        if (exploration.isolated) exploration.isolate(id);
        syncScene();
        if (exploration.visible(id)) frameTarget(id);
        else { focused = null; syncScene(); frameTarget(null); }
      }
    }
    updateOutline();
    updateExplorationUI();
    loop.invalidate();
  }

  function updateOutline() {
    if (!outline) return;
    if (mountedLevel !== view.key) { outline.visible = false; return; }
    model.setSelection?.(selected);
    outline.visible = selected !== view.overview && exploration.visible(selected);
    if (outline.visible) outline.box.setFromObject(model.parts.get(selected)).expandByScalar(.09);
  }

  function updateLevelUI() {
    const isPackage = view.kind === 'package', part = viewParts.find(item => item.id === selected);
    $('#scene-title').textContent = view.title;
    $('#guide-heading').textContent = view.guide;
    $('#model-scale').textContent = isPackage ? '45.5 × 25 mm' : 'NOT TO SCALE';
    $('#level-note').textContent = isPackage ? 'Representative physical package' : 'Functional layout · positions and patterns are illustrative';
    $('#model-disclaimer').textContent = isPackage ? 'Documented package footprint. Illustrative layer count, routing, die sizes, contacts, and exploded spacing.'
      : 'Selected functional regions. Sizes, positions, bank patterns and relationship lines are illustrative; no physical Intel floorplan or timing is shown.';
    $('#assembly-controls').hidden = !isPackage;
    $('#internal-controls').hidden = isPackage;
    [assemblyRange, $('#assemble'), $('#explode')].forEach(control => { control.disabled = state !== 'ready' || !isPackage; });
    $('#path-package').disabled = isPackage;
    $('#path-package').setAttribute('aria-current', isPackage ? 'page' : 'false');
    $('#path-die').hidden = isPackage; $('#path-die').disabled = view.kind === 'die';
    $('#path-die').setAttribute('aria-current', view.kind === 'die' ? 'page' : 'false');
    $('#path-core').hidden = view.kind !== 'core'; $('#path-core').disabled = true;
    $('#path-core').textContent = 'Core ' + (view.index ?? 0);
    $('#path-core').setAttribute('aria-current', view.kind === 'core' ? 'page' : 'false');
    $('#open-internals').hidden = !part.opens;
    $('#open-internals').textContent = part.opens === 'die' ? 'Open processor die →' : 'Open Core ' + (part.opens?.slice(-1) ?? '0') + ' →';
    $('#back-level').textContent = view.kind === 'core' ? '↑ Back to processor die' : '↑ Back to package';
    $('#back-level').disabled = isPackage;
    nav.setAttribute('aria-label', isPackage ? 'Package components' : view.kind === 'die' ? 'Processor die regions' : 'Core functions');
    updateAssemblyReadout();
  }

  function mountModel() {
    if (!models.has(view.kind)) {
      const next = view.kind === 'package' ? createPackage({ silkscreen: makeSilkscreen(doc) }) : createInternalModel(view.kind);
      models.set(view.kind, next); scene.add(next.root);
    }
    models.forEach(item => { item.root.visible = false; });
    model = models.get(view.kind); model.root.visible = true; mountedLevel = view.key;
    if (view.kind === 'package') model.setExplosion(explosion / 100);
  }

  function rememberLevel() {
    let pose = viewStates.get(view.key)?.pose ?? null;
    if (camera && controls && mountedLevel === view.key) pose = {
      position: camera.position.clone(), target: controls.target.clone(), aspect: camera.aspect,
    };
    viewStates.set(view.key, { selected, focused, preset, exploration, pose });
  }

  function restoreLevel() {
    mountModel(); syncScene();
    const saved = viewStates.get(view.key)?.pose;
    if (!saved) setView('perspective');
    else {
      controls.enableDamping = false;
      camera.position.copy(saved.position); controls.target.copy(saved.target);
      direction.subVectors(camera.position, controls.target).normalize();
      const oldFit = fitDistance(activeBounds, controls.target, direction, camera.fov, saved.aspect);
      const newFit = fittedDistance();
      camera.position.copy(controls.target).addScaledVector(direction, saved.position.distanceTo(saved.target) * newFit / oldFit);
      stopFlight(); // Restored panning must remain feasible for this scope.
      controls.enableDamping = false; controls.update(); controls.enableDamping = !reducedMotion();
      keepOutsidePackage();
    }
    updateOutline(); updateExplorationUI(); loop.invalidate();
  }

  function switchLevel(key) {
    if (key === view.key || state === 'disposed') return;
    const next = key === 'package' ? packageView : internalView(key);
    rememberLevel();
    flight.cancel();
    // Clear residual inertia after capturing the displayed pose. Even settled
    // controls can retain sub-pixel deltas; they must not alter the return view.
    if (controls && state === 'ready') { controls.enableDamping = false; controls.update(); }
    view = next; viewParts = view.parts;
    partIds = viewParts.filter(part => part.id !== view.overview).map(part => part.id);
    const saved = viewStates.get(key);
    exploration = saved?.exploration ?? createExploration(partIds);
    selected = saved?.selected ?? view.overview; focused = saved?.focused ?? null; preset = saved?.preset ?? 'perspective';
    pointer = null; hideLabels(); rebuildGuide();
    if (state === 'ready') restoreLevel();
    select(selected, false);
    // Level changes are explicit navigation. Keep keyboard focus on a stable
    // breadcrumb instead of on a guide button removed during reconstruction.
    (view.parent === 'die' ? $('#path-die') : view.parent ? $('#path-package') : partButtons.get(selected)).focus({ preventScroll: true });
  }

  function updateExplorationUI() {
    const ready = state === 'ready', shown = exploration.visibleIds().length;
    visibilityButtons.forEach((button, id) => {
      const isVisible = exploration.visible(id), name = viewParts.find(part => part.id === id).label;
      button.setAttribute('aria-pressed', String(isVisible));
      button.setAttribute('data-visible', String(isVisible));
      button.setAttribute('aria-label', name + ' visibility');
      button.title = exploration.isolated ? 'Exit isolation to change visibility' : !exploration.canToggle(id) ? 'Keep at least one component visible' : (isVisible ? 'Hide ' : 'Show ') + name;
      button.disabled = !ready || !exploration.canToggle(id);
      partButtons.get(id).setAttribute('data-visible', String(isVisible));
    });
    $('#focus-part').disabled = !ready || selected === view.overview || !exploration.visible(selected);
    $('#focus-part').setAttribute('aria-pressed', String(focused !== null && focused === selected));
    $('#isolate-part').disabled = !ready || (!exploration.isolated && selected === view.overview);
    $('#isolate-part').textContent = exploration.isolated ? 'Exit isolation' : 'Isolate';
    $('#isolate-part').setAttribute('aria-pressed', String(exploration.isolated !== null));
    $('#show-all').disabled = !ready || (!focused && !exploration.isolated && !exploration.hidden.length);
    $('#labels-toggle').setAttribute('aria-pressed', String(labelsEnabled));
    const name = viewParts.find(part => part.id === selected).label;
    const focusName = viewParts.find(part => part.id === (exploration.isolated || focused))?.label;
    $('#exploration-status').textContent = exploration.isolated ? 'Isolated: ' + focusName + '. Select another part to switch.'
      : selected !== view.overview && !exploration.visible(selected) ? name + ' is hidden. Show it with its visibility button, or isolate it.'
      : focused ? 'Focused on ' + focusName + '. ' + (view.kind === 'package' ? 'Isolate to uncover enclosed details.' : 'Lines show functional relationships.')
      : name + ' selected. ' + shown + ' of ' + partIds.length + ' components shown. Focus or isolate to inspect.';
    updateLevelUI();
  }

  function syncScene() {
    const shown = exploration.visibleIds();
    model.setVisibleParts(shown);
    const scope = focused && exploration.visible(focused) ? [focused] : shown;
    model.getBounds(scope, activeBounds);
    activeBounds.getCenter(center); activeBounds.getBoundingSphere(sphere);
    visiblePickables = model.pickables.filter(object => object.userData.backdrop ? object.parent.visible : exploration.visible(object.userData.component));
    labelEntries = model.labelEntries(); blockers = model.blockerBounds();
    collisionBoxes = blockers.filter(blocker => blocker.alwaysVisible || exploration.visible(blocker.id)).map(blocker => blocker.box.clone().expandByScalar(.22));
    if (controls) { controls.cursor.copy(center); setControlLimits(); }
  }

  function setControlLimits() {
    controls.maxTargetRadius = sphere.radius * .6;
    controls.maxDistance = Math.max(sphere.radius * 9, fittedDistance() * 3);
  }

  function stopFlight() {
    if (!controls) return;
    flight.cancel();
    controls.enableDamping = !reducedMotion();
    // An interrupted transition keeps its current pose feasible, so the first
    // user gesture cannot snap the camera or target to the new smaller bounds.
    controls.maxTargetRadius = Math.max(sphere.radius * .6, controls.target.distanceTo(center) + .01);
    controls.maxDistance = Math.max(sphere.radius * 9, controls.getDistance(), fittedDistance() * 3);
  }

  function frameTarget(id, animate = true) {
    if (state !== 'ready') return;
    stopFlight();
    controls.enableDamping = false; controls.update();
    const from = { position: camera.position.clone(), target: controls.target.clone() };
    const orientation = camera.position.clone().sub(controls.target).normalize();
    focused = id;
    syncScene();
    // Contacts are on the underside. Their Focus action chooses a clear lower
    // angle; the Top/Underside presets remain explicit user choices afterward.
    if (view.kind === 'package' && id === 'contacts' && orientation.y > 0) orientation.y *= -1;
    const distance = Math.max(fitDistance(activeBounds, center, orientation, camera.fov, camera.aspect), sphere.radius + 1);
    const to = { target: center.clone(), position: center.clone().addScaledVector(orientation, distance) };
    preset = 'orbit';
    if (animate && !reducedMotion()) {
      controls.maxTargetRadius = Math.max(controls.maxTargetRadius, from.target.distanceTo(center) + 1);
      controls.maxDistance = Math.max(controls.maxDistance, from.position.distanceTo(from.target) + 1);
      flight.start(from, to);
    } else {
      camera.position.copy(to.position); controls.target.copy(to.target);
      controls.update(); controls.enableDamping = !reducedMotion(); setControlLimits();
    }
    updateOutline(); updateExplorationUI(); loop.invalidate();
  }

  function hideLabels() {
    labelLayer.hidden = true;
    leaderLayer.style.display = 'none';
  }

  function updateLabels() {
    if (!labelsEnabled || state !== 'ready') { hideLabels(); return; }
    camera.updateMatrixWorld();
    labelLayer.hidden = false; leaderLayer.style.display = '';
    leaderLayer.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    const projected = projectLabelAnchors(labelEntries, camera, blockers, exploration.visible, width, height, selected);
    const placements = new Map(layoutLabels(projected, width, height).map(item => [item.id, item]));
    labelNodes.forEach(({ button, line }, id) => {
      const item = placements.get(id);
      button.hidden = !item;
      line.style.display = item ? '' : 'none';
      if (!item) return;
      button.style.left = item.x + 'px'; button.style.top = item.y + 'px'; button.style.width = item.width + 'px';
      button.setAttribute('data-selected', String(id === selected));
      line.setAttribute('x1', item.anchor.x); line.setAttribute('y1', item.anchor.y);
      line.setAttribute('x2', item.end.x); line.setAttribute('y2', item.end.y);
    });
  }

  function updateAssemblyReadout() {
    assemblyRange.value = String(explosion);
    assemblyRange.setAttribute('aria-valuetext', explosion === 0 ? 'Assembled, 0 percent separated' : explosion === 100 ? 'Fully exploded, 100 percent separated' : explosion + ' percent separated');
    assemblyRange.style.setProperty('--assembly-progress', explosion + '%');
    $('#assembly-value').textContent = explosion + '%';
    $('#assemble').setAttribute('aria-pressed', String(explosion === 0));
    $('#explode').setAttribute('aria-pressed', String(explosion === 100));
    $('#assembly-hint').textContent = view.kind === 'package' ? (explosion === 0 ? 'Move the slider to reveal package layers.' : 'Orbit to see the gaps · Spacing is illustrative.')
      : view.kind === 'die' ? 'Select a core, then open its internal view.' : 'Select a block · Lines show relationships, not timing.';
  }

  function setExplosion(value) {
    if (state !== 'ready' || view.kind !== 'package' || !Number.isFinite(value) || value < 0 || value > 100) {
      updateAssemblyReadout();
      return;
    }
    value = Math.round(value);
    if (value === explosion) return;
    changeScene(() => { explosion = value; model.setExplosion(value / 100); });
  }

  // Keep the user's viewing direction and relative zoom when geometry moves or
  // visibility changes. The fit uses the current scope, including isolation.
  function changeScene(change) {
    stopFlight();
    controls.enableDamping = false;
    controls.update();
    const targetOffset = controls.target.clone().sub(center);
    const oldFit = fittedDistance();
    const relativeDistance = controls.getDistance() / oldFit;
    const orientation = direction.clone();
    change();
    syncScene();
    targetOffset.clampLength(0, controls.maxTargetRadius);
    controls.target.copy(center).add(targetOffset);
    camera.position.copy(controls.target).addScaledVector(orientation, 1);
    const newFit = fittedDistance();
    const distance = Math.max(newFit * relativeDistance, safeDistance(controls.target, orientation, center, sphere.radius + 1));
    controls.maxDistance = Math.max(sphere.radius * 9, newFit * 3);
    camera.position.copy(controls.target).addScaledVector(orientation, distance);
    controls.update();
    controls.enableDamping = !reducedMotion();
    updateOutline();
    updateAssemblyReadout();
    updateExplorationUI();
    loop.invalidate();
  }

  function rebuildGuide() {
    guideListeners.forEach(remove => remove()); guideListeners = [];
    nav.replaceChildren(); labelLayer.replaceChildren(); leaderLayer.replaceChildren();
    partButtons.clear(); visibilityButtons.clear(); labelNodes.clear();
    for (const part of viewParts) {
      const row = doc.createElement('div'), button = doc.createElement('button');
      row.className = 'component-row';
      button.type = 'button';
      button.className = 'component-select';
      button.dataset.id = part.id;
      button.setAttribute('aria-controls', 'component-details');
      const dot = doc.createElement('i'), label = doc.createElement('span');
      dot.style.backgroundColor = part.color;
      dot.setAttribute('aria-hidden', 'true');
      label.textContent = part.label;
      button.append(dot, label);
      onGuide(button, 'click', () => select(part.id));
      partButtons.set(part.id, button);
      row.append(button);
      if (part.id !== view.overview) {
        const eye = doc.createElement('button');
        eye.type = 'button'; eye.className = 'component-visibility'; eye.dataset.visibilityId = part.id;
        const icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
        const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0');
        const slash = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
        slash.setAttribute('d', 'M4 4 20 20'); slash.setAttribute('class', 'eye-slash');
        icon.append(path, slash); eye.append(icon); row.append(eye);
        visibilityButtons.set(part.id, eye);
        onGuide(eye, 'click', () => {
          if (state !== 'ready' || !exploration.canToggle(part.id)) return;
          changeScene(() => {
            exploration.toggle(part.id);
            if (focused === part.id && !exploration.visible(part.id)) focused = null;
          });
        });
        const labelButton = doc.createElement('button');
        labelButton.type = 'button'; labelButton.className = 'component-label';
        labelButton.textContent = part.label; labelButton.dataset.labelId = part.id;
        // Keep the tab order in the persistent guide; projected labels may move
        // or disappear as the camera turns. Pointer-focused labels stay accessible.
        labelButton.tabIndex = -1;
        labelButton.style.setProperty('--part-color', part.color);
        onGuide(labelButton, 'click', () => {
          select(part.id);
          // The label can be culled on the next frame. Keep keyboard focus on
          // the stable scene so F/I/Escape remain available after label picking.
          canvas.focus({ preventScroll: true });
        });
        const line = doc.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('stroke', part.color);
        labelLayer.append(labelButton); leaderLayer.append(line);
        labelNodes.set(part.id, { button: labelButton, line });
      }
      nav.append(row);
    }
  }
  rebuildGuide();
  select(selected);
  updateAssemblyReadout();

  function keepOutsidePackage() {
    direction.subVectors(camera.position, controls.target).normalize();
    const distance = controls.getDistance();
    const minimum = safeDistance(controls.target, direction, center, sphere.radius + 1);
    let moved = false;
    // During a focus flight the target itself moves; the endpoint is fitted.
    // Avoid imposing the destination sphere midway through that transition.
    if (!flight.active && distance < minimum - .00001) {
      camera.position.copy(controls.target).addScaledVector(direction, minimum);
      moved = true;
    }
    moved = clearSolidObstacles(camera.position, controls.target, collisionBoxes) || moved;
    if (moved) camera.updateMatrixWorld();
    return moved;
  }

  function fittedDistance() {
    direction.subVectors(camera.position, controls.target).normalize();
    return fitDistance(activeBounds, controls.target, direction, camera.fov, camera.aspect);
  }

  function updateReadout() {
    $('#zoom-label').textContent = Math.round(100 * fittedDistance() / controls.getDistance()) + '%';
    $('#view-label').textContent = preset === 'top' ? 'Top view' : preset === 'underside' ? 'Underside' : 'Orbit view';
    $('#package-side').textContent = view.kind === 'package' ? (camera.position.y >= center.y ? 'DIE SIDE' : 'CONTACT SIDE') : view.kind === 'die' ? 'INSIDE THE PROCESSOR' : 'INSIDE CORE ' + view.index;
    $('#top-view').setAttribute('aria-pressed', String(preset === 'top'));
    $('#bottom-view').setAttribute('aria-pressed', String(preset === 'underside'));
  }

  function setView(name) {
    if (!controls || state !== 'ready') return;
    stopFlight();
    // Flush existing inertia before assigning a preset; it must not drift away.
    controls.enableDamping = false;
    controls.update();
    if (name === 'perspective') focused = null;
    syncScene();
    controls.target.copy(center);
    direction.set(...VIEWS[name]).normalize();
    if (name === 'perspective' && view.kind !== 'package') direction.set(16, 46, 42).normalize();
    const distance = Math.max(
      fitDistance(activeBounds, center, direction, camera.fov, camera.aspect), sphere.radius + 1,
    );
    controls.maxDistance = Math.max(sphere.radius * 9, distance * 3);
    camera.position.copy(center).addScaledVector(direction, distance);
    controls.update();
    controls.enableDamping = !reducedMotion();
    preset = name;
    updateExplorationUI();
    loop.invalidate();
  }

  function initialize() {
    try {
      renderer = createRenderer(canvas);
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = SRGBColorSpace;
      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      scene = new Scene();
      scene.add(new HemisphereLight(0xd9edf4, 0x1c303a, 2));
      for (const [color, intensity, position] of [
        [0xffefdc, 3.1, [-30, 45, 25]],
        [0x96c9e8, 2.2, [24, 18, -30]],
        [0xb1d9d1, 2.3, [-12, -24, 18]],
      ]) {
        const light = new DirectionalLight(color, intensity);
        light.position.set(...position);
        scene.add(light);
      }
      environment = createEnvironment(renderer);
      scene.environment = environment?.texture ?? null;
      scene.environmentIntensity = .75;
      mountModel();
      syncScene();
      camera = new PerspectiveCamera(38, width / height, .1, 4000);
      camera.position.set(30, 45, 51);
      controls = new OrbitControls(camera, canvas);
      controls.target.copy(center);
      controls.cursor.copy(center);
      controls.minDistance = 1;
      controls.maxTargetRadius = sphere.radius * .6;
      controls.minPolarAngle = .0001;
      controls.maxPolarAngle = Math.PI - .0001;
      controls.enableDamping = !reducedMotion();
      controls.dampingFactor = .15;
      controls.rotateSpeed = .65;
      controls.panSpeed = .7;
      controls.zoomSpeed = .7;
      controls.addEventListener('change', loop.invalidate);
      controls.addEventListener('start', () => { stopFlight(); preset = 'orbit'; });
      outline = new Box3Helper(new Box3(), 0x8ce7d2);
      outline.material.transparent = true;
      outline.material.opacity = .8;
      outline.visible = false;
      scene.add(outline);
      state = 'ready';
      graphicsControls.forEach(control => { control.disabled = false; });
      setView('perspective');
      select(selected);
    } catch {
      releaseGraphics();
      unavailable('This view needs WebGL 2. Check that graphics acceleration is enabled in your browser, then reload the page to try again.');
    }
  }

  function refresh() {
    if (state === 'disposed') return;
    const rect = canvas.getBoundingClientRect();
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    options.style.setProperty('--options-height', `${Math.max(90, height - 76)}px`);
    if (!visible()) {
      flight.pause();
      hideLabels();
      loop.suspend();
      pointer = null;
      if (controls) controls.enabled = false;
      return;
    }
    if (state === 'waiting') initialize();
    if (state !== 'ready') return;
    controls.enabled = true;
    const nextAspect = width / height;
    if (Math.abs(camera.aspect - nextAspect) > .00001) {
      // Finish at the chosen part before refitting a changed viewport. A resize
      // cannot continue toward coordinates computed for the old aspect ratio.
      if (flight.active) {
        const pose = flight.finish();
        camera.position.copy(pose.position); controls.target.copy(pose.target);
        controls.update(); controls.enableDamping = !reducedMotion(); setControlLimits();
      }
      const oldFit = fittedDistance();
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      const newFit = fittedDistance();
      const distance = controls.getDistance() * newFit / oldFit;
      camera.position.copy(controls.target).addScaledVector(direction, distance);
      controls.maxDistance = Math.max(sphere.radius * 9, newFit * 3);
      keepOutsidePackage();
      controls.update();
    }
    const size = drawingSize(width, height, win.devicePixelRatio, quality);
    dpr = size.ratio;
    if (!appliedSize || appliedSize.width !== width || appliedSize.height !== height || appliedSize.ratio !== dpr) {
      renderer.setDrawingBufferSize(width, height, dpr);
      appliedSize = size;
    }
    loop.invalidate();
  }

  function zoom(inward) {
    if (state !== 'ready') return;
    stopFlight();
    if (inward) controls.dollyIn(.88);
    else controls.dollyOut(.88);
    loop.invalidate();
  }
  on($('#zoom-in'), 'click', () => zoom(true));
  on($('#zoom-out'), 'click', () => zoom(false));
  on($('#top-view'), 'click', () => setView('top'));
  on($('#bottom-view'), 'click', () => setView('underside'));
  on($('#reset'), 'click', () => setView('perspective'));
  on(assemblyRange, 'input', () => setExplosion(Number(assemblyRange.value)));
  on(assemblyRange, 'change', () => setExplosion(Number(assemblyRange.value)));
  on($('#assemble'), 'click', () => setExplosion(0));
  on($('#explode'), 'click', () => setExplosion(100));
  on($('#open-internals'), 'click', () => {
    const destination = viewParts.find(part => part.id === selected).opens;
    if (destination) switchLevel(destination);
  });
  on($('#back-level'), 'click', () => { if (view.parent) switchLevel(view.parent); });
  on($('#path-package'), 'click', () => switchLevel('package'));
  on($('#path-die'), 'click', () => switchLevel('die'));
  function focusSelected() {
    if (state === 'ready' && selected !== view.overview && exploration.visible(selected)) frameTarget(selected);
  }
  function toggleIsolation() {
    if (state !== 'ready') return;
    if (exploration.isolated) {
      exploration.isolate(null); focused = null; syncScene(); frameTarget(null);
    } else if (selected !== view.overview) {
      exploration.isolate(selected); syncScene(); frameTarget(selected);
    }
  }
  function showAll() {
    if (state !== 'ready') return;
    exploration.showAll(); focused = null; syncScene(); setView('perspective');
    updateOutline();
  }
  on($('#focus-part'), 'click', focusSelected);
  on($('#isolate-part'), 'click', toggleIsolation);
  on($('#show-all'), 'click', showAll);
  on($('#labels-toggle'), 'click', () => {
    if (state !== 'ready') return;
    labelsEnabled = !labelsEnabled; updateExplorationUI(); loop.invalidate();
  });
  function closeOptions() {
    options.open = false;
    $('#options-summary').focus({ preventScroll: true });
  }
  on($('#close-view-options'), 'click', closeOptions);
  on(options, 'keydown', event => {
    if (event.key === 'Escape' && options.open) {
      event.preventDefault(); event.stopPropagation(); closeOptions();
    }
  });
  on(qualitySelect, 'change', () => {
    if (Object.prototype.hasOwnProperty.call(RENDER_QUALITY, qualitySelect.value)) quality = qualitySelect.value;
    qualitySelect.value = quality;
    refresh();
  });
  function applyMotionPreference() {
    if (!controls) return;
    if (reducedMotion() && flight.active) {
      const pose = flight.finish();
      camera.position.copy(pose.position); controls.target.copy(pose.target);
      controls.update(); setControlLimits();
    }
    controls.enableDamping = !reducedMotion();
    loop.invalidate();
  }
  on(motionSelect, 'change', () => {
    if (['system', 'reduced'].includes(motionSelect.value)) motionPreference = motionSelect.value;
    motionSelect.value = motionPreference;
    applyMotionPreference();
  });

  on(canvas, 'keydown', event => {
    if (state !== 'ready' || event.altKey || event.ctrlKey || event.metaKey) return;
    const arrows = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (arrows[event.key]) {
      event.preventDefault();
      stopFlight();
      preset = 'orbit';
      const [x, y] = arrows[event.key];
      if (event.shiftKey) controls.pan(x * 24, y * 24);
      else { controls.rotateLeft(x * .15); controls.rotateUp(y * .15); }
    } else if (['+', '=', '-', 'r', 'R', '0', 't', 'T', 'b', 'B', 'f', 'F', 'i', 'I', 'Escape'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '+' || event.key === '=') zoom(true);
      else if (event.key === '-') zoom(false);
      else if (event.key.toLowerCase() === 't') setView('top');
      else if (event.key.toLowerCase() === 'b') setView('underside');
      else if (event.key.toLowerCase() === 'f') focusSelected();
      else if (event.key.toLowerCase() === 'i') toggleIsolation();
      else if (event.key === 'Escape') { if (exploration.isolated) toggleIsolation(); else setView('perspective'); }
      else setView('perspective');
    }
  });

  on(canvas, 'pointerdown', event => {
    if (state !== 'ready') return;
    if (pointer) { pointer.moved = true; return; }
    if (event.button !== 0) return;
    canvas.focus({ preventScroll: true });
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  });
  on(canvas, 'pointermove', event => {
    if (pointer && pointer.id === event.pointerId && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 5) pointer.moved = true;
  });
  on(canvas, 'pointerup', event => {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!pointer.moved && state === 'ready') {
      const rect = canvas.getBoundingClientRect();
      mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      camera.updateMatrixWorld();
      model.root.updateMatrixWorld(true);
      raycaster.setFromCamera(mouse, camera);
      const hit = raycaster.intersectObjects(visiblePickables, false)[0];
      if (hit) select(hit.object.userData.component);
    }
    pointer = null;
  });
  on(canvas, 'pointercancel', () => { pointer = null; });
  on(canvas, 'lostpointercapture', () => { pointer = null; });
  on(canvas, 'dblclick', event => {
    if (state !== 'ready' || event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    camera.updateMatrixWorld(); model.root.updateMatrixWorld(true);
    raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObjects(visiblePickables, false)[0];
    if (hit) { select(hit.object.userData.component); focusSelected(); }
  });

  on(canvas, 'webglcontextlost', event => {
    event.preventDefault();
    if (state === 'disposed' || state === 'unavailable') return;
    state = 'context-lost';
    flight.pause(); hideLabels();
    loop.suspend();
    pointer = null;
    if (controls) controls.enabled = false;
    graphicsControls.forEach(control => { control.disabled = true; });
    updateExplorationUI();
    $('#view-label').textContent = '3D paused';
    message('The graphics view is paused.', 'Waiting for the browser to restore its graphics context. Your lesson state and the component guide are preserved.');
  });
  // WebGLRenderer's restoration listener is registered during initialize().
  // A microtask lets it finish before recreating the generated environment.
  on(canvas, 'webglcontextrestored', () => {
    win.queueMicrotask(() => {
      if (state !== 'context-lost') return;
      try {
        environment?.dispose();
        environment = createEnvironment(renderer);
        scene.environment = environment?.texture ?? null;
        state = 'ready';
        appliedSize = null;
        graphicsControls.forEach(control => { control.disabled = false; });
        updateExplorationUI();
        if (mountedLevel !== view.key) restoreLevel();
        refresh();
      } catch { unavailable('The graphics context could not be restored. Reload the page when you are ready to restart the view.'); }
    });
  });
  on(doc, 'visibilitychange', refresh);
  on(win, 'resize', refresh);
  on(motion, 'change', applyMotionPreference);
  const observer = new win.ResizeObserver(refresh);
  observer.observe(canvas);

  function releaseGraphics() {
    controls?.dispose();
    models.forEach(item => item.dispose()); models.clear();
    environment?.dispose();
    outline?.geometry.dispose();
    outline?.material.dispose();
    scene?.clear();
    renderer?.dispose();
  }
  function dispose() {
    if (state === 'disposed') return;
    state = 'disposed';
    flight.cancel(); hideLabels();
    loop.dispose();
    observer.disconnect();
    listeners.forEach(remove => remove());
    guideListeners.forEach(remove => remove()); guideListeners = [];
    releaseGraphics();
  }
  on(win, 'pagehide', event => { if (event.persisted) { flight.pause(); loop.suspend(); hideLabels(); } else dispose(); });
  on(win, 'pageshow', event => { if (event.persisted) refresh(); });

  const api = Object.freeze({
    refresh,
    snapshot: () => ({
      state, selected, explosion, frames, pendingFrame: loop.pending, width, height, pixelRatio: dpr,
      focused, isolated: exploration.isolated, hidden: exploration.hidden, visible: exploration.visibleIds(), labelsEnabled, transitioning: flight.active,
      level: view.key, modelCount: models.size,
      quality, reducedMotion: reducedMotion(),
      drawingBuffer: appliedSize ? { width: appliedSize.pixelWidth, height: appliedSize.pixelHeight, pixels: appliedSize.pixelWidth * appliedSize.pixelHeight } : null,
      resources: { geometries: renderer?.info.memory?.geometries ?? 0, textures: renderer?.info.memory?.textures ?? 0 },
      camera: camera && controls ? { position: camera.position.toArray(), target: controls.target.toArray(), aspect: camera.aspect } : null,
      drawCalls: renderer?.info.render.calls ?? 0,
      triangles: renderer?.info.render.triangles ?? 0,
    }),
  });
  win.cpuExplorer = api;
  refresh();
  return api;
}
