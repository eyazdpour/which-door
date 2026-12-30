// Language tooling. Persian is the language the code is written in. This file finds every piece of text in the source,
// turns each sentence into a numbered template (a concatenation such as  name + ' دو ستاره گرفت.'  becomes "{0} دو ستاره گرفت."),
// and rewrites the code to ask for that template in the language of the night:  _t(12, name).
// Another language is then one file, lang/<code>.json, that gives its own wording for each template.
//   node lang/strings.mjs              lists what each language file is missing or no longer needs
//   node lang/strings.mjs --tidy en    rewrites lang/en.json in the game's own order: unused entries go, missing ones are added empty
//   node lang/strings.mjs --tidy xx    the same for a language that has no file yet: it is created, with every sentence waiting
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FA = /[\u0600-\u06FF]/;
/* A Persian sentence may end in a note, 'برگرد⟦undo⟧': the same words used for two different things. Persian never shows the note;
   another language sees it in its file and can give each use its own wording. */
export const NOTE = /⟦[^⟦⟧]+⟧$/;
const KEYWORDS_BEFORE_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);
const PUNCT = ['>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>'];

/* Split JavaScript into tokens: enough of the language to find strings, brackets and the operators between them. */
export function lex(src) {
  const out = [];
  let i = 0, prev = null;
  const push = (t, s, e) => { const k = { t, v: src.slice(s, e), s, e }; out.push(k); if (t !== 'ws' && t !== 'com') prev = k; };
  const template = from => {            // returns the index after the closing backtick
    let j = from + 1;
    while (j < src.length) {
      const c = src[j];
      if (c === '\\') { j += 2; continue; }
      if (c === '`') return j + 1;
      if (c === '$' && src[j + 1] === '{') {
        let depth = 1; j += 2;
        while (j < src.length && depth) {
          const d = src[j];
          if (d === '`') { j = template(j); continue; }
          if (d === '\'' || d === '"') { const q = d; j++; while (j < src.length && src[j] !== q) j += src[j] === '\\' ? 2 : 1; j++; continue; }
          if (d === '{') depth++; else if (d === '}') depth--;
          j++;
        }
        continue;
      }
      j++;
    }
    throw new Error('template literal does not end');
  };
  while (i < src.length) {
    const c = src[i], s = i;
    if (/\s/.test(c)) { while (i < src.length && /\s/.test(src[i])) i++; push('ws', s, i); continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; push('com', s, i); continue; }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; push('com', s, i); continue; }
    if (c === '\'' || c === '"') { i++; while (src[i] !== c) { if (src[i] === '\\') i++; i++; if (i > src.length) throw new Error('string does not end at ' + s); } i++; push('str', s, i); continue; }
    if (c === '`') { i = template(i); push('tpl', s, i); continue; }
    if (c === '/') {
      const reOk = !prev || (prev.t === 'p' && ![')', ']'].includes(prev.v)) || (prev.t === 'id' && KEYWORDS_BEFORE_REGEX.has(prev.v));
      if (reOk) {
        i++; let cls = false;
        while (i < src.length && (cls || src[i] !== '/')) { if (src[i] === '\\') i++; else if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; else if (src[i] === '\n') throw new Error('regular expression does not end at ' + s); i++; }
        i++; while (/[a-z]/i.test(src[i] || '')) i++;
        push('re', s, i); continue;
      }
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) { while (/[0-9a-fA-FxXoObBeE._n]/.test(src[i] || '')) { if (/[eE]/.test(src[i]) && /[+-]/.test(src[i + 1] || '') && !/^0[xX]/.test(src.slice(s, i))) i++; i++; } push('num', s, i); continue; }
    if (/[A-Za-z_$\u00a0-\uffff]/.test(c)) { while (/[A-Za-z0-9_$\u00a0-\uffff]/.test(src[i] || '')) i++; push('id', s, i); continue; }
    const p = PUNCT.find(x => src.startsWith(x, i));
    i += p ? p.length : 1; push('p', s, i);
  }
  return out;
}
const WORD_OPS = new Set(['typeof', 'void', 'delete', 'await', 'new', 'in', 'instanceof', 'yield', 'throw']);
const esc = s => s.replace(/[{}]/g, m => m + m);
const valueOf = lit => Function('"use strict"; return ' + lit)();

/* Find every sentence in one source file. Returns the pieces needed to rewrite it, and what could only be taken as fragments. */
export function analyse(src, file = '') {
  const toks = lex(src), sig = toks.filter(k => k.t !== 'ws' && k.t !== 'com');
  const pair = new Map(), stack = [];
  sig.forEach((k, i) => {
    if (k.t !== 'p') return;
    if ('([{'.includes(k.v) && k.v.length === 1) stack.push(i);
    else if (')]}'.includes(k.v) && k.v.length === 1) { const o = stack.pop(); pair.set(o, i); pair.set(i, o); }
  });
  const is = (i, ...v) => i >= 0 && i < sig.length && sig[i].t === 'p' && v.includes(sig[i].v);
  const atom = i => i >= 0 && i < sig.length && (['num', 'str', 'tpl'].includes(sig[i].t) || (sig[i].t === 'id' && !WORD_OPS.has(sig[i].v)));
  // the first token of the operand that ends at r (member and call chains, products), or -1 when unsure
  function left(r) {
    let j = r;
    for (;;) {
      if (is(j, ')', ']')) {
        j = pair.get(j);
        if (j == null) return -1;
        if (atom(j - 1) && sig[j - 1].t !== 'num' || is(j - 1, ')', ']')) { j--; continue; }
      } else if (atom(j)) {
        if (is(j - 1, '.', '?.')) { j -= 2; continue; }
      } else return -1;
      if (is(j - 1, '*', '/', '%')) { j -= 2; continue; }
      return j;
    }
  }
  // the last token of the operand that starts at l, or -1 when unsure
  function right(l) {
    let j = l;
    if (is(j, '(', '[')) j = pair.get(j); else if (!atom(j)) return -1;
    if (j == null) return -1;
    for (;;) {
      if (is(j + 1, '.', '?.') && atom(j + 2)) { j += 2; continue; }
      if (is(j + 1, '(', '[')) { j = pair.get(j + 1); if (j == null) return -1; continue; }
      break;
    }
    if (is(j + 1, '*', '/', '%')) return right(j + 2);
    return j;
  }
  const taken = new Set(), chains = [], loose = [];
  sig.forEach((k, i) => {
    if (k.t === 'tpl' && FA.test(k.v)) { loose.push({ file, line: src.slice(0, k.s).split('\n').length, why: 'a template literal with Persian text: write it as a plain concatenation', text: k.v.slice(0, 60) }); return; }
    if (k.t !== 'str' || !FA.test(k.v) || taken.has(i)) return;
    let ops = [{ a: i, b: i }], L = i, R = i, safe = true;
    while (is(L - 1, '+') && L - 2 >= 0) { const l = left(L - 2); if (l < 0) { safe = false; break; } ops.unshift({ a: l, b: L - 2 }); L = l; }
    while (safe && is(R + 1, '+')) { const r = right(R + 2); if (r < 0) { safe = false; break; } ops.push({ a: R + 2, b: r }); R = r; }
    const before = sig[L - 1], after = sig[R + 1];
    if (safe && before && ((before.t === 'p' && ['*', '/', '%', '**', '-', '+', '!', '~', '.', '?.', '++', '--'].includes(before.v)) || (before.t === 'id' && WORD_OPS.has(before.v)))) safe = false;
    if (safe && after && after.t === 'p' && ['*', '/', '%', '**', '(', '[', '.', '?.', '++', '--', '+'].includes(after.v)) safe = false;
    if (safe && after && after.t === 'tpl') safe = false;
    if (!safe) {
      // taken as a fragment: still correct, but the sentence around it cannot be reordered by a translation
      chains.push({ L: i, R: i, parts: [{ lit: valueOf(k.v) }], loose: true }); taken.add(i);
      if (is(i - 1, '+') || is(i + 1, '+')) loose.push({ file, line: src.slice(0, k.s).split('\n').length, why: 'a concatenation too tangled to read as one sentence', text: k.v.slice(0, 60) });
      return;
    }
    // operands before the first quoted piece may be numbers being added: they stay together as one slot
    const lit = o => o.a === o.b && sig[o.a].t === 'str';
    const f = ops.findIndex(lit);
    if (f > 1) ops = [{ a: ops[0].a, b: ops[f - 1].b }].concat(ops.slice(f));
    const parts = ops.map(o => lit(o) ? { lit: valueOf(sig[o.a].v) } : { a: o.a, b: o.b });
    ops.forEach(o => { if (lit(o)) taken.add(o.a); });
    chains.push({ L, R, parts });
  });
  return { src, sig, chains, loose };
}
/* The template of a chain: its quoted pieces joined, with {0}, {1}… where the other pieces go. */
export function templateOf(chain) { let n = 0; return chain.parts.map(p => 'lit' in p ? esc(p.lit) : '{' + (n++) + '}').join(''); }

/* Rewrite one source file. `idOf` gives each template its number. */
export function rewrite(an, idOf) {
  const { src, sig, chains } = an;
  const sorted = chains.slice().sort((x, y) => sig[x.L].s - sig[y.L].s || sig[y.R].e - sig[x.R].e);
  function emit(from, to, list) {        // source text from..to (character offsets), with the chains inside it rewritten
    let out = '', at = from;
    for (let n = 0; n < list.length; n++) {
      const c = list[n], cs = sig[c.L].s, ce = sig[c.R].e;
      if (cs < at || ce > to) continue;
      const inner = list.filter(x => x !== c && sig[x.L].s >= cs && sig[x.R].e <= ce);
      const args = c.parts.filter(p => !('lit' in p)).map(p => emit(sig[p.a].s, sig[p.b].e, inner));
      out += src.slice(at, cs) + '_t(' + idOf(templateOf(c)) + (args.length ? ', ' + args.join(', ') : '') + ')';
      at = ce;
    }
    return out + src.slice(at, to);
  }
  return emit(0, src.length, sorted);
}

/* Read the language files of a folder: { en: { meta: { name, dir, … }, text: { template: wording } } }.
   The entry "_" of a file is not a sentence: it holds what the language needs besides wordings (its name, its direction, its digits,
   and which words stand in for hot sauce on a night of dares). fa.json has only that entry, since the code is its text. */
export function readLangs(dir = HERE) {
  const out = {};
  for (const f of fs.readdirSync(dir).filter(x => /^[a-z]{2}(-[A-Za-z]+)?\.json$/.test(x)).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), meta = Object.assign({}, j._ || {});
    delete j._;
    meta.name = meta.name || f.replace('.json', ''); meta.dir = meta.dir === 'rtl' ? 'rtl' : 'ltr';
    out[f.replace('.json', '')] = { meta, text: j };
  }
  return out;
}
/* What is wrong with the extra settings of a language, in plain words. */
export function checkMeta(code, meta) {
  const out = [];
  if (meta.digits != null && (typeof meta.digits !== 'string' || [...meta.digits].length !== 10)) out.push(`${code}: "digits" should be the ten digits from zero to nine, in one pair of quotes.`);
  if (meta.decimal != null && (typeof meta.decimal !== 'string' || [...meta.decimal].length !== 1)) out.push(`${code}: "decimal" should be the one mark that separates a whole number from its fraction.`);
  if (meta.dares != null && !(Array.isArray(meta.dares) && meta.dares.every(p => Array.isArray(p) && p.length === 2 && p.every(x => typeof x === 'string' && x.trim())))) out.push(`${code}: "dares" should be a list of pairs: the phrase about hot sauce, then what to say on a night of dares.`);
  return out;
}
/* A wording must use the slots its template has: {0}, or {0|one|many} for a word that changes with a number. */
const slotsOf = t => [...new Set([...t.replace(/\{\{|\}\}/g, '').matchAll(/\{(\d+)(?:\|[^}]*)?\}/g)].map(m => +m[1]))].sort((a, b) => a - b);
/* Turn the game's source files into one script that asks for every sentence by number, and the table of sentences per language.
   A language that lacks even one sentence is left out of the page and named in the report: a night half translated is worse than none. */
export function compile(sources, langs = {}) {
  const ids = new Map(), where = [], loose = [];
  const idOf = t => { if (!ids.has(t)) ids.set(t, ids.size); return ids.get(t); };
  const code = sources.map(({ name, text }) => {
    const an = analyse(text, name);
    loose.push(...an.loose);
    for (const c of an.chains) {
      const t = templateOf(c); if (!ids.has(t)) where.push(name); idOf(t);
      if (/[⟦⟧]/.test(t.replace(NOTE, ''))) loose.push({ file: name, line: an.src.slice(0, an.sig[c.L].s).split('\n').length, why: 'a note in ⟦…⟧ belongs at the very end of a sentence', text: t.slice(0, 60) });
    }
    return rewrite(an, idOf);
  }).join('\n');
  const fa = [...ids.keys()], strings = { fa }, meta = { fa: Object.assign({}, langs.fa ? langs.fa.meta : {}, { name: 'فارسی', dir: 'rtl' }) }, report = {};
  for (const [code2, L] of Object.entries(langs)) {
    if (code2 === 'fa') continue;                      // the code is written in Persian: fa.json only carries its settings
    const missing = fa.filter(t => typeof L.text[t] !== 'string' || !L.text[t].trim() && t.trim()), unused = Object.keys(L.text).filter(t => !ids.has(t));
    const wrong = fa.filter(t => typeof L.text[t] === 'string' && slotsOf(L.text[t]).some(k => !slotsOf(t).includes(k)));
    const foreign = fa.filter(t => typeof L.text[t] === 'string' && L.meta.dir === 'ltr' && FA.test(L.text[t]));
    const settings = checkMeta(code2, L.meta);
    report[code2] = { missing, unused, wrong, foreign, settings, complete: !missing.length && !wrong.length && !foreign.length && !settings.length };
    if (report[code2].complete) { strings[code2] = fa.map(t => L.text[t]); meta[code2] = L.meta; }
  }
  return { code, strings, meta, report, where, loose };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const SRC = path.join(HERE, '..', 'src');
  const order = /const scripts = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(HERE, '..', 'build.mjs'), 'utf8'))[1].split(',').map(x => x.trim().replace(/'/g, ''));
  const r = compile(order.map(f => ({ name: f, text: fs.readFileSync(path.join(SRC, f), 'utf8') })), readLangs());
  const tidy = process.argv.indexOf('--tidy');
  if (tidy > 0) {
    const code = process.argv[tidy + 1];
    if (!/^[a-z]{2}(-[A-Za-z]+)?$/.test(code || '') || code === 'fa') { console.error('Give the language to tidy, by its code: node lang/strings.mjs --tidy en'); process.exit(1); }
    const file = path.join(HERE, code + '.json'), old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
    const out = { _: old._ || { name: code, dir: 'ltr' } };
    let empty = 0;
    for (const t of r.strings.fa) { out[t] = typeof old[t] === 'string' ? old[t] : ''; if (!out[t].trim() && t.trim()) empty++; }
    const gone = Object.keys(old).filter(t => t !== '_' && !(t in out)).length;
    fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
    console.log(`${code}.json: ${r.strings.fa.length} sentences in the game's order; ${empty} waiting for a wording, ${gone} old ${gone === 1 ? 'entry' : 'entries'} removed.`);
    process.exit(0);
  }
  console.log(`${r.strings.fa.length} sentences in the game.`);
  for (const [k, v] of Object.entries(r.report)) {
    console.log(`\n${k}: ${v.complete ? 'complete' : 'NOT complete, so the page leaves it out'}` + (v.unused.length ? `; ${v.unused.length} entries the game no longer uses` : ''));
    for (const t of v.missing.slice(0, 40)) console.log('  missing: ' + JSON.stringify(t));
    if (v.missing.length > 40) console.log(`  … and ${v.missing.length - 40} more`);
    for (const t of v.wrong) console.log('  uses a slot its template does not have: ' + JSON.stringify(t) + ' -> ' + JSON.stringify(readLangs()[k].text[t]));
    for (const t of v.foreign) console.log('  still has Persian letters in it: ' + JSON.stringify(readLangs()[k].text[t]));
    for (const t of v.settings) console.log('  ' + t);
    for (const t of v.unused.slice(0, 20)) console.log('  no longer used: ' + JSON.stringify(t));
  }
  if (r.loose.length) { console.log('\nPlaces to tidy in the source:'); for (const l of r.loose) console.log(`  ${l.file}:${l.line} ${l.why}: ${l.text}`); }
  process.exit(Object.values(r.report).some(v => !v.complete) || r.loose.length ? 1 : 0);
}
