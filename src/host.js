/* ===== The host interface =====
   The game describes itself in a few lines of text and takes named actions, so a host never has to read the page.
   Everything here is taken from what is already on the screen: the host can never be told more than the room can see.
   It is told less. Anything marked data-hush (a word one player must not hear) and the director's private window are left out. */
const HOST = (() => {
  const KEYNAME = { Space: 'space', Enter: 'enter', KeyN: 'n', KeyS: 's', KeyP: 'p', KeyE: 'e' };
  const LINK_MS = 15 * 60 * 1000;
  let seq = 0, last = '', snap = { seq: 0, phase: 'starting', controls: [] }, linkedAt = 0, timer = 0, relaying = false;
  const waiters = [];
  const tidy = s => String(s == null ? '' : s).replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
  const latin = s => String(s).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0).replace(/٫/g, '.').replace(/\u2212/g, '-');
  const shown = el => !!el && el.getClientRects().length > 0;
  const top = () => modalRoot().lastElementChild;
  const textOf = (root, sel) => { const e = root.querySelector(sel); return e ? tidy(e.textContent) : ''; };

  function labelOf(b) {
    if (b.classList.contains('pbtn')) return textOf(b, '.pb-name') || tidy(b.textContent);
    if (b.classList.contains('gbox')) return tidy(b.getAttribute('aria-label'));
    const c = b.cloneNode(true);
    c.querySelectorAll('kbd, .rankb').forEach(x => x.remove());
    c.querySelectorAll('small').forEach(x => x.prepend(' · '));
    const own = tidy(c.textContent) || tidy(b.getAttribute('aria-label'));
    // «کمتر» and «بیشتر» appear in several rows: say which row
    const f = b.closest('.field, .pl-row'), fl = f && f.querySelector('.f-l, .pl-l');
    return fl ? tidy(fl.textContent) + ': ' + own : own;
  }
  const kindOf = b => b.classList.contains('pbtn') ? 'player' : b.classList.contains('gbox') ? 'box' : b.classList.contains('opt') ? 'option'
    : b.classList.contains('chip') ? 'name' : b.classList.contains('tool') ? 'tool' : 'button';

  /* What can be pressed right now: the buttons of the top window, or of the page when no window is open. */
  function findControls() {
    const m = top(), root = m || document.getElementById('app');
    if (!root || (m && m.dataset.private)) return [];
    return [...root.querySelectorAll('button')]
      .filter(b => !b.disabled && shown(b) && !b.matches('.xbtn, .door, .prow') && !b.closest('[data-hush]'))
      .map((el, i) => ({ n: i + 1, el, kind: kindOf(el), label: labelOf(el), key: KEYNAME[el.dataset.key] || '', on: el.classList.contains('on') || el.getAttribute('aria-pressed') === 'true' }));
  }
  /* The words on a window that are neither a control, a rule, a cue line nor a secret. */
  function screenText(box) {
    const c = box.cloneNode(true);
    c.querySelectorAll('button, .acts, .say, .rules, .example, .timer, canvas, svg, input, textarea, kbd, [data-hush], .kicker, .ctitle, .live-flag, .c-ico, .pgrid, .vault, .opts, .pad, .stepper, .legend').forEach(x => x.remove());
    c.querySelectorAll('p, li, div, tr, h3, section, ol, ul, table').forEach(x => x.append('\n'));
    c.querySelectorAll('span, b, small, em, th, td').forEach(x => x.append(' '));
    const out = c.textContent.split('\n').map(tidy).filter(Boolean).join(' / ');
    return out.length > 420 ? out.slice(0, 417) + '…' : out;
  }
  function standings() {
    return liveTribes().map(t => {
      const m = members(t);
      return { tribe: tName(t), avg: +tribeAvg(t).toFixed(1), jury: m.every(p => p.out), players: m.slice().sort((a, b) => b.stars - a.stars).map(p => ({ name: p.name, stars: p.stars, gifts: giftsOf(p.id).length, left: Math.max(0, S.passes - p.picks) })) };
    });
  }

  function describe() {
    const m = top(), d = { phase: '' };
    if (S && S.phase !== 'tribes') { d.round = [Math.min(S.pass + 1, S.passes), S.passes]; d.choice = [picksDone(), picksDone() + picksLeft()]; }
    if (S && S.phase === 'board' && S.queue.length) { const p = turnP(); d.turn = { name: p.name, tribe: tName(p.tribe) }; }
    if (VIEW !== 'main') { d.phase = 'phone'; d.note = 'This page is a phone view. The host interface runs on the laptop page only.'; d.controls = []; return d; }
    if (m && m.dataset.private) { d.phase = 'private'; d.note = 'The private window is open on the laptop. Nothing from it is shared. Wait for the operator to close it.'; d.controls = []; return d; }
    if (m) {
      const box = m.firstElementChild, card = box.classList.contains('card');
      d.phase = card ? 'card' : 'window';
      d.live = box.dataset.phase === 'live';
      if (d.live) d.flag = textOf(box, '.live-flag');
      d.kicker = textOf(box, '.kicker'); d.title = textOf(box, '.ctitle');
      if (m.dataset.say) d.say = tidy(m.dataset.say);
      const rules = [...box.querySelectorAll('.rules li')].filter(x => !x.closest('[data-hush]')).map(x => tidy(x.textContent)).filter(Boolean);
      if (rules.length) d.rules = rules;
      const exBox = box.querySelector('.example'); if (exBox && !exBox.hidden) d.example = textOf(exBox, '.ex-text');
      const scr = screenText(box); if (scr) d.screen = scr;
      if (box.querySelector('[data-hush]')) d.hush = true;
      const t = [...box.querySelectorAll('.timer')].find(shown);
      if (t) d.clock = { seconds: +t.dataset.sec || 0, state: t.dataset.state || 'stopped' };
      if (box.querySelector('input[type=text]')) d.input = true;
      const st = box.querySelector('.stepper.big .st-val'); if (st) d.number = +latin(tidy(st.textContent)) || 0;
      if (box.querySelector('canvas')) d.drawing = true;
    } else if (!S) {
      d.phase = 'setup'; d.occasion = occasion();
      d.names = parseNames(DRAFT.text);
      d.screen = [...document.querySelectorAll('.setup .facts p, .setup .warn')].map(x => tidy(x.textContent)).filter(Boolean).join(' / ');
    } else if (S.phase === 'tribes') {
      d.phase = 'tribes'; d.occasion = occasion();
      d.tribes = liveTribes().map(t => ({ tribe: tName(t), players: members(t).map(p => p.name) }));
    } else {
      d.phase = S.phase === 'board' ? (S.queue.length ? 'board' : 'round-end') : S.phase === 'final' ? 'final' : S.phase === 'done' ? 'done' : S.phase;
      if (S.phase === 'board') d.doors = S.doors.filter(x => !x.done).map(x => x.n);
      if (S.phase === 'done' && S.final && P(S.final.winner)) d.winner = P(S.final.winner).name;
      d.pace = tidy(paceText());
      // the occasion is worth a line before the first door and between rounds, not on every turn
      if (!S.played || d.phase !== 'board') d.occasion = occasion();
      d.standings = standings();
    }
    d.controls = findControls();
    return d;
  }

  const HELP = 'commands: status · door <number> · press <number | key | label> · pick <player name> · set <number> · type <text> · names <name، name، …> · undo · cancel · wait [seconds] · help';
  function toText(d) {
    const L = [], ln = (k, v) => { if (v !== '' && v != null) L.push(k + ': ' + v); };
    const stage = d.phase === 'card' || d.phase === 'window' ? (d.live ? 'LIVE: the operator presses, you stay quiet. Use wait.' : 'talk: yours to explain and press') : '';
    ln('phase', d.phase + (stage ? ' · ' + stage : ''));
    if (d.note) ln('note', d.note);
    if (d.occasion) ln('occasion', d.occasion + ' · greeting: «' + THEME().greet + '»');
    // the room's language, said where the occasion is said: speak it, whatever language these status lines are in
    if (d.occasion) ln('language', LANGS[LANG].name + ' (' + LANG + '): the screen is in this language; speak it to the room');
    // who is at the table: it sets how the host talks (the playbook has a register for each)
    if (d.occasion) ln('room', audienceOf() + ': ' + { kids: 'children are at the table. Gentle, simple and patient; hype everyone, tease no one. The wheel gives small dares.', family: 'a family of all ages. Clean and warm; elders are royalty, children get hype.', friends: 'friends. Quicker and cheekier; tease choices and luck harder, never a person.' }[audienceOf()]);
    if (d.turn) ln('turn', d.turn.name + ' (' + d.turn.tribe + ')');
    if (d.round) ln('progress', 'round ' + d.round[0] + ' of ' + d.round[1] + ' · ' + d.choice[0] + ' of ' + d.choice[1] + ' choices made' + (d.pace ? ' · ' + latin(d.pace) : ''));
    if (d.flag) ln('flag', '«' + d.flag + '»');
    if (d.kicker || d.title) ln('on screen', [d.kicker, d.title && '«' + d.title + '»'].filter(Boolean).join(' · '));
    if (d.say) ln('say', '«' + d.say + '»');
    if (d.rules) { L.push('rules:'); d.rules.forEach(r => L.push('  - ' + r)); }
    if (d.example) ln('example', d.example);
    if (d.screen) ln('also on screen', d.screen);
    if (d.hush) L.push('hidden: the screen shows something one player must not hear. It is not in this status. Never guess it aloud.');
    if (d.clock) ln('clock', d.clock.seconds + ' s, ' + d.clock.state);
    if (d.input) L.push('input: a text box is open. Use: type <text>, then press its confirm button.');
    if (d.number != null) ln('number', d.number + ' (use: set <number>, then press the confirm button)');
    if (d.drawing) L.push('drawing: the players draw on the shared board. Nothing for you to press until they finish.');
    if (d.names) ln('names (' + d.names.length + ')', d.names.join('، ') || 'none yet. Use: names <name، name، …>');
    if (d.tribes) d.tribes.forEach(t => ln(t.tribe, t.players.join('، ')));
    if (d.winner) ln('winner', d.winner);
    if (d.doors) ln('closed doors', d.doors.join(' ') + ' (use: door <number>)');
    if (d.standings) { L.push('standings:'); d.standings.forEach(t => L.push('  ' + t.tribe + (t.jury ? ' (jury)' : '') + ' avg ' + t.avg + ': ' + t.players.map(p => p.name + ' ' + p.stars + '★' + (p.gifts ? ' ' + p.gifts + '🎁' : '')).join(' · '))); }
    const cs = d.controls || [];
    if (cs.length && !d.live) {
      L.push('controls (use: press <number>):');
      // long runs of names, boxes and numbers go on one line; real buttons get a line each
      let run = [];
      const flush = () => { if (run.length) { L.push('  ' + run.map(c => c.n + ' ' + c.label + (c.on ? ' ✓' : '')).join(' · ')); run = []; } };
      cs.forEach(c => {
        if (c.kind === 'button' || c.kind === 'tool') { flush(); L.push('  ' + c.n + ' «' + c.label + '»' + (c.key ? ' [' + c.key + ']' : '') + (c.on ? ' ✓' : '')); }
        else { if (run.length && run[0].kind !== c.kind) flush(); run.push(c); }
      });
      flush();
    } else if (d.live && cs.length) L.push('operator keys: ' + cs.filter(c => c.key).map(c => '[' + c.key + '] «' + c.label + '»').join(' · '));
    return L.join('\n');
  }
  const strip = d => Object.assign({}, d, { seq, controls: (d.controls || []).map(c => ({ n: c.n, kind: c.kind, label: c.label, key: c.key, on: c.on })) });

  /* Work out the status again; a change wakes anyone waiting and goes to the launcher. */
  function refresh() {
    clearTimeout(timer); timer = 0;
    let d;
    try { d = describe(); } catch (e) { d = { phase: 'error', note: String(e && e.message), controls: [] }; }
    const t = toText(d);
    snap = d;
    if (t !== last) { last = t; seq++; waiters.splice(0).forEach(f => f()); push(); }
    return d;
  }
  const poke = () => { if (!timer) timer = setTimeout(refresh, 40); };
  const text = () => 'Which Door? status #' + seq + '\n' + last;
  const waitChange = (since, ms) => new Promise(res => {
    if (seq > since) return res(true);
    let done = false;
    const fin = v => { if (!done) { done = true; res(v); } };
    waiters.push(() => fin(true)); setTimeout(() => fin(false), ms);
  });
  /* After an action, give the page a moment to reach its next stage, so the reply already describes it. */
  async function settle() {
    const t0 = performance.now(); let quiet = performance.now(), before = seq;
    for (;;) {
      await sleep(30); refresh();
      const now = performance.now();
      if (seq !== before) { before = seq; quiet = now; }
      const m = top(), guarded = !!(m && (m.classList.contains('guard') || m.querySelector('.acts.guard'))) || OPENING;
      if ((!guarded && now - quiet > 110) || now - t0 > 2500) return;
    }
  }
  async function guardClear() {
    for (let i = 0; i < 40; i++) { const m = top(); if (!m || !(m.classList.contains('guard') || m.querySelector('.acts.guard'))) return; await sleep(20); }
  }
  function target(arg, kind) {
    const cs = snap.controls && snap.controls.length && snap.controls[0].el ? snap.controls : findControls();
    const pool = kind ? cs.filter(c => c.kind === kind) : cs, a = tidy(arg).replace(/^[«"']|[»"']$/g, ''), low = latin(a).toLowerCase();
    if (!a) return null;
    if (/^\d+$/.test(low) && !kind) return cs.find(c => c.n === +low) || null;
    const byKey = pool.find(c => c.key && c.key === low); if (byKey) return byKey;
    const exact = pool.filter(c => c.label === a); if (exact.length === 1) return exact[0];
    const starts = pool.filter(c => c.label.startsWith(a)); if (starts.length === 1) return starts[0];
    const has = pool.filter(c => c.label.includes(a)); return has.length === 1 ? has[0] : null;
  }
  const options = () => 'It is not on offer. ' + (snap.controls && snap.controls.length ? 'On offer: ' + snap.controls.map(c => c.n + ' ' + c.label).join(' · ') : 'Nothing can be pressed right now.');

  async function run(verb, arg) {
    refresh();
    const m = top(), live = !!(m && m.firstElementChild.dataset.phase === 'live');
    if (verb === 'status' || verb === '') return '';
    if (verb === 'help') return HELP;
    if (snap.phase === 'private' || snap.phase === 'phone') return 'refused: ' + snap.note;
    if (verb === 'door') {
      const n = +latin(arg);
      if (m) return 'refused: a window is open. Finish it first.';
      if (!S || S.phase !== 'board' || !S.queue.length) return 'refused: no door can be opened now.';
      const d = S.doors.find(x => x.n === n);
      if (!d) return 'refused: there is no door ' + arg + '.';
      if (d.done) return 'refused: door ' + n + ' is already open. Closed doors: ' + S.doors.filter(x => !x.done).map(x => x.n).join(' ');
      openDoor(n); return 'door ' + n + ' opens for ' + turnP().name + '.';
    }
    if (verb === 'press' || verb === 'pick') {
      if (live) return 'refused: this round is live. The operator presses; you stay quiet. Use: wait';
      await guardClear(); refresh();
      const c = target(arg, verb === 'pick' ? 'player' : null);
      if (!c) return 'refused: «' + arg + '» ' + options();
      c.el.click(); return 'pressed «' + c.label + '».';
    }
    if (verb === 'set') {
      if (live) return 'refused: this round is live.';
      const want = +latin(arg), box = m && m.querySelector('.stepper.big');
      if (!box || isNaN(want)) return 'refused: there is no number to set.';
      const val = () => +latin(tidy(box.querySelector('.st-val').textContent)), bs = box.querySelectorAll('button');
      for (let i = 0; i < 80 && val() !== want; i++) { const was = val(); (want < was ? bs[0] : bs[bs.length - 1]).click(); if (val() === was) break; }
      return val() === want ? 'number set to ' + want + '.' : 'the number stopped at ' + val() + ' (that is as far as it goes).';
    }
    if (verb === 'type') {
      const inp = m && m.querySelector('input[type=text]');
      if (!inp) return 'refused: there is no text box.';
      inp.value = arg.slice(0, +inp.maxLength > 0 ? +inp.maxLength : 60); inp.dispatchEvent(new Event('input', { bubbles: true }));
      return 'typed «' + inp.value + '».';
    }
    if (verb === 'names') {
      const ta = !m && !S && document.getElementById('names');
      if (!ta) return 'refused: names are entered on the first screen only.';
      ta.value = parseNames(arg).join('\n'); ta.dispatchEvent(new Event('input', { bubbles: true }));
      return 'names set: ' + parseNames(arg).length + '.';
    }
    if (verb === 'undo') {
      if (m) return 'refused: a window is open. Use cancel to close a card opened by mistake.';
      if (!UNDO.length) return 'nothing to undo.';
      undo(); return 'the last finished step was undone.';
    }
    if (verb === 'cancel') {
      if (live) return 'refused: this round is live.';
      const x = m && m.querySelector('.xbtn');
      if (!x) return 'refused: this window has no close button.';
      x.click(); return 'closed, and everything it changed was put back.';
    }
    return 'unknown command «' + verb + '». ' + HELP;
  }
  /* One call, one step: do it, let the page settle, answer with the new status. */
  async function act(line) {
    link();
    const mm = /^\s*(\S*)\s*([\s\S]*)$/.exec(String(line == null ? '' : line)), verb = mm[1].toLowerCase(), arg = mm[2].trim();
    if (verb === 'wait') { await waitChange(seq, Math.min(60, Math.max(1, +latin(arg) || 25)) * 1000); refresh(); return text(); }
    let note = '';
    try { note = await run(verb, arg); } catch (e) { note = 'error: ' + (e && e.message); }
    if (verb !== 'status' && verb !== 'help' && verb !== '') await settle(); else refresh();
    return (note ? note + '\n' : '') + text();
  }

  /* ----- a host is listening: cue lines leave the TV ----- */
  const linked = () => linkedAt > 0 && Date.now() - linkedAt < LINK_MS;
  function link(at) { const was = linked(); linkedAt = at === 0 ? 0 : (at || Date.now()); if (was !== linked()) paintCues(); }

  /* ----- through the launcher: this page (on the laptop only) hands its status over and takes commands back ----- */
  async function call(path, body, ms) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 4000);
    try {
      const r = await fetch('api/host/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal } : { signal: c.signal, cache: 'no-store' });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  function push() { if (relaying) call('push', { seq, text: text(), json: strip(snap) }); }
  async function relay() {
    if (relaying || !NET.ok || VIEW !== 'main' || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    relaying = true; push();
    for (;;) {
      const r = await call('next', null, 30000);
      if (!r) { await sleep(1500); continue; }
      if (r.host) link();
      if (r.id) { const out = await act(r.cmd); await call('done', { id: r.id, text: out, seq, json: strip(snap) }); }
      else if (r.resend) push();
    }
  }
  function boot() {
    const ob = new MutationObserver(list => {
      if (list.some(x => !(x.target.nodeType === 1 ? x.target : x.target.parentElement || document.body).closest('.timer') || x.attributeName === 'data-state')) poke();
    });
    ['app', 'modals'].forEach(id => { const e = document.getElementById(id); if (e) ob.observe(e, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'disabled', 'hidden', 'data-phase', 'data-state', 'aria-pressed'] }); });
    refresh(); paintCues();
  }
  return {
    boot, relay, linked, refresh,
    status() { link(); refresh(); return text(); },
    json() { link(); refresh(); return strip(snap); },
    act, wait: sec => act('wait ' + (sec || 25)),
    get seq() { return seq; }
  };
})();
/* For an agent that drives the browser: one call instead of reading the page.
   whichDoor.status() · whichDoor.act('door 12') · whichDoor.act('press 1') · whichDoor.wait(20) */
window.whichDoor = { status: () => HOST.status(), json: () => HOST.json(), act: c => HOST.act(c), wait: s => HOST.wait(s) };
