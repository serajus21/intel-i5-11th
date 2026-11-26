import { Ray, Vector3 } from 'three';

const intersects = (a, b) => a.x < b.x + b.width + 5 && a.x + a.width + 5 > b.x
  && a.y < b.y + b.height + 5 && a.y + a.height + 5 > b.y;

// A small, deterministic screen-space layout. The selected label gets first
// choice; labels that cannot fit are omitted instead of covering each other.
export function layoutLabels(items, width, height) {
  const labelWidth = width < 500 ? 112 : 128, labelHeight = 27;
  const placed = [], reserved = [{ x: 0, y: height - 126, width: width < 500 ? 160 : 255, height: 126 }];
  for (const item of [...items].sort((a, b) => Number(b.selected) - Number(a.selected))) {
    let result = null;
    for (const anchor of item.anchors) {
      for (const [dx, dy] of [[15, -32], [-labelWidth - 15, -32], [15, 7], [-labelWidth - 15, 7], [-labelWidth / 2, -49], [-labelWidth / 2, 26]]) {
        const rect = { x: anchor.x + dx, y: anchor.y + dy, width: labelWidth, height: labelHeight };
        if (rect.x < 12 || rect.y < 54 || rect.x + labelWidth > width - 12 || rect.y + labelHeight > height - 36) continue;
        if ([...reserved, ...placed].some(other => intersects(rect, other))) continue;
        result = { ...rect, id: item.id, anchor, end: {
          x: Math.max(rect.x, Math.min(rect.x + labelWidth, anchor.x)),
          y: Math.max(rect.y, Math.min(rect.y + labelHeight, anchor.y)),
        } };
        break;
      }
      if (result) break;
    }
    if (result) placed.push(result);
  }
  return placed;
}

// Seven major solid surfaces provide conservative occlusion. We avoid tracing
// through hundreds of instanced contacts for every label on every camera frame.
export function projectLabelAnchors(entries, camera, blockers, visible, width, height, selected) {
  const ray = new Ray(), direction = new Vector3(), hit = new Vector3();
  return entries.filter(entry => visible(entry.id)).map(entry => {
    const anchors = [];
    for (const world of entry.anchors) {
      const projected = world.clone().project(camera);
      if (projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1) continue;
      direction.subVectors(world, camera.position);
      const distance = direction.length();
      ray.set(camera.position, direction.normalize());
      const occluded = blockers.some(blocker => (blocker.alwaysVisible || visible(blocker.id))
        && ray.intersectBox(blocker.box, hit) && hit.distanceTo(camera.position) < distance - .035);
      if (!occluded) anchors.push({ x: (projected.x + 1) * width / 2, y: (1 - projected.y) * height / 2 });
    }
    return { id: entry.id, selected: entry.id === selected, anchors };
  });
}
