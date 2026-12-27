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
  assert.deepEqual((await (await fetch(BASE + '/api/status')).json()).deal, { id: deal.id, mode: 'spy', roster: ['a', 'b', 'c', 'd'], state: 'dealing', done: 2 });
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
