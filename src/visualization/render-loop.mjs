// One requested frame at a time. OrbitControls.update() returns whether its
// damping changed the view; once settled, there is no recurring frame callback.
export function createRenderLoop({ active, update, render, fail, raf, cancel }) {
  let pending = null, running = false, dirty = false, disposed = false;
  function invalidate() {
    dirty = true;
    if (!disposed && !running && pending === null && active()) pending = raf(tick);
  }
  function tick(time) {
    pending = null;
    if (disposed || !active()) return;
    running = true;
    dirty = false;
    let changed = false;
    try {
      changed = update(time);
      render();
    } catch (error) {
      running = false;
      fail(error);
      return;
    }
    running = false;
    if (changed || dirty) invalidate();
  }
  function suspend() {
    if (pending !== null) cancel(pending);
    pending = null;
  }
  return {
    invalidate, suspend,
    dispose() { disposed = true; suspend(); },
    get pending() { return pending !== null; },
  };
}
