import { Matrix4, Ray, Vector3 } from 'three';

export const VIEWS = Object.freeze({
  perspective: [30, 45, 51],
  top: [0, 1, .0002],
  underside: [0, -1, .0002],
});

// Fit all eight box corners, including their camera-space depth. Fitting only
// the width fails on narrow viewports and after rotations of a shallow package.
export function fitDistance(bounds, target, direction, fov, aspect, padding = 1.23) {
  const rotation = new Matrix4().lookAt(direction, new Vector3(), new Vector3(0, 1, 0));
  const right = new Vector3().setFromMatrixColumn(rotation, 0);
  const up = new Vector3().setFromMatrixColumn(rotation, 1);
  const forward = new Vector3().copy(direction).normalize();
  const tanVertical = Math.tan(fov * Math.PI / 360);
  const tanHorizontal = tanVertical * Math.max(aspect, .01);
  let distance = 0;
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const point = new Vector3(x, y, z).sub(target);
        distance = Math.max(distance, point.dot(forward) + padding * Math.max(
          Math.abs(point.dot(right)) / tanHorizontal, Math.abs(point.dot(up)) / tanVertical,
        ));
      }
    }
  }
  return distance;
}

// The entire package lies inside this sphere. Keep the camera outside it even
// when the target is panned: zooming cannot cross the silicon or the substrate.
export function safeDistance(target, direction, center, radius) {
  const offset = new Vector3().subVectors(target, center);
  const along = offset.dot(direction);
  const discriminant = along * along + radius * radius - offset.lengthSq();
  return discriminant >= 0 ? Math.max(.1, -along + Math.sqrt(discriminant)) : .1;
}

// Close component views may enter the package's broad enclosing sphere. Keep
// the camera outside the actual opaque slabs/dies instead of blocking close-up
// navigation with the dimensions of the entire processor package.
export function clearSolidObstacles(position, target, boxes) {
  const direction = position.clone().sub(target).normalize();
  if (!direction.lengthSq()) direction.set(0, 0, 1);
  const ray = new Ray(), hit = new Vector3();
  let changed = false;
  for (let pass = 0; pass < 3; pass++) {
    let collided = false;
    for (const box of boxes) {
      if (!box.containsPoint(position)) continue;
      ray.set(position, direction);
      if (ray.intersectBox(box, hit)) {
        position.copy(hit).addScaledVector(direction, .025);
        collided = changed = true;
      }
    }
    if (!collided) break;
  }
  return changed;
}
