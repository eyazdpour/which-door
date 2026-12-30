#!/usr/bin/env node
// Which Door?: local launcher. Serves the game from this folder on this laptop and on the home Wi-Fi.
// Nothing leaves the house: no internet, no accounts, no port forwarding. Stop it with Ctrl+C.
//
//   node server.mjs            (port 8000, or the next free one)
//   node server.mjs 8123       (a port of your choice)
//
// What it keeps, in memory only: the seats guests have taken on their own phones, whether one phone is paired
// to be passed round, the round in play, and the latest status text the game page wrote for the host.
// With one phone passed round, roles are drawn on that phone and never reach this program. With everyone's
// phones, the spies and the word are drawn here, told to each phone for its own seat only, and released to
// the laptop after the vote. Nothing is written to disk and nothing is logged.
//
// The host interface (/api/host/...) answers this laptop only. host.mjs in this folder is the easy way to use it.
import http from 'node:http';
import os from 'node:os';
import dgram from 'node:dgram';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PAGE = path.join(DIR, 'index.html');
const WANT = Number(process.env.PORT || process.argv[2] || 8000);

const newCode = () => String(crypto.randomInt(1000, 10000));
let code = newCode();      // one-time pairing code, shown on the laptop
let dealer = null;         // { token } of the one paired phone
let deal = null;           // the round in play; see the route POST /api/deal

// Everyone's phone: one seat for each player's name. All of it lives in memory only and is gone when this program stops.
let table = { names: [], info: {}, theme: '', lang: '' };   // seating order, each player's public line, the night's theme and the screen's language, as the laptop last sent them
const seats = new Map();               // name -> token of the one device sitting there
const seatOf = token => { if (token) for (const [n, t] of seats) if (t === token) return n; return null; };
// A client waits for the next change instead of asking again and again.
let rev = 1;
const waiting = new Set();
const bump = () => { rev++; for (const w of [...waiting]) w(); };
const changed = (since, ms) => new Promise(res => {
  if (since !== rev) return res();
  const w = () => { clearTimeout(t); waiting.delete(w); res(); }, t = setTimeout(w, ms);
  waiting.add(w);
});
// The draw is made here, with the system's random numbers: who the spies are, and which word is played.
const shuffled = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(0, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const usedWords = new Map();           // list name -> words already played since this program started
function drawWord(key, words) {
  const u = usedWords.get(key) || [];
  let pool = words.filter(w => !u.includes(w));
  if (!pool.length) { u.length = 0; pool = words.slice(); }
  const w = pool[crypto.randomInt(0, pool.length)];
  u.push(w); usedWords.set(key, u);
  return w;
}

const privateV4 = a => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a);
// Adapters that a phone on the Wi-Fi cannot reach: virtual switches, VPNs, Bluetooth.
const VIRTUAL = /vethernet|wsl|hyper-v|virtual|vmware|vmnet|docker|loopback|tailscale|zerotier|wireguard|nordlynx|openvpn|\btap\b|tun\d*\b|vpn|bluetooth|npcap|^(br-|veth|bridge|awdl|llw)/i;
// Which of this laptop's addresses leads to the rest of the home network. Connecting a UDP socket only
// asks the operating system to choose a route: no packet is sent, and the target is a reserved test address.
function routedAddress() {
  return new Promise(resolve => {
    let s, done = false;
    const finish = a => { if (done) return; done = true; try { s.close(); } catch (e) {} resolve(a && a !== '0.0.0.0' ? a : null); };
    try {
      s = dgram.createSocket('udp4');
      s.on('error', () => finish(null));
      s.connect(9, '192.0.2.1', () => { try { finish(s.address().address); } catch (e) { finish(null); } });
    } catch (e) { finish(null); }
    setTimeout(() => finish(null), 400).unref();
  });
}
// Best guess first: the routed Wi-Fi or cable address, then other real adapters, virtual ones last.
async function lanAddresses() {
  const list = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) for (const i of addrs || []) {
    if (i.family !== 'IPv4' || i.internal || i.address.startsWith('169.254.')) continue;
    list.push({ name, address: i.address });
  }
  const routed = await routedAddress();
  const score = x => (VIRTUAL.test(x.name) ? -100 : 0) + (x.address === routed ? 50 : 0)
    + (/^192\.168\./.test(x.address) ? 6 : /^10\./.test(x.address) ? 5 : privateV4(x.address) ? 3 : 0);
  return list.sort((a, b) => score(b) - score(a)).map(x => x.address);
}
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
// "This laptop" means: the connection comes from the laptop itself, it was addressed to the laptop by a local name
// (so a web page elsewhere cannot aim a look-alike address at it), and, when a browser says which page is calling, that page is ours.
function isLaptop(req) {
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return false;
  if (!LOCAL.test(req.headers.host || '')) return false;
  const o = req.headers.origin;
  if (o) { try { if (!LOCAL.test(new URL(o).host)) return false; } catch (e) { return false; } }
  return true;
}
function send(res, status, body) {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(text) });
  res.end(text);
}
function readJson(req) {
  return new Promise(resolve => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 20000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}
/* What anyone at the table may know about the round. Who the spies are and what the word is stay out until the laptop releases them. */
function publicDeal(have) {
  if (!deal) return null;
  const d = { id: deal.id, mode: deal.mode, phones: deal.phones, roster: deal.roster, state: deal.state, done: deal.done, released: deal.released, back: deal.back };
  if (deal.phones === 'all') {
    d.seen = deal.roster.filter(n => deal.seen.has(n)); d.done = d.seen.length; d.cat = deal.secret.cat;
    if (deal.released) d.answer = { word: deal.secret.word, cat: deal.secret.cat, spies: deal.secret.spies };
  }
  if (deal.mode === 'draw') {
    // a client says how many finished lines it has; it gets the rest, and the line being drawn
    const fin = deal.strokes.filter(x => x.done).length, f = Math.max(0, Math.min(Number(have) || 0, fin));
    Object.assign(d, { order: deal.order, k: deal.k, total: deal.total, board: deal.board, from: f, tail: deal.strokes.slice(f) });
  }
  return d;
}
/* The same, for one seat: plus that seat's own role and nobody else's. */
function seatDeal(name, have) {
  const d = publicDeal(have);
  if (d && deal.phones === 'all' && deal.state !== 'cancelled' && deal.roster.includes(name)) {
    d.you = deal.secret.spies.includes(name) ? { spy: true } : { spy: false, word: deal.secret.word };
    d.looked = deal.seen.has(name);
  }
  return d;
}
const seatList = () => table.names.map(n => ({ name: n, joined: seats.has(n) }));
const num = (url, k) => { const v = url.searchParams.get(k); return v == null || v === '' ? null : Number(v); };
function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(text) });
  res.end(text);
}

/* ----- The host interface. The game page on this laptop writes its status here and takes commands back; a host reads and acts.
   Nothing is decided here: every command is carried to the page, which is the only place that knows the rules. ----- */
const HOST_ACTIVE_MS = 15 * 60 * 1000, PAGE_ALIVE_MS = 40 * 1000;
const host = { status: null, pageAt: 0, seenAt: 0, queue: [], pending: new Map(), held: null, waiters: [], n: 0 };
const hostActive = () => Date.now() - host.seenAt < HOST_ACTIVE_MS;
const pageAlive = () => host.status && Date.now() - host.pageAt < PAGE_ALIVE_MS;
const NO_PAGE = 'The game page is not open on this laptop. Open it in the browser first, then ask again.';
function setStatus(b) {
  if (!b || typeof b.text !== 'string') return;
  host.status = { seq: Number(b.seq) || 0, text: b.text.slice(0, 8000), json: b.json && typeof b.json === 'object' ? b.json : null };
  host.waiters = host.waiters.filter(w => { if (host.status.seq > w.since) { w.done(); return false; } return true; });
}
function releaseHeld(body) { const h = host.held; if (h) { host.held = null; clearTimeout(h.timer); send(h.res, 200, body); } }
function waitForChange(since, ms) {
  return new Promise(resolve => {
    if (host.status && host.status.seq > since) return resolve();
    const w = { since, done: () => { clearTimeout(t); resolve(); } };
    const t = setTimeout(() => { host.waiters = host.waiters.filter(x => x !== w); resolve(); }, ms);
    host.waiters.push(w);
  });
}
const reply = (res, url, text) => url.searchParams.get('format') === 'json' ? send(res, 200, { text, status: host.status && host.status.json }) : sendText(res, 200, text);
async function hostRoute(route, req, res, url) {
  // the page's side
  if (route === 'POST /api/host/push') { host.pageAt = Date.now(); setStatus(await readJson(req)); return send(res, 200, { ok: true, host: hostActive() }); }
  if (route === 'GET /api/host/next') {
    host.pageAt = Date.now();
    releaseHeld({ host: hostActive() });
    if (host.queue.length) return send(res, 200, Object.assign({ host: true }, host.queue.shift()));
    const timer = setTimeout(() => { if (host.held && host.held.res === res) { host.held = null; host.pageAt = Date.now(); send(res, 200, { host: hostActive() }); } }, 20000);
    host.held = { res, timer };
    req.on('close', () => { if (host.held && host.held.res === res) { clearTimeout(timer); host.held = null; } });
    return;
  }
  if (route === 'POST /api/host/done') {
    host.pageAt = Date.now();
    const b = await readJson(req), p = host.pending.get(b.id);
    setStatus(b);
    if (p) { host.pending.delete(b.id); p(String(b.text || '')); }
    return send(res, 200, { ok: true });
  }
  // the host's side
  host.seenAt = Date.now();
  if (route === 'GET /api/host/status') {
    if (!pageAlive()) return sendText(res, 503, NO_PAGE);
    releaseHeld({ host: true });   // tell the page at once that a host is listening
    return reply(res, url, host.status.text);
  }
  if (route === 'GET /api/host/wait' || route === 'POST /api/host/act') {
    let cmd = 'wait ' + (url.searchParams.get('timeout') || 25);
    if (route === 'POST /api/host/act') { const b = await readJson(req); cmd = String(b.cmd == null ? '' : b.cmd).trim().slice(0, 400); }
    if (!pageAlive()) return sendText(res, 503, NO_PAGE);
    const w = /^wait\b\s*(\d*)/i.exec(cmd);
    if (w) {
      const since = url.searchParams.has('since') ? Number(url.searchParams.get('since')) || 0 : host.status.seq;
      await waitForChange(since, Math.min(60, Math.max(1, Number(w[1]) || 25)) * 1000);
      return reply(res, url, host.status.text);
    }
    const id = 'c' + (++host.n);
    const text = await new Promise(resolve => {
      const t = setTimeout(() => { host.pending.delete(id); host.queue = host.queue.filter(x => x.id !== id); resolve(null); }, 12000);
      host.pending.set(id, v => { clearTimeout(t); resolve(v); });
      host.queue.push({ id, cmd });
      if (host.held) { const h = host.held; host.held = null; clearTimeout(h.timer); send(h.res, 200, Object.assign({ host: true }, host.queue.shift())); }
    });
    if (text == null) return sendText(res, 504, 'The game page did not answer in time. Is it still open on this laptop?');
    return reply(res, url, text);
  }
  return send(res, 404, { error: 404 });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const route = req.method + ' ' + url.pathname;
  try {
    // the page: the only file this program ever serves
    if (route === 'GET /' || route === 'GET /index.html') {
      const html = fs.readFileSync(PAGE);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': html.length });
      return res.end(html);
    }
    if (route === 'GET /api/info') return send(res, 200, { app: 'doors', lan: (await lanAddresses()).map(a => 'http://' + a + ':' + server.address().port) });

    // laptop only: the host interface
    if (url.pathname.startsWith('/api/host/')) {
      if (!isLaptop(req)) return send(res, 403, { error: 403 });
      return await hostRoute(route, req, res, url);
    }

    // laptop only: the table, the round, the release of the answer
    const LAPTOP = ['POST /api/deal', 'GET /api/status', 'POST /api/cancel', 'POST /api/replace', 'POST /api/table', 'POST /api/seat/free', 'POST /api/release', 'POST /api/back', 'POST /api/draw/open', 'POST /api/draw/undo', 'POST /api/draw/skip'];
    if (LAPTOP.includes(route)) {
      if (!isLaptop(req)) return send(res, 403, { error: 403 });
      const b = req.method === 'POST' ? await readJson(req) : {};
      if (route === 'POST /api/table') {
        // who is playing tonight, in seating order, with each player's public line; a seat whose name has gone is freed
        table = { names: Array.isArray(b.names) ? [...new Set(b.names.slice(0, 20).map(x => String(x).slice(0, 30)).filter(Boolean))] : [], info: {}, theme: String(b.theme || '').slice(0, 20), lang: /^[a-z]{2}(-[A-Za-z]{2,8})?$/.test(b.lang || '') ? b.lang : '' };
        for (const n of table.names) if (b.info && b.info[n]) table.info[n] = String(b.info[n]).slice(0, 80);
        for (const n of [...seats.keys()]) if (!table.names.includes(n)) seats.delete(n);
        bump();
        return send(res, 200, { seats: seatList() });
      }
      if (route === 'POST /api/seat/free') { if (seats.delete(String(b.name || ''))) bump(); return send(res, 200, { seats: seatList() }); }
      if (route === 'POST /api/deal') {
        const roster = Array.isArray(b.roster) ? b.roster.slice(0, 20).map(x => String(x).slice(0, 30)) : [];
        if (roster.length < 3) return send(res, 400, { error: 400 });
        const order = Array.isArray(b.order) && b.order.length === roster.length && b.order.every(n => roster.includes(String(n))) ? b.order.map(String) : roster;
        const d = { id: crypto.randomBytes(6).toString('hex'), mode: b.mode === 'draw' ? 'draw' : 'spy', phones: b.phones === 'all' ? 'all' : 'one', roster, order,
          state: 'waiting', done: 0, released: false, back: 0, seen: new Set(), secret: null, strokes: [], k: 0, total: order.length * 2, board: false };
        if (d.phones === 'all') {
          // every phone gets its own role: the spies and the word are drawn here, from the list the laptop offers, and kept here
          const words = Array.isArray(b.words) ? [...new Set(b.words.map(w => String(w).slice(0, 40)).filter(Boolean))].slice(0, 400) : [];
          if (!words.length) return send(res, 400, { error: 400 });
          const spies = Math.max(1, Math.min(Math.max(1, Math.floor(roster.length / 3)), Math.round(Number(b.spies)) || 1));
          d.secret = { spies: shuffled(roster).slice(0, spies), word: drawWord(String(b.key || d.mode).slice(0, 40), words), cat: String(b.cat || '').slice(0, 40) };
          d.state = 'dealing';
        }
        deal = d; bump();
        return send(res, 200, { id: deal.id, paired: !!dealer, code });
      }
      if (route === 'POST /api/cancel') { if (deal) { deal.state = 'cancelled'; bump(); } return send(res, 200, { ok: true }); }
      if (route === 'POST /api/replace') { dealer = null; code = newCode(); return send(res, 200, { paired: false, code }); }
      if (route === 'POST /api/release') {
        // after the vote: only now may a phone show the answer, and only now is it told to the laptop
        if (!deal || deal.state === 'cancelled') return send(res, 409, { error: 409 });
        deal.released = true; bump();
        return send(res, 200, { ok: true, answer: publicDeal().answer || null });
      }
      if (route === 'POST /api/back') { if (deal && deal.phones === 'one') { deal.back++; bump(); } return send(res, 200, { ok: true }); }
      if (route === 'POST /api/draw/open') { if (deal && deal.mode === 'draw') { deal.board = true; deal.strokes = []; deal.k = 0; bump(); } return send(res, 200, { ok: true }); }
      if (route === 'POST /api/draw/skip') {
        if (deal && deal.mode === 'draw' && deal.k < deal.total) { const last = deal.strokes[deal.strokes.length - 1]; if (last && !last.done) deal.strokes.pop(); deal.k++; bump(); }
        return send(res, 200, { ok: true });
      }
      if (route === 'POST /api/draw/undo') {
        if (deal && deal.strokes.length) { if (deal.strokes.pop().done) deal.k = Math.max(0, deal.k - 1); bump(); }
        return send(res, 200, { ok: true });
      }
      const since = num(url, 'rev');
      if (since != null) await changed(since, 20000);
      return send(res, 200, { paired: !!dealer, code, deal: publicDeal(num(url, 'have')), seats: seatList(), rev });
    }

    // a guest's own phone: take a seat by name, then follow the round from that seat
    if (route === 'GET /api/join') return send(res, 200, { names: table.names.map(n => ({ name: n, taken: seats.has(n) })), theme: table.theme, lang: table.lang });
    if (route === 'POST /api/join') {
      const name = String((await readJson(req)).name || '');
      if (!table.names.includes(name)) return send(res, 404, { error: 404 });
      if (seats.has(name)) return send(res, 409, { error: 409 });
      const token = crypto.randomBytes(16).toString('hex');
      seats.set(name, token); bump();
      return send(res, 200, { token, name });
    }
    if (route === 'POST /api/leave') { const n = seatOf((await readJson(req)).token); if (n) { seats.delete(n); bump(); } return send(res, 200, { ok: true }); }
    if (route === 'GET /api/seat') {
      const token = url.searchParams.get('token');
      if (!seatOf(token)) return send(res, 401, { error: 401 });
      const since = num(url, 'rev');
      if (since != null) await changed(since, 20000);
      const name = seatOf(token);        // the seat may have been freed while this call waited
      if (!name) return send(res, 401, { error: 401 });
      return send(res, 200, { rev, name, info: table.info[name] || '', theme: table.theme, lang: table.lang, deal: seatDeal(name, num(url, 'have')) });
    }
    if (route === 'POST /api/seen') {
      const b = await readJson(req), name = seatOf(b.token);
      if (!name) return send(res, 401, { error: 401 });
      if (deal && b.id === deal.id && deal.phones === 'all' && deal.state !== 'cancelled' && deal.roster.includes(name) && !deal.seen.has(name)) {
        deal.seen.add(name);
        if (deal.state === 'dealing' && deal.roster.every(n => deal.seen.has(n))) deal.state = 'ready';
        bump();
      }
      return send(res, 200, { ok: true });
    }
    if (route === 'POST /api/stroke') {
      // one line per turn, from the phone whose turn it is (or from the one phone that is passed round)
      const b = await readJson(req);
      if (!deal || b.id !== deal.id || deal.mode !== 'draw' || !deal.board || deal.state === 'cancelled' || deal.k >= deal.total) return send(res, 409, { error: 409 });
      const who = deal.order[deal.k % deal.order.length];
      const mine = deal.phones === 'all' ? seatOf(b.token) === who : !!dealer && b.token === dealer.token;
      if (!mine) return send(res, 403, { error: 403 });
      const pts = Array.isArray(b.pts) ? b.pts.slice(0, 600).map(v => Math.max(0, Math.min(1600, Math.round(Number(v) || 0)))) : [];
      let st = deal.strokes[deal.strokes.length - 1];
      if (!st || st.done) { if (pts.length < 2) return send(res, 200, { ok: true, k: deal.k }); st = { by: who, i: deal.k, pts: [], done: false }; deal.strokes.push(st); }
      if (st.pts.length < 8000) st.pts.push(...pts.slice(0, pts.length - pts.length % 2));
      if (b.end) { st.done = true; deal.k++; }
      bump();
      return send(res, 200, { ok: true, k: deal.k });
    }

    // the one phone that is passed round: pair once with the code on the laptop, then follow the round
    if (route === 'POST /api/pair') {
      const b = await readJson(req);
      if (dealer) return send(res, 409, { error: 409 });
      if (String(b.code || '') !== code) return send(res, 403, { error: 403 });
      dealer = { token: crypto.randomBytes(16).toString('hex') };
      code = newCode();
      return send(res, 200, { token: dealer.token });
    }
    if (route === 'GET /api/deal') {
      if (!dealer || url.searchParams.get('token') !== dealer.token) return send(res, 401, { error: 401 });
      const since = num(url, 'rev');
      if (since != null) await changed(since, 20000);
      return send(res, 200, { deal: publicDeal(num(url, 'have')), rev, lang: table.lang });
    }
    if (route === 'POST /api/progress') {
      const b = await readJson(req);
      if (!dealer || b.token !== dealer.token) return send(res, 401, { error: 401 });
      if (deal && b.id === deal.id && deal.phones === 'one' && deal.state !== 'cancelled') {
        deal.done = Math.max(0, Math.min(deal.roster.length, Number(b.done) || 0));
        if (['dealing', 'complete'].includes(b.state)) deal.state = b.state;
        bump();
      }
      return send(res, 200, { ok: true });
    }
    send(res, 404, { error: 404 });
  } catch (e) {
    send(res, 500, { error: 500 });
  }
});

function listen(port, triesLeft) {
  server.once('error', err => {
    if (err.code === 'EADDRINUSE' && triesLeft > 0) return listen(port + 1, triesLeft - 1);
    console.error('\nCould not start: ' + err.message + '\nIf another copy is already running, close that window first.');
    process.exit(1);
  });
  server.listen(port, '0.0.0.0', async () => {
    const p = server.address().port, lan = await lanAddresses();
    console.log('\n  Which Door? is running. Keep this window open; press Ctrl+C to stop.\n');
    console.log('  On this laptop (the screen you mirror to the TV):');
    console.log('      http://localhost:' + p + '/\n');
    if (lan.length) {
      console.log('  On the phones, same Wi-Fi (or scan the code the game shows under "اتصالِ گوشی"):');
      lan.forEach((a, i) => console.log('      http://' + a + ':' + p + '/#join' + (lan.length > 1 ? (i ? '   (only if the first one does not open)' : '   (the one the game shows)') : '')));
      console.log('\n  If the phone cannot open it: check both are on the same Wi-Fi and not a guest network,');
      console.log('  and that Node.js is allowed through Windows Firewall for the kind of network your Wi-Fi is set to');
      console.log('  (Private or Public). LAUNCH.md has the steps.');
    } else {
      console.log('  No Wi-Fi address found. The game works on this laptop; the phone link needs Wi-Fi.');
    }
    console.log('\n  For an AI host on this laptop:   node host.mjs status   (see AGENTS.md)');
    console.log('');
  });
}
// It always listens when started. Only the tests set WHICH_DOOR_TEST, to import the server and listen where they choose.
if (!process.env.WHICH_DOOR_TEST) {
  if (!fs.existsSync(PAGE)) { console.error('index.html is missing next to server.mjs.'); process.exit(1); }
  listen(WANT, 10);
}
export { server };
