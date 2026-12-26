const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const source = readFileSync(join(__dirname, '../app.js'), 'utf8').replace('void initialize();', '');
const boot = readFileSync(join(__dirname, '../boot.js'), 'utf8');

function app() {
  const node = () => ({ style: {}, dataset: {} });
  const context = vm.createContext({ URL, document: { documentElement: node(), querySelector: node }, console: { warn() {} } });
  vm.runInContext(source, context);
  return code => vm.runInContext(code, context);
}

test('host:port addresses open and save as shortcuts, local servers over http', () => {
  const run = app();
  const cases = {
    'localhost:3000': 'http://localhost:3000/',
    'localhost:5173/admin': 'http://localhost:5173/admin',
    'app.localhost:8080': 'http://app.localhost:8080/',
    '127.0.0.1:8080': 'http://127.0.0.1:8080/',
    'example.com:8443/status': 'https://example.com:8443/status',
    'example.com': 'https://example.com/',
    'http://intranet:8080': 'http://intranet:8080/'
  };
  for (const [input, expected] of Object.entries(cases)) {
    assert.equal(run(`normalizeAddress(${JSON.stringify(input)})`), expected, input);
    assert.equal(run(`looksLikeAddress(${JSON.stringify(input)})`), true, input);
  }
});

test('addresses never become script, local-file or browser-internal links', () => {
  const run = app();
  for (const input of ['javascript:alert(1)', 'about:config', 'data:text/html,hi', 'file:///etc/passwd', 'mailto:me@example.com', '']) {
    assert.equal(run(`normalizeAddress(${JSON.stringify(input)})`), null, input);
  }
  for (const query of ['what is localhost', 'how to use example.com', 'hello world']) {
    assert.equal(run(`looksLikeAddress(${JSON.stringify(query)})`), false, query);
  }
});

test('the paint hint only applies plain tokens and color values before first paint', () => {
  const attributes = new Map(), properties = new Map();
  const meta = { setAttribute: (name, value) => attributes.set(`meta:${name}`, value) };
  const root = {
    setAttribute: (name, value) => attributes.set(name, value),
    style: { setProperty: (name, value) => properties.set(name, value), colorScheme: '' }
  };
  const hint = {
    attrs: { 'data-theme': 'sakura', 'data-layout': 'x" onclick="evil', onclick: 'evil()' },
    props: {
      '--accent': '#d5678b', '--shadow': '0 24px 70px rgba(0, 0, 0, .3)',
      '--bg': 'url(https://tracker.example/pixel)', '--text': 'var(--evil)', 'color': 'red'
    },
    scheme: 'light'
  };
  const context = vm.createContext({
    localStorage: { getItem: key => key === 'zenifiedPaint' ? JSON.stringify(hint) : null },
    document: { documentElement: root, querySelector: () => meta }
  });
  vm.runInContext(boot, context);
  assert.deepEqual([...attributes], [['data-theme', 'sakura'], ['meta:content', 'light']]);
  assert.deepEqual([...properties], [['--accent', '#d5678b'], ['--shadow', '0 24px 70px rgba(0, 0, 0, .3)']]);
  assert.equal(root.style.colorScheme, 'light');
});

test('default shortcuts use packaged icons and other icons stay on their HTTPS origin', () => {
  const run = app();
  assert.equal(run('DEFAULT_SHORTCUTS.every(s => shortcutFaviconUrl(s.url).startsWith("icons/"))'), true);
  assert.equal(run('shortcutFaviconUrl("https://example.org/news")'), 'https://example.org/favicon.ico');
  assert.equal(run('shortcutFaviconUrl("http://localhost:3000")'), null);
});
