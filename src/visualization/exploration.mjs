import { Spherical, Vector3 } from 'three';

// Visibility preferences survive temporary isolation. At least one component
// stays visible, so recovery never depends on finding a vanished 3D object.
export function createExploration(ids) {
  const all = new Set(ids), hidden = new Set();
  let isolated = null;
  const visible = id => all.has(id) && (isolated ? id === isolated : !hidden.has(id));
  const visibleIds = () => [...all].filter(visible);
  function canToggle(id) { return all.has(id) && !isolated && (hidden.has(id) || visibleIds().length > 1); }
  return {
    visible, visibleIds, canToggle,
    toggle(id) {
      if (!canToggle(id)) return false;
      if (hidden.has(id)) hidden.delete(id); else hidden.add(id);
      return true;
    },
    isolate(id) {
      if (id !== null && !all.has(id)) return false;
      isolated = id; return true;
    },
    showAll() { isolated = null; hidden.clear(); },
    get isolated() { return isolated; },
    get hidden() { return [...hidden]; },
  };
}

// Bounded camera movement, driven by the existing render-on-demand scheduler.
// Pause discards the time gap while the page/unit/context is unavailable.
export function createFocusTransition(duration = 420) {
  let flight = null;
  function pose(amount) {
    if (amount === 0 || amount === 1) {
      const endpoint = amount === 0 ? flight.from : flight.to;
      return { position: endpoint.position.clone(), target: endpoint.target.clone() };
    }
    const eased = amount * amount * (3 - 2 * amount);
    const target = flight.from.target.clone().lerp(flight.to.target, eased);
    // Follow an orbit arc rather than a straight line through the package when
    // moving from a top view to underside contacts (including near the poles).
    const orbit = new Spherical(
      flight.a.radius + (flight.b.radius - flight.a.radius) * eased,
      flight.a.phi + (flight.b.phi - flight.a.phi) * eased,
      flight.a.theta + flight.angle * eased,
    );
    return {
      position: new Vector3().setFromSpherical(orbit).add(target), target,
    };
  }
  return {
    start(from, to) {
      const a = new Spherical().setFromVector3(from.position.clone().sub(from.target));
      const b = new Spherical().setFromVector3(to.position.clone().sub(to.target));
      const difference = b.theta - a.theta;
      flight = { from, to, a, b, angle: Math.atan2(Math.sin(difference), Math.cos(difference)), elapsed: 0, lastTime: null };
    },
    sample(time) {
      if (!flight) return null;
      if (flight.lastTime !== null) flight.elapsed += Math.max(0, Math.min(64, time - flight.lastTime));
      flight.lastTime = time;
      const amount = Math.min(1, flight.elapsed / duration), result = pose(amount);
      if (amount === 1) flight = null;
      return result;
    },
    finish() { if (!flight) return null; const result = pose(1); flight = null; return result; },
    pause() { if (flight) flight.lastTime = null; },
    cancel() { flight = null; },
    get active() { return flight !== null; },
  };
}
