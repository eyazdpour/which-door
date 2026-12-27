import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine, plain } from './sandbox.mjs';

const { get } = loadEngine();

test('the wall sizes itself: every choice has a door and about a quarter stay shut', () => {
  assert.deepEqual(plain(get('[8, 15, 24, 27, 30, 33, 39, 48].map(p => wallFor(p))')), [12, 20, 32, 36, 40, 45, 50, 50]);
  for (let picks = 8; picks <= 45; picks++) {
    const wall = get(`wallFor(${picks})`);
    if (wall < 50) assert.ok(wall >= picks + 3 && wall >= Math.ceil(picks * 1.25), `${picks} choices on ${wall} doors`);
  }
});

test('every wall the layout knows is a full grid', () => {
  for (const [n, cols, rows] of plain(get('WALLS'))) {
    assert.equal(cols * rows, n);
    assert.deepEqual(plain(get(`gridOf(${n})`)), [cols, rows]);
  }
});

test('a wall set by hand wins over the automatic size', () => {
  assert.equal(get('wallOf({ wall: 0, passes: 3 }, 10)'), 40);
  assert.equal(get('wallOf({ wall: 24, passes: 3 }, 10)'), 24);
  assert.equal(get('wallOf({ wall: 0, passes: 3 }, 2)'), get('wallFor(12)'), 'fewer than four names are sized as four');
});

test('names: one per line or separated by commas, trimmed, no duplicates, at most 18 characters', () => {
  assert.deepEqual(plain(get('parseNames("  نیما \\n سارا، نیما , مینا;  ")')), ['نیما', 'سارا', 'مینا']);
  assert.equal(get('parseNames("x".repeat(40))[0].length'), 18);
  assert.deepEqual(plain(get('parseNames("")')), []);
});

test('Persian digits', () => {
  assert.equal(get('fa(1203)'), '۱۲۰۳');
  assert.equal(get('fa("2.5")'), '۲٫۵');
});

test('the running order keeps its shape for every table', () => {
  const report = plain(get(`(() => {
    const bad = [];
    for (let n = 4; n <= 16; n++) for (const passes of [2, 3]) for (const short of [true, false]) for (let seed = 1; seed <= 30; seed++) {
      const tag = n + ' players, ' + passes + ' rounds, ' + (short ? 'compact' : 'full') + ', seed ' + seed;
      const r = buildPlan(n, passes, 90, short, seeded(seed * 7919 + n * 31 + passes)), p = r.plan;
      if (p.length !== n * passes) bad.push(tag + ': ' + p.length + ' cards');
      const unknown = p.filter(t => !TYPES[t]); if (unknown.length) bad.push(tag + ': unknown ' + unknown.join(','));
      if (p[p.length - 1] !== 'fate') bad.push(tag + ': the last door is ' + p[p.length - 1]);
      for (let k = 1; k < p.length; k++) if (p[k] === p[k - 1]) bad.push(tag + ': ' + p[k] + ' twice in a row at ' + k);
      // three easy cards open the show; at a table of four the team round may already be the third
      if (!p.slice(0, n >= 5 ? 3 : 2).every(t => EASY.includes(t))) bad.push(tag + ': openers ' + p.slice(0, 3).join(','));
      if (p.slice(0, n).indexOf('charades') < 0) bad.push(tag + ': no team round in the first pass');
      if (p.includes('exile')) bad.push(tag + ': the optional card was scheduled by itself');
      if (!(r.est > 0 && isFinite(r.est))) bad.push(tag + ': estimate ' + r.est);
    }
    return bad;
  })()`));
  assert.deepEqual(report.slice(0, 5), []);
});

test('every game has a name, an icon, a tone and a time', () => {
  const missing = plain(get(`Object.keys(TYPES).filter(k => !TYPES[k].name || !TYPES[k].icon || !TYPES[k].tone || typeof TYPES[k].run !== 'function' || !(MIN[k] > 0))`));
  assert.deepEqual(missing, []);
});

test('every card the running order can draw exists', () => {
  const pools = plain(get(`[...POOL.first, ...POOL.middle, ...POOL.last, ...ANCHOR.first, ...ANCHOR.middle, ...ANCHOR.last, ...EASY, ...QUICK, ...CENTRE, ...REHEARSAL].filter(t => !TYPES[t])`));
  assert.deepEqual(pools, []);
});

test('the gift reserve: a box leaves the vault only if everyone can still end with one', () => {
  get(`S = newGame(['a', 'b', 'c', 'd'], { exempt: {}, sauces: 11, gifts: 4, passes: 2, wall: 0, minutes: 60, mix: 'short' })`);
  assert.equal(get('canGrant(1)'), true);
  get('S.gifts[0].owner = 1');
  assert.equal(get('canGrant(1)'), false, 'a second box for the same player would leave someone empty-handed');
  assert.equal(get('canGrant(2)'), true);
  assert.equal(get('canTake(1, 2)'), true, 'the vault can still cover the loser');
  get('S.gifts[1].owner = 2; S.gifts[2].owner = 3; S.gifts[3].owner = 4');
  assert.equal(get('canTake(1, 2)'), false, 'nothing is left to cover a player who loses their only box');
});

test('a new show: equal choices, tribes by head count, a wall that fits', () => {
  for (const n of [4, 8, 9, 12, 16]) {
    const s = plain(get(`newGame(Array.from({ length: ${n} }, (_, i) => 'p' + i), { exempt: { p1: true }, sauces: 11, gifts: 17, passes: 3, wall: 0, minutes: 90, mix: 'short' })`));
    assert.equal(s.players.length, n);
    assert.equal(s.T, n >= 9 ? 3 : 2);
    assert.equal(s.plan.length, n * 3);
    assert.ok(s.wall >= n * 3);
    assert.equal(s.players[1].exempt, true);
    const sizes = Array.from({ length: s.T }, (_, t) => s.players.filter(p => p.tribe === t).length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, 'tribes differ by at most one: ' + sizes);
  }
});

/* ----- 1.3: rules and examples, honest time ----- */
const g13 = loadEngine().get;

test('every game has a worked example, and rules where its card has none of its own', () => {
  const report = plain(g13(`Object.keys(TYPES).map(k => ({ k, ex: (GUIDE[k] && GUIDE[k].ex) || '', how: GUIDE[k] && GUIDE[k].how ? GUIDE[k].how.length : -1 })).filter(x => x.ex.length < 20 || x.how === 0 || x.how === 1)`));
  assert.deepEqual(report, []);
  assert.deepEqual(plain(g13('Object.keys(GUIDE).filter(k => !TYPES[k])')), [], 'no example for a game that does not exist');
});

test('the estimate counts the room, not just the play, and grows with the table', () => {
  const est = (n, passes, short) => g13(`planEst(buildPlan(${n}, ${passes}, 90, ${short}, seeded(7)).plan, ${passes}, ${short}, 1)`);
  const play = (n, passes, short) => g13(`(() => { const p = buildPlan(${n}, ${passes}, 90, ${short}, seeded(7)).plan; return [playMinutes(p, ${short}), playEst(p, ${passes}, ${short})]; })()`);
  for (const short of [true, false]) for (const passes of [2, 3]) {
    let prev = 0;
    for (let n = 4; n <= 16; n++) {
      const e = est(n, passes, short), [mins, old] = plain(play(n, passes, short));
      assert.ok(e > mins, 'the estimate is never below the play time alone');
      assert.ok(e > old, `the honest estimate (${e}) is above the first night's (${old}) for ${n} players`);
      assert.ok(e >= prev, `more players never shorten the night: ${n} players ${e} < ${prev}`);
      prev = e;
    }
    assert.ok(est(10, 3, short) > est(10, 2, short), 'three choices each take longer than two');
  }
});

test('a laptop learns its own pace from real nights, within bounds', () => {
  const g = loadEngine().get;
  const plan = 'buildPlan(10, 3, 90, true, seeded(3)).plan';
  assert.equal(g('paceOf()'), 1);
  const base = g(`planEst(${plan}, 3, true, 1)`);
  assert.equal(g(`learnPace(10, ${plan}, 3, true)`), 1, 'a ten-minute run teaches nothing');
  assert.equal(g(`learnPace(${base * 1.4}, ${plan}, 3, true)`), 1.2, 'halfway towards what the night showed');
  assert.ok(g(`planEst(${plan}, 3, true)`) > base, 'the next estimate is longer');
  for (let i = 0; i < 8; i++) g(`learnPace(${Math.min(355, base * 2.6)}, ${plan}, 3, true)`);
  assert.equal(g('paceOf()'), 1.6, 'never more than 1.6');
  for (let i = 0; i < 12; i++) g(`learnPace(${base * 0.3}, ${plan}, 3, true)`);
  assert.equal(g('paceOf()'), 0.8, 'never less than 0.8');
  assert.equal(g(`learnPace(900, ${plan}, 3, true)`), 0.8, 'an absurd length is ignored');
});

test('durations read naturally', () => {
  assert.equal(g13('hoursText(0.4)'), 'کمتر از یک دقیقه');
  assert.equal(g13('hoursText(45)'), '۴۵ دقیقه');
  assert.equal(g13('hoursText(120)'), '۲ ساعت');
  assert.equal(g13('hoursText(102)'), '۱ ساعت و ۴۲ دقیقه');
});

/* ----- 1.4: stars below zero, spending, stakes ----- */
test('a negative number keeps its minus on the left, in right-to-left text', () => {
  assert.equal(g13('fa(-3)'), '\u2066\u2212۳\u2069');
  assert.equal(g13('fa("-0.3")'), '\u2066\u2212۰٫۳\u2069');
  assert.equal(g13('fa("a-3")'), 'a-۳', 'a hyphen inside text is left alone');
});

test('a penalty always counts: three off one star leaves minus two', () => {
  const g = loadEngine().get;
  g(`S = newGame(['a', 'b', 'c', 'd'], Object.assign({}, DRAFT, { exempt: {}, gifts: 6 }))`);
  g('P(1).stars = 1; addStars(1, -3)');
  assert.equal(g('P(1).stars'), -2);
  assert.equal(g('canSpend(P(1), 1)'), false, 'in debt: nothing to spend');
  g('addStars(1, 4)');
  assert.equal(g('canSpend(P(1), 2)'), true);
  assert.equal(g('canSpend(P(1), 3)'), false);
  assert.equal(g('tribeAvg(P(1).tribe) < 3'), true);
});

test('three stakes levels: each step up removes protections, none touches the voluntary forfeit', () => {
  const st = plain(g13('STAKES'));
  assert.deepEqual(Object.keys(st), ['gentle', 'fair', 'bold']);
  assert.deepEqual([st.gentle.spare, st.fair.spare, st.bold.spare], [true, false, false]);
  assert.deepEqual([st.gentle.shields, st.fair.shields, st.bold.shields], [true, true, false]);
  assert.deepEqual([st.gentle.reserve, st.fair.reserve, st.bold.reserve], [true, true, false]);
  assert.ok(st.gentle.empty > st.fair.empty && st.fair.empty > st.bold.empty);
  assert.ok(st.bold.miss > st.gentle.miss);
  for (const k of Object.keys(st)) { assert.ok(st[k].says.length > 20); for (const w of ['سپر', 'دزد']) assert.ok(!st[k].says.includes(w), 'the first screen must not name «' + w + '»'); }
  assert.equal(g13('DRAFT.stakes'), 'fair', 'a new night starts one step up from the first night');
});

test('the stakes level changes who can be targeted, what the vault promises and what an empty door pays', () => {
  const g = loadEngine().get;
  const start = stakes => g(`S = newGame(['a', 'b', 'c', 'd'], Object.assign({}, DRAFT, { exempt: {}, gifts: 4, stakes: '${stakes}' })); S.victim = 2; S.stakes`);
  assert.equal(start('gentle'), 'gentle');
  assert.deepEqual(plain(g('targets(p => p.id !== 1).map(p => p.id)')), [3, 4], 'gentle: the last victim is left alone');
  g('S.gifts[0].owner = 1');
  assert.equal(g('canGrant(1)'), false, 'gentle: the reserve holds');
  assert.equal(start('fair'), 'fair');
  assert.deepEqual(plain(g('targets(p => p.id !== 1).map(p => p.id)')), [2, 3, 4], 'fair: anyone can be targeted again');
  g('S.gifts[0].owner = 1');
  assert.equal(g('canGrant(1)'), false, 'fair: the reserve still holds');
  assert.equal(start('bold'), 'bold');
  g('S.gifts[0].owner = 1; S.gifts[1].owner = 1; S.gifts[2].owner = 1');
  assert.equal(g('canGrant(1)'), true, 'bold: no reserve');
  assert.equal(g('canTake(1, 1)'), true);
  assert.equal(g('stake().shields'), false);
  assert.equal(start('nonsense'), 'fair', 'an unknown level falls back to the default');
  g('delete S.stakes');
  assert.equal(g('stake() === STAKES.gentle'), true, 'a show saved before the setting keeps the first night\'s rules');
});

test('fourteen whole-room games put something at stake for whoever opened the door, and no other game does', () => {
  const kinds = plain(g13('Object.fromEntries(Object.keys(GUIDE).filter(k => GUIDE[k].stake).map(k => [k, GUIDE[k].stake]))'));
  assert.deepEqual(Object.keys(kinds).sort(), ['auction', 'charades', 'council', 'drawspy', 'emoji', 'estimate', 'forehead', 'hoop', 'hotbox', 'kalagh', 'likely', 'minute', 'order', 'spy']);
  for (const k of Object.values(kinds)) assert.equal(typeof g13(`STAKE_LINE['${k}']`), 'function');
  assert.match(g13(`STAKE_LINE.double('نیما', 'یک ستاره')`), /نیما.*دو برابر.*یک ستاره/);
});

test('a shared picture: a screen keeps its finished lines, takes the new ones, and loses a line the laptop took back', () => {
  const g = loadEngine().get;
  g('var box = { strokes: [], cur: null, pending: null }');
  g(`takeLines(box, { from: 0, k: 0, tail: [{ by: 'a', i: 0, pts: [1, 1, 2, 2], done: false }] })`);
  assert.deepEqual(plain(g('[box.strokes.length, box.cur.pts.length]')), [0, 4]);
  g(`takeLines(box, { from: 0, k: 1, tail: [{ by: 'a', i: 0, pts: [1, 1, 2, 2, 3, 3], done: true }] })`);
  assert.deepEqual(plain(g('[box.strokes.length, box.cur]')), [1, null]);
  g(`takeLines(box, { from: 1, k: 2, tail: [{ by: 'b', i: 1, pts: [5, 5, 6, 6], done: true }, { by: 'c', i: 2, pts: [7, 7, 8, 8], done: false }] })`);
  assert.deepEqual(plain(g('[box.strokes.map(s => s.by), box.cur.by]')), [['a', 'b'], 'c']);
  // the laptop took two lines back: the screen is told to keep only the first
  g(`takeLines(box, { from: 1, k: 1, tail: [] })`);
  assert.deepEqual(plain(g('[box.strokes.map(s => s.by), box.cur]')), [['a'], null]);
  // a line this device has just finished stays on its screen until the launcher has counted it
  g(`box.pending = { i: 1, pts: [9, 9, 10, 10], done: true }; takeLines(box, { from: 1, k: 1, tail: [] })`);
  assert.equal(g('!!box.pending'), true);
  g(`takeLines(box, { from: 1, k: 2, tail: [{ by: 'b', i: 1, pts: [9, 9, 10, 10], done: true }] })`);
  assert.equal(g('box.pending'), null);
  // each player keeps one colour through both rounds
  assert.equal(g('inkOf(0, 4)'), g('inkOf(4, 4)'));
  assert.notEqual(g('inkOf(0, 4)'), g('inkOf(1, 4)'));
});
