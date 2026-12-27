#!/usr/bin/env node
// Which Door?: the host's way in. It talks to the launcher (server.mjs) on this same laptop, and to nothing else.
//
//   node host.mjs status              what is happening now, in a few lines of text
//   node host.mjs do "door 12"        one action; the reply is the new status
//   node host.mjs wait 20             come back when something changes, or after 20 seconds
//   node host.mjs mcp                 run as a tool server (Model Context Protocol, over stdio), for agents that take tools
//
// Game commands: door <number> · press <number | key | label> · pick <player name> · set <number> · type <text>
//                names <name، name، …> · undo · cancel · help
//
// The launcher's port: --port 8000, or WHICH_DOOR_PORT. Without either, ports 8000 to 8010 are tried.
// Needs Node.js 18 or newer and nothing else.

const VERSION = '1.4.0';
const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf('--' + name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const wantPort = Number(flag('port') || process.env.WHICH_DOOR_PORT || 0);
let base = null;

async function get(url, ms) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms || 3000), cache: 'no-store' });
  return r;
}
async function findBase() {
  if (base) return base;
  const ports = wantPort ? [wantPort] : Array.from({ length: 11 }, (_, i) => 8000 + i);
  for (const p of ports) {
    try {
      const r = await get('http://127.0.0.1:' + p + '/api/info', 700), j = await r.json();
      if (j && j.app === 'doors') { base = 'http://127.0.0.1:' + p; return base; }
    } catch (e) { /* not there: try the next */ }
  }
  throw new Error('The game launcher is not running on this laptop' + (wantPort ? ' on port ' + wantPort : '') + '. Start it first (start.cmd, start.sh or: node server.mjs).');
}
/* Every call answers with status text. A refusal is also text: the game explains itself. */
async function game(kind, arg) {
  let b;
  try { b = await findBase(); } catch (e) { return { ok: false, text: e.message }; }
  try {
    let r;
    if (kind === 'status') r = await get(b + '/api/host/status', 5000);
    else if (kind === 'wait') r = await get(b + '/api/host/wait?timeout=' + Math.min(60, Math.max(1, Number(arg) || 25)), 70000);
    else r = await fetch(b + '/api/host/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd: String(arg || '') }), signal: AbortSignal.timeout(20000) });
    const text = await r.text();
    return { ok: r.ok, text: r.status === 403 ? 'Refused: the host interface answers this laptop only.' : text };
  } catch (e) {
    base = null;
    return { ok: false, text: 'Could not reach the game launcher: ' + (e && e.message) };
  }
}

/* ----- as a tool server ----- */
const TOOLS = [
  { name: 'game_status', description: 'Read where the game night is right now: the phase, whose turn it is, what the screen shows, the line for you to say, the rules to explain, and the controls on offer. Call it once when you start, and whenever you are unsure. The replies of the other two tools already contain the new status, so you rarely need it in between.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'game_do', description: 'Do one thing in the game and get the new status back in the same reply. Commands: "door 12" opens a door for the player whose turn it is · "press 2" presses control number 2 from the status ("press space" or a button label also work) · "pick <player name>" chooses a player · "set 5" sets a number · "type <text>" fills a text box · "names <name، name، …>" enters the players on the first screen · "undo" takes back the last finished step · "cancel" closes a card opened by mistake. During a live round every press is refused: the operator presses then, and you use game_wait.',
    inputSchema: { type: 'object', properties: { command: { type: 'string', description: 'One command, for example: door 12' } }, required: ['command'], additionalProperties: false } },
  { name: 'game_wait', description: 'Wait until something changes in the game, for example the operator recording the result of a live round, then return the status. Returns after the given number of seconds if nothing changed (default 25, at most 60). Stay silent while you wait in a live round.',
    inputSchema: { type: 'object', properties: { seconds: { type: 'number', description: 'How long to wait at most. Default 25.' } }, additionalProperties: false } }
];
const INSTRUCTIONS = 'You are hosting a family game night through three tools. Start with game_status. Each step is one call: game_do answers with the new status, so do not read the screen or take screenshots. Speak the "say" line in your own words, explain the "rules", act out the "example", then press. When the status says LIVE, stay quiet and call game_wait. Never say anything the status marks as hidden. The playbook in AGENTS.md has the rest.';
const KNOWN = ['2024-11-05', '2025-03-26', '2025-06-18'];

async function rpc(msg) {
  const { id, method, params } = msg;
  const ok = result => ({ jsonrpc: '2.0', id, result });
  if (method === 'initialize') return ok({ protocolVersion: KNOWN.includes(params && params.protocolVersion) ? params.protocolVersion : KNOWN[KNOWN.length - 1], capabilities: { tools: {} }, serverInfo: { name: 'which-door-host', version: VERSION }, instructions: INSTRUCTIONS });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: TOOLS });
  if (method === 'tools/call') {
    const name = params && params.name, a = (params && params.arguments) || {};
    let r;
    if (name === 'game_status') r = await game('status');
    else if (name === 'game_do') r = await game('do', a.command);
    else if (name === 'game_wait') r = await game('wait', a.seconds);
    else return { jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool: ' + name } };
    return ok({ content: [{ type: 'text', text: r.text }], isError: !r.ok });
  }
  if (id === undefined) return null;   // a notification: nothing to answer
  return { jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } };
}
function serve() {
  let buf = '';
  const out = o => { if (o) process.stdout.write(JSON.stringify(o) + '\n'); };
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', async chunk => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch (e) { out({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); continue; }
      for (const m of Array.isArray(msg) ? msg : [msg]) {
        if (!m || typeof m.method !== 'string') continue;   // a reply to something we never asked: ignore
        try { out(await rpc(m)); } catch (e) { if (m.id !== undefined) out({ jsonrpc: '2.0', id: m.id, error: { code: -32603, message: String(e && e.message) } }); }
      }
    }
  });
  process.stdin.on('end', () => process.exit(0));
}

/* ----- as a command ----- */
const HELP = `Which Door? host interface ${VERSION}

  node host.mjs status            what is happening now
  node host.mjs do "door 12"      one action; the reply is the new status
  node host.mjs wait 20           come back when something changes, or after 20 seconds
  node host.mjs mcp               run as a tool server for agents that take tools

Game commands: door <number> · press <number | key | label> · pick <player name> · set <number> · type <text>
               names <name، name، …> · undo · cancel · help
Port: --port 8000 or WHICH_DOOR_PORT. Without either, ports 8000 to 8010 are tried.`;

const verb = (args[0] || 'help').toLowerCase();
if (verb === 'mcp') serve();
else if (verb === 'help' || verb === '--help' || verb === '-h') console.log(HELP);
else {
  const r = verb === 'status' ? await game('status') : verb === 'wait' ? await game('wait', args[1]) : await game('do', (verb === 'do' ? args.slice(1) : args).join(' '));
  console.log(r.text);
  process.exit(r.ok ? 0 : 2);
}
