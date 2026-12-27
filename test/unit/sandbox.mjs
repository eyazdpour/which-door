// Loads the game's own source files into a sandbox, so the engine can be tested without a browser.
// The page is one plain script, not modules: its top-level names are reached by evaluating an expression in the sandbox.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPacks, bundle } from '../../packs/check.mjs';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const node = () => ({ style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, addEventListener() {}, replaceChildren() {}, querySelector: () => null, querySelectorAll: () => [], children: [] });

/** Everything but the screens: content, engine, games and themes, in the order the build joins them. */
export const ENGINE = ['data.js', 'data2.js', 'guide.js', 'data3.js', 'core.js', 'cards.js', 'cards2.js', 'cards3.js', 'themes.js', 'phones.js'];

export function loadEngine(files = ENGINE, extra = '') {
  const store = new Map();
  const g = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, performance, URLSearchParams,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } },
    document: Object.assign(node(), { body: node(), documentElement: node(), getElementById: () => node(), createElement: () => node(), createTextNode: t => ({ nodeType: 3, textContent: String(t) }) }),
    requestAnimationFrame: f => setTimeout(f, 0), location: { protocol: 'file:', hostname: '', search: '', hash: '', origin: 'null' }
  };
  g.window = g;
  const ctx = vm.createContext(g);
  const code = 'const PACKS = ' + JSON.stringify(bundle(readPacks().packs)) + ';\n' + files.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n')
    + '\nfunction render() {}\nfunction decorate() {}\nfunction sparkle() {}\n' + extra;
  vm.runInContext(code, ctx, { filename: 'game.js' });
  /** Evaluate an expression inside the game, for example get('wallFor(30)') or get('DATA.tribes.length'). */
  const get = expr => vm.runInContext(expr, ctx);
  return { get, ctx };
}
/** Values made inside the sandbox belong to another realm; this brings plain data across for deepEqual. */
export const plain = v => JSON.parse(JSON.stringify(v));
