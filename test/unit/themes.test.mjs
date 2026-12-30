// Themes: every theme is complete, readable and suggested on the right dates. No browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine, plain } from './sandbox.mjs';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const { get } = loadEngine();
const css = fs.readFileSync(path.join(SRC, 'themes.css'), 'utf8'), head = fs.readFileSync(path.join(SRC, 'head.html'), 'utf8');
const ids = plain(get('Object.keys(THEMES)'));

/* The palette of a theme: the base variables, overridden by the theme's own block. */
const vars = block => Object.fromEntries([...block.matchAll(/--([a-z0-9]+):\s*([^;}]+)/g)].map(m => [m[1], m[2].trim()]));
const base = vars(/:root\{([\s\S]*?)\}/.exec(head)[1]);
const blockOf = id => { const m = new RegExp('\\[data-theme="' + id + '"\\]\\{([^}]*)\\}').exec(css); return m ? m[1] : null; };
const palette = id => Object.assign({}, base, id === 'christmas' ? {} : vars(blockOf(id) || ''));

const rgb = s => { s = s.trim(); if (s[0] === '#') return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)).concat(1); const m = /rgba?\(([^)]+)\)/.exec(s)[1].split(',').map(Number); return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]]; };
const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1);
const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test('eight themes, each with everything a theme must set', () => {
  assert.deepEqual(ids, ['christmas', 'newyear', 'nowruz', 'yalda', 'canadaday', 'thanksgiving', 'aurora', 'party']);
  for (const id of ids) {
    const t = plain(get(`THEMES['${id}']`));
    for (const k of ['name', 'icon', 'sub', 'greet']) assert.ok(typeof t[k] === 'string' && t[k].length > 1, `${id}.${k}`);
    assert.ok(['snow', 'confetti', 'petals', 'embers', 'leaves'].includes(t.drift), `${id}.drift`);
    if (t.ink) for (const c of t.ink) assert.match(c, /^#[0-9a-f]{6}$/, `${id}: a colour of what drifts`);
    assert.equal(t.flyer.length, 4, `${id}.flyer`);
    assert.equal(t.tribes.length, 3, `${id}: three tribes`);
    assert.equal(new Set(t.tribes.map(x => x.name)).size, 3, `${id}: tribe names differ`);
    assert.equal(new Set(t.tribes.map(x => x.emoji)).size, 3, `${id}: tribe signs differ`);
    for (const x of t.tribes) assert.match(x.color, /^#[0-9a-f]{6}$/, `${id}: tribe colour`);
    for (const k of ['thief', 'give']) {
      assert.ok(get(`THEMES['${id}'].words.${k}.name`).length > 3, `${id}.words.${k}.name`);
      assert.match(get(`THEMES['${id}'].words.${k}.say('نیما')`), /^نیما، /, `${id}.words.${k}.say`);
    }
    assert.equal(typeof get(`ART['${id}']`), 'function', `${id}: scenery`);
    if (id !== 'christmas') {
      const b = vars(blockOf(id) || '');
      for (const k of ['night', 'sky', 'pine', 'berry', 'gold', 'brass', 'snow', 'ice', 'mute', 'line', 'panel', 'win1', 'win2']) assert.ok(b[k], `${id} sets --${k}`);
      for (const part of ['body{', '.door.red .leaf{', '.door.green .leaf{', '.door.red .d-wreath{', '.door.green .d-wreath{', '.lights i{']) assert.ok(css.includes(`[data-theme="${id}"] ${part}`), `${id} styles ${part}`);
    }
  }
  assert.equal(get('THEMES.party.own'), true, 'the celebration theme takes its own title');
});

test('scenery is a drawing with its own gradient ids, so two can share a page', () => {
  for (const id of ids.filter(x => x !== 'christmas')) {
    const svg = get(`ART['${id}']()`);
    assert.match(svg, /^<svg viewBox="0 0 200 262" aria-hidden="true">/, id);
    assert.ok(svg.endsWith('</svg>'), id);
    assert.ok(!/NaN|undefined/.test(svg), `${id}: a number went missing in the drawing`);
    for (const m of svg.matchAll(/id="([^"]+)"/g)) assert.match(m[1], /^tg/, `${id}: gradient id ${m[1]}`);
    for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(svg.includes(`id="${m[1]}"`), `${id}: ${m[1]} is used but not defined`);
  }
});

test('text stays readable in every theme: 4.5 to 1 or better on the panels', () => {
  for (const id of ids) {
    const p = palette(id), night = rgb(p.night), sky = rgb(p.sky);
    for (const under of [night, sky]) {
      const panel = over(rgb(p.panel), under);
      for (const k of ['snow', 'gold', 'mute', 'ice']) assert.ok(ratio(rgb(p[k]), panel) >= 4.5, `${id}: --${k} on a panel is ${ratio(rgb(p[k]), panel).toFixed(2)} to 1`);
      assert.ok(ratio(rgb(p.snow), panel) >= 7, `${id}: body text on a panel is ${ratio(rgb(p.snow), panel).toFixed(2)} to 1`);
      for (const t of plain(get(`THEMES['${id}'].tribes`))) assert.ok(ratio(rgb(t.color), panel) >= 4.5, `${id}: tribe ${t.name} on a panel is ${ratio(rgb(t.color), panel).toFixed(2)} to 1`);
    }
    assert.ok(ratio(rgb(p.snow), night) >= 7, `${id}: text on the night sky`);
    for (const w of ['win1', 'win2']) for (const k of ['snow', 'gold', 'mute', 'ice']) assert.ok(ratio(rgb(p[k]), rgb(p[w])) >= 4.5, `${id}: --${k} in a window is ${ratio(rgb(p[k]), rgb(p[w])).toFixed(2)} to 1`);
    assert.ok(ratio([255, 255, 255, 1], rgb(p.berry)) >= 4.5, `${id}: white on a warning button is ${ratio([255, 255, 255, 1], rgb(p.berry)).toFixed(2)} to 1`);
    assert.ok(ratio(rgb('#1b1408'), rgb(p.gold)) >= 4.5, `${id}: dark text on a gold button`);
  }
});

test('the date suggests the theme: Yalda, Christmas, the turn of the year, Nowruz, a celebration otherwise', () => {
  // a Persian screen, on a laptop whose clock is not set to Canada: the suggestions of the first five themes, as they always were
  const on = (m, d) => get(`themeForDate(new Date(2027, ${m - 1}, ${d}), { lang: 'fa', canada: false })`);
  assert.equal(on(12, 18), 'party'); assert.equal(on(12, 19), 'yalda'); assert.equal(on(12, 21), 'yalda');
  assert.equal(on(12, 22), 'christmas'); assert.equal(on(12, 24), 'christmas'); assert.equal(on(12, 26), 'christmas');
  assert.equal(on(12, 27), 'newyear'); assert.equal(on(12, 31), 'newyear'); assert.equal(on(1, 1), 'newyear'); assert.equal(on(1, 2), 'newyear'); assert.equal(on(1, 3), 'party');
  assert.equal(on(3, 13), 'party'); assert.equal(on(3, 14), 'nowruz'); assert.equal(on(3, 21), 'nowruz'); assert.equal(on(4, 2), 'nowruz'); assert.equal(on(4, 3), 'party');
  assert.equal(on(7, 15), 'party'); assert.equal(on(7, 1), 'party'); assert.equal(on(10, 11), 'party'); assert.equal(on(1, 20), 'party');
});

test('suggestions fit the table: Persian occasions on a Persian screen, Canadian holidays where the clock is set to Canada', () => {
  const on = (y, m, d, lang, canada) => get(`themeForDate(new Date(${y}, ${m - 1}, ${d}), { lang: '${lang}', canada: ${canada} })`);
  // an English screen is not offered Yalda or Nowruz by the calendar, and Christmas and the new year are offered everywhere
  assert.equal(on(2027, 12, 20, 'en', false), 'party'); assert.equal(on(2027, 3, 21, 'en', false), 'party'); assert.equal(on(2027, 3, 21, 'en', true), 'party');
  for (const [lang, canada] of [['en', false], ['en', true], ['fa', true]]) { assert.equal(on(2027, 12, 24, lang, canada), 'christmas'); assert.equal(on(2027, 12, 31, lang, canada), 'newyear'); assert.equal(on(2028, 1, 1, lang, canada), 'newyear'); }
  // Canada Day: the days round the first of July, in either language, only in Canada
  assert.equal(on(2027, 6, 27, 'en', true), 'party'); assert.equal(on(2027, 6, 28, 'en', true), 'canadaday'); assert.equal(on(2027, 7, 1, 'en', true), 'canadaday'); assert.equal(on(2027, 7, 2, 'fa', true), 'canadaday'); assert.equal(on(2027, 7, 3, 'en', true), 'party');
  assert.equal(on(2027, 7, 1, 'en', false), 'party');
  // Thanksgiving: the second Monday of October and the three days before it. In 2027 that Monday is the 11th; in 2028 the 9th; in 2029 the 8th.
  assert.equal(on(2027, 10, 7, 'en', true), 'party'); assert.equal(on(2027, 10, 8, 'en', true), 'thanksgiving'); assert.equal(on(2027, 10, 11, 'en', true), 'thanksgiving'); assert.equal(on(2027, 10, 12, 'en', true), 'party');
  assert.equal(on(2028, 10, 6, 'fa', true), 'thanksgiving'); assert.equal(on(2028, 10, 9, 'en', true), 'thanksgiving'); assert.equal(on(2028, 10, 10, 'en', true), 'party');
  assert.equal(on(2029, 10, 8, 'en', true), 'thanksgiving'); assert.equal(on(2029, 10, 4, 'en', true), 'party'); assert.equal(on(2029, 10, 5, 'en', true), 'thanksgiving');
  assert.equal(on(2027, 10, 11, 'en', false), 'party');
  // deep winter under the northern lights, after the new year and before spring
  assert.equal(on(2028, 1, 2, 'en', true), 'newyear'); assert.equal(on(2028, 1, 3, 'en', true), 'aurora'); assert.equal(on(2028, 2, 28, 'fa', true), 'aurora'); assert.equal(on(2028, 3, 1, 'en', true), 'party'); assert.equal(on(2028, 1, 20, 'en', false), 'party');
  // a Persian screen in Canada keeps its own calendar too
  assert.equal(on(2027, 12, 20, 'fa', true), 'yalda'); assert.equal(on(2028, 3, 20, 'fa', true), 'nowruz');
  // the clock's zone decides what counts as Canada
  for (const z of ['America/Toronto', 'America/Vancouver', 'America/Halifax', 'America/St_Johns', 'America/Edmonton', 'America/Winnipeg', 'America/Regina', 'America/Whitehorse', 'America/Iqaluit']) assert.equal(get(`IN_CANADA('${z}')`), true, z);
  for (const z of ['America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Tehran', 'UTC', '']) assert.equal(get(`IN_CANADA('${z}')`), false, z);
});

test('a show keeps the theme it was given, and an older save keeps the first night\'s look', () => {
  const g = loadEngine().get;
  const NAMES = `['نیما', 'سارا', 'فرهاد', 'مینا', 'سهراب', 'لیلا']`, start = d => g(`S = newGame(${NAMES}, Object.assign({ exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 0, minutes: 90, mix: 'short' }, ${JSON.stringify(d)})); applyTheme()`);
  start({ theme: 'nowruz' });
  assert.equal(g('S.theme'), 'nowruz'); assert.equal(g('themeId()'), 'nowruz');
  assert.equal(g('DATA.tribes[0].name'), g('THEMES.nowruz.tribes[0].name'));
  assert.equal(g('BRAND.sub'), g('THEMES.nowruz.sub'));
  assert.equal(g('TYPES.thief.name'), g('THEMES.nowruz.words.thief.name'));
  g('delete S.theme; applyTheme()');
  assert.equal(g('themeId()'), 'christmas'); assert.equal(g('BRAND.sub'), g('THEMES.christmas.sub'));
  // a show started without a choice takes the day's suggestion, and keeps it
  start({ theme: '' });
  assert.equal(g('S.theme'), g('themeForDate(new Date())'));
  // a celebration carries its own title, cut to a line that fits
  start({ theme: 'party', occasion: 'تولدِ مینا' });
  assert.equal(g('BRAND.sub'), 'تولدِ مینا');
  start({ theme: 'party', occasion: 'ب'.repeat(60) });
  assert.equal(g('S.occasion.length'), 28);
  // the title is the celebration's only: another theme keeps its own line
  start({ theme: 'yalda', occasion: 'تولدِ مینا' });
  assert.equal(g('BRAND.sub'), g('THEMES.yalda.sub'));
});

test('the new decks: no repeats, and the flying game has both kinds', () => {
  for (const k of ['whispers', 'tunes', 'proverbHalves', 'songwords']) { const d = plain(get(`DATA.${k}`)); assert.equal(new Set(d).size, d.length, `${k} repeats an entry`); assert.ok(d.length >= 24, `${k} is too short for a night`); }
  const f = plain(get('DATA.flies'));
  assert.equal(new Set(f.map(x => x.w)).size, f.length);
  assert.ok(f.filter(x => x.f).length >= 15 && f.filter(x => !x.f).length >= 15);
  for (const s of plain(get('DATA.whispers'))) assert.ok(s.length <= 64, `too long to whisper: ${s}`);
});

test('forty-seven games, and the six newest are in the running order', () => {
  assert.equal(get('Object.keys(TYPES).length'), 47);
  const pools = plain(get('[].concat(POOL.first, POOL.middle, POOL.last)'));
  for (const k of ['golpooch', 'kalagh', 'whisper', 'hum', 'proverb', 'songword']) assert.ok(pools.includes(k), k);
});
