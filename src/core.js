'use strict';
/* ===== Helpers ===== */
/* A number in the digits of the language on screen (lang/<code>.json gives the digits and the decimal mark). A negative number gets a true
   minus sign, and in right-to-left text is wrapped so that the minus stays in front of its digits. The name is from the first, Persian, night. */
const DIGITS = LANGS[LANG].digits || '0123456789', POINT = LANGS[LANG].decimal || '.';
const fa = x => { const raw = String(x), s = raw.replace(/\d/g, d => DIGITS[d]).replace(/\./g, POINT); return !/^-\d/.test(raw) ? s : RTL ? '\u2066\u2212' + s.slice(1) + '\u2069' : '\u2212' + s.slice(1); };
/* The arrow from one thing to the next, pointing the way the page reads. */
const ARROW = RTL ? ' \u2190 ' : ' \u2192 ';
const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function add(e, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false || k === '') continue;
    e.append(k.nodeType ? k : document.createTextNode(DARES ? unsauce(String(k)) : String(k)));
  }
  return e;
}
/* ===== Forfeits: hot sauce, or dares for a house with no sauce in it =====
   The game was written around a sauce wheel. With dares, the wheel stays and each number is a dare from the pack's list, mildest first.
   Every text passes through add() above, so the sauce's words are changed in one place; a text that starts with RAW is left alone.
   Which words become which is the language's own business: the "dares" list in lang/<code>.json, most specific phrase first.
   A Latin word is only matched whole (sauce, not saucepan) and keeps its capital; a Persian phrase is matched with or without
   its short-vowel marks, and with a half-space typed either way. */
let DARES = false;
const RAW = '\u2060', NEEDS_SAUCE = ['deal', 'auction', 'taste'];
const SAUCE_WORDS = (LANGS[LANG].dares || []).map(([from, to]) => {
  const body = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\u064B-\u0652]/g, '$&?').replace(/\u200c/g, '[\u200c ]?');
  return [new RegExp((/^[A-Za-z]/.test(from) ? '(^|[^A-Za-z])' : '()') + '(' + body + ')' + (/[A-Za-z]$/.test(from) ? '(?![A-Za-z])' : ''), 'gi'), to];
});
/* Text that is put on the screen, or handed to the host, without going through add(): reworded the same way on a night without sauce. */
const worded = t => (DARES ? unsauce(String(t)) : String(t));
const unsauce = t => t.charAt(0) === RAW ? t : SAUCE_WORDS.reduce((x, r) => x.replace(r[0], (m, pre, hit) => pre + (/^[A-Z]/.test(hit) ? r[1].charAt(0).toUpperCase() + r[1].slice(1) : r[1])), t);
/* ===== The room: who is at the table tonight =====
   It sets the tone of the night: the forfeits, the clocks, which games come up, the words they are played with and the host's manner.
   «family» is how the game has always behaved. With children at the table there is no hot sauce at all, the stakes are the gentlest,
   clocks are longer and the harsher games step aside. Among friends clocks are shorter and the content is cheekier.
   The limits are the same in every room: forfeits are voluntary, and nothing teases a person rather than a choice. */
const AUDIENCES = ['kids', 'family', 'friends'];
const audienceOf = () => { const a = S ? S.audience : DRAFT.audience; return AUDIENCES.includes(a) ? a : 'family'; };
/* Games a children's table skips: the ones built on taking someone's prize, voting someone out, bluffing a secret role or finishing
   an old saying. («exile» is the optional card that bars a player from the final.) */
const KIDS_OUT = ['split', 'council', 'thief', 'move', 'transfer', 'spy', 'drawspy', 'proverb', 'emoji', 'exile'];
/* The games that do not come up tonight: the ones about the sauce itself on a night without it, and the ones a children's table skips. */
const asideFor = (forfeit, audience) => (forfeit === 'dares' || audience === 'kids' ? NEEDS_SAUCE : []).concat(audience === 'kids' ? KIDS_OUT : []);
const aside = () => asideFor(forfeitOf(), audienceOf());
/* Clocks follow the room, to the nearest five seconds. A clock that is the point of its game (ten seconds for three answers, the minute
   everyone counts in their head) is never passed through here. */
const CLOCK = { kids: 1.5, family: 1, friends: 0.8 };
const pace = sec => { const f = CLOCK[audienceOf()] || 1; return f === 1 ? sec : Math.max(5, Math.round(sec * f / 5) * 5); };
/* What backing out of a forfeit costs, in stars. A child who would rather not do a dare pays one. */
const backOut = () => (audienceOf() === 'kids' ? 1 : 3);
const forfeitOf = () => (audienceOf() === 'kids' || (S ? S.forfeit : DRAFT.forfeit) === 'dares' ? 'dares' : 'sauce');
const dareAt = level => { const f = DATA.forfeits, n = S ? S.sauceMax : f.length; return f[Math.round((Math.max(1, Math.min(n, level)) - 1) / Math.max(1, n - 1) * (f.length - 1))]; };
/* ===== Content packs: the lists of the pack in use are the lists the games draw from ===== */
/* A pack is written in one language, and the first screen offers the packs of the language on screen. The pack a new night starts from is
   the first of them; where a language has a pack for one country (en-canada), a laptop whose clock is set to that country starts from it. */
const ZONE = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })();
const CANADA_ZONES = ['America/St_Johns', 'America/Halifax', 'America/Glace_Bay', 'America/Moncton', 'America/Goose_Bay', 'America/Blanc-Sablon', 'America/Toronto', 'America/Montreal', 'America/Nipigon', 'America/Thunder_Bay', 'America/Iqaluit', 'America/Pangnirtung', 'America/Atikokan', 'America/Winnipeg', 'America/Rainy_River', 'America/Resolute', 'America/Rankin_Inlet', 'America/Regina', 'America/Swift_Current', 'America/Edmonton', 'America/Cambridge_Bay', 'America/Yellowknife', 'America/Inuvik', 'America/Creston', 'America/Dawson_Creek', 'America/Fort_Nelson', 'America/Whitehorse', 'America/Dawson', 'America/Vancouver', 'Canada/Atlantic', 'Canada/Central', 'Canada/Eastern', 'Canada/Mountain', 'Canada/Newfoundland', 'Canada/Pacific', 'Canada/Saskatchewan', 'Canada/Yukon'];
const IN_CANADA = zone => CANADA_ZONES.includes(zone == null ? ZONE : zone);
/* The countries a pack can call home, by the time zones a laptop there is set to. Nothing is looked up: the laptop's own clock says where it is. */
const HOMES = { CA: CANADA_ZONES };
const AT_HOME = (code, zone) => !!HOMES[code] && HOMES[code].includes(zone == null ? ZONE : zone);
const packsHere = () => Object.keys(PACKS).filter(id => PACKS[id].lang === LANG);
const firstPack = zone => { const mine = packsHere(), home = mine.find(id => PACKS[id].home && AT_HOME(PACKS[id].home, zone)); return home || mine.find(id => !PACKS[id].home) || mine[0] || Object.keys(PACKS)[0]; };
let PACK_ON = firstPack() + '/family/sauce';
Object.assign(DATA, PACKS[firstPack()].lists);
const packOf = () => { const id = S ? S.pack : DRAFT.pack; return PACKS[id] && PACKS[id].lang === LANG ? id : firstPack(); };
/* The lists the games draw from tonight: the pack's own, with the lists it carries for this room laid over them.
   On a night without sauce, an entry that names the sauce steps aside with it: a word to act out or a sentence to lip-read about the sauce
   belongs to a house that has some. The wheel's own dares (forfeits) are the night's forfeit and are never filtered. */
const namesSauce = x => { const t = typeof x === 'string' ? x : JSON.stringify(x); return unsauce(t) !== t; };
const sauceFree = lists => {
  // a list that loses nothing stays the pack's own list, the very same one
  const keep = v => { if (!Array.isArray(v)) return v; const left = v.filter(x => !namesSauce(x)); return left.length === v.length ? v : left; };
  const groups = v => { const o = {}; let changed = false; for (const g in v) { o[g] = keep(v[g]); if (o[g] !== v[g]) changed = true; } return changed ? o : v; };
  const out = {};
  for (const k in lists) { const v = lists[k]; out[k] = k === 'forfeits' ? v : Array.isArray(v) ? keep(v) : v && typeof v === 'object' ? groups(v) : v; }
  return out;
};
const listsFor = (id, audience, forfeit) => { const lists = Object.assign({}, PACKS[id].lists, (PACKS[id].aud || {})[audience] || {}); return forfeit === 'dares' ? sauceFree(lists) : lists; };
function applyPack() { const id = packOf(), on = id + '/' + audienceOf() + '/' + forfeitOf(); if (on !== PACK_ON) { Object.assign(DATA, listsFor(id, audienceOf(), forfeitOf())); PACK_ON = on; } }
/* h('div', {class:'x', onclick:fn}, ...children). Text always goes in as text nodes, never as markup. */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') { for (const s in v) { if (s.startsWith('--')) e.style.setProperty(s, v[s]); else e.style[s] = v[s]; } }
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else if (k === 'checked') e.checked = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  return add(e, kids);
}
/* Replace an element's children. Unlike replaceChildren, empty values are skipped instead of printed. */
function setKids(e, ...kids) { e.replaceChildren(); return add(e, kids); }
const btn = (label, fn, kind) => h('button', { class: 'btn ' + (kind || ''), type: 'button', onclick: fn }, label);
/* A button with a keyboard key. The key is printed on it so the operator never has to guess. */
const KEYCAP = { Space: 'Space', Enter: 'Enter', KeyN: 'N', KeyS: 'S', KeyP: 'P', KeyE: 'E' };
function kbtn(label, fn, kind, key) {
  const b = btn(label, fn, kind);
  if (key) { b.dataset.key = key; b.append(h('kbd', {}, KEYCAP[key] || key)); }
  return b;
}
const rules = items => h('ul', { class: 'rules' }, items.map(t => h('li', {}, t)));
const big = t => h('p', { class: 'bigtext' }, t);
const OK = [{ k: 'ok', label: 'ادامه', kind: 'primary' }];

/* ===== State ===== */
const DKEY = 'shab24-draft-v2';
const keyFor = reh => reh ? 'shab24-rehearsal-v3' : 'shab24-live-v3';
let S = null;            // the running show
let VIEW = 'main';       // 'main' (the TV), 'dealer' (the one phone passed round), 'seat' (a guest's own phone)
/* The walls the layout can draw: doors, columns, rows. */
const WALLS = [[12, 4, 3], [15, 5, 3], [18, 6, 3], [20, 5, 4], [24, 6, 4], [28, 7, 4], [32, 8, 4], [36, 9, 4], [40, 8, 5], [45, 9, 5], [50, 10, 5]];
const gridOf = n => { const w = WALLS.find(x => x[0] === n); return w ? [w[1], w[2]] : [8, Math.ceil(n / 8)]; };
/* The wall sizes itself to the table: every choice gets a door, about a quarter of the wall stays shut, and a late guest still fits. */
const wallFor = picks => (WALLS.find(w => w[0] >= Math.max(picks + 3, Math.ceil(picks * 1.25))) || WALLS[WALLS.length - 1])[0];
/* wall: 0 means "size it for me"; any other number is the host's own choice. */
const wallOf = (d, players) => d.wall || wallFor(Math.max(4, players) * d.passes);
let DRAFT = { v: 3, text: '', exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 0, minutes: 90, mix: 'short', stakes: 'fair', theme: '', occasion: '', pack: '', forfeit: 'sauce', audience: 'family', rehearsal: false };
/* How much protection the night gives. «ملایم» keeps every protection of the first night; each step up takes some away.
   Forfeits stay voluntary at every level, and nobody's stars are ever stopped at zero. */
const STAKES = {
  gentle: { name: 'ملایم', spare: true, shields: true, reserve: true, empty: 2, miss: 1, says: 'بیشترین محافظت: کسی دو بار پشتِ هم هدف نمی‌شود، راه‌های دفاع کار می‌کند و آخرِ شب هیچ‌کس بی‌کادو نمی‌ماند.' },
  fair: { name: 'جدی', spare: false, shields: true, reserve: true, empty: 1, miss: 1, says: 'راه‌های دفاع کار می‌کند و هیچ‌کس بی‌کادو نمی‌ماند؛ ولی می‌شود یک نفر را چند بار پشتِ هم هدف گرفت.' },
  bold: { name: 'بی‌رحم', spare: false, shields: false, reserve: false, empty: 0, miss: 2, says: 'بدونِ دفاع و بدونِ تضمینِ کادو: هر چه بردی می‌تواند از دستت برود.' }
};
/* A show saved before this setting existed keeps the rules it started with. */
const stake = () => STAKES[(S && S.stakes) || 'gentle'] || STAKES.gentle;
/* The stakes a room starts from. With children it is the gentlest and stays there; friends start at the top and may come down. */
const STAKES_FOR = { kids: 'gentle', family: 'fair', friends: 'bold' };
const stakesOf = d => (d.audience === 'kids' ? 'gentle' : STAKES[d.stakes] ? d.stakes : 'fair');
const UNDO = [];
let TX = null;           // an open card: nothing is saved or undoable piecemeal until it commits
let LAST = null;         // the last saved state, as JSON
let STORE_OK = true;     // false when the browser will not keep data
let CUES = true;         // show the host line on cards

function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
function fetchStore(k) { try { const t = localStorage.getItem(k); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
function persist() {
  if (TX) return;
  LAST = S ? JSON.stringify(S) : null;
  const ok = store(keyFor(S ? S.rehearsal : DRAFT.rehearsal), S);
  if (S) STORE_OK = ok;
}
function pushUndo(snap) { UNDO.push(snap); if (UNDO.length > 40) UNDO.shift(); }
function mutate(fn) { if (!TX) pushUndo(JSON.stringify(S)); fn(); persist(); render(); }
/* A card is one transaction: finishing it is one undo step, closing it early puts everything back. */
function begin() { if (!TX) TX = { snap: JSON.stringify(S) }; }
function commit() { if (!TX) return; pushUndo(TX.snap); TX = null; persist(); }
function rollback() { if (!TX) return; S = JSON.parse(TX.snap); TX = null; persist(); render(); }
function undo() {
  closeAllModals();
  if (TX) { rollback(); return; }
  if (!UNDO.length) return;
  S = JSON.parse(UNDO.pop()); persist(); render();
}

const P = id => S.players.find(p => p.id === id);
const turnP = () => P(S.queue[0]) || S.players[0];
const giftsOf = id => S.gifts.filter(g => g.owner === id);
const freeGifts = () => S.gifts.filter(g => g.owner == null);
const tribeOf = p => DATA.tribes[p.tribe];
const tName = t => DATA.tribes[t].emoji + ' ' + DATA.tribes[t].name;
const members = t => S.players.filter(p => p.tribe === t);
const tribeAvg = t => { const m = members(t); return m.length ? m.reduce((a, p) => a + p.stars, 0) / m.length : 0; };
const liveTribes = () => [...Array(S.T).keys()].filter(t => members(t).length);
/* Penalties always count: stars can go below zero. Spending is different, and needs stars in hand. */
function addStars(pid, n) { mutate(() => { P(pid).stars += n; }); }
const canSpend = (p, n) => p.stars >= (n || 1);

/* ----- turns: complete passes in seating order, with a ledger of picks per player ----- */
const picksLeft = () => S.players.reduce((a, p) => a + Math.max(0, S.passes - p.picks), 0);
const picksDone = () => S.players.reduce((a, p) => a + p.picks, 0);
const doorsLeft = () => S.doors.filter(d => !d.done).length;
function buildQueue() {
  const q = [], extra = [];
  S.players.forEach(p => { const owe = (S.pass + 1) - p.picks; if (owe > 0) q.push(p.id); for (let k = 1; k < owe; k++) extra.push(p.id); });
  S.queue = q.concat(extra);   // make-up picks of a late arrival come at the end of the pass
}
function usePick(pid) { const p = P(pid); if (p) p.picks++; const i = S.queue.indexOf(pid); if (i >= 0) S.queue.splice(i, 1); }
/* The schedule must always cover every pick still owed. */
function ensureCoverage() {
  const quick = ['five', 'gold', 'who', 'memory', 'fate', 'luck', 'estimate', 'dare', 'fragments', 'twister', 'poker', 'meld', 'famil'];
  while (S.plan.length - S.played < picksLeft()) {
    const recent = S.plan.slice(-4);
    S.plan.push(S.rehearsal ? REHEARSAL[S.plan.length % REHEARSAL.length] : pick(quick.filter(t => !recent.includes(t) && !aside().includes(t))));
  }
}
/* What a card costs on a real night. MIN is the play itself; a room also needs time to settle, explain and laugh.
   The pace is this laptop's own correction, learned from the nights it has run. */
const ROOM = { factor: 1.1, perCard: 0.6, brief: 4, standings: 1.5, twists: 5, final: 16 };
const PACEKEY = 'shab24-pace';
const paceOf = () => { const v = fetchStore(PACEKEY); return typeof v === 'number' && v >= 0.8 && v <= 1.6 ? v : 1; };
const playMinutes = (plan, short) => plan.reduce((a, t) => a + ((short && MIN_SHORT[t]) || MIN[t] || 2), 0);
/* A children's table needs longer to settle and explain, and its clocks are longer; friends move a little faster. */
const ROOM_PACE = { kids: 1.15, family: 1, friends: 0.95 };
const planMinutes = (plan, short, pace) => (playMinutes(plan, short) * ROOM.factor + ROOM.perCard * plan.length) * (pace == null ? paceOf() : pace) * (ROOM_PACE[audienceOf()] || 1);
/* The play alone. The compact pace trims the running order against this, exactly as on the first night. */
const playEst = (plan, passes, short) => Math.round(3 + playMinutes(plan, short) + (passes > 1 ? 2 : 0) + 4 + 15);
/* The whole evening, honestly: the briefing, every card with the room around it, a look at the standings after each round, the twists and the final. */
const planEst = (plan, passes, short, pace) => Math.round(ROOM.brief + planMinutes(plan, short, pace) + ROOM.standings * passes + ROOM.twists - (audienceOf() === 'kids' ? 3 : 0) + ROOM.final);
/* After a real night, this laptop's correction moves halfway towards what the night showed. Short or absurd runs teach nothing. */
function learnPace(actualMin, plan, passes, short) {
  const base = planEst(plan, passes, short, 1);
  if (!(actualMin >= 25 && actualMin <= 360) || plan.length < 8 || !(base > 0)) return paceOf();
  store(PACEKEY, Math.round(Math.min(1.6, Math.max(0.8, 0.5 * paceOf() + 0.5 * (actualMin / base))) * 100) / 100);
  return paceOf();
}
const hoursText = min => { min = Math.max(0, Math.round(min)); const hh = Math.floor(min / 60), m = min % 60; return min < 1 ? 'کمتر از یک دقیقه' : (hh ? fa(hh) + ' ساعت' + (m ? ' و ' : '') : '') + (m ? fa(m) + ' دقیقه' : ''); };
/* A small seeded generator: the estimate on the first screen stays steady while each real show is drawn at random. */
function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Draw the running order for one show. Every new show is different: each pass takes its fixed anchors plus a random handful
   from its own pool, in random order. The shape of the evening stays: three easy openers, the centrepieces in their places,
   and one last choice at the very end. The compact pace trades the longest side cards for quick ones until the evening fits. */
function buildPlan(count, passes, target, short, rand, avoid) {
  rand = rand || Math.random; avoid = avoid || [];
  const allowed = t => !avoid.includes(t);
  const ri = n => Math.floor(rand() * n);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const seen = new Set(), parts = [], quick = QUICK.filter(allowed);
  for (let i = 0; i < passes; i++) {
    const kind = i === 0 ? 'first' : (i === passes - 1 && passes >= 3 ? 'last' : 'middle');
    const centre = (kind === 'first' ? [['charades', 0.7]] : kind === 'middle' ? [['drawspy', 0.3], ['forehead', 0.75]] : []).filter(c => allowed(c[0]));
    const tail = i === passes - 1 ? ['fate'] : [];
    const need = Math.max(0, count - centre.length - tail.length);
    const anchors = ANCHOR[kind].filter(allowed).slice(0, need), rest = mix(POOL[kind].filter(t => allowed(t) && !anchors.includes(t)));
    const reg = anchors.concat(rest.filter(t => !seen.has(t)), rest.filter(t => seen.has(t))).slice(0, need);
    while (reg.length < need) reg.push(quick[ri(quick.length)]);
    reg.forEach(t => seen.add(t));
    parts.push({ kind, centre, tail, reg });
  }
  const est = () => playEst(parts.reduce((a, p) => a.concat(p.reg, p.centre.map(c => c[0]), p.tail), []), passes, short);
  if (short) for (let guard = 0; guard < 40 && est() > target + 6; guard++) {
    let best = null;
    parts.forEach(p => p.reg.forEach((t, k) => { const m = MIN[t] || 2; if (m > 1.8 && !ANCHOR[p.kind].includes(t) && (!best || m > best.m)) best = { p, k, m }; }));
    if (!best) break;
    const opts = quick.filter(t => !best.p.reg.includes(t));
    best.p.reg[best.k] = opts.length ? opts[ri(opts.length)] : 'gold';
  }
  let plan = [];
  parts.forEach(p => {
    let reg = mix(p.reg);
    if (p.kind === 'first') {            // three easy cards open the show, so the first turns teach stars and gifts
      const lead = [];
      for (let k = 0; k < reg.length && lead.length < 3; k++) if (EASY.includes(reg[k]) && !lead.includes(reg[k])) { lead.push(reg[k]); reg.splice(k, 1); k--; }
      reg = lead.concat(reg);
    }
    p.centre.forEach(c => reg.splice(Math.min(reg.length, Math.max(2, Math.round(count * c[1]) + ri(3) - 1)), 0, c[0]));
    const q = reg.indexOf('queue');      // this one needs people still waiting behind the chooser
    if (q >= 0 && q >= reg.length - 2 && reg.length > 4) { let j = 1 + ri(reg.length - 3); if (CENTRE.includes(reg[j])) j = j > 1 ? j - 1 : j + 1; [reg[q], reg[j]] = [reg[j], reg[q]]; }
    plan = plan.concat(reg, p.tail).slice(0, plan.length + count);
  });
  // never the same card twice in a row
  const locked = k => CENTRE.includes(plan[k]) || k === plan.length - 1 || k < 3;
  const fits = (j, t) => plan[j - 1] !== t && plan[j + 1] !== t;
  for (let k = 1; k < plan.length; k++) if (plan[k] === plan[k - 1]) {
    const m = locked(k) ? k - 1 : k;
    if (locked(m)) continue;
    const lo = Math.floor(m / count) * count, hi = Math.min(plan.length, lo + count);
    for (let tries = 0; tries < 40; tries++) {
      const j = lo + ri(hi - lo);
      if (j === m || Math.abs(j - m) === 1 || locked(j) || plan[j] === plan[m]) continue;
      if (fits(m, plan[j]) && fits(j, plan[m])) { [plan[m], plan[j]] = [plan[j], plan[m]]; break; }
    }
  }
  return { plan, est: planEst(plan, passes, short) };
}
/* A rehearsal walks through the same four mechanics in a fresh order each time. */
function rehearsalPlan(total) {
  const bag = ['gold', 'gold', 'who', 'who', 'five', 'five', 'charades'], out = [];
  while (out.length < total) { const prev = out[out.length - 1]; out.push(pick(bag.filter(t => t !== prev && !(t === 'charades' && (out.length < 2 || out.slice(-3).includes('charades')))))); }
  return out;
}

function parseNames(text) {
  const seen = new Set(), out = [];
  String(text || '').split(/[\n,،;؛]+/).forEach(s => { s = s.trim().slice(0, 18); if (s && !seen.has(s)) { seen.add(s); out.push(s); } });
  return out;
}
function newGame(names, d) {
  const room = AUDIENCES.includes(d.audience) ? d.audience : 'family';
  const wall = wallOf(d, names.length);
  const T = names.length >= 9 ? 3 : 2;
  const players = names.map((name, i) => ({ id: i + 1, name, stars: 0, sauces: 0, maxSauce: 0, shield: 0, exempt: !!d.exempt[name], tribe: 0, out: false, picks: 0, noDirect: false }));
  shuffle(players.map((_, i) => i)).forEach((pi, k) => { players[pi].tribe = k % T; });
  const total = names.length * d.passes;
  return {
    v: 3, lang: LANG, rehearsal: !!d.rehearsal, short: d.mix !== 'full', phase: 'tribes', players, T, sauceMax: d.sauces,
    gifts: Array.from({ length: d.gifts }, (_, i) => ({ n: i + 1, owner: null })),
    wall, doors: Array.from({ length: wall }, (_, i) => ({ n: i + 1, done: false, type: null, note: '' })),
    passes: d.passes, pass: 0, queue: [], minutes: d.minutes, played: 0,
    plan: d.rehearsal ? rehearsalPlan(total) : buildPlan(names.length, d.passes, d.minutes, d.mix !== 'full', null, asideFor(d.forfeit, room)).plan,
    ev: { swap: !!d.rehearsal, cut: !!d.rehearsal }, used: {}, final: null, t0: null, nextId: names.length + 1, victim: 0,
    seen: {}, log: [], briefed: !!d.rehearsal, briefStep: 0, stakes: stakesOf(d), audience: room, noCut: room === 'kids',
    theme: THEMES[d.theme] ? d.theme : themeForDate(new Date()), occasion: String(d.occasion || '').slice(0, 28),
    pack: PACKS[d.pack] && PACKS[d.pack].lang === LANG ? d.pack : firstPack(), forfeit: room === 'kids' || d.forfeit === 'dares' ? 'dares' : 'sauce'
  };
}
/* Draw an item no one has seen yet tonight. A rehearsal only ever shows placeholder material. */
function drawFrom(key, list) {
  list = list || DATA[key];
  const u = S.used[key] || (S.used[key] = []);
  let pool = list.map((_, i) => i).filter(i => !u.includes(i));
  if (!pool.length) { u.length = 0; pool = list.map((_, i) => i); }
  const i = pick(pool); u.push(i);
  if (S.rehearsal && SYNTH[key]) return SYNTH[key](u.length);
  return list[i];
}
function drawWho(pid) {
  if (S.rehearsal) return { name: drawFrom('whoFamous'), cat: 'دسته‌ی نمونه' };
  const others = S.players.filter(p => p.id !== pid);
  if (others.length >= 3 && Math.random() < 0.2) return { name: pick(others).name, cat: 'یکی از همین جمع!' };
  const c = pick([['whoFamous', 'آدمِ معروف'], ['whoChars', 'شخصیتِ قصه و فیلم'], ['whoThings', 'چیز یا خوراکی']]);
  return { name: drawFrom(c[0]), cat: c[1] };
}
/* The last person a hostile card landed on is left alone next time, when anyone else can be chosen. */
function targets(filter) {
  const all = S.players.filter(filter), soft = all.filter(p => p.id !== S.victim);
  return stake().spare && soft.length ? soft : all;
}

/* ===== Sound: tiny synthesised cues, started only from clicks ===== */
const SFX = (() => {
  let ctx = null, on = true;
  function tone(f, t, type, vol, when) {
    if (!on) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const o = ctx.createOscillator(), g = ctx.createGain(), at = ctx.currentTime + (when || 0);
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(vol || 0.14, at); g.gain.exponentialRampToValueAtTime(0.0001, at + t);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + t + 0.03);
    } catch (e) { /* audio refused: stay silent */ }
  }
  return {
    tick() { tone(880, 0.06, 'square', 0.07); },
    tock() { tone(520, 0.05, 'triangle', 0.1); },
    buzz() { tone(140, 0.7, 'sawtooth', 0.2); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.16, i * 0.11)); },
    reveal() { tone(392, 0.12, 'triangle', 0.14); tone(587, 0.28, 'triangle', 0.14, 0.12); },
    bad() { tone(196, 0.25, 'sawtooth', 0.12); tone(147, 0.45, 'sawtooth', 0.12, 0.2); },
    toggle() { on = !on; return on; },
    get on() { return on; }
  };
})();

/* ===== Modals ===== */
const modalRoot = () => document.getElementById('modals');
function openModal(content, opts) {
  opts = opts || {};
  const wrap = h('div', { class: 'modal-wrap guard' }, h('div', { class: 'modal ' + (opts.wide ? 'wide ' : '') + (opts.cls || ''), role: 'dialog', 'aria-modal': 'true' }, content));
  wrap._cleanup = [];
  // take focus off whatever opened the card, so keys act on the card and not on the door behind it
  if (document.activeElement && document.activeElement !== document.body && !modalRoot().contains(document.activeElement)) document.activeElement.blur();
  modalRoot().append(wrap);
  // a double click must never press a button on the screen that has just appeared
  setTimeout(() => wrap.classList.remove('guard'), 280);
  return wrap;
}
function closeModal(wrap) {
  if (!wrap || !wrap.isConnected) return;
  (wrap._cleanup || []).forEach(f => { try { f(); } catch (e) { /* ignore */ } });
  wrap.remove();
}
function closeAllModals() { [...modalRoot().children].forEach(closeModal); document.body.classList.remove('is-live'); }
const busy = () => !!modalRoot().firstElementChild;
const head = (kicker, title) => [kicker && h('div', { class: 'kicker' }, kicker), title && h('h2', { class: 'ctitle' }, title)];
const sayLine = t => t ? h('p', { class: 'say' }, h('b', {}, 'مجری: '), t) : null;
/* Cue lines are drawn on the TV only when the operator wants them and no host is listening on the interface. */
function paintCues() { document.body.classList.toggle('no-cues', !CUES || (typeof HOST !== 'undefined' && HOST.linked())); }

function dialog(o) {
  return new Promise(res => {
    const acts = h('div', { class: 'acts' });
    const m = openModal([head(o.kicker, o.title), sayLine(o.say), o.body && h('div', { class: 'mbody' }, o.body), acts], { wide: o.wide, cls: o.cls });
    if (o.say) m.dataset.say = worded(o.say);
    if (o.private) m.dataset.private = '1';
    (o.actions || OK).forEach(a => acts.append(btn(a.label, () => { closeModal(m); res(a.k); }, a.kind)));
  });
}
function playerBtn(p, fn) {
  return h('button', { class: 'pbtn', type: 'button', style: { '--tc': tribeOf(p).color }, onclick: fn },
    h('span', { class: 'pb-name' }, p.name),
    h('span', { class: 'pb-meta' }, tribeOf(p).emoji + ' ' + fa(p.stars) + ' ستاره'));
}
function choosePlayer(o) {
  return new Promise(res => {
    const list = o.list || S.players.filter(p => !o.filter || o.filter(p));
    const m = openModal([head(o.kicker || 'انتخاب', o.title), o.sub && h('p', { class: 'sub' }, o.sub),
      h('div', { class: 'pgrid' }, list.map(p => playerBtn(p, () => { closeModal(m); res(p.id); }))),
      (o.none || !list.length) && h('div', { class: 'acts' }, btn(o.none || 'کسی نیست؛ ادامه', () => { closeModal(m); res(null); }, 'ghost'))]);
  });
}
function chooseMany(o) {
  return new Promise(res => {
    const sel = new Set(), min = o.min || 1, max = o.max || 99;
    const ok = btn('تأیید', () => { closeModal(m); res([...sel]); }, 'primary'); ok.disabled = true;
    const list = o.list || S.players;
    const grid = h('div', { class: 'pgrid' }, list.map(p => {
      const b = playerBtn(p, () => {
        if (sel.has(p.id)) sel.delete(p.id); else if (sel.size < max) sel.add(p.id);
        b.classList.toggle('on', sel.has(p.id)); ok.disabled = sel.size < min;
      });
      return b;
    }));
    const m = openModal([head(o.kicker || 'انتخاب', o.title), o.sub && h('p', { class: 'sub' }, o.sub), grid,
      h('div', { class: 'acts' }, ok, o.none && btn(o.none, () => { closeModal(m); res([]); }, 'ghost'))]);
  });
}
function pickFrom(o) {
  return new Promise(res => {
    const m = openModal([head(o.kicker, o.title), o.sub && h('p', { class: 'sub' }, o.sub),
      h('div', { class: 'opts ' + (o.cls || '') }, o.options.map(x => h('button', { class: 'opt', type: 'button', onclick: () => { closeModal(m); res(x.k); } }, h('b', {}, x.label), x.note && h('small', {}, x.note))))], { wide: o.wide });
    if (o.private) m.dataset.private = '1';
  });
}
function pickNumber(o) {
  return new Promise(res => {
    let v = Math.min(o.max, Math.max(o.min, o.start));
    const out = h('b', { class: 'st-val' }, fa(v));
    const set = d => { v = Math.min(o.max, Math.max(o.min, v + d)); out.textContent = fa(v); };
    const m = openModal([head(o.kicker, o.title), o.sub && h('p', { class: 'sub' }, o.sub),
      h('div', { class: 'stepper big' }, btn('کمتر', () => set(-1), 'ghost'), out, btn('بیشتر', () => set(1), 'ghost')),
      h('div', { class: 'acts' }, btn('تأیید', () => { closeModal(m); res(v); }, 'primary'))]);
  });
}
function askText(o) {
  return new Promise(res => {
    const inp = h('input', { id: 'ask-text', type: 'text', maxlength: 18, placeholder: o.placeholder || '', autocomplete: 'off', 'aria-label': o.title });
    const m = openModal([head(o.kicker, o.title), h('div', { class: 'mbody' }, inp),
      h('div', { class: 'acts' }, btn('تأیید', () => { const v = inp.value.trim(); closeModal(m); res(v || null); }, 'primary'), btn('انصراف', () => { closeModal(m); res(null); }, 'ghost'))]);
    inp.focus();
  });
}

/* ===== Timer: one deadline drives both the display and the score ===== */
const fmt = s => fa(Math.floor(s / 60)) + ':' + fa(String(s % 60).padStart(2, '0'));
function makeTimer(sec, opts) {
  opts = opts || {};
  let remain = sec * 1000, total = sec * 1000, end = 0, id = null, startedAt = 0, atStart = 0, elapsed = 0, fired = false, lastSec = -1;
  const num = h('div', { class: 't-num' }), fill = h('i');
  const el = h('div', { class: 'timer', role: 'timer', 'data-sec': sec, 'data-state': 'stopped' }, num, h('div', { class: 't-bar' }, fill));
  const left = () => id ? Math.max(0, end - performance.now()) : remain;
  function paint() {
    const l = left(), s = Math.ceil(l / 1000 - 1e-6);
    num.textContent = fmt(s); fill.style.width = (100 * l / total) + '%'; el.classList.toggle('low', s <= 5);
    if (id && s !== lastSec) { if (s > 0 && s <= 5 && lastSec !== -1) SFX.tick(); lastSec = s; }
  }
  function tick() {
    if (!id) return;
    if (performance.now() >= end) {
      clearInterval(id); id = null; elapsed += atStart; remain = 0; fired = true; paint();
      el.classList.add('done'); el.dataset.state = 'ended'; SFX.buzz(); if (opts.onEnd) opts.onEnd();
      return;
    }
    paint();
  }
  function start() { if (id || remain <= 0) return; startedAt = performance.now(); atStart = remain; end = startedAt + remain; lastSec = -1; id = setInterval(tick, 100); el.dataset.state = 'running'; paint(); }
  function stop() { if (!id) return; clearInterval(id); id = null; const now = performance.now(); elapsed += Math.min(now - startedAt, atStart); remain = Math.max(0, end - now); el.dataset.state = 'stopped'; paint(); }
  paint();
  return {
    el, start, stop,
    add(n) { const run = !!id; stop(); remain = Math.max(5000, remain + n * 1000); total = Math.max(total, remain); if (run) start(); else paint(); },
    ms: () => Math.round(elapsed + (id ? Math.min(performance.now() - startedAt, atStart) : 0)),
    over: () => fired
  };
}

/* ===== The card shell: one window that a game walks through, stage by stage ===== */
const STAKE_LINE = {
  double: (name, miss) => 'این در را ' + name + ' باز کرد، پس دوبرابر بازی می‌کند: هر ستاره‌ای که در این بازی ببرد دو برابر می‌شود؛ اگر دستِ خالی بماند، ' + miss + ' می‌دهد.',
  vote: (name, miss) => 'این در را ' + name + ' باز کرد: اگر خودش هم به همان کسی اشاره کرده باشد که بیشترین رأی را آورد، دو ستاره می‌گیرد؛ وگرنه ' + miss + ' می‌دهد.',
  win: name => 'این در را ' + name + ' باز کرد: اگر خودش برنده شود، سه ستاره هم رویش می‌گیرد.',
  tribe: name => 'این در را ' + name + ' باز کرد: اگر جعبه دستِ خودش یا یکی از هم‌قبیله‌ای‌هایش بماند، دو ستاره هم می‌گیرد.'
};
function cardShell(n, meta, label, type, owner) {
  const kick = h('div', { class: 'kicker' }), ttl = h('h2', { class: 'ctitle' }), say = h('p', { class: 'say' }), body = h('div', { class: 'mbody' }), acts = h('div', { class: 'acts' });
  const flag = h('div', { class: 'live-flag', hidden: true }, 'کنترل با اپراتور · مجری ساکت');
  const timers = [];
  let dead = false, first = true;
  const guide = type && typeof GUIDE !== 'undefined' ? GUIDE[type] : null;
  /* A game opens with its rules and one worked example. The second time it comes up tonight, the example folds away. */
  function intro() {
    let list = body.querySelector('.rules');
    if (!list) { list = rules(guide.how || []); body.append(list); }
    (guide.more || []).forEach(t => list.append(h('li', {}, t)));
    // a game for the whole room: the card says, before play, what is at stake for whoever opened the door
    if (n && owner && guide.stake && STAKE_LINE[guide.stake]) list.append(h('li', { class: 'stake' }, STAKE_LINE[guide.stake](owner.name, starsWord(stake().miss))));
    if (!guide.ex) return;
    const box = h('div', { class: 'example' }, h('b', {}, 'نمونه'), h('span', { class: 'ex-text' }, guide.ex));
    if (S && S.seen && S.seen[type] > 0) { box.hidden = true; body.append(h('div', { class: 'row ex-row' }, btn('نمونه را دوباره ببینیم', function () { box.hidden = false; this.parentElement.remove(); }, 'ghost sm'))); }
    body.append(box);
  }
  const api = {
    onCancel: null,
    show(o) {
      return new Promise(res => {
        kick.textContent = worded(o.kicker || base);
        ttl.textContent = worded(o.title || meta.name);
        setKids(say); say.hidden = !o.say; wrap.dataset.say = o.say ? worded(o.say) : '';
        if (o.say) add(say, [h('b', {}, 'مجری: '), o.say]);
        setKids(body); add(body, [o.body]);
        if (first && guide && !o.plain) intro();
        first = false;
        setKids(acts, ...(o.actions || OK).map(a => kbtn(a.label, () => res(a.k), a.kind, a.key)));
        // live: the clock is running or the order matters. The operator owns the controls and the host stays quiet.
        wrap.firstElementChild.dataset.phase = o.live ? 'live' : 'talk';
        flag.hidden = !o.live; flag.textContent = worded(o.flag || 'کنترل با اپراتور · مجری ساکت'); document.body.classList.toggle('is-live', !!o.live);
        if (!o.live) { acts.classList.add('guard'); setTimeout(() => acts.classList.remove('guard'), 280); }
      });
    },
    timer(sec, opts) { const t = makeTimer(sec, opts); timers.push(t); return t; },
    cleanup(fn) { wrap._cleanup.push(fn); },
    /* a pause that never comes back if the card was closed meanwhile */
    async wait(ms) { await sleep(ms); if (dead) await new Promise(() => {}); },
    close() { closeModal(wrap); },
    cancel() { const f = api.onCancel; closeModal(wrap); if (f) f(); }
  };
  const wrap = openModal([h('button', { class: 'xbtn', type: 'button', 'aria-label': 'بستن و برگرداندنِ همه چیز', title: 'بستن و برگرداندنِ همه چیز', onclick: () => api.cancel() }, '×'), h('div', { class: 'c-ico', 'aria-hidden': 'true' }, meta.icon), flag, kick, ttl, say, body, acts], { wide: true, cls: 'card tone-' + meta.tone });
  wrap._cleanup.push(() => { dead = true; timers.forEach(t => t.stop()); document.body.classList.remove('is-live'); });
  const base = label || ((n ? 'درِ ' + fa(n) : 'بازیِ آزاد') + ' · ' + meta.name);
  return api;
}

/* ===== The sauce wheel ===== */
const heatName = (l, max) => { const r = l / max; return r <= 0.28 ? 'ملایم' : r <= 0.55 ? 'تند' : r <= 0.82 ? 'آتشین' : 'جهنمی'; };
const heatColor = (i, n) => { const t = n > 1 ? i / (n - 1) : 0; return 'hsl(' + Math.round(48 - 48 * t) + ' 86% ' + Math.round(56 - 20 * t) + '%)'; };
function spinWheel(o) {
  o = o || {};
  return new Promise(res => {
    const n = S.sauceMax, a = 360 / n, stops = [];
    for (let i = 0; i < n; i++) stops.push(heatColor(i, n) + ' ' + (i * a) + 'deg ' + ((i + 1) * a) + 'deg');
    const wheel = h('div', { class: 'wheel', style: { background: 'conic-gradient(' + stops.join(',') + ')' } });
    for (let i = 0; i < n; i++) wheel.append(h('span', { class: 'w-num', style: { transform: 'rotate(' + (i * a + a / 2) + 'deg)' } }, h('b', {}, fa(i + 1))));
    const out = h('div', { class: 'w-res' }, 'هر شماره یک سس است؛ از ملایم تا جهنمی.');
    const acts = h('div', { class: 'acts' });
    let level = 0, shown = false, iv = 0, to = 0;
    const m = openModal([head('گردونه‌ی سس', o.forName ? 'گردونه برای ' + o.forName : 'گردونه‌ی سس'), o.reason && h('p', { class: 'sub' }, o.reason),
      h('div', { class: 'wheel-box' }, h('div', { class: 'w-ptr' }), wheel, h('div', { class: 'w-hub' }, 'سس')), out, acts], { cls: 'wheelm' });
    m._cleanup.push(() => { clearInterval(iv); clearTimeout(to); });
    // the result is fixed the moment the wheel is released; the spin is only theatre and can be skipped
    function land() {
      if (shown) return; shown = true; clearInterval(iv); clearTimeout(to); SFX.reveal();
      setKids(out, h('b', { class: 'w-level' }, 'سسِ شماره‌ی ' + fa(level)), h('span', { class: 'w-heat' }, heatName(level, n)));
      setKids(acts, btn('ادامه', () => { closeModal(m); res(level); }, 'primary'));
    }
    acts.append(btn('بچرخان!', () => {
      if (level) { land(); return; }
      const t = rnd(n); level = t + 1;
      if (REDUCED) wheel.style.transition = 'none';
      wheel.style.transform = 'rotate(' + (360 * 6 + (360 - (t * a + a / 2))) + 'deg)';
      acts.firstChild.textContent = 'بایست';
      let k = 0;
      iv = setInterval(() => { SFX.tock(); if (++k > 24) clearInterval(iv); }, 160);
      to = setTimeout(land, REDUCED ? 350 : 4400);
    }, 'hot'));
  });
}
/* Someone has to eat. A sauce-free guest may name a volunteer, who must agree; nobody is ever forced. */
async function sauceFor(pid, o) {
  o = o || {};
  let p = P(pid), level = o.level, champ = false;
  if (p.exempt) {
    for (;;) {
      const sub = await choosePlayer({ kicker: 'بدونِ سس', title: p.name + ' سس نمی‌خورد؛ یک داوطلب می‌خواهد', sub: 'فقط اگر خودش قبول کند.', filter: x => !x.exempt && x.id !== pid, none: 'کسی داوطلب نشد' });
      if (sub == null) return { eaten: false, none: true };
      const r = await dialog({ kicker: 'بدونِ سس', title: P(sub).name + ' قبول می‌کند؟', body: big('به جای ' + p.name + (DARES ? ' انجامش می‌دهد و یک ستاره‌ی فداکاری می‌گیرد.' : ' می‌خورد و یک ستاره‌ی فداکاری می‌گیرد.')), actions: [{ k: 'y', label: 'قبول کرد', kind: 'primary' }, { k: 'n', label: 'نه؛ یک نفرِ دیگر', kind: 'ghost' }] });
      if (r === 'y') { p = P(sub); champ = true; break; }
    }
  }
  if (level == null) level = await spinWheel({ forName: p.name, reason: o.reason });
  const soft = o.voluntary || champ;
  const acts = [{ k: 'ate', label: DARES ? 'انجام داد!' : 'خورد!', kind: 'hot' }];
  if (!soft && p.shield > 0 && stake().shields) acts.push({ k: 'shield', label: 'سپرش را خرج کرد', kind: 'primary' });
  acts.push(soft ? { k: 'no', label: 'پشیمان شد', kind: 'ghost' } : { k: 'skip', label: backOut() === 1 ? 'جا زد (یک ستاره جریمه)' : 'جا زد (سه ستاره جریمه)', kind: 'ghost' });
  const r = await dialog({
    kicker: o.voluntary ? 'معامله' : champ ? 'داوطلب' : 'مجازات', title: p.name, cls: 'saucem',
    body: [h('div', { class: 'sauce-big' }, h('small', {}, 'سسِ شماره‌ی'), h('b', {}, fa(level)), h('em', {}, heatName(level, S.sauceMax))),
      (DARES ? h('p', { class: 'bigtext dare' }, dareAt(level)) : h('p', { class: 'tip' }, 'نوکِ خلال‌دندان، روی یک تکه نان. شیر و ماست کنارِ دست!'))],
    actions: acts
  });
  const id = p.id;
  mutate(() => {
    const q = P(id);
    if (r === 'ate') { q.sauces++; q.maxSauce = Math.max(q.maxSauce || 0, level); if (champ) q.stars++; }
    else if (r === 'shield') q.shield--;
    else if (r === 'skip') q.stars -= backOut();
  });
  if (r === 'ate') SFX.bad();
  return { eaten: r === 'ate', by: id, level, r };
}

/* ===== Gifts: wrapped parcels with a number tag ===== */
function parcel(n, cls) {
  const k = n % 3, pts = a => a.map(p => p.join(',')).join(' ');
  // one box, drawn in three-quarter view from a few numbers: light comes from the upper right
  const g = [
    { xl: 14, xm: 60, xr: 88, yt: 42, yb: 88, d1: 6, d2: 8, top: '#e2485c', side: '#c12a3e', front: '#9c1c2d', rib: '#f8f4ea', rib2: '#e4d9bd' },
    { xl: 22, xm: 60, xr: 82, yt: 28, yb: 90, d1: 6, d2: 7, top: '#1f9a6c', side: '#147552', front: '#0c5038', rib: '#f1d9a0', rib2: '#d9bb78' },
    { xl: 9, xm: 64, xr: 92, yt: 55, yb: 88, d1: 6, d2: 8, top: '#fffaf0', side: '#efe5cf', front: '#d9ccae', rib: '#9c1c2d', rib2: '#7a1422' }
  ][k];
  const A = [g.xl, g.yt], B = [g.xm, g.yt + g.d1], E = [g.xr, g.yt + g.d1 - g.d2], G = [g.xl + g.xr - g.xm, g.yt - g.d2];
  const C = [g.xm, g.yb], D = [g.xl, g.yb - g.d1], F = [g.xr, g.yb - g.d2];
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const band = (p1, p2, q1, q2, t, w) => pts([lerp(p1, p2, t - w), lerp(p1, p2, t + w), lerp(q1, q2, t + w), lerp(q1, q2, t - w)]);
  const T = lerp(A, E, 0.5);
  const svg = '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<ellipse cx="52" cy="' + (g.yb + 2) + '" rx="40" ry="6" fill="rgba(0,0,0,.38)"/>' +
    '<polygon points="' + pts([A, B, C, D]) + '" fill="' + g.front + '"/>' +
    '<polygon points="' + pts([B, E, F, C]) + '" fill="' + g.side + '"/>' +
    '<polygon points="' + pts([A, B, E, G]) + '" fill="' + g.top + '"/>' +
    '<polygon points="' + band(A, B, D, C, 0.5, 0.09) + '" fill="' + g.rib2 + '"/>' +
    '<polygon points="' + band(B, E, C, F, 0.5, 0.11) + '" fill="' + g.rib + '"/>' +
    '<polygon points="' + band(A, B, G, E, 0.5, 0.09) + '" fill="' + g.rib + '"/>' +
    '<polygon points="' + band(A, G, B, E, 0.5, 0.11) + '" fill="' + g.rib + '"/>' +
    '<polygon points="' + pts([A, B, [B[0], B[1] + 5], [A[0], A[1] + 5]]) + '" fill="rgba(0,0,0,.16)"/>' +
    '<polygon points="' + pts([B, E, [E[0], E[1] + 5], [B[0], B[1] + 5]]) + '" fill="rgba(0,0,0,.1)"/>' +
    '<ellipse cx="' + (T[0] - 8) + '" cy="' + (T[1] - 5) + '" rx="9" ry="5" transform="rotate(-24 ' + (T[0] - 8) + ' ' + (T[1] - 5) + ')" fill="' + g.rib + '" stroke="' + g.rib2 + '" stroke-width="1.2"/>' +
    '<ellipse cx="' + (T[0] + 8) + '" cy="' + (T[1] - 6) + '" rx="9" ry="5" transform="rotate(22 ' + (T[0] + 8) + ' ' + (T[1] - 6) + ')" fill="' + g.rib + '" stroke="' + g.rib2 + '" stroke-width="1.2"/>' +
    '<circle cx="' + T[0] + '" cy="' + (T[1] - 3) + '" r="3.4" fill="' + g.rib2 + '"/></svg>';
  const e = h('span', { class: 'parcel ' + (cls || '') });
  e.innerHTML = svg;   // drawn from fixed numbers above; no outside text goes in
  e.append(h('span', { class: 'ptag' }, fa(n)));
  return e;
}
const emptyHanded = () => S.players.filter(p => !giftsOf(p.id).length).length;
/* A box may leave the vault only if enough stay behind for everyone who is still empty-handed at the end. */
function canGrant(pid) {
  const free = freeGifts().length;
  if (!free) return false;
  if (!stake().reserve) return true;
  return giftsOf(pid).length ? free - 1 >= emptyHanded() : free >= emptyHanded();
}
/* Taking someone's last box is allowed only while the vault can still cover them. */
function canTake(fromId, toId) {
  const f = giftsOf(fromId).length;
  if (!f) return false;
  if (!stake().reserve) return true;
  return freeGifts().length >= emptyHanded() + (f === 1 ? 1 : 0) - (giftsOf(toId).length ? 0 : 1);
}
function vaultView(onPick, all) {
  return h('div', { class: 'vault' }, S.gifts.map(g => {
    const o = g.owner != null && P(g.owner);
    return h('button', { class: 'gbox' + (o ? ' taken' : ''), type: 'button', disabled: (!all && !!o) || !onPick, 'aria-label': 'جعبه‌ی ' + fa(g.n) + (o ? '، دستِ ' + o.name : ''), onclick: () => onPick && onPick(g.n) },
      parcel(g.n), o && h('span', { class: 'g-o' }, o.name));
  }));
}
function vaultPick(o) {
  return new Promise(res => {
    const m = openModal([head('خزانه‌ی کادو', o.title), o.sub && h('p', { class: 'sub' }, o.sub), vaultView(n => { closeModal(m); res(n); })], { wide: true });
  });
}
/* Show one numbered parcel arriving at its new owner, and hold it there long enough for the real box to change hands. */
function handoff(n, fromId, toId) {
  return new Promise(res => {
    let done = false;
    const fin = () => { if (done) return; done = true; closeModal(m); res(); };
    const m = openModal([h('div', { class: 'kicker' }, fromId ? 'جعبه دست‌به‌دست شد' : 'جعبه از خزانه بیرون آمد'),
      h('div', { class: 'hand' }, fromId ? h('div', { class: 'hand-from' }, 'از ' + P(fromId).name) : null, parcel(n, 'xl'),
        h('div', { class: 'hand-to' }, h('small', {}, 'جعبه‌ی ' + fa(n) + ' حالا مالِ'), h('b', {}, P(toId).name))),
      h('div', { class: 'acts' }, btn('تحویل شد', fin, 'primary'))], { cls: 'handm' });
    requestAnimationFrame(() => sparkle(m.querySelector('.parcel'), 22));
    const to = setTimeout(fin, 4200);
    m._cleanup.push(() => clearTimeout(to));
  });
}
async function giveGift(pid, why, title) {
  if (!canGrant(pid)) {
    await dialog({ kicker: 'خزانه‌ی کادو', title: freeGifts().length ? 'جعبه‌های مانده برای آخرِ شب کنار گذاشته شده' : 'خزانه خالی شده!', body: big('به جای کادو، ' + P(pid).name + ' سه ستاره می‌گیرد.') });
    addStars(pid, 3); return null;
  }
  const n = await vaultPick({ title: title || P(pid).name + '، یک جعبه انتخاب کن', sub: why || 'هر جعبه یک کادوی دربسته است. تا آخرِ شب بازش نکن!' });
  mutate(() => { S.gifts.find(g => g.n === n).owner = pid; });
  SFX.win();
  await handoff(n, null, pid);
  return n;
}
async function shieldBlocks(vid, what) {
  if (P(vid).shield <= 0 || !stake().shields) return false;
  const r = await dialog({ kicker: 'سپر', title: P(vid).name + ' سپر دارد!', body: big('می‌خواهد سپرش را خرج کند و جلوی ' + what + ' را بگیرد؟'), actions: [{ k: 'y', label: 'سپر را خرج کرد', kind: 'primary' }, { k: 'n', label: 'نه؛ بگذار بشود', kind: 'ghost' }] });
  if (r === 'y') { mutate(() => { P(vid).shield--; }); return true; }
  return false;
}
async function pickBoxOf(vid, kicker) {
  const mine = giftsOf(vid);
  if (mine.length === 1) return mine[0].n;
  return pickFrom({ kicker, title: 'کدام جعبه‌ی ' + P(vid).name + '؟', options: mine.map(g => ({ k: g.n, label: 'جعبه‌ی ' + fa(g.n) })) });
}
async function stealGift(thiefId) {
  const list = targets(p => p.id !== thiefId && canTake(p.id, thiefId));
  if (!list.length) {
    await dialog({ kicker: 'دزدی', title: 'جعبه‌ای برای دزدیدن نیست!', body: big('پس مستقیم از خزانه بردار.') });
    return giveGift(thiefId);
  }
  const v = await choosePlayer({ kicker: 'دزدی', title: P(thiefId).name + ' از چه کسی می‌دزدد؟', list });
  if (v == null) return null;
  if (await shieldBlocks(v, 'دزدی')) return null;
  const n = await pickBoxOf(v, 'دزدی');
  mutate(() => { S.gifts.find(g => g.n === n).owner = thiefId; S.victim = v; });
  SFX.bad();
  await handoff(n, v, thiefId);
  return n;
}
function confetti() {
  if (REDUCED) return;
  const box = h('div', { class: 'confetti' });
  const cols = ['#f4c35a', '#c5283d', '#55d18f', '#8fd3ff', '#f8f4ea'];
  for (let i = 0; i < 60; i++) box.append(h('i', { style: { left: rnd(100) + '%', background: pick(cols), animationDelay: (Math.random() * 1.2) + 's', animationDuration: (2.6 + Math.random() * 2) + 's' } }));
  document.body.append(box);
  setTimeout(() => box.remove(), 6000);
}
