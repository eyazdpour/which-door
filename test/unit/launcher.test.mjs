// The launcher's interface, tested in-process: the page's side and the host's side of the host interface, and who may call it.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.WHICH_DOOR_TEST = '1';
const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'kit');
const { server } = await import('../../kit/server.mjs');
await new Promise(r => server.listen(0, '0.0.0.0', r));
const PORT = server.address().port, BASE = 'http://127.0.0.1:' + PORT;
test.after(() => { server.closeAllConnections(); server.close(); });

const post = (p, body, base = BASE) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const page = { push: (seq, text) => post('/api/host/push', { seq, text, json: { seq, phase: 'board' } }), next: () => fetch(BASE + '/api/host/next').then(r => r.json()), done: (id, text, seq) => post('/api/host/done', { id, text, seq }) };
/* A raw request, so the Host and Origin headers can be chosen freely. */
const raw = (opts, body) => new Promise((resolve, reject) => {
  const r = http.request(Object.assign({ host: '127.0.0.1', port: PORT, method: 'GET' }, opts), res => { let d = ''; res.on('data', c => { d += c; }); res.on('end', () => resolve({ status: res.statusCode, body: d })); });
  r.on('error', reject); if (body) r.write(body); r.end();
});

test('with no game page open, the host is told so', async () => {
  const r = await fetch(BASE + '/api/host/status');
  assert.equal(r.status, 503);
  assert.match(await r.text(), /not open/);
});

test('the page writes its status and the host reads it, as text or as data', async () => {
  await page.push(3, 'Which Door? status #3\nphase: board');
  const r = await fetch(BASE + '/api/host/status');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/plain/);
  assert.equal(await r.text(), 'Which Door? status #3\nphase: board');
  const j = await (await fetch(BASE + '/api/host/status?format=json')).json();
  assert.equal(j.status.phase, 'board');
});

test('a command is carried to the page, and the page\'s answer comes back in the same call', async () => {
  const pageSide = (async () => { const c = await page.next(); assert.equal(c.cmd, 'door 12'); assert.equal(c.host, true); await page.done(c.id, 'door 12 opens.\nWhich Door? status #4', 4); })();
  const t0 = Date.now();
  const r = await post('/api/host/act', { cmd: 'door 12' });
  assert.equal(await r.text(), 'door 12 opens.\nWhich Door? status #4');
  assert.ok(Date.now() - t0 < 300, 'round trip took ' + (Date.now() - t0) + ' ms');
  await pageSide;
});

test('a command sent while the page is not listening waits in line for it', async () => {
  const sent = post('/api/host/act', { cmd: 'press 1' });
  await new Promise(r => setTimeout(r, 60));
  const c = await page.next();
  assert.equal(c.cmd, 'press 1');
  await page.done(c.id, 'pressed.', 5);
  assert.equal(await (await sent).text(), 'pressed.');
});

test('wait returns as soon as the page changes, and after the timeout if it does not', async () => {
  await page.push(10, 'status #10');
  let t0 = Date.now();
  const w = fetch(BASE + '/api/host/wait?timeout=20');
  setTimeout(() => page.push(11, 'status #11'), 120);
  assert.equal(await (await w).text(), 'status #11');
  assert.ok(Date.now() - t0 < 1000, 'woke in ' + (Date.now() - t0) + ' ms');
  t0 = Date.now();
  assert.equal(await (await fetch(BASE + '/api/host/wait?timeout=1')).text(), 'status #11');
  assert.ok(Date.now() - t0 >= 900);
});

test('once a host has called, the page is told a host is listening', async () => {
  const r = await (await page.push(12, 'status #12')).json();
  assert.equal(r.host, true);
});

test('the host interface answers this laptop only', async t => {
  const lan = Object.values(os.networkInterfaces()).flat().find(i => i && i.family === 'IPv4' && !i.internal);
  if (!lan) return t.skip('this machine has no network address besides its own');
  for (const p of ['/api/host/status', '/api/host/next', '/api/host/wait?timeout=1']) assert.equal((await fetch('http://' + lan.address + ':' + PORT + p)).status, 403, p);
  for (const p of ['/api/host/act', '/api/host/push', '/api/host/done']) assert.equal((await post(p, { cmd: 'undo' }, 'http://' + lan.address + ':' + PORT)).status, 403, p);
});

test('a web page elsewhere cannot reach the host interface through the browser', async () => {
  // a look-alike name pointed at this laptop
  assert.equal((await raw({ path: '/api/host/status', headers: { Host: 'evil.example:' + PORT } })).status, 403);
  // a page from another site calling the local address
  assert.equal((await raw({ path: '/api/host/act', method: 'POST', headers: { Host: 'localhost:' + PORT, Origin: 'https://evil.example', 'Content-Type': 'application/json' } }, '{"cmd":"undo"}')).status, 403);
  // the game's own page
  assert.equal((await raw({ path: '/api/host/status', headers: { Host: 'localhost:' + PORT, Origin: 'http://localhost:' + PORT } })).status, 200);
});

test('the launcher serves the page and nothing else from the disk', async () => {
  for (const p of ['/server.mjs', '/AGENTS.md', '/../package.json', '/index.html/../server.mjs', '/.git/config']) assert.equal((await raw({ path: p, headers: { Host: 'localhost:' + PORT } })).status, 404, p);
  assert.equal((await fetch(BASE + '/')).status, 200);
});

test('pairing a dealer phone: one phone, one code, laptop-only controls', async () => {
  const st = await (await fetch(BASE + '/api/status')).json();
  assert.equal(st.paired, false);
  assert.match(st.code, /^\d{4}$/);
  assert.equal((await post('/api/pair', { code: '0000' === st.code ? '1111' : '0000' })).status, 403);
  const tok = (await (await post('/api/pair', { code: st.code })).json()).token;
  assert.ok(tok && tok.length >= 32);
  assert.equal((await post('/api/pair', { code: st.code })).status, 409, 'a second phone is refused');
  assert.equal((await fetch(BASE + '/api/deal?token=wrong')).status, 401);
  const deal = await (await post('/api/deal', { mode: 'spy', roster: ['a', 'b', 'c', 'd'] })).json();
  assert.ok(deal.id);
  await post('/api/progress', { token: tok, id: deal.id, done: 2, state: 'dealing' });
  assert.deepEqual((await (await fetch(BASE + '/api/status')).json()).deal, { id: deal.id, mode: 'spy', phones: 'one', roster: ['a', 'b', 'c', 'd'], state: 'dealing', done: 2, released: false, back: 0 });
});

/* ----- everyone's phone: seats, roles drawn here, a shared drawing, and the release ----- */
const TABLE = ['نیما', 'سارا', 'فرهاد', 'مینا', 'سهراب', 'لیلا', 'بهرام', 'شیرین', 'آرش', 'ژاله'];
const get = async (p, base = BASE) => { const r = await fetch(base + p); return { status: r.status, body: r.status === 200 ? await r.json() : null }; };
const json = async r => (await r).json();
/* The same call as a device on the Wi-Fi would make it: by the laptop's address, not by a local name. */
const away = (method, p, body) => raw({ method, path: p, headers: Object.assign({ Host: '192.168.1.20:' + PORT }, body ? { 'Content-Type': 'application/json' } : {}) }, body && JSON.stringify(body));
/* A fresh table: every seat empty, then one device joins for each name. */
const seatAll = async names => { await post('/api/table', { names: [] }); await post('/api/table', { names, info: {} }); const t = {}; for (const n of names) t[n] = (await json(post('/api/join', { name: n }))).token; return t; };
const WORDS = ['گربه', 'قطار', 'هندوانه', 'چتر', 'سماور'];

test('a guest takes a seat by name: one device a seat, and only the laptop frees it', async () => {
  for (const [m, p] of [['POST', '/api/table'], ['POST', '/api/seat/free'], ['POST', '/api/release'], ['POST', '/api/back'], ['POST', '/api/draw/open'], ['POST', '/api/draw/undo'], ['POST', '/api/draw/skip'], ['GET', '/api/status']])
    assert.equal((await away(m, p, m === 'POST' ? {} : null)).status, 403, `${m} ${p} is for the laptop only`);
  const seats = (await json(post('/api/table', { names: TABLE, info: { 'نیما': '🦌 گوزن‌ها · ۳ ستاره' }, theme: 'yalda', lang: 'fa' }))).seats;
  assert.deepEqual(seats.map(x => x.joined), TABLE.map(() => false));
  // a device that has not joined is told the names and which are taken, and nothing else
  const list = JSON.parse((await away('GET', '/api/join')).body);
  assert.deepEqual(Object.keys(list), ['names', 'theme', 'lang']);
  assert.equal(list.theme, 'yalda'); assert.equal(list.lang, 'fa', 'a phone is told the language of the screen it is joining');
  assert.deepEqual(list.names[0], { name: 'نیما', taken: false });
  assert.equal((await post('/api/join', { name: 'غریبه' })).status, 404, 'only a name at the table can be taken');
  const mine = await json(post('/api/join', { name: 'نیما' }));
  assert.ok(mine.token.length >= 32 && mine.name === 'نیما');
  assert.equal((await post('/api/join', { name: 'نیما' })).status, 409, 'a second device cannot take a claimed seat');
  assert.equal((await get('/api/seat?token=nope')).status, 401);
  const seat = (await get('/api/seat?token=' + mine.token)).body;
  assert.equal(seat.name, 'نیما'); assert.equal(seat.info, '🦌 گوزن‌ها · ۳ ستاره'); assert.equal(seat.theme, 'yalda'); assert.equal(list.theme, 'yalda'); assert.equal(seat.deal && seat.deal.you, undefined);
  assert.equal((await json(fetch(BASE + '/api/status'))).seats.filter(x => x.joined).length, 1);
  // the same device asks again after a reload and still has its seat
  assert.equal((await get('/api/seat?token=' + mine.token)).status, 200);
  // the laptop frees the seat: the old device is out, and the name can be taken again
  await post('/api/seat/free', { name: 'نیما' });
  assert.equal((await get('/api/seat?token=' + mine.token)).status, 401);
  assert.equal((await post('/api/join', { name: 'نیما' })).status, 200);
  // a name that leaves the table takes its seat with it
  await post('/api/table', { names: TABLE.slice(1), info: {} });
  assert.equal((await json(fetch(BASE + '/api/status'))).seats.some(x => x.name === 'نیما'), false);
});

test('roles on everyone\'s phone: each seat is told its own role only, and nobody is told the answer before the laptop releases it', async () => {
  const tok = await seatAll(TABLE);
  const made = await json(post('/api/deal', { phones: 'all', mode: 'draw', roster: TABLE, order: TABLE, spies: 1, words: WORDS, cat: 'چیزها', key: 't-roles' }));
  assert.ok(made.id);
  const views = {};
  for (const n of TABLE) views[n] = (await get('/api/seat?token=' + tok[n])).body.deal;
  const spies = TABLE.filter(n => views[n].you.spy), word = views[TABLE.find(n => !views[n].you.spy)].you.word;
  assert.equal(spies.length, 1);
  assert.ok(WORDS.includes(word));
  for (const n of TABLE) {
    const text = JSON.stringify(views[n]);
    assert.equal(views[n].cat, 'چیزها', 'everyone, the spy included, knows the category');
    if (views[n].you.spy) assert.ok(!text.includes(word), 'the spy is never sent the word');
    else assert.equal(views[n].you.word, word);
    assert.ok(!('answer' in views[n]) && !('spies' in views[n]) && !text.includes('"secret"'), 'no seat is told who the spy is');
  }
  // nothing the laptop, an unjoined device or the dealer's channel can read holds the word or the spy before the release
  const status = await (await fetch(BASE + '/api/status')).text();
  assert.ok(!status.includes(word) && !/"spies"|"answer"|"you"/.test(status), 'the laptop\'s view holds no secret');
  assert.ok(!(await away('GET', '/api/join')).body.includes(word));
  assert.equal(JSON.parse(status).deal.state, 'dealing');
  // progress: who has looked
  for (const n of TABLE.slice(0, 9)) await post('/api/seen', { token: tok[n], id: made.id });
  let d = (await json(fetch(BASE + '/api/status'))).deal;
  assert.equal(d.done, 9); assert.equal(d.state, 'dealing');
  await post('/api/seen', { token: tok[TABLE[9]], id: made.id });
  d = (await json(fetch(BASE + '/api/status'))).deal;
  assert.equal(d.done, 10); assert.equal(d.state, 'ready');
  assert.equal((await get('/api/seat?token=' + tok[TABLE[0]])).body.deal.looked, true);
  // only the laptop can release; then everyone may know
  assert.equal((await away('POST', '/api/release', {})).status, 403);
  assert.equal((await get('/api/seat?token=' + tok[TABLE[0]])).body.deal.released, false);
  const rel = await json(post('/api/release', {}));
  assert.deepEqual(rel.answer, { word, cat: 'چیزها', spies });
  assert.deepEqual((await get('/api/seat?token=' + tok[spies[0]])).body.deal.answer, rel.answer);
  // a cancelled round tells a seat nothing
  await post('/api/cancel', {});
  assert.equal((await get('/api/seat?token=' + tok[TABLE[1]])).body.deal.you, undefined);
});

test('the draw is fair: every seat is the spy about as often as any other, and a word does not come back until the list is used up', async () => {
  const six = TABLE.slice(0, 6), count = Object.fromEntries(six.map(n => [n, 0])), words = [];
  await seatAll(six);
  for (let i = 0; i < 600; i++) {
    await post('/api/deal', { phones: 'all', mode: 'spy', roster: six, spies: 1, words: WORDS, key: 't-fair' });
    const a = (await json(post('/api/release', {}))).answer;
    assert.equal(a.spies.length, 1);
    count[a.spies[0]]++; words.push(a.word);
  }
  for (const n of six) assert.ok(count[n] > 50 && count[n] < 150, `${n} was the spy ${count[n]} times in 600, expected about 100`);
  for (let i = 0; i + 5 <= 50; i += 5) assert.equal(new Set(words.slice(i, i + 5)).size, 5, 'five deals use five different words');
  // two spies when asked, never more than a third of the table
  const nine = TABLE.slice(0, 9);
  await seatAll(nine);
  await post('/api/deal', { phones: 'all', mode: 'spy', roster: nine, spies: 2, words: WORDS, key: 't-two' });
  assert.equal(new Set((await json(post('/api/release', {}))).answer.spies).size, 2);
  await post('/api/deal', { phones: 'all', mode: 'spy', roster: nine, spies: 9, words: WORDS, key: 't-two' });
  assert.equal((await json(post('/api/release', {}))).answer.spies.length, 3);
  assert.equal((await post('/api/deal', { phones: 'all', mode: 'spy', roster: nine, words: [] })).status, 400, 'a round needs words to draw from');
});

test('drawing from phones: one line a turn from the right seat, relayed at once, and the laptop can take a line back', async () => {
  const four = TABLE.slice(0, 4), tok = await seatAll(four), order = [four[2], four[3], four[0], four[1]];
  const made = await json(post('/api/deal', { phones: 'all', mode: 'draw', roster: four, order, spies: 1, words: WORDS, cat: 'چیزها', key: 't-draw' }));
  const stroke = (n, pts, end) => post('/api/stroke', { token: tok[n], id: made.id, pts, end });
  assert.equal((await stroke(order[0], [10, 10, 20, 20], false)).status, 409, 'no line before the laptop opens the board');
  await post('/api/draw/open', {});
  for (const n of four) assert.ok(tok[n], 'every seat was taken for this test');
  assert.equal((await stroke(order[1], [10, 10, 20, 20], false)).status, 403, 'only the seat whose turn it is may draw');
  assert.equal((await post('/api/stroke', { token: 'nope', id: made.id, pts: [1, 1, 2, 2] })).status, 403);
  // a waiting screen hears of the first points at once
  const rev = (await json(fetch(BASE + '/api/status'))).rev, t0 = Date.now();
  const heard = json(fetch(BASE + '/api/status?rev=' + rev + '&have=0'));
  assert.equal((await stroke(order[0], [10, 10, 99999, -5, 30.6, 40.4], false)).status, 200);
  const live = (await heard).deal;
  assert.ok(Date.now() - t0 < 500, 'the line reached a waiting screen in ' + (Date.now() - t0) + ' ms');
  assert.deepEqual(live.tail, [{ by: order[0], i: 0, pts: [10, 10, 1600, 0, 31, 40], done: false }], 'points are whole numbers on the sheet');
  assert.equal(live.k, 0);
  await stroke(order[0], [50, 60], true);
  let d = (await json(fetch(BASE + '/api/status?have=0'))).deal;
  assert.equal(d.k, 1); assert.equal(d.tail.length, 1); assert.equal(d.tail[0].done, true); assert.deepEqual(d.tail[0].pts.slice(-2), [50, 60]);
  assert.equal((await stroke(order[0], [1, 1, 2, 2], true)).status, 403, 'the turn has moved on');
  // a screen that already has the first line is sent only what is new; a seat sees the same picture
  await stroke(order[1], [5, 5, 6, 6], false);
  d = (await json(fetch(BASE + '/api/status?have=1'))).deal;
  assert.equal(d.from, 1); assert.deepEqual(d.tail.map(x => x.by), [order[1]]);
  assert.deepEqual((await get('/api/seat?token=' + tok[order[3]] + '&have=1')).body.deal.tail, d.tail);
  // the laptop takes the unfinished line back, then the finished one; and can pass over a turn
  await post('/api/draw/undo', {});
  d = (await json(fetch(BASE + '/api/status?have=5'))).deal;
  assert.equal(d.k, 1); assert.equal(d.from, 1); assert.equal(d.tail.length, 0);
  await post('/api/draw/undo', {});
  d = (await json(fetch(BASE + '/api/status?have=5'))).deal;
  assert.equal(d.k, 0); assert.equal(d.from, 0);
  await post('/api/draw/skip', {});
  assert.equal((await json(fetch(BASE + '/api/status'))).deal.k, 1);
  // two lines each, then the board is full
  for (let k = 1; k < 8; k++) assert.equal((await stroke(order[k % 4], [k, k, k + 9, k + 9], true)).status, 200);
  assert.equal((await stroke(order[0], [1, 1, 2, 2], true)).status, 409);
  assert.equal((await json(fetch(BASE + '/api/status'))).deal.k, 8);
});

test('one phone passed round: it follows the round, may draw for whoever\'s turn it is, and learns of the release only from the laptop', async () => {
  const code = (await json(post('/api/replace', {}))).code;
  const dealer = (await json(post('/api/pair', { code }))).token, four = TABLE.slice(0, 4), tok = await seatAll(four);
  const made = await json(post('/api/deal', { phones: 'one', mode: 'draw', roster: four, order: four }));
  let d = (await get('/api/deal?token=' + dealer)).body.deal;
  assert.equal(d.phones, 'one'); assert.equal(d.released, false); assert.equal(d.back, 0); assert.equal('answer' in d, false);
  assert.equal((await get('/api/seat?token=' + tok[four[0]])).body.deal.you, undefined, 'a seat has no role in a one-phone round');
  await post('/api/progress', { token: dealer, id: made.id, done: 4, state: 'complete' });
  await post('/api/draw/open', {});
  assert.equal((await post('/api/stroke', { token: tok[four[0]], id: made.id, pts: [1, 1, 2, 2], end: true })).status, 403, 'in a one-phone round only that phone draws');
  assert.equal((await post('/api/stroke', { token: dealer, id: made.id, pts: [1, 1, 2, 2], end: true })).status, 200);
  await post('/api/back', {});
  d = (await get('/api/deal?token=' + dealer)).body.deal;
  assert.equal(d.back, 1); assert.equal(d.k, 1); assert.equal(d.released, false);
  const rel = await json(post('/api/release', {}));
  assert.equal(rel.answer, null, 'the launcher never held this round\'s answer');
  assert.equal((await get('/api/deal?token=' + dealer)).body.deal.released, true);
});

/* ----- the wrapper in the kit, as a command and as a tool server ----- */
const runHost = (args, input) => new Promise(resolve => {
  const p = spawn(process.execPath, [path.join(KIT, 'host.mjs'), '--port', String(PORT), ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
  let out = ''; p.stdout.on('data', d => { out += d; });
  p.on('close', code => resolve({ code, out }));
  if (input != null) { p.stdin.write(input); setTimeout(() => p.stdin.end(), 400); } else p.stdin.end();
});

test('host.mjs as a command: status prints the text and the exit code says whether it worked', async () => {
  await page.push(20, 'Which Door? status #20\nphase: board');
  const ok = await runHost(['status']);
  assert.equal(ok.code, 0);
  assert.equal(ok.out.trim(), 'Which Door? status #20\nphase: board');
  const pageSide = (async () => { const c = await page.next(); assert.equal(c.cmd, 'door 7'); await page.done(c.id, 'door 7 opens.', 21); })();
  assert.equal((await runHost(['door', '7'])).out.trim(), 'door 7 opens.');
  await pageSide;
});

test('host.mjs as a tool server: handshake, tool list and a call', async () => {
  await page.push(30, 'Which Door? status #30\nphase: board');
  const lines = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'game_status', arguments: {} } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'nope', arguments: {} } },
    { jsonrpc: '2.0', id: 5, method: 'resources/list' }
  ].map(o => JSON.stringify(o)).join('\n') + '\n';
  const r = await runHost(['mcp'], lines);
  const got = Object.fromEntries(r.out.trim().split('\n').map(l => JSON.parse(l)).map(m => [m.id, m]));
  assert.equal(got[1].result.protocolVersion, '2025-06-18');
  assert.equal(got[1].result.serverInfo.name, 'which-door-host');
  assert.ok(got[1].result.capabilities.tools);
  assert.deepEqual(got[2].result.tools.map(t => t.name), ['game_status', 'game_do', 'game_wait']);
  for (const t of got[2].result.tools) { assert.ok(t.description.length > 40); assert.equal(t.inputSchema.type, 'object'); }
  assert.deepEqual(got[3].result, { content: [{ type: 'text', text: 'Which Door? status #30\nphase: board' }], isError: false });
  assert.equal(got[4].error.code, -32602);
  assert.equal(got[5].error.code, -32601);
  assert.equal(Object.keys(got).length, 5, 'a notification gets no answer');
});

test('host.mjs check: one line per thing, and the first thing missing says what to do', async () => {
  // no launcher on that port
  const gone = await new Promise(resolve => { const p = spawn(process.execPath, [path.join(KIT, 'host.mjs'), '--port', '1', 'check'], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; p.stdout.on('data', d => { out += d; }); p.on('close', code => resolve({ code, out })); });
  assert.equal(gone.code, 2);
  assert.match(gone.out, /launcher: {2}not running\. Start it first/);
  // the launcher is up and the page has said where the night is
  await page.push(40, 'Which Door? status #40\nphase: setup\noccasion: The winter night game show · greeting: «Welcome in from the cold!»\nlanguage: English (en): the screen is in this language; speak it to the room\nroom: kids: children are at the table. Gentle, simple and patient.');
  const ok = await runHost(['check']);
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, new RegExp('launcher: {2}running at http://127\\.0\\.0\\.1:' + PORT));
  assert.match(ok.out, /game page: open · setup/);
  assert.match(ok.out, /language: {2}English \(en\)/);
  assert.match(ok.out, /room: {6}kids/);
  assert.match(ok.out.trim().split('\n').pop(), /^Ready\./);
});

test('host.mjs setup prints this laptop\'s own paths, and the command it prints really is the tool server', async () => {
  const r = await runHost(['setup']);
  assert.equal(r.code, 0);
  const me = path.join(KIT, 'host.mjs');
  assert.ok(r.out.includes(process.execPath), 'the full path of Node: a desktop app does not always find it by name');
  assert.ok(r.out.includes(`codex mcp add which-door -- "${process.execPath}" "${me}" mcp`), r.out);
  assert.match(r.out, /\[mcp_servers\.which-door\]\n\s+command = '.+'\n\s+args = \['.+host\.mjs', 'mcp'\]/);
  for (const w of ['game_status', 'game_do', 'game_wait', 'STDIO', 'START-HERE.md', 'node host.mjs check']) assert.ok(r.out.includes(w), w);
  // run exactly what it printed: the command, then its two arguments
  const cmd = /command:\s+(.+)\n\s+arguments:\s+(.+)\n\s+(\S+)\n/.exec(r.out);
  assert.ok(cmd, 'the command and its two arguments, one to a line');
  await page.push(41, 'Which Door? status #41\nphase: board');
  const hello = [{ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } } }, { jsonrpc: '2.0', id: 2, method: 'tools/list' }].map(o => JSON.stringify(o)).join('\n') + '\n';
  const got = await new Promise(resolve => { const p = spawn(cmd[1].trim(), [cmd[2].trim(), cmd[3].trim()], { stdio: ['pipe', 'pipe', 'pipe'], env: Object.assign({}, process.env, { WHICH_DOOR_PORT: String(PORT) }) }); let out = ''; p.stdout.on('data', d => { out += d; }); p.on('close', () => resolve(out)); p.stdin.write(hello); setTimeout(() => p.stdin.end(), 400); });
  const msgs = got.trim().split('\n').map(l => JSON.parse(l));
  assert.equal(msgs[0].result.serverInfo.name, 'which-door-host');
  assert.match(msgs[0].result.instructions, /language the status names/);
  // each tool says what it does, so a client can decide when to ask before a call: two only read, none destroys anything, none leaves this laptop
  const tools = Object.fromEntries(msgs[1].result.tools.map(t => [t.name, t.annotations]));
  assert.equal(tools.game_status.readOnlyHint, true); assert.equal(tools.game_wait.readOnlyHint, true);
  assert.equal(tools.game_do.readOnlyHint, false); assert.equal(tools.game_do.destructiveHint, false);
  for (const a of Object.values(tools)) assert.equal(a.openWorldHint, false);
});

test('every command a guide tells someone to run works against the launcher', async () => {
  const fs = await import('node:fs');
  const ROOT = path.join(KIT, '..');
  const guides = ['kit/START-HERE.md', 'kit/START-HERE.fa.md', 'kit/HOST-PROMPT.md', 'kit/AGENTS.md', 'kit/HOST-NOTES.md', 'kit/LAUNCH.md', 'kit/LAUNCH.fa.md', 'docs/ai-host.md', 'README.md', 'README.fa.md'];
  const found = new Map();
  for (const g of guides) for (const m of fs.readFileSync(path.join(ROOT, g), 'utf8').matchAll(/node host\.mjs ((?:do "[^"\n]+"|wait \d+|[a-z]+))/g)) { if (!found.has(m[1])) found.set(m[1], g); }
  for (const want of ['status', 'check', 'setup', 'mcp', 'do "door 12"', 'wait 20']) assert.ok(found.has(want), 'the guides should show: node host.mjs ' + want);
  await page.push(50, 'Which Door? status #50\nphase: board\nturn: Ava (Maples)');
  for (const [cmd, where] of found) {
    const args = cmd.startsWith('do ') ? ['do', cmd.slice(4, -1)] : cmd.split(' ');
    if (args[0] === 'mcp') continue;                           // a server, not a command that ends: the two tests above run it
    if (args[0] === 'wait') args[1] = '1';                     // the same command, without making the test wait twenty seconds
    // a command for the game is answered by the page: stand in for it
    const pageSide = args[0] === 'do' ? (async () => { const c = await page.next(); assert.equal(c.cmd, args[1], where); await page.done(c.id, 'done: ' + c.cmd + '\nWhich Door? status #51\nphase: card · talk', 51); })() : null;
    const r = await runHost(args);
    if (pageSide) await pageSide;
    assert.equal(r.code, 0, `${where}: node host.mjs ${cmd} ended with ${r.code}: ${r.out.slice(0, 200)}`);
    assert.ok(r.out.trim().length > 10, `${where}: node host.mjs ${cmd} printed nothing`);
    assert.ok(!/unknown|not a command/i.test(r.out), `${where}: node host.mjs ${cmd}: ${r.out.slice(0, 120)}`);
  }
  // and the help names every one of them
  const help = (await runHost(['help'])).out;
  for (const v of ['status', 'do', 'wait', 'mcp', 'check', 'setup']) assert.ok(new RegExp('node host\\.mjs ' + v + '\\b').test(help), 'help should list ' + v);
});
