// Content packs and forfeits: the checker says what is wrong in plain words, the shipped packs are complete, and a night without sauce has none.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkPack, readPacks, resolve, bundle, LISTS } from '../../packs/check.mjs';
import { loadEngine, plain } from './sandbox.mjs';

const { packs, problems } = readPacks();
const copy = v => JSON.parse(JSON.stringify(v));

test('the shipped packs are complete, and the second one builds on the first without a line of code', () => {
  assert.deepEqual(problems, []);
  assert.deepEqual(Object.keys(packs).sort(), ['en-canada', 'en-family', 'fa-bahar', 'fa-family']);
  assert.equal(packs['fa-bahar'].base, 'fa-family');
  const b = bundle(packs);
  assert.deepEqual(Object.keys(b)[0], 'fa-family', 'the reference pack comes first');
  for (const id of Object.keys(b)) assert.deepEqual(Object.keys(b[id].lists).sort(), Object.keys(LISTS).sort(), `${id} ends up with every list`);
  assert.notDeepEqual(b['fa-bahar'].lists.charades, b['fa-family'].lists.charades);
  assert.deepEqual(b['fa-bahar'].lists.taboo, b['fa-family'].lists.taboo, 'a list the second pack leaves out comes from the first');
  // the picture-proverb game's list holds pictures with answers (in 1.5.0 another list took its name)
  assert.ok(b['fa-family'].lists.proverbs.every(q => q.e && q.a));
});

test('the checker says what is wrong with a pack, in words someone who is not a programmer can act on', () => {
  const good = packs['fa-family'], all = { 'fa-family': good };
  assert.deepEqual(checkPack(good, all), []);
  const one = change => { const p = copy(good); p.id = 'mine'; change(p); return checkPack(p, Object.assign({ mine: p }, all)).join('\n'); };
  assert.match(one(p => { delete p.lists.tunes; }), /Pack "mine": the list "tunes" is missing: tunes everyone can hum.*stands alone, so it needs them all/);
  assert.match(one(p => { p.lists.twisters = p.lists.twisters.slice(0, 4); }), /the list "twisters" needs at least 10 entries and has 4\. Add 6 more: tongue twisters/);
  assert.match(one(p => { p.lists.fiv = ['x']; }), /the list "fiv" is not one the game knows\. Did you mean "five"\?/);
  assert.match(one(p => { p.lists.five[3] = 7; }), /the list "five", entry 4: should be words in quotes, and is 7/);
  assert.match(one(p => { p.lists.taboo[0].x = ['a', 'b']; }), /the list "taboo", entry 1: needs the word "w" and exactly three forbidden words/);
  assert.match(one(p => { p.lists.flies[2].f = 'yes'; }), /the list "flies", entry 3: needs the word "w" and "f" as true or false, without quotes/);
  assert.match(one(p => { p.lists.flies.forEach(x => { x.f = true; }); }), /needs at least ten things that fly and ten that do not/);
  assert.match(one(p => { p.lists.lips.push(p.lists.lips[0]); }), /the list "lips" has ".+" twice\. Remove one/);
  assert.match(one(p => { p.lists.drawWords = { 'الف': ['x'] }; }), /"drawWords" needs at least 3 groups and has 1[\s\S]*group "الف" needs at least 10 words and has 1/);
  assert.match(one(p => { p.name = ''; }), /"name" is missing/);
  assert.match(one(p => { p.id = 'My Pack'; }), /"id" should be a short name in small Latin letters/);
  // a pack that builds on another may leave lists out, and is checked as it ends up
  const small = { id: 'small', name: 'کوچک', base: 'fa-family', lists: { songwords: good.lists.songwords.slice(0, 3) } };
  assert.match(checkPack(small, Object.assign({ small }, all)).join('\n'), /the list "songwords" needs at least 20 entries and has 3/);
  assert.equal(resolve({ id: 'x', base: 'fa-family', lists: {} }, all).five, good.lists.five);
  assert.match(checkPack({ id: 'lost', name: 'x', base: 'nowhere', lists: {} }, {}).join('\n'), /it builds on "nowhere", and there is no pack with that id/);
});

test('a pack file with a mistake in it is reported by file name, and the build would refuse it', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'packs-'));
  fs.writeFileSync(path.join(dir, 'fa-family.json'), JSON.stringify(packs['fa-family']));
  fs.writeFileSync(path.join(dir, 'broken.json'), '{ "id": "broken", "name": "x" "lists": {} }');
  fs.writeFileSync(path.join(dir, 'other.json'), JSON.stringify({ id: 'renamed', name: 'x', base: 'fa-family', lists: {} }));
  const r = readPacks(dir).problems.join('\n');
  assert.match(r, /broken\.json is not valid JSON/);
  assert.match(r, /other\.json: the file name and the "id" inside should match \("renamed\.json"\)/);
  fs.rmSync(dir, { recursive: true });
});

test('a show plays from the pack it was started with', () => {
  const g = loadEngine().get, NAMES = `['نیما', 'سارا', 'فرهاد', 'مینا', 'سهراب', 'لیلا']`;
  const start = d => g(`S = newGame(${NAMES}, Object.assign({ exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 0, minutes: 90, mix: 'short' }, ${JSON.stringify(d)})); applyPack()`);
  start({});
  assert.equal(g('S.pack'), 'fa-family'); assert.equal(g('S.forfeit'), 'sauce');
  const family = plain(g('DATA.charades'));
  start({ pack: 'fa-bahar' });
  assert.equal(g('S.pack'), 'fa-bahar');
  assert.notDeepEqual(plain(g('DATA.charades')), family);
  assert.ok(plain(g('PACKS["fa-bahar"].lists.charades')).includes(g(`drawFrom('charades')`)));
  start({ pack: 'no-such-pack' });
  assert.equal(g('S.pack'), 'fa-family'); assert.deepEqual(plain(g('DATA.charades')), family);
  // a show saved before packs existed plays the reference pack
  g('delete S.pack; applyPack()');
  assert.equal(g('packOf()'), 'fa-family');
});

test('a night without hot sauce: the three games about the sauce itself step aside, and no text keeps the word', () => {
  const g = loadEngine().get;
  assert.deepEqual(plain(g('NEEDS_SAUCE')), ['deal', 'auction', 'taste']);
  for (const [n, passes] of [[4, 3], [6, 2], [10, 3], [16, 3]]) for (let seed = 1; seed <= 40; seed++) {
    const plan = plain(g(`buildPlan(${n}, ${passes}, 90, true, seeded(${seed}), NEEDS_SAUCE).plan`));
    assert.equal(plan.length, n * passes);
    assert.ok(!plan.some(t => ['deal', 'auction', 'taste'].includes(t)), `a sauce game in the plan for ${n} players, seed ${seed}`);
  }
  assert.ok(plain(g(`buildPlan(10, 3, 90, true, seeded(3)).plan`)).includes('deal'), 'with sauce in the house the same games are back');
  // the words: every sentence of the game that names the sauce, as it reads on a dare night
  const src = ['core.js', 'screens.js', 'cards.js', 'cards2.js', 'cards3.js', 'guide.js'].map(f => fs.readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8')).join('\n');
  const lines = [...new Set([...src.matchAll(/'([^'\n]*سس[^'\n]*)'/g)].map(m => m[1]))];
  assert.ok(lines.length > 20);
  for (const t of lines) assert.ok(!g(`unsauce(${JSON.stringify(t)})`).includes('سس'), t);
  assert.equal(g(`unsauce('گردونه‌ی سس')`), 'گردونه‌ی جرئت');
  assert.equal(g(`unsauce('مامان‌بزرگ · بدونِ سس')`), 'مامان‌بزرگ · معاف از گردونه');
  assert.equal(g(`unsauce(RAW + 'سسِ تند')`), g(`RAW + 'سسِ تند'`), 'a text marked as raw is left alone');
  // each number on the wheel is a dare, from the mildest to the wildest
  g(`S = newGame(['a', 'b', 'c', 'd'], { exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 0, minutes: 90, mix: 'short', forfeit: 'dares' })`);
  assert.equal(g('S.forfeit'), 'dares');
  assert.equal(g('dareAt(1)'), g('DATA.forfeits[0]')); assert.equal(g('dareAt(11)'), g('DATA.forfeits[DATA.forfeits.length - 1]'));
  assert.equal(g('dareAt(99)'), g('dareAt(11)'));
});
