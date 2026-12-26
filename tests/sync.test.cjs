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
    value: '', textContent: '', children: [], dataset: {}, hidden: false, inert: false, checked: false,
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

test('Astra is the fresh default and legacy layouts and themes survive upgrades', async () => {
  const tab = await openTab(profile());
  assert.equal(tab.run('state.layout'), 'astra');
  assert.equal(tab.run('normalizeState({theme:"sakura"}).layout'), 'centered');
  assert.equal(tab.run('normalizeState({layout:"panorama", theme:"ember"}).layout'), 'panorama');
  assert.equal(tab.run('normalizeState({layout:"astra", theme:"ember"}).layout'), 'astra');
  tab.run('state.theme = "dawn"');
  await tab.run('saveState()');
  await tab.run('loadState()');
  assert.equal(tab.run('state.layout'), 'astra');
});

test('scenes and task edits sync across tabs without replacing the saved photo', async () => {
  const world = profile();
  const first = await openTab(world), second = await openTab(world);
  const picture = 'data:image/jpeg;base64,dGVzdA==';
  world.storage.set('zenifiedBackground', picture);
  await second.run('loadBackground()');
  first.run('state.scene = "dunes"; state.shootingStars = false; state.tasks = [{ id:"1", text:"Explore", done:false }]');
  await first.run('saveState()');
  await settle();
  assert.equal(second.nodes.get('root').dataset.scene, 'dunes');
  assert.equal(second.nodes.get('#customBackground').hidden, true);
  assert.equal(second.nodes.get('#starlight').hidden, true);
  assert.equal(second.run('state.tasks[0].text'), 'Explore');
  second.run('state.tasks[0].done = true; state.scene = "photo"; applyBackground()');
  assert.equal(second.nodes.get('#customBackground').hidden, false);
  await second.run('saveState()');
  await settle();
  assert.equal(first.run('state.tasks[0].done'), true);
  assert.equal(world.storage.get('zenifiedBackground'), picture);
  assert.equal(JSON.stringify(saved(world)).includes('data:image'), false);
});

test('task and scene validation rejects malformed entries and bounds list size', async () => {
  const tab = await openTab(profile());
  const tasks = tab.run(`normalizeTasks([null, {}, {id:"x", text:"  "}, {id:"a", text:"  One  ", done:"false"},
    {id:"a", text:"duplicate"}, {id:"b", text:"x".repeat(200), done:true}])`);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].text, 'One');
  assert.equal(tasks[0].done, false);
  assert.equal(tasks[1].text.length, 120);
  assert.equal(tab.run('normalizeTasks(Array.from({length:80}, (_,i) => ({id:String(i),text:"Read"}))).length'), 50);
  for (const scene of ['__proto__', 'https://example.com/image.jpg', null, ['dunes']]) {
    assert.equal(tab.run(`normalizeState({scene:${JSON.stringify(scene)}}).scene`), 'photo');
  }
  tab.run('applyBackground()');
  assert.equal(tab.nodes.get('root').dataset.scene, 'orbit');
});

test('a running countdown respects pauses in another tab after the clock ticks', async () => {
  const world = profile();
  const first = await openTab(world), second = await openTab(world);
  await first.run('toggleFocus()');
  await settle();
  second.run('state.focus.remaining -= 5');
  await first.run('toggleFocus()');
  await settle();
  assert.equal(second.run('state.focus.running'), false);
  assert.equal(second.nodes.get('#focusLabel').textContent, 'Focus');
  await second.run('state.focus.total = 900; resetFocus()');
  assert.equal(saved(world).focus.remaining, 900);
});

test('two tabs can use different workspaces and keep their own notes and plans', async () => {
  const world = profile();
  const work = await openTab(world), study = await openTab(world);
  work.run('activeSpace = "work"; desk().note = "Work note"');
  await work.run('saveState()');
  await settle();
  study.run('activeSpace = "study"; desk().tasks.push({id:"a", text:"Review", day:"2026-03-08", done:false})');
  await study.run('saveState()');
  await settle();
  assert.equal(work.run('desk().note'), 'Work note');
  assert.equal(work.run('desk().tasks.length'), 0);
  assert.equal(study.run('desk().note'), '');
  assert.equal(work.run('desk("study").tasks[0].day'), '2026-03-08');
  const reopened = await openTab(world);
  assert.equal(reopened.run('desk("work").note'), 'Work note');
  assert.equal(reopened.run('desk("study").tasks[0].text'), 'Review');
});

test('removing a workspace in another tab returns its open view to Home', async () => {
  const world = profile();
  const first = await openTab(world), second = await openTab(world);
  first.run('state.note = "Home note"; activeSpace = "work"; desk().note = "Work note"');
  await first.run('saveState()');
  await settle();
  second.run('state.spaces = state.spaces.filter(s => s.id !== "work")');
  await second.run('saveState()');
  await settle();
  assert.equal(first.run('activeSpace'), 'home');
  assert.equal(first.nodes.get('#quickNote').value, 'Home note');
});

test('saved collections exclude internal, private and credential-bearing pages', async () => {
  const tab = await openTab(profile());
  const stacks = tab.run(`normalizeStacks([{name:"Docs", tabs:[
    {url:"https://example.org", title:"Welcome"}, {url:"http://localhost:3000"},
    {url:"https://private.example", incognito:true}, {url:"about:preferences"},
    {url:"https://name:password@example.org"}, {url:"file:///etc/hosts"},
    {url:"javascript:alert(1)"}, null
  ]}, {name:"Empty",tabs:[]}])`);
  assert.equal(stacks.length, 1);
  assert.deepEqual(Array.from(stacks[0].tabs, t => t.url), ['https://example.org/', 'http://localhost:3000/']);
  assert.equal(stacks[0].tabs[1].title, 'localhost');
});

test('only a completed timer enters history, once per end time', async () => {
  const tab = await openTab(profile());
  tab.run('state.focusTask = {id:"1",space:"work",text:"Sketch"}');
  await tab.run('toggleFocus()');
  await tab.run('toggleFocus()');
  assert.equal(tab.run('state.sessions.length'), 0);
  tab.run('state.focus.running=true; state.focus.endAt=Date.now()-1; const ended = clone(state.focus); updateFocusUI(); recordSession(ended)');
  await settle();
  assert.equal(tab.run('state.sessions.length'), 1);
  assert.equal(tab.run('state.sessions[0].task'), 'Sketch');
  assert.equal(tab.run('state.sessions[0].minutes'), 25);
  await tab.run('loadState()');
  assert.equal(tab.run('state.sessions.length'), 1);
  await tab.run('resetFocus()');
  assert.equal(tab.run('state.focusTask'), null);
});

test('workspace migration bounds stored content and accepts an empty widget selection', async () => {
  const tab = await openTab(profile());
  const restored = tab.run(`normalizeState({
    spaces:[null,{id:"home",name:"Duplicate"},{id:"custom",name:"Design",scene:"bad"},
      {id:"custom",name:"Duplicate"}],widgets:["session","session","bogus","planner"],
    sessions:[null,{minutes:-1}, {minutes:25,end:42}],focusTask: {}
  })`);
  assert.equal(restored.spaces.length, 1);
  assert.equal(restored.spaces[0].scene, 'orbit');
  assert.deepEqual(Array.from(restored.widgets), ['session', 'planner']);
  assert.equal(restored.sessions.length, 1);
  assert.equal(restored.focusTask, null);
  assert.equal(tab.run('normalizeState({widgets:[]}).widgets.length'), 0);
});
