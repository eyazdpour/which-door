/* ===== Everyone's phone =====
   The TV page tells the launcher who is at the table. A guest opens the page on their own phone (the code on the TV ends in #join),
   takes the seat with their name, and from then on that phone shows what is theirs alone: their role, and the canvas when it is
   their turn to draw. This file holds both sides: the phone's seat, and the TV's list of seats, deal and drawing feed.
   Nothing secret is ever given to the TV page before the operator releases it: the launcher draws the roles and keeps them. */
const nap = ms => new Promise(r => setTimeout(r, ms));
const joinUrl = () => (NET.lan[0] || location.origin) + '/#join';
function qrJoin() {
  const url = joinUrl(), box = h('div', { class: 'qr' });
  try {
    if (typeof qrcode === 'function') { const q = qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 6, margin: 3, scalable: true }); }
  } catch (e) { /* too long for a code: the typed link below still works */ }
  return h('div', { class: 'qr-wrap' }, box, h('div', { class: 'qr-info' },
    h('p', {}, 'هر کس با دوربینِ گوشیِ خودش اسکن کند و اسمش را انتخاب کند. گوشی باید روی همین وای‌فای باشد.'),
    h('p', { class: 'link', dir: 'ltr' }, url)));
}

/* ----- the TV's side ----- */
/* Who is at the table, in seating order, with each player's public line. Sent when it changes. */
let tableSent = '', tableTimer = 0;
function netTable() {
  if (!NET.ok || VIEW !== 'main') return;
  const names = S ? S.players.map(p => p.name) : parseNames(DRAFT.text), info = {};
  if (S) S.players.forEach(p => { info[p.name] = tName(p.tribe) + ' · ' + fa(p.stars) + ' ستاره'; });
  const body = JSON.stringify({ names, info, theme: themeId(), lang: LANG });
  if (body === tableSent) return;
  tableSent = body;
  api('table', JSON.parse(body)).then(r => { if (!r || r.error) tableSent = ''; });
}
const tableSoon = () => { clearTimeout(tableTimer); tableTimer = setTimeout(netTable, 400); };

/* «اتصالِ گوشی»: the code to scan, who has taken a seat, and a way to free one. */
async function phoneLink() {
  if (busy()) return;
  if (!NET.ok) return dealerLink();
  netTable();
  const box = h('div', { class: 'wait' });
  let open = true, st = null;
  const free = async name => {
    const r = await dialog({ kicker: 'اتصالِ گوشی', title: 'صندلیِ ' + name + ' آزاد شود؟', body: big('گوشی‌ای که با این اسم وصل است جدا می‌شود و ' + name + ' می‌تواند دوباره وصل شود.'), actions: [{ k: 'y', label: 'آزاد کن', kind: 'primary' }, { k: 'n', label: 'نه', kind: 'ghost' }] });
    if (r === 'y') { await api('seat/free', { name }); refresh(); }
  };
  const paint = () => {
    const seats = st ? st.seats : [], on = seats.filter(x => x.joined).length;
    setKids(box, qrJoin(),
      seats.length ? h('div', { class: 'count' }, fa(on) + ' از ' + fa(seats.length) + ' نفر وصل‌اند') : h('p', { class: 'sub' }, 'اول اسمِ بازیکن‌ها را وارد کن؛ بعد هر کس اسمِ خودش را روی گوشی‌اش انتخاب می‌کند.'),
      h('div', { class: 'seats' }, seats.map(x => { const b = h('button', { class: 'chip seat' + (x.joined ? ' on' : ''), type: 'button', onclick: () => { if (x.joined) free(x.name); } }, x.name + (x.joined ? ' ✓' : '')); b.disabled = !x.joined; return b; })),
      on ? h('p', { class: 'sub' }, 'برای آزاد کردنِ یک صندلی روی اسمش بزن.') : null);
  };
  const refresh = async () => { const s = await api('status'); if (open && s && !s.error) { st = s; paint(); } };
  paint(); refresh();
  const iv = setInterval(refresh, 1500);
  const r = await dialog({ kicker: 'اتصالِ گوشی', title: 'گوشیِ هر کس، صندلیِ خودش', body: box, actions: [{ k: 'x', label: 'بستن', kind: 'primary' }, { k: 'one', label: 'فقط یک گوشی داریم', kind: 'ghost' }] });
  open = false; clearInterval(iv);
  if (r === 'one') dealerLink();
}

/* Roles on everyone's own phone. The TV shows who is connected and how many have looked; never a role. False means: use one phone instead. */
async function dealAll(sh, mode, roster, order, link) {
  let spies = 1;
  if (roster.length >= 9) spies = +(await sh.show({ title: 'چند جاسوس؟', body: big('با این تعداد نفر، دو جاسوس هم می‌شود داشت.'), actions: [{ k: '1', label: 'یک جاسوس', kind: 'primary' }, { k: '2', label: 'دو جاسوس', kind: 'ghost' }] })) || 1;
  const cat = mode === 'draw' ? pick(Object.keys(DATA.drawWords)) : '', words = mode === 'draw' ? DATA.drawWords[cat] : DATA.spyPlaces;
  const made = await api('deal', { phones: 'all', mode, roster, order, spies, words, cat, key: mode === 'draw' ? 'd:' + cat : 's' });
  if (!made || !made.id) return false;
  const box = h('div', { class: 'wait' });
  let st = null, settle, ready = false, alive = true;
  const paint = () => {
    const seen = st && st.deal ? st.deal.seen : [], out = (st ? st.seats : []).filter(x => !x.joined && roster.includes(x.name)).map(x => x.name), slow = roster.filter(n => !seen.includes(n) && !out.includes(n));
    setKids(box,
      h('p', { class: 'bigtext' }, ready ? 'همه نقش‌شان را دیدند.' : 'هر کس روی گوشیِ خودش «نقشم را نشان بده» را بزند. فقط خودش ببیند!'),
      h('div', { class: 'count' }, fa(seen.length) + ' از ' + fa(roster.length)),
      out.length ? h('p', { class: 'sub' }, 'هنوز وصل نشده‌اند: ' + out.join('، ')) : null,
      !out.length && slow.length ? h('p', { class: 'sub' }, 'هنوز نگاه نکرده‌اند: ' + slow.join('، ')) : null,
      out.length ? qrJoin() : null);
  };
  const stage = () => sh.show(ready
    ? { title: 'نقش‌ها آماده است', body: box, actions: [{ k: 'go', label: 'شروعِ بازی', kind: 'primary' }] }
    : { title: 'نقش‌ها روی گوشی‌هاست', body: box, actions: [{ k: 'go', label: 'منتظرِ بقیه نمان؛ شروع کن', kind: 'ghost' }, { k: 'one', label: 'با یک گوشی، دست‌به‌دست', kind: 'ghost' }] }).then(k => settle(k));
  (async () => {
    let rv = null;
    while (alive) {
      const s = await api('status' + (rv == null ? '' : '?rev=' + rv), null, 25000);
      if (!alive) break;
      if (!s || s.error) { rv = null; await nap(800); continue; }
      rv = s.rev;
      if (!s.deal || s.deal.id !== made.id) continue;
      st = s; paint();
      if (s.deal.state === 'ready' && !ready) { ready = true; SFX.reveal(); stage(); }
    }
  })();
  sh.cleanup(() => { alive = false; });
  paint();
  const k = await new Promise(res => { settle = res; stage(); });
  alive = false;
  if (k === 'one') { await api('cancel', {}); return false; }
  Object.assign(link, { phones: 'all', id: made.id, cat });
  return true;
}

/* A shared picture on one canvas: the finished lines, the line being drawn, and, where this device may draw, a finger or a mouse.
   Points are whole numbers on a 1600 by 900 sheet, in one flat list per line: x, y, x, y. */
function sketch(o) {
  const W = 1600, H = 900;
  const cv = h('canvas', { class: 'cv', width: W, height: H, 'aria-label': 'بومِ نقاشیِ مشترک' }), ctx = cv.getContext('2d');
  let mine = null, sent = 0, timer = 0;
  const line = (pts, c) => {
    ctx.strokeStyle = c; ctx.beginPath();
    for (let i = 0; i + 1 < pts.length; i += 2) { if (i) ctx.lineTo(pts[i], pts[i + 1]); else ctx.moveTo(pts[i], pts[i + 1]); }
    if (pts.length === 2) ctx.lineTo(pts[0] + 0.5, pts[1] + 0.5);
    ctx.stroke();
  };
  function redraw() {
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of o.strokes()) line(s.pts, o.color(s.i));
    const cur = mine || o.cur();
    if (cur) line(cur.pts, o.color(cur.i));
  }
  if (o.send) {
    const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * W / r.width), Math.round((e.clientY - r.top) * H / r.height)]; };
    const flush = end => { if (!mine) return; const pts = mine.pts.slice(sent); sent = mine.pts.length; if (pts.length || end) o.send(pts, end); };
    cv.addEventListener('pointerdown', e => {
      if (mine || !o.can()) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
      mine = { i: o.turn(), pts: pos(e) }; sent = 0;
      timer = setInterval(() => flush(false), 70);
      redraw();
    });
    cv.addEventListener('pointermove', e => { if (mine) { mine.pts.push(...pos(e)); redraw(); } });
    const end = () => {
      if (!mine) return;
      clearInterval(timer);
      if (mine.pts.length === 2) mine.pts.push(mine.pts[0] + 1, mine.pts[1] + 1);
      flush(true);
      const done = mine; mine = null;
      o.done(done); redraw();
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  }
  redraw();
  return { el: cv, redraw, busy: () => !!mine };
}
/* What the launcher sent about the picture, folded into what this device already has. */
function takeLines(box, d) {
  box.strokes.length = Math.min(box.strokes.length, d.from || 0);
  box.cur = null;
  for (const s of d.tail || []) { if (s.done) box.strokes.push(s); else box.cur = s; }
  if (box.pending && d.k > box.pending.i) box.pending = null;
}
const inkOf = (i, n) => INK[(i % n) % INK.length];

/* ----- the phone's side: a seat ----- */
const SEATKEY = 'shab24-seat';
const SEAT = { theme: '', token: null, name: '', names: null, note: '', lost: false, d: null, info: '', rev: null, peek: false, strokes: [], cur: null, pending: null, alive: false, kind: '', pad: null, q: Promise.resolve() };
let seatDraw = null;
const myTurn = d => !!d && d.mode === 'draw' && d.phones === 'all' && d.board && d.k < d.total && d.order[d.k % d.order.length] === SEAT.name;
const seatKind = () => {
  const d = SEAT.d;
  if (!SEAT.token) return 'join:' + JSON.stringify(SEAT.names) + SEAT.note + SEAT.lost;
  if (!d || d.state === 'cancelled') return 'idle:' + SEAT.info + SEAT.lost;
  return ['round', d.id, d.state, d.released, SEAT.peek, d.looked, !!d.you, d.board, SEAT.lost, d.phones].join(':');
};
async function seatLoop() {
  const saved = fetchStore(SEATKEY);
  if (saved && saved.token) { SEAT.token = saved.token; SEAT.name = saved.name; }
  for (;;) {
    if (VIEW !== 'seat') { await nap(1000); continue; }
    if (!NET.ok) { await netInit(); if (!NET.ok) { SEAT.lost = true; seatPaint(); await nap(2000); continue; } }
    if (!SEAT.token) {
      const j = await api('join');
      SEAT.lost = !j || !!j.error; if (j && j.names) SEAT.names = j.names;
      followLang(j && j.lang); seatDress(j && j.theme); seatPaint(); await nap(2000); continue;
    }
    const r = await api('seat?token=' + encodeURIComponent(SEAT.token) + (SEAT.rev == null ? '' : '&rev=' + SEAT.rev) + '&have=' + SEAT.strokes.length, null, 25000);
    if (!r) { SEAT.lost = true; SEAT.rev = null; seatPaint(); await nap(1200); continue; }
    if (r.error === 401) { SEAT.token = null; store(SEATKEY, null); SEAT.d = null; SEAT.rev = null; SEAT.names = null; SEAT.note = 'صندلی‌ات آزاد شد. اگر هنوز بازی می‌کنی، دوباره اسمت را انتخاب کن.'; seatPaint(); continue; }
    if (r.error) { await nap(1200); continue; }
    const was = SEAT.d && SEAT.d.id;
    Object.assign(SEAT, { lost: false, rev: r.rev, info: r.info, name: r.name, d: r.deal });
    if (!r.deal || r.deal.id !== was) Object.assign(SEAT, { peek: false, strokes: [], cur: null, pending: null });
    if (r.deal && r.deal.mode === 'draw') takeLines(SEAT, r.deal);
    followLang(r.lang); seatDress(r.theme); seatPaint();
  }
}
/* The phone speaks the language of the TV it joined, and wears the theme of the night on the TV. */
function followLang(code) {
  if (!code || code === LANG || !STRINGS[code]) return;
  // once per language in one tab: if the page comes back and still is not in it (an address that asks for another), leave it be
  try { if (sessionStorage.getItem('shab24-follow') === code) return; sessionStorage.setItem('shab24-follow', code); } catch (e) { return; }
  setLang(code);
}
function seatDress(id) {
  if (!id || !THEMES[id] || id === SEAT.theme || (SEAT.pad && SEAT.pad.busy())) return;
  SEAT.theme = id; SEAT.kind = ''; render();
}
/* Repaint: the whole card when its kind changes, only the picture and its caption while a drawing is going on. */
function seatPaint() {
  if (VIEW !== 'seat' || !seatDraw) return;
  const k = seatKind();
  if (k !== SEAT.kind || !SEAT.pad) { if (SEAT.pad && SEAT.pad.busy()) return; SEAT.kind = k; seatDraw(); return; }
  SEAT.pad.redraw(); seatCaption();
}
function seatCaption() {
  const d = SEAT.d, e = document.getElementById('seat-turn');
  if (!e || !d) return;
  const who = d.k < d.total ? d.order[d.k % d.order.length] : '';
  e.textContent = !d.board ? 'بوم هنوز باز نشده است.' : !who ? 'نقاشی تمام شد. وقتِ رأی‌گیری!' : who === SEAT.name && d.phones === 'all' ? 'نوبتِ توست: فقط یک خط بکش.' : 'نوبتِ ' + who;
  e.classList.toggle('mine', myTurn(d));
}
function seatView() {
  const page = h('div', { class: 'page dealer seat' });
  const take = async name => {
    const r = await api('join', { name });
    if (r && r.token) { SEAT.token = r.token; SEAT.name = r.name; SEAT.note = ''; SEAT.rev = null; store(SEATKEY, { token: r.token, name: r.name }); }
    else SEAT.note = r && r.error === 409 ? 'این صندلی را یک گوشیِ دیگر گرفته است. اگر اسمِ توست، از اپراتور بخواه آزادش کند.' : 'نشد. دوباره امتحان کن.';
    SEAT.kind = ''; seatPaint();
  };
  const leave = async () => { await api('leave', { token: SEAT.token }); SEAT.token = null; SEAT.d = null; SEAT.rev = null; store(SEATKEY, null); SEAT.kind = ''; seatPaint(); };
  function kids() {
    const d = SEAT.d;
    SEAT.pad = null;
    if (!SEAT.token) {
      if (!SEAT.names) return [h('div', { class: 'kicker' }, BRAND.name), h('h1', { class: 'ctitle' }, SEAT.lost ? 'ارتباط قطع است' : 'در حالِ اتصال…'), SEAT.lost ? h('p', { class: 'sub' }, 'گوشی و لپ‌تاپ باید روی یک وای‌فای باشند، نه شبکه‌ی مهمان.') : null];
      return [h('div', { class: 'kicker' }, BRAND.name), h('h1', { class: 'ctitle' }, 'تو کدام هستی؟'),
        h('p', { class: 'sub' }, SEAT.note || (SEAT.names.length ? 'اسمِ خودت را انتخاب کن. این گوشی صندلیِ تو می‌شود.' : 'هنوز اسمی روی تلویزیون وارد نشده است. همین‌جا بمان.')),
        h('div', { class: 'seats' }, SEAT.names.map(x => { const b = h('button', { class: 'btn ' + (x.taken ? 'ghost' : 'primary'), type: 'button', onclick: () => take(x.name) }, x.name + (x.taken ? ' · گرفته شده' : '')); b.disabled = !!x.taken; return b; }))];
    }
    const head = [h('div', { class: 'kicker' }, SEAT.name + (SEAT.info ? ' · ' + SEAT.info : '')), SEAT.lost ? h('p', { class: 'sub' }, 'ارتباط قطع است؛ دوباره وصل می‌شود…') : null];
    if (!d || d.state === 'cancelled') return head.concat([h('h1', { class: 'ctitle' }, 'سلام ' + SEAT.name + '!'), h('p', { class: 'sub' }, 'گوشی را دمِ دستت نگه دار. هر وقت بازی به گوشی‌ها احتیاج داشت، همین‌جا پیدا می‌شود.'),
      h('div', { class: 'acts' }, btn('این من نیستم', leave, 'ghost'))]);
    const out = head.slice();
    if (d.released && d.answer) {
      out.push(h('div', { class: 'role' }, h('small', {}, d.mode === 'draw' ? 'کلمه این بود' : 'ما اینجا بودیم'), h('b', {}, d.answer.word), h('span', {}, 'جاسوس: ' + d.answer.spies.join(' و '))));
    } else if (d.you) {
      if (!SEAT.peek) out.push(h('h1', { class: 'ctitle' }, d.looked ? 'نقشت را دیده‌ای' : 'نقشِ تو آماده است'), h('p', { class: 'sub' }, 'مطمئن شو کسی صفحه‌ات را نمی‌بیند.'),
        h('div', { class: 'acts' }, btn(d.looked ? 'دوباره نشانم بده' : 'نقشم را نشان بده', () => { SEAT.peek = true; if (!d.looked) api('seen', { token: SEAT.token, id: d.id }); seatPaint(); }, 'primary')));
      else out.push(d.you.spy
        ? h('div', { class: 'role spy' }, h('b', {}, 'تو جاسوسی!'), h('span', {}, d.mode === 'draw' ? 'دسته: ' + d.cat + '. کلمه را نمی‌دانی؛ وانمود کن می‌دانی.' : 'نمی‌دانی کجاییم. از سؤال‌ها بفهم و لو نرو.'))
        : h('div', { class: 'role' }, h('small', {}, d.mode === 'draw' ? 'دسته: ' + d.cat : 'ما اینجاییم'), h('b', {}, d.you.word), h('span', {}, d.mode === 'draw' ? 'در نوبتت فقط یک خط بکش.' : 'جاسوس این را نمی‌داند.')),
        h('div', { class: 'acts' }, btn('دیدم؛ پنهان کن', () => { SEAT.peek = false; seatPaint(); }, 'primary')));
    } else out.push(h('h1', { class: 'ctitle' }, d.phones === 'one' ? 'این دور با یک گوشی است' : 'این دور بدونِ تو شروع شد'), h('p', { class: 'sub' }, d.phones === 'one' ? 'گوشیِ نقش‌ها دست‌به‌دست می‌چرخد. تلویزیون را نگاه کن.' : 'تلویزیون را نگاه کن.'));
    if (d.mode === 'draw' && d.board) {
      SEAT.pad = sketch({ strokes: () => SEAT.strokes, cur: () => SEAT.pending || SEAT.cur, color: i => inkOf(i, d.order.length), turn: () => SEAT.d.k, can: () => myTurn(SEAT.d) && !SEAT.pending,
        send: (pts, end) => { const id = SEAT.d.id; SEAT.q = SEAT.q.then(() => api('stroke', { token: SEAT.token, id, pts, end })); },
        done: line => { SEAT.pending = Object.assign(line, { done: true }); seatCaption(); } });
      out.push(h('div', { id: 'seat-turn', class: 'cv-who' }), SEAT.pad.el, h('p', { class: 'sub' }, 'گوشی را افقی بگیری، بوم بزرگ‌تر می‌شود.'));
    }
    return out;
  }
  seatDraw = () => { setKids(page, h('section', { class: 'panel deal' }, kids())); seatCaption(); };
  if (!SEAT.alive) { SEAT.alive = true; seatLoop(); }
  SEAT.kind = seatKind();
  seatDraw();
  return page;
}
