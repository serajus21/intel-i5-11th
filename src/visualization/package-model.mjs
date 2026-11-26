import {
  Box3, BoxGeometry, BufferGeometry, CircleGeometry, CylinderGeometry, DoubleSide,
  Float32BufferAttribute, Group, InstancedMesh, LineDashedMaterial, LineSegments,
  Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  PlaneGeometry, SphereGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PACKAGE } from '../data/package.mjs';

// Only the outside 45.5 × 25 mm footprint is dimensionally documented here.
// The layer stack, routes, pin/bump samples and separation distances teach
// generic flip-chip construction; they are not an Intel manufacturing model.
export function createPackage({ silkscreen = null } = {}) {
  const root = new Group(), physical = new Group();
  root.name = 'Representative i5-1135G7 package';
  root.add(physical);
  const parts = new Map(), layers = new Map(), pickables = [], solidMeshes = [];
  let explosion = 0, allPartsVisible = true;
  for (const id of ['substrate', 'processor', 'controller', 'connections', 'routing', 'contacts', 'passives']) {
    const group = new Group(); group.name = id;
    physical.add(group); parts.set(id, group);
  }
  function layer(name, id, travel) {
    const group = new Group(); group.name = name;
    parts.get(id).add(group);
    layers.set(name, { group, travel, id });
    return group;
  }
  const top = layer('top-substrate', 'substrate', 11);
  const middle = layer('middle-substrate', 'substrate', 0);
  const bottom = layer('bottom-substrate', 'substrate', -11);
  const processor = layer('processor-die', 'processor', 28);
  const controller = layer('controller-die', 'controller', 28);
  const attach = layer('die-attach', 'connections', 19);
  const diePads = layer('die-lands', 'connections', 11);
  const upperRoutes = layer('upper-routing', 'routing', 5.5);
  const lowerRoutes = layer('lower-routing', 'routing', -5.5);
  const viaLayer = layer('embedded-vias', 'routing', 0);
  const ballLayer = layer('solder-balls', 'contacts', -18);
  const ballPads = layer('ball-lands', 'contacts', -11);
  const topPassives = layer('top-passives', 'passives', 11);
  const bottomPassives = layer('bottom-passives', 'passives', -11);

  function add(parent, id, object) {
    object.userData.component = id;
    parent.add(object); pickables.push(object);
    return object;
  }
  function block(parent, id, dimensions, position, material, radius = .06) {
    const mesh = new Mesh(new RoundedBoxGeometry(...dimensions, 2, radius), material);
    mesh.position.set(...position);
    if (['substrate', 'processor', 'controller'].includes(id)) solidMeshes.push(mesh);
    return add(parent, id, mesh);
  }
  const scale = new Vector3();
  function instances(parent, id, geometry, material, transforms) {
    const mesh = new InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((transform, i) => mesh.setMatrixAt(i, transform));
    return add(parent, id, mesh);
  }

  const substrate = new MeshStandardMaterial({ color: 0x215e51, roughness: .62, metalness: .22 });
  const edge = new MeshStandardMaterial({ color: 0x213d36, roughness: .67, metalness: .12 });
  const dielectric = new MeshStandardMaterial({ color: 0x6f6b4c, roughness: .84, metalness: .05 });
  const underfill = new MeshStandardMaterial({ color: 0x101b21, roughness: .72 });
  const silicon = new MeshPhysicalMaterial({ color: 0x6d8797, metalness: .72, roughness: .24,
    clearcoat: .32, clearcoatRoughness: .24, envMapIntensity: .85 });
  const controllerSilicon = silicon.clone(); controllerSilicon.color.setHex(0x7c7893);
  const metal = new MeshStandardMaterial({ color: 0xc5cfd2, roughness: .29, metalness: .84 });
  const gold = new MeshStandardMaterial({ color: 0xb79859, roughness: .4, metalness: .75 });
  const copper = new MeshStandardMaterial({ color: 0xc78d57, roughness: .39, metalness: .72 });
  const padMaterial = copper.clone(); padMaterial.side = DoubleSide;
  const ceramic = new MeshStandardMaterial({ color: 0x39413f, roughness: .72, metalness: .1 });

  // Three illustrative dielectric sections with two routing layers between.
  // This is deliberately NOT a claim about this product's real layer count.
  block(top, 'substrate', [PACKAGE.width, .42, PACKAGE.depth], [0, .29, 0], edge, .065);
  block(top, 'substrate', [45.36, .08, 24.86], [0, .47, 0], substrate, .03);
  block(middle, 'substrate', [45.4, .12, 24.9], [0, 0, 0], dielectric, .035);
  block(bottom, 'substrate', [PACKAGE.width, .42, PACKAGE.depth], [0, -.29, 0], edge, .065);
  block(bottom, 'substrate', [45.36, .08, 24.86], [0, -.47, 0], substrate, .03);
  block(processor, 'processor', [16.8, .5, 11.4], [-7.5, .91, 0], silicon, .07);
  block(controller, 'controller', [8, .46, 8], [10.3, .87, 0], controllerSilicon, .055);

  // Small flip-chip connections differ from the larger motherboard-side balls.
  // Underfill is deliberately cut away to a perimeter so the bumps can be seen.
  const bumpMatrices = [], landMatrices = [], underfillMatrices = [];
  for (const die of [
    { x: -7.5, w: 16.8, d: 11.4, columns: 24, rows: 16, radius: .075 },
    { x: 10.3, w: 8, d: 8, columns: 12, rows: 12, radius: .065 },
  ]) {
    for (let r = 0; r < die.rows; r++) for (let c = 0; c < die.columns; c++) {
      const x = die.x + (c / (die.columns - 1) - .5) * (die.w - .8);
      const z = (r / (die.rows - 1) - .5) * (die.d - .8);
      bumpMatrices.push(new Matrix4().makeScale(die.radius, die.radius, die.radius).setPosition(x, .51 + die.radius, z));
      landMatrices.push(new Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, .516, z));
    }
    for (const [w, d, x, z] of [
      [die.w + .7, .28, die.x, -(die.d + .4) / 2],
      [die.w + .7, .28, die.x, (die.d + .4) / 2],
      [.28, die.d + .68, die.x - (die.w + .4) / 2, 0],
      [.28, die.d + .68, die.x + (die.w + .4) / 2, 0],
    ]) underfillMatrices.push(new Matrix4().makeScale(w, .15, d).setPosition(x, .585, z));
  }
  instances(attach, 'connections', new SphereGeometry(1, 8, 5), metal, bumpMatrices);
  instances(attach, 'connections', new BoxGeometry(1, 1, 1), underfill, underfillMatrices);
  instances(diePads, 'connections', new CircleGeometry(.13, 8), gold, landMatrices);

  // Procedural routing motifs: fan-out paths and landing pads. No real signals,
  // netlist, electrical connectivity or physical Intel routing is represented.
  const segments = [], routeEnds = [];
  function path(points) {
    for (let i = 1; i < points.length; i++) segments.push([...points[i - 1], ...points[i]]);
    routeEnds.push(points.at(-1));
  }
  for (const die of [{ x: -7.5, w: 16, d: 10.6, columns: 20 }, { x: 10.3, w: 7.2, d: 7.2, columns: 10 }]) {
    for (const sign of [-1, 1]) for (let i = 0; i < die.columns; i++) {
      const x = die.x + (i / (die.columns - 1) - .5) * die.w;
      const spread = (i / (die.columns - 1) - .5) * 1.1;
      path([[x, sign * die.d / 2], [x, sign * 7.2], [x + spread, sign * 8.3], [x + spread, sign * 10.7]]);
    }
  }
  for (const sign of [-1, 1]) for (let i = 0; i < 14; i++) {
    const z = (i / 13 - .5) * 9.2;
    const x = sign < 0 ? -15.8 : 14.4;
    path([[x, z], [sign * 18.1, z], [sign * 19.4, z * 1.15], [sign * 21, z * 1.15]]);
  }
  for (const [parent, y, mirror] of [[upperRoutes, .071, 1], [lowerRoutes, -.071, -1]]) {
    const tracks = segments.map(([x1, z1, x2, z2]) => {
      z1 *= mirror; z2 *= mirror;
      const length = Math.hypot(x2 - x1, z2 - z1);
      return new Matrix4().makeRotationY(-Math.atan2(z2 - z1, x2 - x1))
        .scale(new Vector3(length, .016, .075)).setPosition((x1 + x2) / 2, y, (z1 + z2) / 2);
    });
    instances(parent, 'routing', new BoxGeometry(1, 1, 1), copper, tracks);
    instances(parent, 'routing', new CircleGeometry(.19, 10), padMaterial,
      routeEnds.map(([x, z]) => new Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y, z * mirror)));
  }
  instances(viaLayer, 'routing', new CylinderGeometry(.13, .13, .14, 8), copper,
    routeEnds.map(([x, z]) => new Matrix4().makeTranslation(x, 0, z)));

  function passives(parent, placements) {
    const bodies = [], terminals = [];
    for (const [x, y, z, vertical] of placements) {
      bodies.push(new Matrix4().makeRotationY(vertical ? Math.PI / 2 : 0).setPosition(x, y, z));
      for (const offset of [-.38, .38]) terminals.push(new Matrix4().makeRotationY(vertical ? Math.PI / 2 : 0)
        .setPosition(x + (vertical ? 0 : offset), y, z + (vertical ? offset : 0)));
    }
    instances(parent, 'passives', new RoundedBoxGeometry(.78, .34, .42, 1, .045), ceramic, bodies);
    instances(parent, 'passives', new RoundedBoxGeometry(.18, .35, .43, 1, .025), metal, terminals);
  }
  const placements = [];
  for (const z of [-10.4, 10.4]) for (let x = -19.6; x <= 19.6; x += 1.4) placements.push([x, .72, z, false]);
  for (const x of [-20.5, 20.5]) for (let z = -7.9; z <= 7.9; z += 1.4) placements.push([x, .72, z, true]);
  passives(topPassives, placements);
  passives(bottomPassives, Array.from({ length: 8 }, (_, i) => [(i % 4 - 1.5) * 1.7, -.72, (Math.floor(i / 4) - .5) * 2, false]));

  // Sampled ball grid with an illustrative central clearance for passives.
  // 832 drawn balls are not the real package's 1449-ball pin map.
  const balls = [], pads = [];
  for (let r = 0; r < 22; r++) for (let c = 0; c < 40; c++) {
    if (r >= 8 && r < 14 && c >= 16 && c < 24) continue;
    const x = (c - 19.5) * 1.06, z = (r - 10.5) * 1.02;
    balls.push(new Matrix4().makeTranslation(x, -.81, z));
    pads.push(new Matrix4().makeRotationX(Math.PI / 2).setPosition(x, -.515, z));
  }
  instances(ballPads, 'contacts', new CircleGeometry(.4, 12), gold, pads);
  instances(ballLayer, 'contacts', new SphereGeometry(.32, 8, 6), metal, balls);

  const marker = new Mesh(new CircleGeometry(.55, 3), gold);
  marker.rotation.set(-Math.PI / 2, 0, Math.PI / 2); marker.position.set(-21.1, .52, -10.9);
  add(top, 'substrate', marker);
  if (silkscreen) {
    const print = new Mesh(new PlaneGeometry(15.6, 2.1), new MeshBasicMaterial({
      map: silkscreen, transparent: true, depthWrite: false, toneMapped: false,
    }));
    print.rotation.x = -Math.PI / 2; print.position.set(-7.5, .52, 8);
    add(top, 'substrate', print);
  }

  // Dashed lines are assembly guides, not package wires. They are excluded from
  // picking and bounds, and vanish completely at the assembled endpoint.
  const guideGeometry = new BufferGeometry();
  guideGeometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(36), 3));
  guideGeometry.setAttribute('lineDistance', new Float32BufferAttribute(new Float32Array(12), 1));
  const guides = new LineSegments(guideGeometry, new LineDashedMaterial({
    color: 0x86aaa3, transparent: true, opacity: .3, dashSize: .42, gapSize: .32, depthWrite: false,
  }));
  guides.name = 'Illustrative alignment guides';
  root.add(guides);
  const bounds = new Box3();
  const boundsByLayer = new Map();
  const labelAnchors = new Map([
    ['processor', [[processor, [-7.5, 1.16, 0]], [processor, [-7.5, .66, 0]], [processor, [-7.5, .91, 5.7]], [processor, [-7.5, .91, -5.7]]]],
    ['controller', [[controller, [10.3, 1.1, 0]], [controller, [10.3, .64, 0]], [controller, [10.3, .87, 4]], [controller, [10.3, .87, -4]]]],
    ['substrate', [[top, [20, .51, 8]], [top, [-18.2, .51, -8]], [bottom, [20, -.51, 8]], [bottom, [-18.2, -.51, -8]], [top, [22.75, .29, 0]]]],
    ['connections', [[attach, [-15.5, .66, 5.3]], [attach, [-15.5, .51, 5.3]], [attach, [6.7, .64, 3.6]], [attach, [6.7, .51, -3.6]]]],
    ['routing', [[upperRoutes, [-16.05, .071, 10.7]], [upperRoutes, [14.45, .071, -10.7]], [lowerRoutes, [-16.05, -.071, 10.7]], [lowerRoutes, [14.45, -.071, -10.7]]]],
    ['contacts', [[ballLayer, [-20.67, -1.13, 10.71]], [ballLayer, [20.67, -1.13, -10.71]], [ballLayer, [20.67, -.81, 11.03]], [ballLayer, [-20.67, -.81, -11.03]]]],
    ['passives', [[topPassives, [-19.6, .895, 10.4]], [topPassives, [19.6, .895, -10.4]], [bottomPassives, [-2.55, -.895, -1]], [bottomPassives, [2.55, -.895, 1]]]],
  ]);
  // Geometry and instance matrices never change while scrubbing. Cache local
  // layer bounds once, then translate only those boxes to update camera fitting.
  root.updateMatrixWorld(true);
  for (const [name, { group }] of layers) boundsByLayer.set(name, new Box3().setFromObject(group));

  function setExplosion(value) {
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new RangeError('Explosion must be between 0 and 1.');
    explosion = value;
    const amount = value * value * (3 - 2 * value);
    bounds.makeEmpty();
    for (const [name, { group, travel }] of layers) {
      group.position.y = travel * amount;
      bounds.union(boundsByLayer.get(name).clone().translate(scale.set(0, group.position.y, 0)));
    }
    const points = [];
    for (const x of [-21.8, 21.8]) for (const z of [-11.5, 11.5]) points.push(x, ballLayer.position.y - .8, z, x, top.position.y + .5, z);
    for (const x of [-7.5, 10.3]) points.push(x, top.position.y + .52, 0, x, processor.position.y + .66, 0);
    guideGeometry.attributes.position.array.set(points);
    guideGeometry.attributes.position.needsUpdate = true;
    guideGeometry.computeBoundingSphere();
    const distances = guideGeometry.attributes.lineDistance;
    for (let i = 0; i < 6; i++) {
      distances.array[i * 2] = 0;
      distances.array[i * 2 + 1] = Math.abs(points[i * 6 + 4] - points[i * 6 + 1]);
    }
    distances.needsUpdate = true;
    guides.visible = allPartsVisible && value > .001;
    guides.material.opacity = .3 * Math.min(1, value * 5);
    root.updateMatrixWorld(true);
  }
  setExplosion(0);

  return {
    root, parts, bounds, pickables, setExplosion,
    getBounds(ids = [...parts.keys()], target = new Box3()) {
      target.makeEmpty();
      for (const [name, { group, id }] of layers) {
        if (ids.includes(id)) target.union(boundsByLayer.get(name).clone().translate(new Vector3(0, group.position.y, 0)));
      }
      return target;
    },
    setVisibleParts(ids) {
      const shown = new Set(ids);
      if (!shown.size || [...shown].some(id => !parts.has(id))) throw new RangeError('Choose at least one known component.');
      for (const [id, group] of parts) group.visible = shown.has(id);
      allPartsVisible = shown.size === parts.size;
      guides.visible = allPartsVisible && explosion > .001;
    },
    labelEntries: () => [...labelAnchors].map(([id, anchors]) => ({ id,
      anchors: anchors.map(([parent, point]) => new Vector3(...point).applyMatrix4(parent.matrixWorld)),
    })),
    blockerBounds: () => solidMeshes.map(mesh => ({ id: mesh.userData.component, box: new Box3().setFromObject(mesh) })),
    get explosion() { return explosion; },
    // Read-only positions for diagnostics/tests. Callers cannot mutate groups.
    layerPositions: () => Object.fromEntries([...layers].map(([name, { group }]) => [name, group.position.y])),
    dispose() {
      const geometries = new Set(), materials = new Set(), textures = new Set();
      root.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
        if (object.isInstancedMesh) object.dispose();
      });
      for (const material of materials) {
        if (material.map) textures.add(material.map);
        material.dispose();
      }
      for (const texture of textures) texture.dispose();
      for (const geometry of geometries) geometry.dispose();
      root.clear();
    },
  };
}
