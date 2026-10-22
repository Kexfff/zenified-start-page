const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const source = readFileSync(join(__dirname, '../app.js'), 'utf8').replace('void initialize();', '');

// Any element: unknown methods are no-ops, so rendering code runs without a real DOM.
function fakeNode() {
  const properties = new Map();
  const target = {
    value: '', textContent: '', dataset: {}, hidden: false, inert: false, checked: false,
    style: {
      setProperty: (name, value) => properties.set(name, value),
      removeProperty: name => properties.delete(name),
      getPropertyValue: name => properties.get(name) || ''
    },
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    querySelectorAll: () => []
  };
  return new Proxy(target, {
    get: (object, key) => key in object || typeof key === 'symbol' ? object[key] : () => {},
    set: (object, key, value) => { object[key] = value; return true; }
  });
}

// One browser profile: shared extension storage that notifies every open tab of each write.
function profile() {
  const storage = new Map();
  const listeners = [];
  const local = {
    get: async key => ({ [key]: structuredClone(storage.get(key)) }),
    set: async values => {
      const changes = {};
      for (const [key, value] of Object.entries(values)) {
        changes[key] = { oldValue: storage.get(key), newValue: structuredClone(value) };
        storage.set(key, structuredClone(value));
      }
      queueMicrotask(() => listeners.forEach(listener => listener(structuredClone(changes), 'local')));
    },
    remove: async key => storage.delete(key)
  };
  const onChanged = { addListener: listener => listeners.push(listener) };
  return { storage, browser: { storage: { local, onChanged } } };
}

async function openTab(world) {
  const nodes = new Map();
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, fakeNode());
    return nodes.get(selector);
  };
  const context = vm.createContext({
    browser: world.browser,
    document: {
      documentElement: node('root'), body: fakeNode(), hidden: false,
      querySelector: node, querySelectorAll: () => [],
      createElement: fakeNode, createElementNS: fakeNode, createTextNode: text => text,
      addEventListener() {}
    },
    localStorage: { getItem: () => null, setItem() {} },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    matchMedia: () => ({ matches: true, addEventListener() {} }),
    URL, addEventListener() {}, console: { warn() {}, info() {} },
    setTimeout() {}, clearTimeout() {}, setInterval() {}, clearInterval() {},
    requestAnimationFrame() {}, queueMicrotask
  });
  vm.runInContext(source, context);
  const run = code => vm.runInContext(code, context);
  await run('loadState()');
  run('watchSavedState()');
  return { run, nodes };
}

const settle = () => new Promise(resolve => setImmediate(resolve));
const saved = world => world.storage.get('zenifiedState');

test('a stale tab saving one preference keeps edits made in another tab', async () => {
  const world = profile();
  const first = await openTab(world), second = await openTab(world);
  first.run('state.note = "Call Sam"; state.shortcuts.push({id:"docs", name:"Docs", url:"https://docs.example/"})');
  await first.run('saveState()');
  second.run('state.clockFormat = "12"');
  await second.run('saveState()');
  assert.equal(saved(world).note, 'Call Sam');
  assert.equal(saved(world).clockFormat, '12');
  assert.deepEqual(saved(world).shortcuts.map(shortcut => shortcut.name), ['GitHub', 'YouTube', 'Reddit', 'Gmail', 'Calendar', 'Docs']);
});

test('open tabs adopt changes from other tabs without losing their own unsaved edits', async () => {
  const world = profile();
  const first = await openTab(world), second = await openTab(world);
  second.run('state.colors = {primary:"#dd8800",secondary:"#0088dd",mode:"dark"}');
  first.run('state.note = "From the first tab"; state.layout = "dashboard"');
  await first.run('saveState()');
  await settle();
  assert.equal(second.run('state.note'), 'From the first tab');
  assert.equal(second.nodes.get('#quickNote').value, 'From the first tab');
  assert.equal(second.run('state.layout'), 'dashboard');
  assert.equal(second.run('state.colors.primary'), '#dd8800');
  await second.run('saveState()');
  assert.equal(saved(world).colors.primary, '#dd8800');
  assert.equal(saved(world).note, 'From the first tab');
});

test('a note still being typed is not replaced, and is saved as soon as the tab is hidden or closed', async () => {
  const world = profile();
  const first = await openTab(world), second = await openTab(world);
  second.run('notePending = true; elements.quickNote.value = "Half a thought"');
  first.run('state.clockFormat = "12"; state.note = "Older note"');
  await first.run('saveState()');
  await settle();
  assert.equal(second.nodes.get('#quickNote').value, 'Half a thought');
  second.run('flushNote()');
  // The write starts synchronously, before the closing tab gets a chance to stop it.
  assert.equal(saved(world).note, 'Half a thought');
  assert.equal(saved(world).clockFormat, '12');
});

test('damaged saved preferences are repaired instead of breaking the page', async () => {
  const world = profile();
  world.storage.set('zenifiedState', {
    theme: 'nope', clockFormat: 7, note: 42,
    shortcuts: [null, { id: 'a', name: '', url: 'https://a.example/' }, { id: 'b', name: 'B', url: 'not a url' },
      { id: 'c', name: 'Bad', url: 'javascript:alert(1)' }, { id: 'd', name: 'Dev', url: 'http://localhost:3000/' }],
    focus: { total: 0, remaining: 'soon', running: true, endAt: null }
  });
  const tab = await openTab(world);
  const state = JSON.parse(tab.run('JSON.stringify(state)'));
  assert.equal(state.theme, 'auto');
  assert.equal(state.clockFormat, '24');
  assert.equal(state.note, '');
  assert.deepEqual(state.shortcuts.map(shortcut => shortcut.id), ['d']);
  assert.deepEqual(state.focus, { total: 1500, remaining: 1500, running: false, endAt: null, completed: false });
});
