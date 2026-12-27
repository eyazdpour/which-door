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
