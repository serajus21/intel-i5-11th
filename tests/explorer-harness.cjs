// Shared mock DOM/renderer; actual Three.js geometry and controls remain real.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

class Element {
  constructor(tag = 'div') {
    this.tagName = tag; this.children = []; this.attrs = {}; this.dataset = {};
    this.style = { setProperty(key, value) { this[key] = value; } }; this.handlers = new Map(); this.hidden = false;
    this.rect = { width: 900, height: 550, left: 0, top: 0 };
  }
  addEventListener(type, fn) { if (!this.handlers.has(type)) this.handlers.set(type, new Set()); this.handlers.get(type).add(fn); }
  removeEventListener(type, fn) { this.handlers.get(type)?.delete(fn); }
  emit(type, properties = {}, bubble = true) {
    const event = { type, preventDefault() {}, stopPropagation() {}, ...properties };
    for (const fn of [...this.handlers.get(type) ?? []]) fn(event);
    if (bubble && this.ownerDocument && this !== this.ownerDocument) this.ownerDocument.emit(type, event, false);
  }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(key, value) { this.attrs[key] = value; }
  querySelectorAll(tag) { return this.children.flatMap(child => [...(child.tagName === tag ? [child] : []), ...child.querySelectorAll(tag)]); }
  getBoundingClientRect() { return this.rect; }
  get clientWidth() { return this.rect.width; }
  get clientHeight() { return this.rect.height; }
  closest() { return this.panel; }
  getContext() { return null; }
  setPointerCapture() {}
  releasePointerCapture() {}
  focus() { if (this.ownerDocument) this.ownerDocument.activeElement = this; }
}

function harness({ hidden = false, fail = false } = {}) {
  const nodes = new Map(), doc = new Element('document'), win = new Element('window');
  const panel = new Element('section'); panel.hidden = hidden;
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const match of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"/g)) {
    const node = new Element(match[1]); node.ownerDocument = doc; node.panel = panel;
    nodes.set('#' + match[2], node);
  }
  doc.querySelector = selector => { assert.ok(nodes.has(selector), 'Real markup must contain ' + selector); return nodes.get(selector); };
  doc.createElement = tag => { const node = new Element(tag); node.ownerDocument = doc; return node; };
  doc.createElementNS = (_, tag) => doc.createElement(tag);
  const motion = new Element(); motion.matches = false;
  const queue = new Map(); let next = 0, time = 0, environments = 0, initialized = 0;
  win.requestAnimationFrame = callback => { queue.set(++next, callback); return next; };
  win.cancelAnimationFrame = id => queue.delete(id);
  win.devicePixelRatio = 3;
  win.queueMicrotask = callback => callback();
  win.matchMedia = () => motion;
  win.ResizeObserver = class { observe() {} disconnect() {} };
  const renderer = {
    info: { render: { calls: 0, triangles: 0 } },
    resizeCalls: 0,
    setClearColor() {}, setPixelRatio() {}, setSize() {},
    setDrawingBufferSize(width, height, ratio) { this.resizeCalls++; this.buffer = { width, height, ratio }; },
    render(scene, camera) { this.scene = scene; this.camera = camera; scene.updateMatrixWorld(); camera.updateMatrixWorld(); },
    dispose() { this.disposed = true; },
  };
  return {
    doc, win, panel, motion, renderer, nodes, queue, html,
    createRenderer() { initialized++; if (fail) throw Error('WebGL unavailable'); return renderer; },
    createEnvironment() { environments++; return { texture: null, dispose() {} }; },
    get initialized() { return initialized; }, get environments() { return environments; },
    frame(elapsed = 16) { time += elapsed; const work = [...queue.values()]; queue.clear(); work.forEach(callback => callback(time)); },
    flush(limit = 200) {
      let count = 0;
      while (queue.size && count++ < limit) {
        this.frame();
      }
      assert.equal(queue.size, 0, 'Rendering must stop after damping settles');
      return count;
    },
    click(id) { nodes.get('#' + id).emit('click'); },
    select(id) { nodes.get('#components').querySelectorAll('button').find(button => button.dataset.id === id).emit('click'); },
    eye(id) { return nodes.get('#components').querySelectorAll('button').find(button => button.dataset.visibilityId === id); },
    key(key, extras = {}) { nodes.get('#scene').emit('keydown', { key, ...extras }); },
  };
}

module.exports = { harness };
