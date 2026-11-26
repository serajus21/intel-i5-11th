import {
  Box3, BoxGeometry, BufferGeometry, Group, InstancedMesh, Line, LineBasicMaterial,
  Matrix4, Mesh, MeshStandardMaterial, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DIE_PARTS, coreGuide } from '../data/internals.mjs';

// Drawing units have NO physical scale. Block arrangement, lane/bank patterns
// and relationship paths are original teaching geometry, not a die photograph.
export const INTERNAL_LAYOUTS = Object.freeze({
  die: [
    ['core0', -11, -5.8, 8, 7.2, 1.25, 'logic'],
    ['core1', -1.5, -5.8, 8, 7.2, 1.25, 'logic'],
    ['core2', -11, 3, 8, 7.2, 1.25, 'logic'],
    ['core3', -1.5, 3, 8, 7.2, 1.25, 'logic'],
    ['l3', -6, 10, 19, 4, .85, 'banks'],
    ['graphics', 11.5, -3.3, 11, 13.4, 1, 'array'],
    ['memory-control', 11.5, 10, 11, 4, .9, 'banks'],
    ['fabric', 4.1, -1.5, 1.1, 18, .55, 'lanes'],
  ],
  core: [
    ['front-end', -13, -6, 10, 10, 1.1, 'logic'],
    ['schedule', -1, -8, 10, 6, .95, 'array'],
    ['registers', -1, .5, 10, 7, 1, 'banks'],
    ['integer', 12, -9, 11, 5, 1.4, 'lanes'],
    ['vector', 12, -2, 11, 5, 1.4, 'lanes'],
    ['load-store', 12, 5, 11, 5, 1.1, 'logic'],
    ['l1-data', 12, 11, 11, 3.3, .75, 'banks'],
    ['l2', -5.5, 11, 20, 3.3, .75, 'banks'],
    ['retire', -13, 5, 10, 6, .9, 'array'],
  ],
});

export const INTERNAL_RELATIONS = Object.freeze({
  die: [
    ['core0', 'fabric'], ['core1', 'fabric'], ['core2', 'fabric'], ['core3', 'fabric'],
    ['l3', 'fabric'], ['graphics', 'fabric'], ['memory-control', 'fabric'],
  ],
  core: [
    ['front-end', 'schedule'], ['schedule', 'registers'], ['schedule', 'integer'],
    ['schedule', 'vector'], ['schedule', 'load-store'], ['registers', 'integer'],
    ['registers', 'vector'], ['registers', 'load-store'], ['load-store', 'l1-data'],
    ['l1-data', 'l2'], ['front-end', 'l2'], ['schedule', 'retire'],
  ],
});

export function createInternalModel(kind) {
  if (!INTERNAL_LAYOUTS[kind]) throw new RangeError('Choose a die or core model.');
  const definitions = INTERNAL_LAYOUTS[kind];
  const descriptions = kind === 'die' ? DIE_PARTS : coreGuide(0);
  const root = new Group(), backdrop = new Group();
  root.name = 'Functional ' + kind + ' architecture'; backdrop.name = 'Illustrative layout surface'; root.add(backdrop);
  const parts = new Map(), pickables = [], solids = [], labelPoints = new Map(), cachedBounds = new Map(), relations = [];
  const tileShape = new RoundedBoxGeometry(1, 1, 1, 2, .07), cellShape = new BoxGeometry(1, 1, 1);
  const plate = new Mesh(new RoundedBoxGeometry(42, .55, 29, 2, .15), new MeshStandardMaterial({ color: '#172e3d', roughness: .48, metalness: .48 }));
  plate.position.y = -.4; backdrop.add(plate);
  plate.userData.component = kind === 'die' ? 'die-overview' : 'core-overview';
  plate.userData.backdrop = true; pickables.push(plate);
  // A restrained frame keeps the model legible from oblique angles.
  const rim = new Line(new BufferGeometry().setFromPoints([
    [-20.4, -.105, -13.9], [20.4, -.105, -13.9], [20.4, -.105, 13.9], [-20.4, -.105, 13.9], [-20.4, -.105, -13.9],
  ].map(point => new Vector3(...point))), new LineBasicMaterial({ color: '#779b9a', transparent: true, opacity: .5 }));
  backdrop.add(rim);

  for (const [id, x, z, width, depth, height, pattern] of definitions) {
    const part = descriptions.find(item => item.id === id), group = new Group();
    group.name = id; parts.set(id, group); root.add(group);
    const bodyMaterial = new MeshStandardMaterial({ color: part.color, roughness: .4, metalness: .35 });
    const body = new Mesh(tileShape, bodyMaterial);
    body.position.set(x, height / 2, z); body.scale.set(width, height, depth);
    body.userData.component = id; group.add(body); pickables.push(body); solids.push(body);
    const bankMaterial = bodyMaterial.clone(); bankMaterial.color.multiplyScalar(.52); bankMaterial.roughness = .55;
    const columns = pattern === 'lanes' ? Math.max(1, Math.floor(width / 2.5)) : pattern === 'array' ? 5 : 4;
    const rows = pattern === 'lanes' ? 1 : pattern === 'banks' ? 2 : 4;
    const cellWidth = (width - .6) / columns, cellDepth = (depth - .6) / rows;
    const banks = new InstancedMesh(cellShape, bankMaterial, columns * rows);
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      const px = x + (column - (columns - 1) / 2) * cellWidth;
      const pz = z + (row - (rows - 1) / 2) * cellDepth;
      const matrix = new Matrix4().makeScale(cellWidth * .76, .11, cellDepth * (pattern === 'logic' && column % 2 ? .52 : .76)).setPosition(px, height + .055, pz);
      banks.setMatrixAt(row * columns + column, matrix);
    }
    banks.userData.component = id; group.add(banks); pickables.push(banks);
    const accentMaterial = new MeshStandardMaterial({ color: part.color, metalness: .6, roughness: .27, emissive: part.color, emissiveIntensity: .12 });
    const accents = new InstancedMesh(cellShape, accentMaterial, columns);
    for (let column = 0; column < columns; column++) {
      accents.setMatrixAt(column, new Matrix4().makeScale(cellWidth * .65, .035, .07)
        .setPosition(x + (column - (columns - 1) / 2) * cellWidth, height + .13, z + depth / 2 - .35));
    }
    accents.userData.component = id; group.add(accents); pickables.push(accents);
    labelPoints.set(id, [
      [x, height + .14, z], [x - width * .28, height + .14, z - depth * .25],
      [x + width * .28, height + .14, z + depth * .25], [x, 0, z],
    ].map(point => new Vector3(...point)));
  }

  for (const [a, b] of INTERNAL_RELATIONS[kind]) {
    const source = definitions.find(item => item[0] === a), target = definitions.find(item => item[0] === b);
    const path = [[source[1], .035, source[2]], [(source[1] + target[1]) / 2, .035, source[2]],
      [(source[1] + target[1]) / 2, .035, target[2]], [target[1], .035, target[2]]];
    const line = new Line(new BufferGeometry().setFromPoints(path.map(point => new Vector3(...point))),
      new LineBasicMaterial({ color: '#4c7e81', transparent: true, opacity: .4 }));
    line.name = a + ' ↔ ' + b; root.add(line); relations.push({ a, b, line });
  }
  root.updateMatrixWorld(true);
  for (const [id, group] of parts) cachedBounds.set(id, new Box3().setFromObject(group));
  const plateBounds = new Box3().setFromObject(plate), bounds = new Box3().setFromObject(root);
  let shown = new Set(parts.keys()), selected = null;
  function updateRelationships() {
    for (const { a, b, line } of relations) {
      line.visible = shown.has(a) && shown.has(b);
      const highlighted = selected === a || selected === b;
      line.material.color.set(highlighted ? '#a3f3da' : '#4c7e81');
      line.material.opacity = highlighted ? .95 : .4;
    }
  }
  return {
    root, parts, bounds, pickables,
    getBounds(ids = [...parts.keys()], target = new Box3()) {
      target.makeEmpty(); ids.forEach(id => { if (cachedBounds.has(id)) target.union(cachedBounds.get(id)); });
      if (ids.length === parts.size) target.union(plateBounds);
      return target;
    },
    setVisibleParts(ids) {
      if (!ids.length || ids.some(id => !parts.has(id))) throw new RangeError('Choose at least one known component.');
      shown = new Set(ids); parts.forEach((group, id) => { group.visible = shown.has(id); });
      backdrop.visible = shown.size > 1; updateRelationships();
    },
    setSelection(id) { selected = id; updateRelationships(); },
    labelEntries: () => [...labelPoints].map(([id, anchors]) => ({ id, anchors })),
    blockerBounds: () => [
      ...solids.map(mesh => ({ id: mesh.userData.component, box: new Box3().setFromObject(mesh) })),
      ...(backdrop.visible ? [{ id: '__layout__', alwaysVisible: true, box: plateBounds }] : []),
    ],
    dispose() {
      const geometries = new Set(), materials = new Set();
      root.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
        if (object.isInstancedMesh) object.dispose();
      });
      geometries.forEach(geometry => geometry.dispose()); materials.forEach(material => material.dispose()); root.clear();
    },
  };
}
