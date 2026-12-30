// Languages: the tool that gathers the game's sentences, the English file, numbers and plurals, the sauce-to-dare wording,
// which language a device opens in, and the content a language plays with. No browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { compile, readLangs, checkMeta, FA } from '../../lang/strings.mjs';
import { readPacks, bundle, checkPack, HOMES } from '../../packs/check.mjs';
import { loadEngine, plain, ENGINE } from './sandbox.mjs';

const one = src => compile([{ name: 'x.js', text: src }]);
const slotsOf = t => [...new Set([...t.replace(/\{\{|\}\}/g, '').matchAll(/\{(\d+)(?:\|[^}]*)?\}/g)].map(m => +m[1]))].sort((a, b) => a - b);
const langs = readLangs();
const SRC = new URL('../../src/', import.meta.url);
const whole = compile(ENGINE.concat(['fx.js', 'host.js', 'screens.js']).filter((f, i, a) => a.indexOf(f) === i).map(f => ({ name: f, text: fs.readFileSync(new URL(f, SRC), 'utf8') })), langs);

test('the tool reads a sentence built from pieces as one sentence with slots, and rewrites the code to ask for it by number', () => {
  let r = one(`const a = name + ' دو ستاره گرفت.';`);
  assert.deepEqual(r.strings.fa, ['{0} دو ستاره گرفت.']);
  assert.equal(r.code, `const a = _t(0, name);`);
  // a choice inside a sentence is a slot, and each of its wordings is a sentence of its own
  r = one(`f('درِ ' + fa(n) + '، ' + (o ? 'باز' : 'بسته'), 'x' + y);`);
  assert.deepEqual(r.strings.fa, ['درِ {0}، {1}', 'باز', 'بسته']);
  assert.equal(r.code, `f(_t(0, fa(n), (o ? _t(1) : _t(2))), 'x' + y);`);
  // numbers added together before the first words stay one slot; the same sentence twice is one entry
  r = one(`t = a + b + ' ستاره'; u = 'سلام'; v = 'سلام';`);
  assert.deepEqual(r.strings.fa, ['{0} ستاره', 'سلام']);
  assert.equal(r.code, `t = _t(0, a + b); u = _t(1); v = _t(1);`);
  // a brace that is part of the text is kept as text
  assert.deepEqual(one(`t = 'الف {x} ب' + n;`).strings.fa, ['الف {{x}} ب{0}']);
  // a trailing choice with an empty side keeps the sentence whole
  r = one(`t = p.name + ' ' + fa(p.stars) + ' ستاره دارد.' + (x ? ' آفرین' : '');`);
  assert.deepEqual(r.strings.fa, ['{0} {1} ستاره دارد.{2}', ' آفرین']);
});

test('the tool leaves alone what is not a sentence, and says where it could not read one', () => {
  // patterns and comments are code; a template literal is reported, to be written as a plain concatenation
  let r = one('t = `سلام ${n}`; r = /سس/g; // نظر\n/* توضیح */ s = "خوب";');
  assert.deepEqual(r.strings.fa, ['خوب']);
  assert.ok(r.code.includes('r = /سس/g; // نظر') && r.code.includes('`سلام ${n}`'));
  assert.match(r.loose[0].why, /template literal/);
  // arithmetic next to the text: taken as a fragment, and named, so that it can be tidied
  r = one(`t = n * 2 + ' ستاره'; u = 'x' + 'ستاره'.length;`);
  assert.equal(r.code, `t = _t(0, n * 2); u = 'x' + _t(1).length;`);
  assert.equal(r.loose.length, 1);
  // the game itself has no such place
  assert.deepEqual(whole.loose, []);
});

test('a language is in the page only when it is whole: a missing sentence, a wrong slot or a foreign letter keeps it out, by name', () => {
  const src = [{ name: 'x.js', text: `a = n + ' ستاره'; b = 'سلام';` }];
  const good = { xx: { meta: { name: 'X', dir: 'ltr' }, text: { '{0} ستاره': '{0} {0|star|stars}', 'سلام': 'hello' } } };
  let r = compile(src, good);
  assert.equal(r.report.xx.complete, true);
  assert.deepEqual(r.strings.xx, ['{0} {0|star|stars}', 'hello']);
  assert.deepEqual(r.meta.xx, { name: 'X', dir: 'ltr' });
  const bad = change => { const t = Object.assign({}, good.xx.text); change(t); return compile(src, { xx: { meta: good.xx.meta, text: t } }); };
  r = bad(t => { delete t['سلام']; });
  assert.deepEqual(r.report.xx.missing, ['سلام']); assert.equal(r.report.xx.complete, false); assert.equal(r.strings.xx, undefined);
  r = bad(t => { t['سلام'] = '   '; });
  assert.deepEqual(r.report.xx.missing, ['سلام']);
  r = bad(t => { t['سلام'] = 'hello {0}'; });
  assert.deepEqual(r.report.xx.wrong, ['سلام']); assert.equal(r.strings.xx, undefined);
  r = bad(t => { t['سلام'] = 'hello سلام'; });
  assert.deepEqual(r.report.xx.foreign, ['سلام']); assert.equal(r.strings.xx, undefined);
  r = bad(t => { t['خداحافظ'] = 'bye'; });
  assert.deepEqual(r.report.xx.unused, ['خداحافظ']); assert.equal(r.report.xx.complete, true, 'an entry the game no longer uses is reported, and harmless');
  // Persian is the code itself: its file only carries settings
  r = compile(src, { fa: { meta: { name: 'x', dir: 'ltr', digits: '۰۱۲۳۴۵۶۷۸۹' }, text: {} } });
  assert.deepEqual(r.meta.fa, { name: 'فارسی', dir: 'rtl', digits: '۰۱۲۳۴۵۶۷۸۹' });
  assert.deepEqual(Object.keys(r.report), []);
  // the settings of a language are checked too
  assert.deepEqual(checkMeta('xx', { digits: '0123456789', decimal: '.', dares: [['sauce', 'dare']] }), []);
  assert.match(checkMeta('xx', { digits: '123' }).join(), /ten digits/);
  assert.match(checkMeta('xx', { decimal: '..' }).join(), /one mark/);
  assert.match(checkMeta('xx', { dares: [['sauce']] }).join(), /list of pairs/);
});

test('the tidy command puts a language file in the game\'s order, drops what is unused and leaves what is missing empty', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lang-'));
  const tool = new URL('../../lang/strings.mjs', import.meta.url).pathname;
  // run on a copy of the tool's folder, so the real files are never touched
  fs.cpSync(path.dirname(tool), path.join(dir, 'lang'), { recursive: true });
  fs.cpSync(new URL('../../src', import.meta.url).pathname, path.join(dir, 'src'), { recursive: true });
  fs.cpSync(new URL('../../build.mjs', import.meta.url).pathname, path.join(dir, 'build.mjs'));
  const en = JSON.parse(fs.readFileSync(path.join(dir, 'lang', 'en.json'), 'utf8'));
  const first = Object.keys(en).find(k => k !== '_');
  delete en[first]; en['جمله‌ای که دیگر نیست'] = 'gone';
  fs.writeFileSync(path.join(dir, 'lang', 'en.json'), JSON.stringify(en));
  const out = (args, ok) => { const r = spawnSync(process.execPath, [path.join(dir, 'lang', 'strings.mjs')].concat(args), { encoding: 'utf8' }); assert.equal(r.status === 0, ok, r.stdout + r.stderr); return r.stdout; };
  assert.match(out([], false), /en: NOT complete[\s\S]*missing: [\s\S]*no longer used: "جمله‌ای که دیگر نیست"/);
  assert.match(out(['--tidy', 'en'], true), /1 waiting for a wording, 1 old entry removed/);
  const tidy = JSON.parse(fs.readFileSync(path.join(dir, 'lang', 'en.json'), 'utf8'));
  assert.equal(tidy[first], ''); assert.equal(tidy['جمله‌ای که دیگر نیست'], undefined); assert.equal(Object.keys(tidy)[0], '_');
  assert.match(out(['--tidy', 'xx'], true), /xx\.json: \d+ sentences/);
  assert.equal(Object.values(JSON.parse(fs.readFileSync(path.join(dir, 'lang', 'xx.json'), 'utf8'))).filter(v => v === '').length, Object.keys(tidy).length - 1);
  fs.rmSync(dir, { recursive: true });
});

test('a note at the end of a Persian sentence tells two uses of the same words apart, and Persian never shows it', () => {
  // the same word for "go back" and for "undo": the note makes them two entries, in the order the game meets them
  let r = one(`a = 'برگرد'; b = 'برگرد⟦undo⟧'; c = 'برگرد';`);
  assert.deepEqual(r.strings.fa, ['برگرد', 'برگرد⟦undo⟧']);
  assert.equal(r.code, `a = _t(0); b = _t(1); c = _t(0);`);
  assert.deepEqual(r.loose, []);
  // a note anywhere but the very end is reported, with the place
  r = one(`a = 'برگرد⟦undo⟧ ' + n;\nb = 'نیمه ⟦باز';`);
  assert.equal(r.loose.length, 2);
  assert.match(r.loose[0].why, /note/);
  assert.equal(r.loose[1].line, 2);
  // another language words the two differently
  r = compile([{ name: 'x.js', text: `a = 'برگرد'; b = 'برگرد⟦undo⟧';` }], { en: { text: { 'برگرد': 'Back', 'برگرد⟦undo⟧': 'Undo' }, meta: langs.en.meta } });
  assert.deepEqual(r.strings.en, ['Back', 'Undo']);
  // in the game itself the button that undoes a step and the button that leaves a window are one Persian word and two English ones
  const i = whole.strings.fa.indexOf('برگرد'), j = whole.strings.fa.indexOf('برگرد⟦undo⟧');
  assert.ok(i >= 0 && j >= 0, 'the game should have both entries');
  assert.deepEqual([whole.strings.en[i], whole.strings.en[j]], ['Back', 'Undo']);
  // on the page Persian shows the same word for both, without the note
  for (const [lang, want] of [['fa', ['برگرد', 'برگرد']], ['en', ['Back', 'Undo']]]) {
    const ctx = vm.createContext({ FORCE_LANG: lang, STRINGS: { fa: ['برگرد', 'برگرد⟦undo⟧'], en: ['Back', 'Undo'] }, LANGS: { fa: { dir: 'rtl' }, en: { dir: 'ltr' } } });
    vm.runInContext(fs.readFileSync(new URL('lang.js', SRC), 'utf8'), ctx);
    assert.deepEqual(plain(vm.runInContext('[_t(0), _t(1)]', ctx)), want, lang);
  }
});

test('English is whole: every sentence, the same slots as the Persian, and not one Persian letter', () => {
  assert.equal(whole.report.en.complete, true, JSON.stringify(whole.report.en).slice(0, 400));
  assert.deepEqual(whole.report.en.unused, [], 'the file carries nothing the game no longer says');
  assert.ok(whole.strings.fa.length > 1300);
  assert.equal(whole.strings.en.length, whole.strings.fa.length);
  whole.strings.fa.forEach((t, i) => {
    const e = whole.strings.en[i];
    assert.ok(!FA.test(e), `Persian in: ${e}`);
    assert.deepEqual(slotsOf(e), slotsOf(t), `slots of «${t}» and "${e}"`);
    // a sentence that begins or ends with a space is a piece of a longer one: the space has to survive
    assert.equal(/^\s/.test(e), /^\s/.test(t), `leading space: "${e}"`);
    assert.equal(/\s$/.test(e), /\s$/.test(t), `trailing space: "${e}"`);
  });
  assert.deepEqual(plain(whole.meta.en), langs.en.meta);
  assert.equal(whole.meta.en.dir, 'ltr'); assert.equal(whole.meta.fa.dir, 'rtl');
});

test('numbers are written the way the language writes them', () => {
  const fa = loadEngine().get, en = loadEngine(undefined, '', 'en').get;
  assert.equal(fa('fa(1234)'), '۱۲۳۴'); assert.equal(en('fa(1234)'), '1234');
  assert.equal(fa('fa((2.5).toFixed(1))'), '۲٫۵'); assert.equal(en('fa((2.5).toFixed(1))'), '2.5');
  // a negative number keeps a true minus in front of its digits, and in Persian is fenced off from the text around it
  assert.equal(fa('fa(-3)'), '\u2066\u2212۳\u2069'); assert.equal(en('fa(-3)'), '\u22123');
  assert.equal(en(`fa('-')`), '-', 'a dash that is not a number is left alone');
  assert.equal(fa('ARROW'), ' ← '); assert.equal(en('ARROW'), ' → ');
  assert.equal(fa('RTL'), true); assert.equal(en('RTL'), false);
  // one, and more than one
  const t = (g, tpl, ...a) => g(`_t(${whole.strings.fa.indexOf(tpl)}, ${a.map(x => JSON.stringify(x)).join(', ')})`);
  assert.equal(t(en, '{0} ستاره', '1'), '1 star'); assert.equal(t(en, '{0} ستاره', '2'), '2 stars'); assert.equal(t(en, '{0} ستاره', '0'), '0 stars');
  assert.equal(t(en, '{0} ستاره', 'two'), 'two stars', 'a number in words is more than one, unless it is the whole phrase');
  assert.equal(t(fa, '{0} ستاره', '۱'), '۱ ستاره');
  assert.equal(en('starsWord(0)'), 'no stars'); assert.equal(en('starsWord(1)'), 'one star'); assert.equal(en('starsWord(2)'), 'two stars'); assert.equal(en('starsWord(10)'), 'ten stars'); assert.equal(en('starsWord(11)'), '11 stars');
  assert.equal(fa('starsWord(0)'), 'هیچ ستاره'); assert.equal(fa('starsWord(1)'), 'یک ستاره'); assert.equal(fa('starsWord(3)'), 'سه ستاره'); assert.equal(fa('starsWord(12)'), '۱۲ ستاره');
  assert.equal(en('hoursText(1)'), '1 minute'); assert.equal(en('hoursText(61)'), '1 hour and 1 minute'); assert.equal(en('hoursText(125)'), '2 hours and 5 minutes'); assert.equal(en('hoursText(120)'), '2 hours');
  assert.equal(fa('hoursText(125)'), '۲ ساعت و ۵ دقیقه');
  assert.equal(en('hoursText(0.2)'), 'less than a minute');
});

test('on a night of dares the sauce is reworded in English too, and a word that only looks like sauce is not touched', () => {
  const en = loadEngine(undefined, '', 'en').get;
  const say = s => en(`unsauce(${JSON.stringify(s)})`);
  assert.equal(say('Winner: three stars. Loser: the sauce wheel.'), 'Winner: three stars. Loser: the dare wheel.');
  assert.equal(say('Sauce wheel'), 'Dare wheel', 'a capital stays a capital');
  assert.equal(say('Grandma Rose · no sauce'), 'Grandma Rose · sitting out');
  assert.equal(say('No sauce: yes'), 'Sitting out: yes');
  assert.equal(say('Hot sauces'), 'Wheel steps');
  assert.equal(say('Gifts and sauce'), 'Gifts and dares');
  assert.equal(say('Liam · 3 sauces'), 'Liam · 3 dares');
  assert.equal(say('Then it shows “Saucepan… flies!”'), 'Then it shows “Saucepan… flies!”');
  assert.equal(say('saucepan'), 'saucepan');
  assert.equal(say(en('RAW') + 'Hot sauce'), en('RAW') + 'Hot sauce', 'a text marked as raw is left alone');
  // every English sentence of the game that names the sauce reads without it on a dare night
  const lines = whole.strings.en.filter(s => /sauce/i.test(s) && s.charAt(0) !== '{');
  assert.ok(lines.length > 30);
  for (const s of lines) assert.ok(!/\bsauces?\b/i.test(say(s)), `${s} -> ${say(s)}`);
  // and the Persian wording is what it was before the rules moved into the language file
  const fa = loadEngine().get;
  assert.equal(fa(`unsauce('گردونه‌ی سس')`), 'گردونه‌ی جرئت');
  assert.equal(fa(`unsauce('گردونه ی سس')`), 'گردونه‌ی جرئت', 'a half-space typed as a space');
  assert.equal(fa(`unsauce('بدون سس')`), 'معاف از گردونه', 'a short-vowel mark left out');
  assert.equal(fa(`unsauce('سس‌های تند')`), 'پله‌های گردونه');
  assert.equal(fa(`unsauce('این سس را به او بدهید')`), 'این جرئت را به او بدهید');
});

test('a heading or a cue for the host that reaches the screen without add() is reworded on a night of dares as well', () => {
  // the card's top line, its title and the line kept for the AI host are set as plain text; they once named the sauce on a children's night
  for (const [lang, line, want] of [['en', 'Last question · penalty: the sauce wheel', 'Last question · penalty: the dare wheel'], ['fa', 'سؤالِ آخر · مجازات: گردونه‌ی سس', 'سؤالِ آخر · مجازات: گردونه‌ی جرئت']]) {
    const get = loadEngine(undefined, '', lang).get;
    assert.equal(get(`worded(${JSON.stringify(line)})`), line, 'a night with sauce keeps its words');
    get('DARES = true');
    assert.equal(get(`worded(${JSON.stringify(line)})`), want);
    assert.equal(get(`worded(${JSON.stringify(get('RAW') + line)})`), get('RAW') + line, 'a text marked as raw is left alone');
    assert.equal(get('worded(12)'), '12', 'anything else comes back as text');
  }
  // and the places that write such text use it: nothing sets a heading or the host's cue from a raw sentence
  const core = fs.readFileSync(new URL('../../src/core.js', import.meta.url), 'utf8');
  for (const needle of ['kick.textContent = worded(', 'ttl.textContent = worded(', 'flag.textContent = worded(']) assert.ok(core.includes(needle), needle);
  for (const f of ['core.js', 'cards.js', 'cards2.js', 'cards3.js', 'screens.js', 'phones.js', 'fx.js']) {
    const src = fs.readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
    for (const m of src.matchAll(/dataset\.say = ([^;]+);/g)) assert.ok(/worded\(/.test(m[1]), `${f}: the host's cue is stored raw: ${m[0]}`);
  }
});

test('a show keeps the language it was started in, whatever the device remembers or the address asks for', () => {
  const open = env => loadEngine(undefined, '', null, env);
  const show = lang => JSON.stringify(Object.assign({ v: 3, players: [{ id: 1, name: 'x' }] }, lang ? { lang } : {}));
  // a show in English on a device that remembers Persian, and the other way round; an address does not change it either
  assert.equal(open({ language: 'fa-IR', stored: { 'shab24-lang': 'fa', 'shab24-draft-v2': '{}', 'shab24-live-v3': show('en') } }).get('LANG'), 'en');
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-lang': 'en', 'shab24-draft-v2': '{}', 'shab24-live-v3': show('fa') } }).get('LANG'), 'fa');
  assert.equal(open({ language: 'en-CA', search: '?lang=fa', stored: { 'shab24-draft-v2': '{}', 'shab24-live-v3': show('en') } }).get('LANG'), 'en');
  // a show saved before the game had languages is Persian
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-lang': 'en', 'shab24-draft-v2': '{}', 'shab24-live-v3': show() } }).get('LANG'), 'fa');
  // only the save that is open counts: the rehearsal and the real show can be in different languages
  const two = { 'shab24-lang': 'fa', 'shab24-live-v3': show('en'), 'shab24-rehearsal-v3': show('fa') };
  assert.equal(open({ language: 'en-CA', stored: Object.assign({ 'shab24-draft-v2': '{"rehearsal":false}' }, two) }).get('LANG'), 'en');
  assert.equal(open({ language: 'en-CA', stored: Object.assign({ 'shab24-draft-v2': '{"rehearsal":true}' }, two) }).get('LANG'), 'fa');
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-lang': 'fa', 'shab24-draft-v2': '{"rehearsal":true}', 'shab24-live-v3': show('en') } }).get('LANG'), 'fa', 'no rehearsal saved: the device decides');
  // a phone's own page shows no show, so a show that happens to be saved on that device does not decide
  assert.equal(open({ language: 'fa-IR', hash: '#join', stored: { 'shab24-lang': 'fa', 'shab24-draft-v2': '{}', 'shab24-live-v3': show('en') } }).get('LANG'), 'fa');
  // a new show records the language it starts in
  for (const lang of ['fa', 'en']) assert.equal(loadEngine(undefined, '', lang).get(`newGame(['a', 'b', 'c', 'd'], DRAFT).lang`), lang);
  // when the show is cleared the first screen comes back in the device's language: the page loads again, once, and only if it has to
  const e = open({ language: 'en-CA', stored: { 'shab24-lang': 'fa', 'shab24-draft-v2': '{}', 'shab24-live-v3': show('en') } });
  assert.equal(e.get('relang()'), false); assert.equal(e.ctx.reloaded, undefined);
  e.get(`localStorage.removeItem('shab24-live-v3')`);
  assert.equal(e.get('relang()'), true); assert.equal(e.ctx.reloaded, 1);
  const same = open({ language: 'en-CA', stored: { 'shab24-draft-v2': '{"lang":"en"}', 'shab24-live-v3': show('en') } });
  same.get(`localStorage.removeItem('shab24-live-v3')`);
  assert.equal(same.get('relang()'), false);
});

test('a device opens in its own language: what it was told, what it remembers, what it has played, then what its browser speaks', () => {
  const open = env => loadEngine(undefined, '', null, env);
  assert.equal(open({ language: 'en-CA' }).get('LANG'), 'en');
  assert.equal(open({ language: 'fr-CA' }).get('LANG'), 'en', 'a browser in a language the game does not have gets English');
  assert.equal(open({ language: 'fa-IR' }).get('LANG'), 'fa');
  assert.equal(open({ language: 'fa' }).get('LANG'), 'fa');
  // a laptop that has played before the game had languages stays in the language it played in
  for (const k of ['shab24-draft-v2', 'shab24-live-v3', 'shab24-rehearsal-v3']) assert.equal(open({ language: 'en-CA', stored: { [k]: '{}' } }).get('LANG'), 'fa', k);
  // a new device that opened in English and typed its names stays in English the next time, without anyone touching the switch
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-draft-v2': '{"text":"Emma","lang":"en"}' } }).get('LANG'), 'en');
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-draft-v2': '{"text":"نیما","lang":"fa"}' } }).get('LANG'), 'fa');
  assert.equal(open({ language: 'fa-IR', stored: { 'shab24-draft-v2': '{"text":"Emma","lang":"en"}' } }).get('LANG'), 'en');
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-draft-v2': '{"text":"Emma","lang":"xx"}' } }).get('LANG'), 'fa', 'a language the page does not have');
  // the choice made on the first screen is remembered, and outweighs both
  assert.equal(open({ language: 'fa-IR', stored: { 'shab24-lang': 'en' } }).get('LANG'), 'en');
  assert.equal(open({ language: 'en-CA', stored: { 'shab24-lang': 'fa', 'shab24-draft-v2': '{}' } }).get('LANG'), 'fa');
  assert.equal(open({ language: 'fa-IR', stored: { 'shab24-lang': 'xx' } }).get('LANG'), 'fa', 'a remembered language the page does not have is ignored');
  // an address can ask for a language without changing what the device remembers
  const linked = open({ language: 'fa-IR', search: '?lang=en', stored: { 'shab24-lang': 'fa' } });
  assert.equal(linked.get('LANG'), 'en'); assert.equal(linked.get(`localStorage.getItem('shab24-lang')`), 'fa');
  assert.equal(open({ language: 'en-CA', search: '?lang=xx' }).get('LANG'), 'en');
  // switching: remembered, then the page is loaded again; asking for the language already on screen does nothing
  const e = open({ language: 'en-CA' });
  e.get(`setLang('en')`); assert.equal(e.ctx.reloaded, undefined);
  e.get(`setLang('xx')`); assert.equal(e.ctx.reloaded, undefined);
  e.get(`setLang('fa')`); assert.equal(e.ctx.reloaded, 1); assert.equal(e.get(`localStorage.getItem('shab24-lang')`), 'fa');
  // the page says which language and direction it is in
  assert.equal(open({ language: 'en-CA' }).get('RTL'), false); assert.equal(open({ language: 'fa' }).get('RTL'), true);
});

test('each language plays with packs written in it, and a laptop in Canada starts from the Canadian one', () => {
  const { packs, problems } = readPacks();
  assert.deepEqual(problems, []);
  const b = bundle(packs);
  assert.deepEqual(Object.keys(b), ['fa-family', 'en-family', 'en-canada', 'fa-bahar'], 'the reference pack first; in a language, the pack that stands alone before the one that builds on it');
  assert.equal(b['en-family'].lang, 'en'); assert.equal(b['en-canada'].lang, 'en'); assert.equal(b['en-canada'].home, 'CA'); assert.equal(b['fa-family'].home, '');
  const fa = loadEngine().get, en = loadEngine(undefined, '', 'en').get;
  assert.deepEqual(plain(fa('packsHere()')), ['fa-family', 'fa-bahar']);
  assert.deepEqual(plain(en('packsHere()')), ['en-family', 'en-canada']);
  assert.equal(fa(`firstPack('America/Toronto')`), 'fa-family'); assert.equal(fa(`firstPack('Asia/Tehran')`), 'fa-family');
  assert.equal(en(`firstPack('America/Toronto')`), 'en-canada'); assert.equal(en(`firstPack('America/Vancouver')`), 'en-canada'); assert.equal(en(`firstPack('America/St_Johns')`), 'en-canada');
  assert.equal(en(`firstPack('Europe/London')`), 'en-family'); assert.equal(en(`firstPack('America/New_York')`), 'en-family'); assert.equal(en(`firstPack('')`), 'en-family');
  // a show plays from a pack of the language on screen, whatever an older save or a stray setting says
  const start = (g, d) => g(`S = newGame(['a', 'b', 'c', 'd'], Object.assign({ exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 0, minutes: 90, mix: 'short' }, ${JSON.stringify(d)})); applyPack()`);
  start(en, { pack: 'en-family' }); assert.equal(en('S.pack'), 'en-family'); assert.ok(plain(en('PACKS["en-family"].lists.charades')).includes(en(`drawFrom('charades')`)));
  start(en, { pack: 'en-canada' }); assert.equal(en('S.pack'), 'en-canada'); assert.ok(plain(en('PACKS["en-canada"].lists.charades')).includes(en(`drawFrom('charades')`)));
  start(en, { pack: 'fa-family' }); assert.equal(PACK_LANG(en), 'en', 'a Persian pack is never played on an English screen');
  start(fa, { pack: 'en-canada' }); assert.equal(fa('S.pack'), 'fa-family');
  // the words on an English screen are English: every list of both packs, and the checker holds a pack to its base's language
  for (const id of ['en-family', 'en-canada']) assert.ok(!FA.test(JSON.stringify(b[id].lists)), `${id} has Persian in it`);
  assert.ok(FA.test(JSON.stringify(b['fa-family'].lists)));
  assert.match(checkPack({ id: 'mixed', name: 'x', lang: 'en', base: 'fa-family', lists: {} }, packs).join('\n'), /builds on "fa-family", which is written in another language/);
  assert.match(checkPack(Object.assign({}, packs['en-family'], { id: 'odd', lang: 'English' }), packs).join('\n'), /"lang" should be the code of the language/);
  assert.match(checkPack(Object.assign({}, packs['en-family'], { id: 'odd', home: 'Canada' }), packs).join('\n'), /"home" is optional: the country the pack is written for/);
  // a country the page cannot recognise by its clock is refused too, with the list of the ones it can
  assert.match(checkPack(Object.assign({}, packs['en-family'], { id: 'odd', home: 'AU' }), packs).join('\n'), /knows these countries by their time zones: CA/);
  assert.deepEqual(plain(loadEngine().get('Object.keys(HOMES)')), HOMES, 'the checker and the page should know the same countries');
  // what the Canadian pack adds is its own, and what it leaves out comes from the plain English one
  assert.notDeepEqual(b['en-canada'].lists.charades, b['en-family'].lists.charades);
  assert.deepEqual(b['en-canada'].lists.proverbs, b['en-family'].lists.proverbs);
  for (const id of ['en-family', 'en-canada']) for (const s of b[id].lists.whispers) assert.ok(s.length <= 70, `too long to whisper: ${s}`);
});
function PACK_LANG(g) { return g('PACKS[S.pack].lang'); }

test('an English night is English all the way down: every game\'s name, rules and worked example, every theme, and the running order', () => {
  const en = loadEngine(undefined, '', 'en').get;
  const types = plain(en('Object.keys(TYPES)'));
  assert.equal(types.length, 47);
  for (const k of types) {
    assert.ok(en(`TYPES['${k}'].name`).length > 2 && !FA.test(en(`TYPES['${k}'].name`)), k);
    const g = plain(en(`GUIDE['${k}'] || null`));
    if (g) assert.ok(!FA.test(JSON.stringify(g)), `the guide of ${k}`);
  }
  assert.ok(!FA.test(JSON.stringify(plain(en('Object.values(THEMES).map(t => [t.name, t.sub, t.greet, t.tribes.map(x => x.name), t.words.thief.name, t.words.give.name, t.words.thief.say("Emma"), t.words.give.say("Emma")])')))));
  assert.ok(!FA.test(JSON.stringify(plain(en('Object.values(STAKES).map(s => [s.name, s.says])')))));
  const plan = plain(en('buildPlan(10, 3, 90, true, seeded(4)).plan'));
  assert.equal(plan.length, 30);
  en('applyTheme()');
  assert.equal(en('DATA.tribes[0].name'), en('THEMES[themeId()].tribes[0].name'));
  // the same engine in Persian still speaks Persian
  const fa = loadEngine().get;
  for (const k of types) assert.ok(FA.test(fa(`TYPES['${k}'].name`)), k);
});
