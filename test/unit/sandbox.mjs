// Loads the game's own source files into a sandbox, so the engine can be tested without a browser.
// The page is one plain script, not modules: its top-level names are reached by evaluating an expression in the sandbox.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPacks, bundle } from '../../packs/check.mjs';
import { compile, readLangs } from '../../lang/strings.mjs';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const node = () => ({ style: { setProperty() {} }, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, addEventListener() {}, replaceChildren() {}, querySelector: () => null, querySelectorAll: () => [], children: [] });

/** Everything but the screens: content, engine, games and themes, in the order the build joins them. */
export const ENGINE = ['data.js', 'data2.js', 'guide.js', 'data3.js', 'core.js', 'cards.js', 'cards2.js', 'cards3.js', 'themes.js', 'phones.js'];

/** The engine in a sandbox, in the language asked for (Persian unless told otherwise), compiled the way the build compiles it.
    With lang null the page chooses its own language, from what `env` says the device has: { search, hash, stored, language }. */
export function loadEngine(files = ENGINE, extra = '', lang = 'fa', env = {}) {
  const store = new Map(Object.entries(env.stored || {}));
  const g = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, performance, URLSearchParams,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } },
    document: Object.assign(node(), { body: node(), documentElement: node(), getElementById: () => node(), createElement: () => node(), createTextNode: t => ({ nodeType: 3, textContent: String(t) }) }),
    requestAnimationFrame: f => setTimeout(f, 0), location: { protocol: 'file:', hostname: '', search: env.search || '', hash: env.hash || '', origin: 'null', reload() { g.reloaded = (g.reloaded || 0) + 1; } },
    navigator: { language: env.language || 'en-US' }
  };
  g.window = g;
  const ctx = vm.createContext(g);
  const L = compile(files.map(f => ({ name: f, text: fs.readFileSync(path.join(SRC, f), 'utf8') })), readLangs());
  if (lang != null && !L.strings[lang]) throw new Error('language ' + lang + ' is not complete: node lang/strings.mjs');
  const code = 'const PACKS = ' + JSON.stringify(bundle(readPacks().packs)) + ';\nconst STRINGS = ' + JSON.stringify(L.strings) + ';\nconst LANGS = ' + JSON.stringify(L.meta) + ';\n' + (lang == null ? '' : 'const FORCE_LANG = ' + JSON.stringify(lang) + ';') + '\n' + fs.readFileSync(path.join(SRC, 'lang.js'), 'utf8') + '\n' + L.code
    + '\nfunction render() {}\nfunction decorate() {}\nfunction sparkle() {}\n' + extra;
  vm.runInContext(code, ctx, { filename: 'game.js' });
  /** Evaluate an expression inside the game, for example get('wallFor(30)') or get('DATA.tribes.length'). */
  const get = expr => vm.runInContext(expr, ctx);
  return { get, ctx };
}
/** Values made inside the sandbox belong to another realm; this brings plain data across for deepEqual. */
export const plain = v => JSON.parse(JSON.stringify(v));
