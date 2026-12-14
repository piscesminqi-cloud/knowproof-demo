// Exercise the actual scripts and delegated actions without a browser dependency.
// Geometry, native focus, inert and CSS are checked separately in a browser.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createApp(map = new Map()) {
  const listeners = Object.create(null);
  const register = (type, fn) => (listeners[type] ||= []).push(fn);
  const dispatch = (type, event = {}) => {
    for (const fn of listeners[type] || []) fn({ target: {}, preventDefault() {}, ...event });
  };
  const app = { querySelectorAll: () => [], querySelector: () => null };
  const document = {
    getElementById: id => id === 'app' ? app : null, addEventListener: register,
    querySelector: () => null, querySelectorAll: () => [], hidden: false,
    body: { classList: { toggle() {}, add() {}, remove() {} } }
  };
  const ctx = vm.createContext({
    document, scrollTo() {}, scrollY: 0, addEventListener: register, setTimeout() {}, clearTimeout() {},
    requestAnimationFrame(fn) { fn(); }, localStorage: {
      getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k)
    }
  });
  ctx.window = ctx;
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  for (const [, file] of read('index.html').matchAll(/<script src="([^"]+)"/g))
    vm.runInContext(read(file), ctx, { filename: file });
  const click = (act, props = {}) => {
    const el = { dataset: { act, ...props } };
    dispatch('click', { target: { closest: () => el } });
  };
  return { A: ctx.A, app, ctx, map, listeners, dispatch, click };
}
module.exports = { createApp };
