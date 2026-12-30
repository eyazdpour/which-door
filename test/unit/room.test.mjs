// The room: children at the table, a family of all ages, or friends. What each one changes in the engine and in the content,
// and what none of them may change. No browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine, plain } from './sandbox.mjs';
import { readPacks, bundle, checkPack, resolveRoom, ROOMS, LISTS } from '../../packs/check.mjs';

const { packs } = readPacks();
const game = (lang = 'fa') => loadEngine(undefined, '', lang).get;
const names = n => JSON.stringify(Array.from({ length: n }, (_, i) => 'p' + (i + 1)));
const draft = o => `Object.assign({}, DRAFT, ${JSON.stringify(o)})`;

test('three rooms, and family is how the game has always behaved', () => {
  const get = game();
  assert.deepEqual(plain(get('AUDIENCES')), ['kids', 'family', 'friends']);
  assert.equal(get('audienceOf()'), 'family');
  assert.equal(get('DRAFT.audience'), 'family');
  assert.equal(get(`(DRAFT.audience = 'nonsense', audienceOf())`), 'family', 'an unknown room is a family');
  // nothing steps aside on a family night with sauce; the sauce games do without it; clocks and penalties are untouched
  get(`DRAFT.audience = 'family'`);
  assert.deepEqual(plain(get(`asideFor('sauce', 'family')`)), []);
  assert.deepEqual(plain(get(`asideFor('dares', 'family')`)), plain(get('NEEDS_SAUCE')));
  assert.deepEqual(plain(get(`asideFor('sauce', 'friends')`)), []);
  assert.deepEqual(plain(get('[15, 30, 45, 60].map(pace)')), [15, 30, 45, 60]);
  assert.equal(get('backOut()'), 3);
  const s = plain(get(`newGame(${names(9)}, ${draft({ stakes: 'bold', forfeit: 'sauce' })})`));
  assert.equal(s.audience, 'family'); assert.equal(s.stakes, 'bold'); assert.equal(s.forfeit, 'sauce'); assert.equal(s.noCut, false);
});

test('with children at the table: no sauce, the gentlest stakes, longer clocks, a lighter penalty, nobody cut', () => {
  const get = game();
  // whatever the first screen was left on, a children's night is dares and «ملایم»
  for (const d of [{ stakes: 'bold', forfeit: 'sauce' }, { stakes: 'fair', forfeit: 'dares' }, { stakes: 'gentle', forfeit: 'sauce' }]) {
    const s = plain(get(`newGame(${names(10)}, ${draft(Object.assign({ audience: 'kids' }, d))})`));
    assert.equal(s.audience, 'kids'); assert.equal(s.forfeit, 'dares'); assert.equal(s.stakes, 'gentle'); assert.equal(s.noCut, true);
  }
  get(`DRAFT.audience = 'kids'`);
  assert.equal(get('forfeitOf()'), 'dares', 'the first screen already shows dares');
  assert.equal(get(`stakesOf(DRAFT)`), 'gentle');
  assert.equal(get(`stakesOf(Object.assign({}, DRAFT, { stakes: 'bold' }))`), 'gentle');
  assert.deepEqual(plain(get('[10, 15, 30, 45, 50, 60].map(pace)')), [15, 25, 45, 70, 75, 90]);
  assert.equal(get('backOut()'), 1);
  // a running show keeps its room, whatever the first screen is changed to afterwards
  get(`S = newGame(${names(8)}, DRAFT); DRAFT.audience = 'friends'`);
  assert.equal(get('audienceOf()'), 'kids'); assert.equal(get('forfeitOf()'), 'dares'); assert.equal(get('pace(60)'), 90);
});

test('a children\'s night never draws a game that steps aside, for any table, and still fills every turn', () => {
  const get = game();
  const out = plain(get('KIDS_OUT')), sauce = plain(get('NEEDS_SAUCE')), all = plain(get('Object.keys(TYPES)'));
  for (const k of out.concat(sauce)) assert.ok(all.includes(k), k + ' should be a game');
  assert.deepEqual(plain(get(`asideFor('sauce', 'kids')`)).sort(), sauce.concat(out).sort());
  // the games built on taking a prize, voting someone out, a secret role or an old saying are the ones that go
  for (const k of ['thief', 'split', 'move', 'transfer', 'council', 'spy', 'drawspy', 'proverb', 'emoji', 'exile']) assert.ok(out.includes(k), k);
  get(`DRAFT.audience = 'kids'`);
  let seen = new Set();
  for (let seed = 1; seed <= 60; seed++) for (const [n, passes] of [[4, 2], [6, 3], [9, 2], [10, 3], [12, 3], [14, 3]]) {
    const r = plain(get(`buildPlan(${n}, ${passes}, 90, ${seed % 2 === 0}, seeded(${seed}), aside())`));
    assert.equal(r.plan.length, n * passes, `${n} players × ${passes}`);
    for (const t of r.plan) { assert.ok(!out.includes(t) && !sauce.includes(t), `seed ${seed}: «${t}» came up on a children's night`); seen.add(t); }
    assert.equal(r.plan[r.plan.length - 1], 'fate', 'the last door keeps its place');
  }
  assert.ok(seen.size >= 25, 'a children\'s night should still have variety: ' + seen.size + ' different games');
  assert.ok(seen.has('charades') && seen.has('forehead'), 'the centrepieces that stay');
  // a late guest's extra turns are covered from the same games
  get(`S = newGame(${names(6)}, DRAFT); S.plan = S.plan.slice(0, 4); S.played = 0`);
  for (let i = 0; i < 40; i++) { get(`S.plan.length = 4; ensureCoverage()`); for (const t of plain(get('S.plan'))) assert.ok(!out.includes(t) && !sauce.includes(t), t); }
  // the same tables on a family night do meet those games
  get(`S = null; DRAFT.audience = 'family'`);
  seen = new Set();
  for (let seed = 1; seed <= 60; seed++) for (const t of plain(get(`buildPlan(10, 3, 90, false, seeded(${seed}), aside()).plan`))) seen.add(t);
  for (const k of ['thief', 'split', 'council', 'drawspy', 'transfer']) assert.ok(seen.has(k), k + ' should come up on a family night');
});

test('among friends: shorter clocks and the top stakes to start from, which the operator may lower', () => {
  const get = game();
  assert.deepEqual(plain(get('STAKES_FOR')), { kids: 'gentle', family: 'fair', friends: 'bold' });
  get(`DRAFT.audience = 'friends'`);
  assert.deepEqual(plain(get('[10, 15, 30, 45, 50, 60].map(pace)')), [10, 10, 25, 35, 40, 50]);
  assert.equal(get('backOut()'), 3);
  assert.equal(get('forfeitOf()'), 'sauce', 'friends keep the sauce unless the house has none');
  const lowered = plain(get(`newGame(${names(9)}, ${draft({ audience: 'friends', stakes: 'fair' })})`));
  assert.equal(lowered.stakes, 'fair'); assert.equal(lowered.noCut, false); assert.equal(lowered.audience, 'friends');
  assert.deepEqual(plain(get('aside()')), []);
});

test('the estimate follows the room: longer with children, a little shorter among friends', () => {
  const get = game();
  const est = room => get(`(DRAFT.audience = '${room}', buildPlan(10, 3, 200, false, seeded(7), []).est)`);
  const plan = JSON.stringify(plain(get(`buildPlan(10, 3, 200, false, seeded(7), []).plan`)));
  const same = room => get(`(DRAFT.audience = '${room}', planEst(${plan}, 3, false, 1))`);
  assert.ok(same('kids') > same('family') && same('family') > same('friends'), `${same('kids')} > ${same('family')} > ${same('friends')}`);
  assert.ok(est('kids') > 0 && est('friends') > 0);
});

test('a pack may carry lists for a room, held to the same rules as its own', () => {
  assert.deepEqual(ROOMS, ['kids', 'friends']);
  const base = packs['en-family'], with_ = a => Object.assign({}, base, { id: 'probe', audiences: a });
  const said = a => checkPack(with_(a), packs).join('\n');
  assert.equal(said({ kids: { forfeits: base.audiences.kids.forfeits } }), '');
  assert.match(said({ teens: {} }), /"teens", which is not a room the game knows\. The rooms are: kids, friends/);
  assert.match(said({ kids: { forfiets: ['a'] } }), /for "kids", the list "forfiets" is not one the game knows\. Did you mean "forfeits"\?/);
  assert.match(said({ kids: { forfeits: ['one', 'two'] } }), /for "kids", the list "forfeits" needs at least 12 entries and has 2/);
  assert.match(said({ friends: { dares: Array(8).fill('same') } }), /for "friends", the list "dares" has "same" twice/);
  assert.match(said({ kids: { taboo: [{ w: 'x', x: ['a'] }] } }), /for "kids", the list "taboo", entry 1: needs the word "w" and exactly three forbidden words/);
  assert.match(said([]), /"audiences" should be in curly brackets/);
  assert.match(said({ kids: [] }), /"audiences", "kids": should hold lists by name/);
});

test('every pack that stands alone carries lists for both rooms; a pack that builds on one inherits them', () => {
  for (const p of Object.values(packs).filter(p => !p.base)) for (const r of ROOMS) {
    const own = (p.audiences || {})[r] || {};
    for (const k of ['forfeits', 'dares', 'likely', 'five', 'yesno', 'truthTopics']) assert.ok(own[k], `${p.id} needs a "${k}" list for ${r}: it is what the room changes most`);
  }
  // a list written for the room outranks a list written for everyone, whichever of the two packs holds it
  const kids = resolveRoom(packs['en-canada'], packs, 'kids');
  assert.deepEqual(kids.five, packs['en-canada'].audiences.kids.five, 'its own');
  assert.deepEqual(kids.forfeits, packs['en-family'].audiences.kids.forfeits, 'from the pack it builds on');
  assert.ok(packs['en-canada'].lists.forfeits, 'the Canadian pack has wheel dares of its own for a family night');
  const b = bundle(packs);
  assert.deepEqual(Object.keys(b['en-canada'].aud).sort(), ['friends', 'kids']);
  assert.deepEqual(b['fa-bahar'].aud.kids.forfeits, packs['fa-family'].audiences.kids.forfeits);
  for (const id of Object.keys(b)) for (const r of ROOMS) for (const k of Object.keys((b[id].aud || {})[r] || {})) assert.ok(LISTS[k], `${id}/${r}/${k}`);
});

test('the games draw from the room\'s lists, in each language, and go back to the pack\'s own', () => {
  for (const [lang, pack, other] of [['en', 'en-family', 'en-canada'], ['fa', 'fa-family', 'fa-bahar']]) {
    const get = game(lang);
    const data = (room, id) => plain(get(`(S = null, DRAFT.pack = '${id}', DRAFT.audience = '${room}', applyPack(), ({ forfeits: DATA.forfeits, five: DATA.five, charades: DATA.charades, flies: DATA.flies.length }))`));
    const own = packs[pack];
    assert.deepEqual(data('kids', pack).forfeits, own.audiences.kids.forfeits, lang);
    assert.deepEqual(data('friends', pack).forfeits, own.audiences.friends.forfeits, lang);
    assert.deepEqual(data('family', pack).forfeits, own.lists.forfeits, lang + ': back to the pack\'s own');
    assert.equal(data('kids', pack).flies, own.lists.flies.length, 'a list the room does not replace stays');
    // the pack that builds on it: its own room lists first, then the base's room lists, then its own
    const k = data('kids', other);
    assert.deepEqual(k.forfeits, own.audiences.kids.forfeits, other);
    if (other === 'en-canada') { assert.deepEqual(k.five, packs[other].audiences.kids.five); assert.deepEqual(k.charades, packs[other].audiences.kids.charades); }
    assert.deepEqual(data('family', other).forfeits, (packs[other].lists.forfeits || own.lists.forfeits), other + ' on a family night');
    // a dare for the wheel is drawn from the room's list
    get(`DRAFT.audience = 'kids'; DRAFT.pack = '${pack}'; applyPack(); S = newGame(${names(6)}, DRAFT)`);
    for (let level = 1; level <= 11; level++) assert.ok(own.audiences.kids.forfeits.includes(get(`dareAt(${level})`)), lang + ' level ' + level);
    assert.equal(get('dareAt(1)'), own.audiences.kids.forfeits[0], 'the mildest first');
  }
});

test('the limits are the same in every room: nothing in any list for any room crosses them', () => {
  // a guard, not a judge: words that would mean a list had drifted towards drinking, sex, or mocking a body, an accent, money, faith or politics
  const banned = {
    en: /\b(beer|wine|vodka|whisk(e)?y|tequila|drunk|shots?|hangover|sexy?|naked|strip|kiss(es|ing)?|flirt|crush|ex(es)?|boyfriend|girlfriend|fat|ugly|bald|old people|accent|salary|rent|debt|diet|god|pray(er)?|church|mosque|religio\w*|election|vote for|president|prime minister|politic\w*)\b/i,
    fa: /(^|[^\u0600-\u06FF])(مشروب|آبجو|شراب|مست|سکس|لخت|بوس|بوسه|لاس|چاق|زشت|کچل|لهجه|بدهی|رژیم|خدا|نماز|مسجد|کلیسا|مذهب|انتخابات|رئیس‌جمهور|سیاست)(?![\u0600-\u06FF])/
  };
  const sauce = { en: /\bsauces?\b|\bspicy\b/i, fa: /سس/ };
  // the guard itself: it catches the word, and not a longer word that happens to contain it
  assert.ok(banned.fa.test('با لهجه‌ی یک شهرِ دیگر حرف بزن')); assert.ok(!banned.fa.test('خوابِ زمستانی')); assert.ok(!banned.fa.test('خداحافظی کن'));
  assert.ok(banned.en.test('Take a shot.')); assert.ok(banned.en.test('Do your best accent')); assert.ok(!banned.en.test('a snapshot of the exam')); assert.ok(!banned.en.test('an excellent parent'));
  for (const p of Object.values(packs)) for (const r of ROOMS) for (const [k, list] of Object.entries((p.audiences || {})[r] || {})) {
    const lang = p.lang || 'fa';
    for (const x of list) {
      const text = typeof x === 'string' ? x : JSON.stringify(x);
      assert.ok(!banned[lang].test(text), `${p.id}, ${r}, ${k}: «${text}» crosses a limit that holds in every room`);
      if (r === 'kids') assert.ok(!sauce[lang].test(text), `${p.id}, kids, ${k}: «${text}» names the sauce; there is none with children at the table`);
    }
  }
  // the wheel's own dares for a family night are held to it too (one of the first night's asked for another city's accent)
  for (const p of Object.values(packs)) for (const k of ['forfeits', 'dares', 'likely']) for (const x of p.lists[k] || []) assert.ok(!banned[p.lang || 'fa'].test(x), `${p.id}, ${k}: «${x}»`);
});

test('on a night without sauce the entries that name it step aside, in every pack and room, and every list stays long enough', () => {
  let stepped = 0;
  for (const [lang, ids] of [['fa', ['fa-family', 'fa-bahar']], ['en', ['en-family', 'en-canada']]]) {
    const get = game(lang);
    const named = t => (lang === 'fa' ? /سس/ : /\bsauces?\b/i).test(JSON.stringify(t));
    for (const id of ids) for (const room of ['kids', 'family', 'friends']) {
      const own = plain(get(`listsFor('${id}', '${room}', 'sauce')`)), free = plain(get(`listsFor('${id}', '${room}', 'dares')`));
      assert.deepEqual(plain(get(`listsFor('${id}', '${room}')`)), own, 'a night with sauce draws from the lists as they are written');
      assert.deepEqual(free.forfeits, own.forfeits, 'the wheel\'s dares are the forfeit itself and are never filtered');
      for (const [key, [kind, min]] of Object.entries(LISTS)) {
        const groups = kind === 'groups' ? Object.values(free[key]) : [free[key]];
        for (const g of groups) for (const entry of g) assert.ok(!named(entry), `${id}, ${room}, ${key}: «${JSON.stringify(entry)}» names the sauce on a night without it`);
        if (kind === 'groups') { assert.ok(groups.length >= min, `${id}, ${room}: ${key} keeps its groups`); for (const g of groups) assert.ok(g.length >= 10, `${id}, ${room}: a group of ${key} is left with ${g.length}`); }
        else assert.ok(free[key].length >= min, `${id}, ${room}: ${key} is left with ${free[key].length} of the ${min} it needs`);
        if (kind !== 'groups') stepped += own[key].length - free[key].length;
      }
    }
  }
  // the first night's own pack has such entries (a thing to guess, a word to act out, a sentence to lip-read, a question), so the rule is exercised
  assert.ok(stepped >= 4, 'entries stepped aside: ' + stepped);
  // a list that loses nothing is not copied: it stays the pack's own list (the room's lists never name the sauce, so all of them do)
  for (const [lang, id] of [['fa', 'fa-family'], ['en', 'en-family']]) {
    const g = game(lang);
    for (const room of ROOMS) assert.equal(g(`Object.keys(PACKS['${id}'].aud.${room}).every(k => listsFor('${id}', '${room}', 'dares')[k] === PACKS['${id}'].aud.${room}[k])`), true, `${id}, ${room}: the room's lists are used as they are`);
    assert.equal(g(`listsFor('${id}', 'family', 'dares').drawWords === PACKS['${id}'].lists.drawWords`), true, id + ': a group of lists that loses nothing stays the same too');
  }
  assert.equal(game('fa')(`listsFor('fa-family', 'family', 'dares').charades === PACKS['fa-family'].lists.charades`), false, 'and a list that loses an entry is a shorter copy');
  // and the game really draws from the filtered lists: a show of dares on that pack never holds one, a show with sauce still does
  const get = game('fa');
  get(`S = newGame(${names(6)}, ${draft({ forfeit: 'dares', pack: 'fa-family' })}); applyPack()`);
  assert.ok(!/سس/.test(JSON.stringify(plain(get('({ a: DATA.charades, b: DATA.whoThings, c: DATA.lips, d: DATA.yesno })')))));
  get(`S = newGame(${names(6)}, ${draft({ forfeit: 'sauce', pack: 'fa-family' })}); applyPack()`);
  assert.ok(/سس/.test(JSON.stringify(plain(get('DATA.charades')))), 'a night with sauce keeps its in-jokes');
});
