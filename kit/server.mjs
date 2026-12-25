#!/usr/bin/env node
// Which Door?: local launcher. Serves the game from this folder on this laptop and on the home Wi-Fi.
// Nothing leaves the house: no internet, no accounts, no port forwarding. Stop it with Ctrl+C.
//
//   node server.mjs            (port 8000, or the next free one)
//   node server.mjs 8123       (a port of your choice)
//
// What it keeps, in memory only: whether one phone is paired as the role dealer, and how far the
// current deal has got. Roles themselves are drawn on the phone and never reach this program.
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
let deal = null;           // { id, mode, roster, state, done }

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
const isLaptop = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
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
const publicDeal = () => deal && { id: deal.id, mode: deal.mode, roster: deal.roster, state: deal.state, done: deal.done };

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

    // laptop only: prepare a deal, watch it, replace the phone
    if (route === 'POST /api/deal' || route === 'GET /api/status' || route === 'POST /api/cancel' || route === 'POST /api/replace') {
      if (!isLaptop(req)) return send(res, 403, { error: 403 });
      if (route === 'POST /api/deal') {
        const b = await readJson(req);
        const roster = Array.isArray(b.roster) ? b.roster.slice(0, 20).map(s => String(s).slice(0, 30)) : [];
        if (roster.length < 3) return send(res, 400, { error: 400 });
        deal = { id: crypto.randomBytes(6).toString('hex'), mode: b.mode === 'draw' ? 'draw' : 'spy', roster, state: 'waiting', done: 0 };
        return send(res, 200, { id: deal.id, paired: !!dealer, code });
      }
      if (route === 'POST /api/cancel') { if (deal) deal.state = 'cancelled'; return send(res, 200, { ok: true }); }
      if (route === 'POST /api/replace') { dealer = null; code = newCode(); return send(res, 200, { paired: false, code }); }
      return send(res, 200, { paired: !!dealer, code, deal: publicDeal() });
    }

    // the phone: pair once with the code on the laptop, then follow the deal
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
      return send(res, 200, { deal: publicDeal() });
    }
    if (route === 'POST /api/progress') {
      const b = await readJson(req);
      if (!dealer || b.token !== dealer.token) return send(res, 401, { error: 401 });
      if (deal && b.id === deal.id && deal.state !== 'cancelled') {
        deal.done = Math.max(0, Math.min(deal.roster.length, Number(b.done) || 0));
        if (['dealing', 'complete'].includes(b.state)) deal.state = b.state;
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
      console.log('  On the phone, same Wi-Fi (or scan the code the game shows under "اتصالِ گوشی"):');
      lan.forEach((a, i) => console.log('      http://' + a + ':' + p + '/#dealer' + (lan.length > 1 ? (i ? '   (only if the first one does not open)' : '   (the one the game shows)') : '')));
      console.log('\n  If the phone cannot open it: check both are on the same Wi-Fi and not a guest network,');
      console.log('  and that Node.js is allowed through Windows Firewall for the kind of network your Wi-Fi is set to');
      console.log('  (Private or Public). LAUNCH.md has the steps.');
    } else {
      console.log('  No Wi-Fi address found. The game works on this laptop; the phone link needs Wi-Fi.');
    }
    console.log('');
  });
}
if (!fs.existsSync(PAGE)) { console.error('index.html is missing next to server.mjs.'); process.exit(1); }
listen(WANT, 10);
