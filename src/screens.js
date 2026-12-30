'use strict';
/* ===== Door flow ===== */
let OPENING = false, ACTIVE = 0;
/* The chosen door catches the light, its knob side swings open, and only then does the card appear. A second click skips the swing. */
function swing(n) {
  const el = document.querySelector('.door[data-n="' + n + '"]');
  if (!el) return Promise.resolve();
  el.classList.add('picked'); el.parentElement.classList.add('choosing'); SFX.tock();
  if (REDUCED) return Promise.resolve();
  return new Promise(res => {
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    setTimeout(() => { el.classList.add('opening'); sparkle(el, 20); }, 180);
    setTimeout(fin, 820);
    el.addEventListener('click', fin, { once: true });
  });
}
async function openDoor(n) {
  if (busy() || OPENING) return;
  const d = S.doors.find(x => x.n === n);
  if (d.done) {
    await dialog({ kicker: 'درِ ' + fa(n), title: TYPES[d.type].name, body: big((d.by && P(d.by) ? P(d.by).name + ' بازش کرد' : 'باز شده') + (d.note ? ' · ' + d.note : '') + '.'), actions: [{ k: 'x', label: 'بستن', kind: 'primary' }] });
    return;
  }
  if (S.phase !== 'board' || !S.queue.length) return;
  if (S.briefed === false) { S.briefed = true; persist(); }   // a door opened before the briefing ended means the table chose to skip it
  OPENING = true;   // one door per choice, however fast the clicks come
  try { await swing(n); } finally { OPENING = false; }
  playCard(S.plan[S.played] || 'gold', n);
}
/* One card is one transaction: finished, it is a single undo step; closed early, nothing of it remains. */
async function playCard(type, n) {
  const meta = TYPES[type], pl = turnP(), sh = cardShell(n, meta, null, type, pl), began = Date.now(), had = pl.stars;
  ACTIVE = n; begin();
  sh.onCancel = () => { ACTIVE = 0; rollback(); };
  SFX.reveal();
  const note = await meta.run({ sh, pl, door: n });
  if (n && GUIDE[type] && GUIDE[type].stake === 'double') await settleStake(sh, pl, had);
  sh.onCancel = null; sh.close(); ACTIVE = 0;
  if (n) {
    const d = S.doors.find(x => x.n === n);
    d.done = true; d.type = type; d.note = note || ''; d.by = pl.id;
    S.played++; usePick(pl.id);
    (S.seen || (S.seen = {}))[type] = (S.seen[type] || 0) + 1;
    (S.log || (S.log = [])).push({ t: type, ms: Date.now() - began });
  }
  commit(); render();
  if (n && !S.queue.length) await passEnd();
}
/* The end of a complete pass is the only fair moment for standings to matter. */
async function passEnd() {
  const last = S.pass >= S.passes - 1, cutAt = S.passes >= 3 ? S.passes - 2 : S.passes - 1;
  await showStandings({ kicker: 'پایانِ دورِ ' + fa(S.pass + 1) + ' از ' + fa(S.passes), title: 'جدولِ دورِ ' + fa(S.pass + 1), say: 'یک دورِ کامل تمام شد: همه به اندازه‌ی هم انتخاب کرده‌اند. ببینیم چه کسی کجاست.' });
  if (!S.ev.swap && !last && S.T > 1) { begin(); await eventSwap(); commit(); render(); }
  if (!S.ev.cut && !S.noCut && S.T > 1 && S.pass >= cutAt) { begin(); await eventCut(); commit(); render(); }
  if (last) { offerFinale(); return; }
  mutate(() => { S.pass++; buildQueue(); ensureCoverage(); });
  await dialog({ kicker: 'دورِ تازه', title: 'دورِ ' + fa(S.pass + 1) + ' از ' + fa(S.passes), cls: 'event', body: big('همه یک انتخابِ دیگر دارند، به همان ترتیبِ نشستن.') });
}
async function offerFinale() {
  const more = doorsLeft() >= S.players.length;
  const r = await dialog({
    kicker: 'پرده‌ی آخر', title: 'وقتِ فینال است', cls: 'event',
    say: 'همه به اندازه‌ی هم انتخاب کردند. حالا نوبتِ جدول است.',
    actions: [{ k: 'f', label: 'برو به فینال', kind: 'primary' }].concat(more ? [{ k: 'm', label: 'یک دورِ کاملِ دیگر', kind: 'ghost' }] : [])
  });
  if (r === 'f') { runFinale(); return; }
  mutate(() => { S.passes++; S.pass++; buildQueue(); ensureCoverage(); });
}

/* ===== The two scripted twists ===== */
async function eventSwap() {
  const moves = [];
  for (let t = 0; t < S.T; t++) { const m = members(t); if (m.length > 1) moves.push({ id: pick(m).id, from: t, to: (t + 1) % S.T }); }
  await dialog({ kicker: 'پیچشِ اول', title: 'تبعید!', cls: 'event', say: 'فکر کردید قبیله‌تان را می‌شناسید؟ همین حالا از هر قبیله یک نفر تبعید می‌شود… به قبیله‌ی رقیب.', body: big('قرعه را سرنوشت می‌کشد.'), actions: [{ k: 'ok', label: 'قرعه را بکش', kind: 'hot' }] });
  mutate(() => { moves.forEach(m => { P(m.id).tribe = m.to; }); S.ev.swap = true; });
  SFX.reveal();
  await dialog({ kicker: 'پیچشِ اول', title: 'تبعیدی‌ها', cls: 'event', say: 'ستاره‌هایتان را هم با خودتان می‌برید. قبیله‌ی جدید، وفاداریِ جدید.',
    body: h('div', { class: 'moves' }, moves.map(m => h('div', { class: 'move' }, h('b', {}, P(m.id).name), h('span', {}, 'از ' + tName(m.from) + ' به ' + tName(m.to))))) });
}
async function eventCut() {
  await dialog({ kicker: 'پیچشِ دوم', title: 'شورای حذف', cls: 'event', say: 'از اینجا به بعد همه به فینال نمی‌رسند. قبیله‌ای که کمترین میانگینِ ستاره را دارد، همین حالا از رقابتِ جایزه‌ی بزرگ کنار می‌رود.', body: big('آماده‌اید؟'), actions: [{ k: 'ok', label: 'جدول را نشان بده', kind: 'hot' }] });
  const avgs = liveTribes().map(t => ({ t, a: tribeAvg(t) })).sort((x, y) => y.a - x.a);
  await dialog({ kicker: 'شورای حذف', title: 'میانگینِ ستاره‌ی هر قبیله', cls: 'event', body: tScore(avgs.map(x => ({ t: x.t, v: x.a.toFixed(1) }))) });
  const minA = avgs[avgs.length - 1].a, low = avgs.filter(x => x.a === minA).map(x => x.t);
  let out = low[0];
  if (low.length > 1) out = await pickFrom({ kicker: 'مساوی!', title: 'سنگ، کاغذ، قیچی. کدام قبیله باخت؟', options: low.map(t => ({ k: t, label: tName(t) })) });
  const top = avgs.find(x => x.t !== out);
  mutate(() => { members(out).forEach(p => { p.out = true; }); S.ev.cut = true; });
  SFX.bad();
  await dialog({ kicker: 'شورای حذف', title: 'قبیله‌ی ' + tName(out) + ' حذف شد', cls: 'event', say: 'ولی جایی نروید! شما حالا هیئتِ داوران هستید.',
    body: rules(['هنوز نوبت دارید و ستاره و کادو جمع می‌کنید.', 'آخرِ شب با ستاره‌هایتان در حراجِ کادو خرید می‌کنید.', 'و مهم‌تر از همه: شما تصمیم می‌گیرید چه کسی نفرِ چهارمِ فینال باشد.']) });
  const v = await choosePlayer({ kicker: 'آخرین نفَس', title: tName(out) + ' یک نفر را به گردونه می‌فرستد', sub: 'انتقام بگیرید!', filter: p => !p.out });
  if (v != null) await sauceFor(v, { reason: 'آخرین نفَسِ قبیله‌ی حذف‌شده.' });
  if (top) {
    const lucky = pick(members(top.t));
    await dialog({ kicker: 'جایزه‌ی صدرنشین', title: tName(top.t) + ' صدرنشین است', cls: 'event', body: big('قرعه‌ی کادو به نامِ ' + lucky.name + ' افتاد.') });
    await giveGift(lucky.id, 'کادوی قبیله‌ی صدرنشین.');
  }
}

/* ===== Finale: every step is saved, so a reload picks up at the next thing still to do ===== */
function rankList(ranked, finalists) {
  return h('ol', { class: 'rank' }, ranked.map((p, i) => h('li', { class: finalists.includes(p.id) ? 'fin' : (p.out ? 'jury' : '') },
    h('span', { class: 'r-i' }, fa(i + 1)), h('span', { class: 'r-n' }, tribeOf(p).emoji + ' ' + p.name),
    finalists.includes(p.id) ? h('span', { class: 'chip gold' }, 'فینالیست') : (p.out ? h('span', { class: 'chip' }, 'داور') : (p.noDirect ? h('span', { class: 'chip' }, 'تحریم') : null)),
    h('b', { class: 'r-s' }, fa(p.stars)))));
}
async function runFinale() {
  if (busy()) return;
  if (!S.final) mutate(() => { S.phase = 'final'; S.final = { step: 'rank', finalists: [], field: [], results: [], round: 0, sec: pace(60), winner: null, hailed: false }; });
  const K = 'فینال';
  const sh = cardShell(0, { name: 'فینال', tone: 'final' }, 'فینالِ جایزه‌ی بزرگ');
  sh.onCancel = () => render();
  const setF = fn => mutate(() => fn(S.final));

  if (S.final.step === 'rank') {
    const ranked = S.players.slice().sort((a, b) => b.stars - a.stars);
    let pool = ranked.filter(p => !p.out && !p.noDirect), note = null;
    if (pool.length < 2) { pool = ranked.slice(); note = 'چون کمتر از دو نفر واجدِ شرایط بودند، صندلی‌های فینال از کلِ جدول پر می‌شود.'; }
    const seats = Math.min(3, pool.length);
    let fin = pool.slice(0, seats).map(p => p.id);
    if (pool.length > seats && pool[seats - 1].stars === pool[seats].stars) {
      // a tie exactly at the edge of the final is settled in the room, never by seating order
      const edge = pool[seats - 1].stars, sure = pool.filter(p => p.stars > edge).map(p => p.id), tied = pool.filter(p => p.stars === edge);
      await sh.show({ kicker: K, title: 'مساوی در مرزِ فینال', say: 'چند نفر با ستاره‌ی برابر روی مرز ایستاده‌اند.', body: big(tied.map(p => p.name).join('، ') + ' · سنگ، کاغذ، قیچی برای ' + fa(seats - sure.length) + ' صندلی.'), actions: [{ k: 'go', label: 'برنده‌ها را ثبت کن', kind: 'primary' }] });
      const won = await chooseMany({ kicker: K, title: 'چه کسی صندلی را گرفت؟', list: tied, min: seats - sure.length, max: seats - sure.length });
      fin = sure.concat(won);
    }
    await sh.show({ kicker: K, title: 'جدولِ نهایی', say: 'درها بسته شد. سه نفرِ اولِ جدول، از بینِ کسانی که هنوز در رقابت‌اند، به فینال می‌روند.', body: [note && h('p', { class: 'sub' }, note), rankList(ranked, fin)], actions: [{ k: 'n', label: 'رأیِ هیئتِ داوران', kind: 'primary' }] });
    const jury = S.players.some(p => p.out);
    const wc = await choosePlayer({ kicker: 'بازگشت', title: jury ? 'هیئتِ داوران یک نفر را به فینال برمی‌گرداند' : 'جمع یک نفرِ دیگر را به فینال می‌فرستد', sub: 'هر کسی می‌تواند باشد؛ حتی یکی از حذف‌شده‌ها.', filter: p => !fin.includes(p.id), none: 'نفرِ چهارم نمی‌خواهیم' });
    if (wc != null) fin.push(wc);
    setF(f => { f.finalists = fin.slice(); f.field = fin.slice(); f.step = 'seats'; });
  }

  if (S.final.step === 'seats') {
    await sh.show({ kicker: K, title: 'فینالیست‌ها', say: 'جایزه‌ی بزرگ فقط به یک نفر می‌رسد. بازیِ آخر همان «کیستم؟» است… ولی این بار ثانیه‌ها حساب می‌شود.',
      body: [h('div', { class: 'pgrid' }, S.final.field.map(id => playerBtn(P(id), () => {}))), rules(['هر فینالیست یک بار روی صندلیِ داغ می‌نشیند.', 'هر کس اسمش را سریع‌تر پیدا کند، جایزه‌ی بزرگ را می‌برد.', 'لحظه‌ی «درست گفت» را اپراتور با کلیدِ Space ثبت می‌کند.'])],
      actions: [{ k: 'go', label: 'صندلیِ بعدی', kind: 'primary' }] });
    while (S.final.winner == null) {
      const todo = S.final.field.slice().reverse().filter(id => !S.final.results.some(r => r.id === id));
      if (todo.length) {
        const p = P(todo[0]), r = await hotSeat(sh, p, S.final.sec, 'فینال! پشت به تلویزیون. هر ثانیه مهم است.');
        setF(f => { f.results.push({ id: p.id, ok: r.ok, ms: r.ms }); });
        if (r.ok) SFX.win(); else SFX.bad();
        await sh.show({ kicker: K, title: r.ok ? p.name + ': ' + fa((r.ms / 1000).toFixed(1)) + ' ثانیه' : p.name + ' پیدا نکرد',
          body: h('ol', { class: 'rank' }, S.final.results.slice().sort((a, b) => (b.ok - a.ok) || (a.ms - b.ms)).map((x, i) => h('li', { class: x.ok && i === 0 ? 'fin' : '' }, h('span', { class: 'r-i' }, fa(i + 1)), h('span', { class: 'r-n' }, P(x.id).name), h('b', { class: 'r-s' }, x.ok ? fa((x.ms / 1000).toFixed(1)) + ' ث' : 'نشد')))) });
        continue;
      }
      const oks = S.final.results.filter(r => r.ok).sort((a, b) => a.ms - b.ms);
      if (oks.length > 1 && oks[0].ms === oks[1].ms) {
        const tied = oks.filter(r => r.ms === oks[0].ms).map(r => r.id);
        await sh.show({ kicker: K, title: 'زمانِ برابر!', say: 'باورنکردنی است: دقیقاً یک زمان. فقط همین چند نفر، یک دورِ دیگر.', body: big(tied.map(id => P(id).name).join(' و ')), actions: [{ k: 'go', label: 'دورِ تعیین‌کننده', kind: 'hot' }] });
        setF(f => { f.field = tied; f.results = []; f.round++; });
      } else if (oks.length) {
        setF(f => { f.winner = oks[0].id; });
      } else if (S.final.round === 0) {
        await sh.show({ kicker: K, title: 'هیچ‌کس پیدا نکرد!', say: 'مرگِ ناگهانی: یک دورِ دیگر، با وقتِ کمتر.', actions: [{ k: 'go', label: 'دورِ بعد', kind: 'hot' }] });
        setF(f => { f.results = []; f.round++; f.sec = pace(45); });
      } else {
        // no silent default: after a second empty round the room decides how the prize is settled
        const how = await sh.show({ kicker: K, title: 'باز هم هیچ‌کس!', say: 'دو دور بدونِ برنده. حالا تصمیم با خودتان است.', body: rules(['یک دورِ دیگر روی صندلیِ داغ.', 'یا جایزه به فینالیستی برسد که بیشترین ستاره را دارد.', 'یا جمع برنده را انتخاب کند.']), actions: [{ k: 'again', label: 'یک دورِ دیگر', kind: 'primary' }, { k: 'stars', label: 'بیشترین ستاره', kind: 'ghost' }, { k: 'pick', label: 'خودمان انتخاب می‌کنیم', kind: 'ghost' }] });
        if (how === 'again') setF(f => { f.results = []; f.round++; });
        else if (how === 'stars') {
          const best = S.final.field.map(P).sort((a, b) => b.stars - a.stars), tie = best.filter(p => p.stars === best[0].stars);
          const w = tie.length > 1 ? await choosePlayer({ kicker: K, title: 'ستاره‌ها هم برابر است؛ سنگ، کاغذ، قیچی. چه کسی برد؟', list: tie }) : best[0].id;
          setF(f => { f.winner = w; });
        } else {
          const w = await choosePlayer({ kicker: K, title: 'جایزه‌ی بزرگ به چه کسی می‌رسد؟', list: S.final.field.map(P) });
          setF(f => { f.winner = w; });
        }
      }
    }
    setF(f => { f.step = 'gifts'; });
  }

  if (S.final.step === 'gifts') {
    const w = P(S.final.winner);
    if (!S.final.hailed) { SFX.win(); confetti(); setF(f => { f.hailed = true; }); }
    await sh.show({ kicker: 'برنده‌ی جایزه‌ی بزرگ', title: w ? w.name : '', say: 'خانم‌ها و آقایان، قهرمانِ امشب!', body: h('div', { class: 'trophy' }, '🏆'), actions: [{ k: 'g', label: 'و حالا کادوهای باقی‌مانده', kind: 'primary' }] });
    const empty = () => S.players.filter(p => !giftsOf(p.id).length).sort((a, b) => b.stars - a.stars);
    if (empty().length && freeGifts().length) {
      await sh.show({ kicker: 'کادوها', title: 'هیچ‌کس دستِ خالی نمی‌رود', say: 'هر کس هنوز کادو ندارد، یکی از خزانه برمی‌دارد.', body: big(empty().map(p => p.name).join('، ')) });
      while (empty().length && freeGifts().length) await giveGift(empty()[0].id, 'کادوی آخرِ شب.');
    }
    setF(f => { f.step = 'auction'; });
  }

  if (S.final.step === 'auction') {
    while (freeGifts().length) {
      const r = await sh.show({ kicker: 'کادوها', title: 'حراجِ ستاره‌ها', say: 'کادوهای باقی‌مانده را با ستاره می‌خرید. یک جعبه را بالا بگیر و قیمت بخواه!',
        body: [big(fa(freeGifts().length) + ' جعبه مانده است.'), h('div', { class: 'stars-row' }, S.players.slice().sort((a, b) => b.stars - a.stars).map(p => h('span', { class: 'chip' }, p.name + ' ' + fa(p.stars))))],
        actions: [{ k: 's', label: 'فروخته شد؛ خریدار را ثبت کن', kind: 'primary' }, { k: 'e', label: 'حراج تمام', kind: 'ghost' }] });
      if (r === 'e') break;
      // spending needs stars in hand: a player below zero watches this one
      const b = await choosePlayer({ kicker: 'حراج', title: 'چه کسی خرید؟', sub: S.players.some(p => p.stars < 0) ? 'کسی که ستاره‌اش زیرِ صفر است نمی‌تواند بخرد.' : '', filter: p => p.stars >= 0, none: 'برگرد' });
      if (b == null) continue;
      const price = await pickNumber({ kicker: 'حراج', title: P(b).name + ' چند ستاره داد؟', min: 0, max: Math.max(0, P(b).stars), start: Math.min(1, Math.max(0, P(b).stars)) });
      const n = await vaultPick({ title: 'کدام جعبه را خرید؟', sub: P(b).name + ' · ' + fa(price) + ' ستاره' });
      // the price and the box change hands in one step, so an undo can never leave one without the other
      mutate(() => { P(b).stars -= price; S.gifts.find(g => g.n === n).owner = b; });
      SFX.win();
      await handoff(n, null, b);
    }
    setF(f => { f.step = 'credits'; });
    mutate(() => { S.phase = 'done'; S.t1 = Date.now(); });
    if (!S.rehearsal && S.t0) learnPace((S.t1 - S.t0) / 60000, S.plan.slice(0, S.played), S.passes, S.short);
  }
  sh.close();
  showCredits();
}
function showCredits() {
  if (busy() || !S.final) return;
  const by = f => S.players.slice().sort(f)[0];
  const fire = by((a, b) => (b.sauces - a.sauces) || ((b.maxSauce || 0) - (a.maxSauce || 0)));
  const rich = by((a, b) => b.stars - a.stars);
  const boxes = by((a, b) => giftsOf(b.id).length - giftsOf(a.id).length);
  dialog({ kicker: 'تیتراژِ پایانی', title: BRAND.name || 'شبِ ' + fa(S.wall) + ' در', cls: 'event',
    body: [h('div', { class: 'credits' },
      h('div', {}, h('small', {}, 'برنده‌ی جایزه‌ی بزرگ'), h('b', {}, P(S.final.winner) ? P(S.final.winner).name : '')),
      fire.sauces ? h('div', {}, h('small', {}, 'قهرمانِ آتش'), h('b', {}, fire.name + ' · ' + fa(fire.sauces) + ' سس')) : null,
      h('div', {}, h('small', {}, 'بیشترین ستاره'), h('b', {}, rich.name + ' · ' + fa(rich.stars))),
      giftsOf(boxes.id).length ? h('div', {}, h('small', {}, 'بیشترین جعبه'), h('b', {}, boxes.name + ' · ' + fa(giftsOf(boxes.id).length))) : null,
      S.t0 && S.t1 ? h('div', { id: 'night-length' }, h('small', {}, 'طولِ شب'), h('b', {}, hoursText((S.t1 - S.t0) / 60000) + ' · ' + fa(S.played) + ' در')) : null),
      big('حالا همه با هم جعبه‌ها را باز کنید. بعد هم… نوبتِ حکم است.')],
    actions: [{ k: 'x', label: 'بستن', kind: 'primary' }] });
}

/* ===== The opening briefing: how the night is won, said before the first door. It names no game and no surprise. ===== */
let BRIEFING = false;
function briefPages() {
  const n = S.players.length, picks = n * S.passes, sealed = S.wall - picks;
  return [
    { title: 'امشب چه خبر است؟', say: 'خوش آمدید! قبل از اینکه اولین در باز شود، یک دقیقه گوش کنید تا بدانید امشب چطور برنده می‌شوید.',
      body: rules(['روی این دیوار ' + fa(S.wall) + ' در هست. هر نفر ' + fa(S.passes) + ' بار، به نوبت و به ترتیبِ نشستن، یک در انتخاب می‌کند.', 'پشتِ هر در یک بازی، یک کادو، یک سس یا یک غافلگیری است.', sealed > 0 ? fa(sealed) + ' در تا آخرِ شب بسته می‌ماند؛ هیچ‌کس نمی‌فهمد پشت‌شان چه بود.' : 'امشب همه‌ی درها باز می‌شود.', 'آخرِ شب، فقط یک نفر جایزه‌ی بزرگ را می‌برد.']) },
    { title: 'ستاره‌ها مالِ خودِ توست', say: 'همه چیزِ امشب سرِ ستاره است. ستاره را خودت می‌بری و خودت می‌بازی.',
      body: rules(['در هر بازی که ببری ستاره می‌گیری. بعضی درها هم ستاره کم می‌کنند، حتی تا زیرِ صفر.', 'وقتی درها تمام شد، سه نفری که بیشترین ستاره را دارند به فینال می‌روند و سرِ جایزه‌ی بزرگ بازی می‌کنند.', 'ستاره‌ای که آخرِ شب برایت مانده باشد هم بی‌مصرف نمی‌ماند. نگهش دار!']) },
    { title: 'پس قبیله برای چیست؟', say: 'ستاره شخصی است، ولی تنها نیستید. قبیله‌تان را خوب نگاه کنید.',
      body: [h('div', { class: 'stars-row' }, liveTribes().map(t => h('span', { class: 'chip big', style: { '--tc': DATA.tribes[t].color } }, tName(t) + ' · ' + fa(members(t).length) + ' نفر'))),
        rules(['در بازی‌های گروهی با قبیله‌ات بازی می‌کنی و با هم می‌برید.', S.noCut ? 'میانگینِ ستاره‌ی هر قبیله همیشه روی جدول است تا ببینید کدام قبیله جلوتر است.' : 'میانگینِ ستاره‌ی هر قبیله همیشه روی جدول است. بی‌دلیل آنجا نیست: وضعِ قبیله‌ات می‌تواند سرنوشتِ خودت را عوض کند.', S.noCut ? 'پس هم برای خودت بازی کن، هم هم‌قبیله‌ای‌هایت را تشویق کن.' : 'پس هم ستاره‌ی خودت مهم است، هم ستاره‌ی هم‌قبیله‌ای‌هایت.'])] },
    { title: 'کادو و سس', say: DARES ? 'دو چیزِ دیگر هم امشب دست‌به‌دست می‌شود: یکی شیرین، یکی خنده‌دار.' : 'دو چیزِ دیگر هم امشب دست‌به‌دست می‌شود: یکی شیرین، یکی تند.',
      body: rules([S.gifts.length ? fa(S.gifts.length) + ' جعبه‌ی کادوی دربسته در خزانه است. هر جعبه یک شماره دارد و تا آخرِ شب باز نمی‌شود.' : 'امشب خزانه‌ی کادو خالی است؛ بازی سرِ ستاره و جایزه‌ی بزرگ است.', 'جعبه‌ای که بردی هنوز کاملاً مالِ تو نیست: تا آخرِ شب ممکن است دست‌به‌دست شود.', DARES ? 'گردونه‌ی جرئت ' + fa(S.sauceMax) + ' خانه دارد، از ساده تا سخت. هر خانه یک کارِ بامزه است که همان‌جا انجامش می‌دهی.' : 'گردونه‌ی سس ' + fa(S.sauceMax) + ' خانه دارد، از ملایم تا جهنمی. نوکِ یک خلال‌دندان کافی است.',
        DARES ? (backOut() === 1 ? 'جرئت همیشه اختیاری است: هر کس نخواهد «جا می‌زند» و یک ستاره می‌دهد. کسی که از اول گفته پای گردونه نمی‌رود، هیچ‌وقت مجبور نمی‌شود.' : 'جرئت همیشه اختیاری است: هر کس نخواهد «جا می‌زند» و سه ستاره می‌دهد. کسی که از اول گفته پای گردونه نمی‌رود، هیچ‌وقت مجبور نمی‌شود.') : 'سس همیشه اختیاری است: هر کس نخواهد «جا می‌زند» و سه ستاره می‌دهد. کسی که از اول گفته نمی‌خورد، هیچ‌وقت مجبور نمی‌شود.', 'سخت‌گیریِ امشب «' + stake().name + '» است: ' + stake().says]) },
    { title: 'نوبتِ تو که شد', say: 'و حالا خودِ بازی. خیلی ساده است.',
      body: rules(['اسمت را صدا می‌زنیم؛ فقط یک شماره‌ی در بگو.', 'قبل از هر بازی قانونش را می‌گوییم و یک نمونه نشان می‌دهیم. اگر چیزی روشن نبود، همان‌جا بپرس.', 'هر وقت ساعت راه افتاد، داوری با اپراتور است.', 'بعد از هر دورِ کامل، جدول را با هم نگاه می‌کنیم.']) }
  ];
}
/* A reload in the middle comes back to the same page. Skipping is always one press away. */
async function runBriefing(again) {
  if (busy()) return;
  BRIEFING = true; render();
  const pages = briefPages();
  let i = again ? 0 : Math.min(pages.length - 1, Math.max(0, S.briefStep || 0));
  for (;;) {
    const p = pages[i], end = i === pages.length - 1;
    const acts = [{ k: 'next', label: end ? (again ? 'بستن' : 'برویم سرِ درِ اول!') : 'بعدی', kind: 'primary' }];
    if (i > 0) acts.push({ k: 'back', label: 'قبلی', kind: 'ghost' });
    if (!end) acts.push({ k: 'skip', label: again ? 'بستن' : 'بلدیم؛ برویم سرِ بازی', kind: 'ghost' });
    const r = await dialog({ kicker: 'راهنمای شب · ' + fa(i + 1) + ' از ' + fa(pages.length), title: p.title, say: p.say, body: p.body, cls: 'event brief', wide: true, actions: acts });
    if (r === 'back') i--; else if (r === 'skip' || end) break; else i++;
    if (!again && S.briefStep !== i) { S.briefStep = i; persist(); }
  }
  BRIEFING = false;
  if (!again && S.briefed === false) { S.briefed = true; persist(); }
  render();
}

/* ===== The standings, large enough to read from the sofa ===== */
function standingsView() {
  const tribes = liveTribes(), rows = Math.max(1, ...tribes.map(t => members(t).length));
  return h('div', { class: 'spot', style: { '--cols': tribes.length, '--rows': rows } }, tribes.map(t => {
    const m = members(t).slice().sort((a, b) => b.stars - a.stars), out = m.every(p => p.out);
    return h('section', { class: 'spot-t' + (out ? ' out' : ''), style: { '--tc': DATA.tribes[t].color } },
      h('header', {}, h('b', {}, tName(t)), h('span', {}, (out ? 'هیئتِ داوران · ' : '') + 'میانگین ' + fa(tribeAvg(t).toFixed(1)))),
      h('ol', {}, m.map(p => h('li', {}, h('span', { class: 'sp-n' }, p.name), h('span', { class: 'sp-g' }, giftsOf(p.id).length ? '🎁' + fa(giftsOf(p.id).length) : ''), h('b', { class: 'sp-s' }, fa(p.stars))))));
  }));
}
function showStandings(o) {
  o = o || {};
  return dialog({ kicker: o.kicker || 'جدول', title: o.title || 'چه کسی کجاست؟', say: o.say, cls: 'event spotm', wide: true, body: standingsView(), actions: [{ k: 'ok', label: o.next || 'ادامه', kind: 'primary' }] });
}

/* ===== Tools ===== */
const xBtn = close => h('button', { class: 'xbtn', type: 'button', 'aria-label': 'بستن', onclick: close }, '×');
async function freeWheel() {
  if (busy()) return;
  const id = await choosePlayer({ kicker: 'گردونه‌ی سس', title: 'گردونه برای چه کسی؟', none: 'انصراف' });
  if (id == null) return;
  begin(); await sauceFor(id); commit(); render();
}
function openVault() {
  if (busy()) return;
  const m = openModal([xBtn(() => closeModal(m)), head('خزانه‌ی کادو', fa(freeGifts().length) + ' جعبه در خزانه'), h('p', { class: 'sub' }, 'روی هر جعبه بزن تا دست‌به‌دستش کنی.'),
    vaultView(async n => {
      closeModal(m);
      const g = S.gifts.find(x => x.n === n), was = g.owner;
      if (was != null) {
        const r = await dialog({ kicker: 'جعبه‌ی ' + fa(n), title: 'دستِ ' + P(was).name + ' است', actions: [{ k: 'move', label: 'بده به یک نفرِ دیگر', kind: 'primary' }, { k: 'back', label: 'برگردد به خزانه', kind: 'ghost' }, { k: 'x', label: 'دست نزن', kind: 'ghost' }] });
        if (r === 'back') mutate(() => { S.gifts.find(x => x.n === n).owner = null; });
        if (r !== 'move') return;
      }
      const pid = await choosePlayer({ kicker: 'جعبه‌ی ' + fa(n), title: 'به چه کسی برسد؟', none: 'انصراف' });
      if (pid == null || pid === was) return;
      mutate(() => { S.gifts.find(x => x.n === n).owner = pid; });
      handoff(n, was, pid);
    }, true)], { wide: true });
}
function openPlayer(id) {
  if (busy()) return;
  const body = h('div', { class: 'ppanel' });
  const m = openModal([xBtn(() => closeModal(m)), body]);
  const line = (label, ...kids) => h('div', { class: 'pl-row' }, h('span', { class: 'pl-l' }, label), h('div', { class: 'row' }, kids));
  const set = fn => { mutate(() => fn(P(id))); paint(); };
  function paint() {
    const p = P(id);
    if (!p) { closeModal(m); return; }
    const queued = S.phase === 'board' && S.queue.indexOf(id) > 0;
    setKids(body, 
      h('div', { class: 'kicker' }, tName(p.tribe) + (p.out ? ' · هیئتِ داوران' : '') + ' · ' + fa(p.picks) + ' انتخاب از ' + fa(S.passes)), h('h2', { class: 'ctitle' }, p.name),
      line('ستاره', btn('یکی کم', () => set(q => { q.stars--; }), 'ghost sm'), h('b', { class: 'st-val' }, fa(p.stars)), btn('یکی بیشتر', () => set(q => { q.stars++; }), 'ghost sm'), btn('سه تا بیشتر', () => set(q => { q.stars += 3; }), 'ghost sm')),
      line('سپر', btn('کم', () => set(q => { q.shield = Math.max(0, q.shield - 1); }), 'ghost sm'), h('b', { class: 'st-val' }, fa(p.shield)), btn('بیشتر', () => set(q => { q.shield++; }), 'ghost sm')),
      line('قبیله', liveTribes().concat(liveTribes().includes(p.tribe) ? [] : [p.tribe]).map(t => btn(tName(t), () => set(q => { q.tribe = t; }), 'sm ' + (t === p.tribe ? 'primary' : 'ghost')))),
      line('وضعیت', btn(p.exempt ? 'بدونِ سس: بله' : 'بدونِ سس: نه', () => set(q => { q.exempt = !q.exempt; }), 'sm ' + (p.exempt ? 'primary' : 'ghost')), btn(p.out ? 'داور: بله' : 'داور: نه', () => set(q => { q.out = !q.out; }), 'sm ' + (p.out ? 'primary' : 'ghost'))),
      line('جعبه‌ها', giftsOf(id).length ? giftsOf(id).map(g => btn('جعبه‌ی ' + fa(g.n) + ' را پس بده', () => { mutate(() => { S.gifts.find(x => x.n === g.n).owner = null; }); paint(); }, 'ghost sm')) : h('span', { class: 'sub' }, 'هنوز جعبه‌ای ندارد')),
      h('div', { class: 'acts' },
        queued ? btn('نوبتِ این دورش را جلو بینداز', () => { mutate(() => { const i = S.queue.indexOf(id); S.queue.splice(i, 1); S.queue.unshift(id); }); closeModal(m); }, 'primary') : null,
        btn('یک جعبه از خزانه', () => { closeModal(m); giveGift(id); }, 'ghost'),
        btn('گردونه‌ی سس', async () => { closeModal(m); begin(); await sauceFor(id); commit(); render(); }, 'hot'),
        btn('حذف از بازی', async () => {
          closeModal(m);
          const r = await dialog({ kicker: 'حذفِ بازیکن', title: p.name + ' از بازی برود؟', body: big('جعبه‌هایش به خزانه برمی‌گردد و نوبت‌هایش برداشته می‌شود.'), actions: [{ k: 'y', label: 'بله، حذف کن', kind: 'hot' }, { k: 'n', label: 'نه', kind: 'ghost' }] });
          if (r !== 'y' || S.players.length <= 2) return;
          mutate(() => { S.gifts.forEach(g => { if (g.owner === id) g.owner = null; }); S.players = S.players.filter(x => x.id !== id); S.queue = S.queue.filter(x => x !== id); });
          if (S.phase === 'board' && !S.queue.length) passEnd();
        }, 'ghost')));
  }
  paint();
}
async function addPlayer() {
  const name = await askText({ kicker: 'بازیکنِ تازه', title: 'اسمِ بازیکنِ تازه', placeholder: 'اسم' });
  if (!name) return;
  if (S.players.some(p => p.name === name)) { await dialog({ kicker: 'بازیکنِ تازه', title: 'این اسم قبلاً هست', body: big('یک اسمِ کمی متفاوت بنویس تا با هم قاطی نشوند.') }); return; }
  // a late arrival gets every pick the others get; the missed ones are made up before this pass ends
  if (picksLeft() + S.passes > doorsLeft()) {
    await dialog({ kicker: 'بازیکنِ تازه', title: 'دیوار برای یک نفرِ دیگر جا ندارد', body: big('درهای بسته کمتر از انتخاب‌های باقی‌مانده می‌شود. یا برنامه را یک دور کوتاه‌تر کن، یا او این بار تماشاچی باشد.') });
    return;
  }
  mutate(() => {
    const sizes = liveTribes().map(t => ({ t, n: members(t).length })).sort((a, b) => a.n - b.n), id = S.nextId++;
    S.players.push({ id, name, stars: 0, sauces: 0, maxSauce: 0, shield: 0, exempt: false, tribe: sizes[0].t, out: false, picks: 0, noDirect: false });
    for (let k = 0; k <= S.pass; k++) S.queue.push(id);
    ensureCoverage();
  });
}
/* The rehearsal and the live show keep separate saves; switching leaves both as they are. */
function switchSave(reh) {
  DRAFT.rehearsal = !!reh; store(DKEY, DRAFT);
  if (relang()) return;                                // the other save was played in the other language: the page comes back in it
  const sv = fetchStore(keyFor(reh));
  S = sv && sv.v === 3 && Array.isArray(sv.players) && sv.players.length ? sv : null;
  UNDO.length = 0; LAST = S ? JSON.stringify(S) : null; closeAllModals(); render();
}
function fullscreen() { try { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* refused */ } }
/* Everything in this window is safe to show on the TV. */
function openTools() {
  if (busy()) return;
  const m = openModal([xBtn(() => closeModal(m)), h('div', { class: 'dir' })], { wide: true });
  const box = m.querySelector('.dir'), go = fn => () => { closeModal(m); fn(); };
  function paint() {
    const tp = S.phase === 'board' && S.queue.length ? turnP() : null, early = S.passes0 && S.passes < S.passes0;
    setKids(box, 
      h('div', { class: 'kicker' }, 'ابزار'), h('h2', { class: 'ctitle' }, 'ابزارِ مسابقه'),
      !STORE_OK ? h('p', { class: 'warn' }, 'این مرورگر چیزی ذخیره نمی‌کند: اگر صفحه بسته شود، مسابقه از اول شروع می‌شود.') : null,
      h('div', { class: 'dir-grid' },
        S.phase === 'board' ? btn('بازیکنِ تازه', go(addPlayer), 'primary') : null,
        S.phase === 'board' ? btn('راهنمای شب', go(() => runBriefing(true)), 'ghost') : null,
        tp && S.queue.length > 1 ? btn('نوبتِ ' + tp.name + ' بماند برای آخرِ دور', () => { mutate(() => { S.queue.push(S.queue.shift()); }); paint(); }, 'ghost') : null,
        tp ? btn(tp.name + ' این نوبت را نمی‌خواهد', go(async () => {
          const r = await dialog({ kicker: 'نوبت', title: tp.name + ' از این انتخاب می‌گذرد؟', body: big('این یکی از انتخاب‌هایش حساب می‌شود و برنمی‌گردد.'), actions: [{ k: 'y', label: 'بله، می‌گذرد', kind: 'hot' }, { k: 'n', label: 'نه', kind: 'ghost' }] });
          if (r !== 'y') return;
          mutate(() => { usePick(tp.id); });
          if (!S.queue.length) passEnd();
        }), 'ghost') : null,
        S.phase === 'board' && !early && S.pass < S.passes - 1 ? btn('بعد از همین دور، فینال', () => { mutate(() => { S.passes0 = S.passes; S.passes = S.pass + 1; }); paint(); }, 'ghost') : null,
        S.phase === 'board' && early ? btn('برگرد به برنامه‌ی ' + fa(S.passes0) + ' دوری', () => { mutate(() => { S.passes = S.passes0; S.passes0 = 0; ensureCoverage(); }); paint(); }, 'ghost') : null,
        btn('اتصالِ گوشی', go(phoneLink), 'ghost'),
        btn(S.rehearsal ? 'برو به مسابقه‌ی اصلی' : 'برو به تمرین', go(() => switchSave(!S.rehearsal)), 'ghost'),
        btn('تمام‌صفحه', fullscreen, 'ghost'),
        btn('صدا: ' + (SFX.on ? 'روشن' : 'خاموش'), () => { SFX.toggle(); paint(); }, 'ghost'),
        btn('متنِ مجری روی کارت‌ها: ' + (HOST.linked() ? 'فقط برای مجری' : CUES ? 'روشن' : 'خاموش'), () => { CUES = !CUES; paintCues(); paint(); }, 'ghost'),
        btn('جلوه‌های تصویری: ' + (FX ? 'روشن' : 'خاموش'), () => { setFx(!FX); paint(); }, 'ghost'),
        btn('حال‌وهوا: ' + THEME().icon + ' ' + THEME().name, go(async () => {
          const k = await pickFrom({ kicker: 'ابزار', title: 'حال‌وهوای امشب', options: Object.keys(THEMES).map(x => ({ k: x, label: THEMES[x].icon + ' ' + THEMES[x].name })) });
          if (k && k !== themeId()) mutate(() => { S.theme = k; });
        }), 'ghost'),
        btn('بازیِ جدید از صفحه‌ی اول', go(resetShow), 'ghost'),
        btn('پشتِ صحنه (خصوصی)', go(openPrivate), 'ghost')),
      S.phase !== 'tribes' ? h('div', { class: 'ledger' }, h('h3', {}, 'شمارشِ انتخاب‌ها'), h('div', { class: 'stars-row' }, S.players.map(p => h('span', { class: 'chip' }, p.name + ' ' + fa(p.picks) + ' از ' + fa(S.passes))))) : null);
  }
  paint();
}
/* Starting over is safe to show: it names nothing that is coming. The first button keeps the show, so a stray Enter cannot wipe it. */
async function resetShow() {
  const r = await dialog({ kicker: 'ابزار', title: 'این اجرا پاک شود؟', body: big('ستاره‌ها، جعبه‌ها و درهای این اجرا پاک می‌شود و برنامه از نو قرعه‌کشی می‌شود. اسم‌ها می‌ماند.'), actions: [{ k: 'n', label: 'نه، برگرد', kind: 'primary' }, { k: 'y', label: 'بله، از اول', kind: 'hot' }] });
  if (r === 'y') { DRAFT.rehearsal = !!S.rehearsal; S = null; UNDO.length = 0; persist(); if (!relang()) render(); }
}
/* The private desk shows what is coming, so it only opens after a deliberate second step. */
async function openPrivate() {
  if (busy()) return;
  const ok = await dialog({ kicker: 'پشتِ صحنه', title: 'این صفحه خصوصی است', body: [big('اینجا چیزهایی دیده می‌شود که بازیکن‌ها نباید ببینند.'), rules(['اگر تلویزیون وصل است، اول تصویرش را قطع کن یا بپوشان.', 'اگر خودت هم بازی می‌کنی، این صفحه را به یک نفرِ بیرون از بازی بسپار.'])], actions: [{ k: 'x', label: 'برگرد', kind: 'primary' }, { k: 'y', label: 'باز کن', kind: 'ghost' }] });
  if (ok !== 'y') return;
  const m = openModal([xBtn(() => closeModal(m)), h('div', { class: 'dir' })], { wide: true });
  m.dataset.private = '1';
  const box = m.querySelector('.dir'), go = fn => () => { closeModal(m); fn(); };
  const allTypes = () => Object.keys(TYPES).filter(k => !aside().includes(k)).map(k => ({ k, label: TYPES[k].name, note: fa(MIN[k] || 2) + ' دقیقه' }));
  function paint() {
    const live = S.phase === 'board', next = live && S.plan[S.played] ? TYPES[S.plan[S.played]].name : 'ندارد';
    const rest = Math.round(planMinutes(S.plan.slice(S.played, S.played + picksLeft()), S.short));
    setKids(box, 
      h('div', { class: 'kicker' }, 'پشتِ صحنه'), h('h2', { class: 'ctitle' }, 'میزِ کارگردان'),
      h('p', { class: 'sub' }, 'درِ بعدی: ' + next + ' · انتخاب‌های مانده: ' + fa(picksLeft()) + ' · حدودِ ' + fa(rest) + ' دقیقه تا فینال · ' + (paceText() || 'ساعت هنوز شروع نشده')),
      h('div', { class: 'dir-grid' },
        live ? btn('درِ بعدی را خودم انتخاب می‌کنم', go(async () => {
          const t = await pickFrom({ kicker: 'کارگردان', title: 'پشتِ درِ بعدی چه باشد؟', wide: true, private: true, options: allTypes() });
          mutate(() => { const later = S.plan.indexOf(t, S.played); if (later >= 0) S.plan.splice(later, 1); S.plan.splice(S.played, 0, t); ensureCoverage(); });
        }), 'primary') : null,
        live ? btn('درِ بعدی را از برنامه بردار', () => { mutate(() => { S.plan.splice(S.played, 1); ensureCoverage(); }); paint(); }, 'ghost') : null,
        btn('بازیِ آزاد، بدونِ در', go(async () => { const t = await pickFrom({ kicker: 'کارگردان', title: 'کدام بازی؟', wide: true, private: true, options: allTypes() }); playCard(t, 0); }), 'ghost'),
        live && !aside().includes('exile') && !S.plan.slice(S.played).includes('exile') ? btn('کارتِ ویژه‌ی «تحریمِ فینال» را در برنامه بگذار', () => { mutate(() => { S.plan.splice(Math.min(S.plan.length, S.played + 2 + rnd(4)), 0, 'exile'); }); paint(); }, 'ghost') : null,
        !S.ev.swap && S.T > 1 && live ? btn('پیچشِ تبعید، همین حالا', go(async () => { begin(); await eventSwap(); commit(); render(); }), 'ghost') : null,
        !S.ev.cut && !S.noCut && S.T > 1 && live ? btn('شورای حذف، همین حالا', go(async () => { begin(); await eventCut(); commit(); render(); }), 'ghost') : null,
        btn(S.phase === 'done' ? 'تیتراژِ پایانی' : S.phase === 'final' ? 'ادامه‌ی فینال' : 'برو به فینال', go(() => S.phase === 'done' ? showCredits() : runFinale()), 'hot'),
        btn('بازیِ جدید', go(async () => {
          const r = await dialog({ kicker: 'کارگردان', title: 'همه چیز از نو؟', body: big('ستاره‌ها، جعبه‌ها و درها پاک می‌شود. اسم‌ها می‌ماند.'), actions: [{ k: 'y', label: 'بله، از نو', kind: 'hot' }, { k: 'n', label: 'نه', kind: 'ghost' }] });
          if (r === 'y') { DRAFT.rehearsal = !!S.rehearsal; S = null; UNDO.length = 0; persist(); if (!relang()) render(); }
        }), 'ghost')),
      h('div', { class: 'ledger' }, h('h3', {}, 'هر بازیکن'), h('table', { class: 'outs' }, h('tbody', {}, S.players.map(p => h('tr', {}, h('th', { scope: 'row' }, p.name), h('td', {}, fa(p.picks) + ' انتخاب از ' + fa(S.passes)), h('td', {}, fa(p.stars) + ' ستاره'), h('td', {}, fa(giftsOf(p.id).length) + ' جعبه'), h('td', {}, p.out ? 'داور' : p.noDirect ? 'تحریم' : '')))))));
  }
  paint();
}

/* ===== Screens ===== */
function paceText() {
  if (!S || !S.t0 || S.phase !== 'board') return '';
  const min = (Date.now() - S.t0) / 60000, el = fa(Math.floor(min));
  const twists = S.rehearsal ? 0 : (S.ev.swap ? 2 : 0) + (S.ev.cut ? 4 : 0);
  const done = (S.rehearsal ? 1 : ROOM.brief) + planMinutes(S.plan.slice(0, S.played), S.short) + twists + ROOM.standings * S.pass, next = done + planMinutes(S.plan.slice(S.played, S.played + 1), S.short);
  if (min > next + 2) return el + ' دقیقه · ' + fa(Math.round(min - next)) + ' دقیقه عقب';
  if (min < done - 2) return el + ' دقیقه · ' + fa(Math.round(done - min)) + ' دقیقه جلو';
  return el + ' دقیقه · سرِ وقت';
}
function tickPace() { const e = document.getElementById('pace'); if (e) e.textContent = paceText(); }

function setupView() {
  const chips = h('div', { class: 'chips' }), msg = h('p', { class: 'warn', role: 'alert' }), info = h('div', { class: 'facts' }), fmtRow = h('div', { class: 'fmt' });
  const startBtn = btn('قرعه‌کشیِ قبیله‌ها', () => {
    const names = parseNames(DRAFT.text);
    if (check(names)) return;
    UNDO.length = 0; S = newGame(names, DRAFT); persist(); render();
  }, 'primary');
  startBtn.id = 'start-draw';
  const save = () => store(DKEY, DRAFT);
  // the message is cleared the moment the roster and the format become valid
  function check(names) {
    const picks = names.length * DRAFT.passes, wall = wallOf(DRAFT, names.length);
    const bad = names.length < 4 ? 'دستِ‌کم چهار اسم لازم است. هر اسم را در یک خط بنویس.'
      : picks > wall ? fa(names.length) + ' بازیکن با ' + fa(DRAFT.passes) + ' دور یعنی ' + fa(picks) + ' انتخاب؛ ' + (DRAFT.wall ? 'این دیوار ' + fa(wall) + ' در دارد. دیوار را بزرگ‌تر کن یا روی «خودکار» بگذار.' : 'بزرگ‌ترین دیوار ' + fa(wall) + ' در دارد. دورِ کمتری انتخاب کن.') : '';
    msg.textContent = bad; startBtn.disabled = !!bad;
    return bad;
  }
  function paint() {
    const names = parseNames(DRAFT.text), n = names.length;
    setKids(chips, h('span', { class: 'sub' }, fa(n) + ' بازیکن. روی اسمِ کسی که سس نمی‌خورد بزن:'),
      ...names.map(x => h('button', { class: 'chip pick' + (DRAFT.exempt[x] ? ' on' : ''), type: 'button', 'aria-pressed': DRAFT.exempt[x] ? 'true' : 'false', onclick: () => { DRAFT.exempt[x] = !DRAFT.exempt[x]; save(); paint(); } }, x + (DRAFT.exempt[x] ? ' · بدونِ سس' : ''))));
    // the wall sizes itself to the table; «کمتر» and «بیشتر» take it over by hand, «خودکار» hands it back
    const wallField = players => {
      const sizes = WALLS.map(w => w[0]), cur = wallOf(DRAFT, players), i = sizes.indexOf(cur);
      const mv = d => { DRAFT.wall = sizes[Math.min(sizes.length - 1, Math.max(0, i + d))]; save(); paint(); };
      return h('div', { class: 'field wide' }, h('span', { class: 'f-l' }, 'دیوار'), h('div', { class: 'stepper' },
        btn('خودکار', () => { DRAFT.wall = 0; save(); paint(); }, 'sm ' + (DRAFT.wall ? 'ghost' : 'primary')),
        btn('کمتر', () => mv(-1), 'ghost sm'), h('b', { class: 'st-val', id: 'n-wall' }, fa(cur) + ' در'), btn('بیشتر', () => mv(1), 'ghost sm')));
    };
    // a setting the room has fixed (the stakes and the forfeit, with children at the table) shows its value and cannot be changed
    const seg = (label, opts, get, set, lock) => h('div', { class: 'field' + (lock ? ' locked' : '') }, h('span', { class: 'f-l' }, label), h('div', { class: 'row' }, opts.map(o => { const b = btn(o[1], () => { set(o[0]); save(); paint(); }, 'sm ' + (get() === o[0] ? 'primary' : 'ghost')); if (lock && get() !== o[0]) b.disabled = true; return b; })));
    const kids = audienceOf() === 'kids';
    // two settings to a row, each label above its control; the wall, which has four controls, takes a row to itself
    setKids(fmtRow, 
      // who is at the table comes first: it decides the stakes a night starts from, and with children it fixes them
      h('div', { class: 'field wide room' }, h('div', { class: 'room-l' }, h('span', { class: 'f-l' }, 'جمعِ امشب'),
        // what the room changes, in a line under its name (the first words are kept as they are on a night of dares, which a children's night is)
        h('span', { class: 'room-say', id: 'room-line' }, kids ? RAW + 'بدونِ سس: جرئت‌های بامزه، ساعتِ بلندتر، بازی‌های آرام‌تر.' : audienceOf() === 'friends' ? 'جرئت‌های پررنگ‌تر، سؤال‌های شیطنت‌آمیزتر، ساعت‌های کوتاه‌تر.' : 'تمیز و راحت، از بچه تا پدربزرگ و مادربزرگ.')),
        h('div', { class: 'row' }, [['kids', 'با بچه‌ها'], ['family', 'خانوادگی'], ['friends', 'دوستانه']].map(o =>
        btn(o[1], () => { DRAFT.audience = o[0]; DRAFT.stakes = STAKES_FOR[o[0]]; store(DKEY, DRAFT); render(); }, 'sm ' + (audienceOf() === o[0] ? 'primary' : 'ghost'))))),
      seg('هر نفر چند بار در انتخاب کند؟', [[2, 'دو بار'], [3, 'سه بار']], () => DRAFT.passes, v => { DRAFT.passes = v; }),
      seg('ضرب‌آهنگ', [['short', 'فشرده'], ['full', 'کامل']], () => DRAFT.mix, v => { DRAFT.mix = v; }),
      seg('سخت‌گیری', Object.keys(STAKES).map(k => [k, STAKES[k].name]), () => stakesOf(DRAFT), v => { DRAFT.stakes = v; }, kids),
      packsHere().length > 1 ? seg('محتوا', packsHere().map(k => [k, PACKS[k].name]), () => packOf(), v => { DRAFT.pack = v; }) : null,
      seg('جریمه‌ی گردونه', [['sauce', RAW + 'سسِ تند'], ['dares', RAW + 'جرئت؛ بدونِ سس']], () => forfeitOf(), v => { DRAFT.forfeit = v; store(DKEY, DRAFT); render(); }, kids),
      h('div', { class: 'field' }, h('span', { class: 'f-l' }, 'این اجرا'), h('div', { class: 'row' }, [[false, 'مسابقه‌ی اصلی'], [true, 'تمرین']].map(o => btn(o[1], () => switchSave(o[0]), 'sm ' + (!!DRAFT.rehearsal === o[0] ? 'primary' : 'ghost'))))),
      wallField(n));
    const est = n >= 4 ? buildPlan(n, DRAFT.passes, DRAFT.minutes, DRAFT.mix !== 'full', seeded(7), aside()).est : 0;
    setKids(info, 
      n >= 4 ? h('p', {}, fa(n) + ' بازیکن، هر کدام ' + fa(DRAFT.passes) + ' انتخاب: ' + fa(n * DRAFT.passes) + ' در از ' + fa(wallOf(DRAFT, n)) + ' در باز می‌شود. ' + (n >= 9 ? 'سه' : 'دو') + ' قبیله.') : null,
      est ? h('p', { id: 'est-line' }, 'برآوردِ زمان، با حسابِ توضیح و خنده: حدودِ ' + hoursText(est) + (est > DRAFT.minutes + 6 ? '؛ بیشتر از ' + fa(DRAFT.minutes) + ' دقیقه‌ای که می‌خواستی. دو انتخاب برای هر نفر کوتاه‌ترش می‌کند.' : '.')) : null,
      h('p', { id: 'stakes-line' }, 'سخت‌گیریِ «' + STAKES[stakesOf(DRAFT)].name + '»: ' + STAKES[stakesOf(DRAFT)].says + ' سس در هر حالتی اختیاری است.'),
      DRAFT.rehearsal ? h('p', { class: 'reh' }, 'تمرین: کلمه‌ها و اسم‌ها نمونه‌اند، هیچ غافلگیری‌ای لو نمی‌رود و ذخیره‌اش از مسابقه‌ی اصلی جداست.') : null);
    heroName.textContent = brandName(wallOf(DRAFT, n));
    check(names);
  }
  const ta = h('textarea', { id: 'names', rows: 7, placeholder: 'هر خط یک اسم', 'aria-label': 'اسمِ بازیکن‌ها، هر خط یک اسم', oninput: e => { DRAFT.text = e.target.value; save(); paint(); } });
  ta.value = DRAFT.text;
  const step = (id, label, key, min, max, by) => {
    const out = h('b', { class: 'st-val', id }, fa(DRAFT[key]));
    const mv = d => { DRAFT[key] = Math.min(max, Math.max(min, DRAFT[key] + d)); out.textContent = fa(DRAFT[key]); save(); paint(); };
    return h('div', { class: 'field' }, h('span', { class: 'f-l' }, label), h('div', { class: 'stepper' }, btn('کمتر', () => mv(-by), 'ghost sm'), out, btn('بیشتر', () => mv(by), 'ghost sm')));
  };
  const heroName = h('b', {});
  paint();
  // each language is named in itself, so that someone who cannot read the screen can still find their own
  const langPick = Object.keys(LANGS).length > 1 ? h('div', { class: 'lang-pick', role: 'group', 'aria-label': 'زبان' }, Object.keys(LANGS).map(k =>
    h('button', { class: 'lang-b' + (k === LANG ? ' on' : ''), type: 'button', lang: k, dir: LANGS[k].dir, 'data-lang': k, 'aria-pressed': k === LANG ? 'true' : 'false', onclick: () => setLang(k) }, LANGS[k].name))) : null;
  return h('div', { class: 'page setup' },
    DRAFT.rehearsal ? h('div', { class: 'ribbon' }, 'تمرین') : null,
    // the first screen's title area also holds the theme: five chips beside the title, and for a celebration the subtitle is typed in place
    h('header', { class: 'hero' },
      h('h1', {}, heroName, THEME().own
        ? h('span', { class: 'own' }, h('input', { id: 'occasion', type: 'text', maxlength: 28, placeholder: 'عنوانِ جشن، مثلاً «تولدِ مینا»', 'aria-label': 'عنوانِ جشن', value: DRAFT.occasion || '', oninput: e => { DRAFT.occasion = e.target.value.trim(); save(); applyTheme(); } }))
        : h('span', {}, BRAND.sub)),
      langPick,
      h('div', { class: 'hero-pick', role: 'group', 'aria-label': 'حال‌وهوای امشب' }, Object.keys(THEMES).map(k => {
        const sug = !DRAFT.theme && themeForDate(new Date()) === k, at = { class: 'theme-b' + (themeId() === k ? ' on' : ''), type: 'button', 'data-theme-id': k, 'aria-pressed': themeId() === k ? 'true' : 'false', onclick: () => { DRAFT.theme = k; save(); render(); } };
        if (sug) at.title = 'پیشنهادِ امروز';
        return h('button', at, h('span', {}, THEMES[k].icon), THEMES[k].name, sug ? h('small', { 'aria-label': 'پیشنهادِ امروز' }, '✦') : null);
      }))),
    h('div', { class: 'cols' },
      h('section', { class: 'panel' }, h('h2', {}, 'بازیکن‌ها'), h('p', { class: 'sub' }, 'اسم‌ها را به ترتیبی که دورِ اتاق نشسته‌اند بنویس؛ هر خط یک اسم. نوبت‌ها به همین ترتیب می‌چرخد.'), ta, chips),
      h('section', { class: 'panel' }, h('h2', {}, 'برنامه'), fmtRow,
        h('div', { class: 'fmt three' },
          step('n-min', 'چند دقیقه وقت داریم؟', 'minutes', 45, 180, 5),
          step('n-sauce', 'تعدادِ سس‌های تند', 'sauces', 3, 15, 1),
          step('n-gift', 'تعدادِ جعبه‌های کادو', 'gifts', 0, 40, 1)),
        info)),
    h('div', { class: 'bar' }, msg, h('div', { class: 'row' }, startBtn, btn('اتصالِ گوشی', phoneLink, 'ghost'), h('p', { class: 'promise' }, 'پشتِ هر در یک غافلگیری است. فقط یک نفر جایزه‌ی بزرگ را می‌برد.'))));
}
function tribesView() {
  const est = S.rehearsal ? 0 : planEst(S.plan, S.passes, S.short);
  return h('div', { class: 'page tribes-view' },
    S.rehearsal ? h('div', { class: 'ribbon' }, 'تمرین') : null,
    h('header', { class: 'hero' }, h('h1', {}, h('b', {}, 'قبیله‌ها'), h('span', {}, 'قرعه کشیده شد')), h('p', {}, 'اگر لازم است کسی جابه‌جا شود، روی اسمش بزن تا به قبیله‌ی بعدی برود.' + (est ? ' برآوردِ زمان: حدودِ ' + hoursText(est) + '.' : ''))),
    h('div', { class: 'tcols' }, [...Array(S.T).keys()].map(t => h('section', { class: 'panel tcol', style: { '--tc': DATA.tribes[t].color } },
      h('h2', {}, tName(t)),
      h('div', { class: 'tmembers' }, members(t).map(p => h('button', { class: 'chip pick big', type: 'button', onclick: () => mutate(() => { p.tribe = (p.tribe + 1) % S.T; }) }, p.name + (p.exempt ? ' · بدونِ سس' : ''))))))),
    h('div', { class: 'bar' }, h('div', { class: 'row' },
      btn('شروعِ مسابقه', () => { BRIEFING = S.briefed === false; mutate(() => { S.phase = 'board'; S.t0 = Date.now(); S.pass = 0; buildQueue(); ensureCoverage(); }); if (BRIEFING) runBriefing(); }, 'primary'),
      btn('دوباره قرعه بکش', () => mutate(() => { shuffle(S.players.map((_, i) => i)).forEach((pi, k) => { S.players[pi].tribe = k % S.T; }); }), 'ghost'),
      btn('برگرد به اسم‌ها', () => { DRAFT.rehearsal = !!S.rehearsal; S = null; persist(); if (!relang()) render(); }, 'ghost'))));
}
function boardView() {
  const playing = S.phase === 'board', tp = playing && S.queue.length ? turnP() : null;
  const tool = (label, fn) => h('button', { class: 'tool', type: 'button', onclick: fn }, label);
  const cue = S.phase === 'done' ? [h('small', {}, 'پایانِ مسابقه'), h('b', {}, 'برنده: ' + (P(S.final.winner) ? P(S.final.winner).name : ''))]
    : S.phase === 'final' ? [h('small', {}, 'فینال'), h('b', {}, 'جایزه‌ی بزرگ')]
      : tp ? [h('small', {}, 'نوبتِ'), h('b', {}, tp.name), h('span', {}, 'یک در انتخاب کن')] : [h('b', {}, 'پایانِ دور')];
  const top = h('header', { class: 'top' },
    h('div', { class: 'brand' }, h('b', {}, brandName(S.wall)), h('span', {}, BRAND.sub)),
    h('div', { class: 'cue', id: 'host-cue', 'aria-live': 'polite' }, cue),
    h('div', { class: 'meta' },
      playing ? h('span', { class: 'chip' }, 'دورِ ' + fa(S.pass + 1) + ' از ' + fa(S.passes)) : null,
      playing ? h('span', { class: 'chip' }, 'انتخابِ ' + fa(Math.min(picksDone() + 1, picksDone() + picksLeft())) + ' از ' + fa(picksDone() + picksLeft())) : null,
      h('span', { class: 'chip', id: 'pace' }, paceText()),
      h('span', { class: 'chip gold' }, 'جایزه‌ی بزرگ 🏆'),
      !STORE_OK ? h('span', { class: 'chip bad' }, 'ذخیره نمی‌شود') : null),
    h('nav', { class: 'tools', 'aria-label': 'ابزار' }, tool('جدول', () => { if (!busy()) showStandings({ next: 'بستن' }); }), tool('گردونه', freeWheel), tool('خزانه', openVault), tool('برگرد⟦undo⟧', undo), tool('ابزار', openTools)));
  const lights = h('div', { class: 'lights', 'aria-hidden': 'true' }, Array.from({ length: 34 }, (_, i) => h('i', { style: { animationDelay: (i * 0.13).toFixed(2) + 's' } })));
  const g = gridOf(S.wall);
  const wall = h('div', { class: 'wall' + (ACTIVE ? ' choosing' : ''), style: { '--cols': g[0], '--rows': g[1] } }, S.doors.map(d => {
    const t = d.done && TYPES[d.type], row = Math.floor((d.n - 1) / g[0]);
    return h('button', { class: 'door' + (d.done ? ' done' : '') + ((d.n + (g[0] % 2 ? 0 : row)) % 2 ? ' red' : ' green') + (d.n === ACTIVE ? ' picked opening' : ''), type: 'button', 'data-n': d.n,
      'aria-label': d.done ? 'درِ ' + fa(d.n) + '، بازشده: ' + t.name : 'درِ ' + fa(d.n) + '، بسته', onclick: () => openDoor(d.n) },
      h('span', { class: 'recess' }, d.done ? [h('span', { class: 'd-plate' }, fa(d.n)), h('span', { class: 'd-ico' }, t.icon), h('span', { class: 'd-name' }, t.name), d.note && h('span', { class: 'd-note' }, d.note)] : null),
      d.done ? null : h('span', { class: 'leaf' }, h('i', { class: 'hinge a' }), h('i', { class: 'hinge b' }), h('i', { class: 'd-wreath' }), h('span', { class: 'd-num' }, fa(d.n)), h('i', { class: 'd-knob' })));
  }));
  const score = h('aside', { class: 'score', 'aria-label': 'جدولِ امتیاز' }, [...Array(S.T).keys()].filter(t => members(t).length).map(t => {
    const m = members(t), out = m.length && m.every(p => p.out);
    return h('section', { class: 'tribe' + (out ? ' out' : ''), style: { '--tc': DATA.tribes[t].color } },
      h('div', { class: 'tribe-h' }, h('span', {}, tName(t) + (out ? ' · داوران' : '')), h('span', { class: 'avg' }, 'میانگین ' + fa(tribeAvg(t).toFixed(1)))),
      m.map(p => {
        const gs = giftsOf(p.id);
        return h('button', { class: 'prow' + (tp && p.id === tp.id ? ' turn' : '') + (p.out ? ' jury' : ''), type: 'button', onclick: () => openPlayer(p.id), 'aria-label': p.name + '، ' + fa(p.stars) + ' ستاره، ' + fa(gs.length) + ' جعبه' },
          h('span', { class: 'p-name' }, p.name, p.exempt ? h('small', {}, ' بدونِ سس') : null,
            h('span', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: Math.max(S.passes, p.picks) }, (_, i) => h('i', { class: i < p.picks ? 'on' : '' })))),
          h('span', { class: 'p-tags' },
            gs.slice(0, 3).map(x => h('span', { class: 'gchip', title: 'جعبه‌ی ' + fa(x.n) }, fa(x.n))), gs.length > 3 ? h('span', { class: 'tag' }, '+' + fa(gs.length - 3)) : null,
            p.sauces ? h('span', { class: 'tag hot' }, '🌶️' + fa(p.sauces)) : null,
            p.shield ? h('span', { class: 'tag' }, '🛡️' + fa(p.shield)) : null),
          h('span', { class: 'p-stars' }, fa(p.stars)));
      }));
  }));
  const resume = S.phase === 'final' ? h('div', { class: 'banner' }, h('span', {}, 'فینال نیمه‌کاره مانده است.'), btn('ادامه‌ی فینال', runFinale, 'primary'))
    : playing && S.briefed === false && !S.played && !BRIEFING && !busy() ? h('div', { class: 'banner' }, h('span', {}, 'راهنمای شب هنوز تمام نشده است.'), btn('ادامه‌ی راهنما', () => runBriefing(), 'primary'), btn('بلدیم؛ برویم سرِ بازی', () => { S.briefed = true; persist(); render(); }, 'ghost'))
    : playing && !S.queue.length && !busy() ? h('div', { class: 'banner' }, h('span', {}, 'این دور تمام شد.'), btn('ادامه', () => { if (!busy()) passEnd(); }, 'primary')) : null;
  // keep the player whose turn it is in view, however long the roster grows
  requestAnimationFrame(() => { const e = document.querySelector('.prow.turn'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); });
  return h('div', { class: 'board' }, S.rehearsal ? h('div', { class: 'ribbon' }, 'تمرین') : null, top, lights, resume, h('div', { class: 'stage' }, wall, score));
}

/* ===== Home Wi-Fi: the laptop serves the page; guests join from their own phones (phones.js), or one phone is paired and passed round ===== */
const NET = { ok: false, lan: [] };
async function api(path, body, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 2500);
  try {
    const r = await fetch('api/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal } : { signal: c.signal, cache: 'no-store' });
    const j = await r.json();
    return r.ok ? j : Object.assign({ error: r.status }, j);
  } catch (e) { return null; } finally { clearTimeout(t); }
}
async function netInit() {
  if (!/^http/.test(location.protocol)) return;
  // the launcher may be a moment late on a busy laptop: ask up to three times before deciding it is not there
  for (let k = 0; k < 3 && !NET.ok; k++) { const i = await api('info'); if (i && i.app === 'doors') { NET.ok = true; NET.lan = i.lan || []; } }
}
const dealerUrl = code => (NET.lan[0] || location.origin) + '/?k=' + code + '#dealer';
function qrBlock(url, code) {
  const box = h('div', { class: 'qr' });
  try {
    if (typeof qrcode === 'function') { const q = qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 6, margin: 3, scalable: true }); }
  } catch (e) { /* too long for a code: the typed link below still works */ }
  return h('div', { class: 'qr-wrap' }, box, h('div', { class: 'qr-info' },
    h('p', {}, 'با دوربینِ گوشی اسکن کن. گوشی باید روی همین وای‌فای باشد.'),
    h('p', { class: 'link', dir: 'ltr' }, url.replace('/?k=' + code, '/')),
    h('p', {}, 'اگر لینک را دستی باز کردی، این کد را وارد کن: ', h('b', { class: 'code', dir: 'ltr' }, code))));
}
async function dealerLink() {
  if (busy()) return;
  if (!NET.ok) {
    const r = await dialog({ kicker: 'اتصالِ گوشی', title: 'این صفحه از لپ‌تاپ پخش نمی‌شود', body: [big('برای وصل کردنِ گوشی، بازی باید با برنامه‌ی راه‌اندازِ روی لپ‌تاپ باز شده باشد (راهنمای راه‌اندازی را ببین).'), big('بدونِ آن هم می‌شود: همین صفحه را روی یک گوشی باز کن و نقش‌ها را دستی پخش کن.')], actions: [{ k: 'x', label: 'فهمیدم', kind: 'primary' }, { k: 'here', label: 'حالتِ گوشی را همین‌جا باز کن', kind: 'ghost' }] });
    if (r === 'here') { VIEW = 'dealer'; render(); }
    return;
  }
  const s = await api('status');
  if (!s || s.error) { await dialog({ kicker: 'اتصالِ گوشی', title: 'از این دستگاه نمی‌شود', body: big('گوشی فقط از روی لپ‌تاپی که بازی را پخش می‌کند وصل می‌شود.') }); return; }
  const r = await dialog({ kicker: 'اتصالِ گوشی', title: s.paired ? 'یک گوشی وصل است' : 'گوشیِ نقش‌ها را وصل کن', body: s.paired ? big('اگر می‌خواهی گوشیِ دیگری جایش بیاید، اول این یکی را جدا کن.') : qrBlock(dealerUrl(s.code), s.code),
    actions: [{ k: 'x', label: 'بستن', kind: 'primary' }].concat(s.paired ? [{ k: 'rep', label: 'این گوشی را جدا کن', kind: 'ghost' }] : []) });
  if (r === 'rep') { await api('replace', {}); dealerLink(); }
}
/* The TV stays neutral while roles are dealt: it shows progress and readiness, never a role.
   The answer says how this round is linked: { phones: 'all' | 'one' | 'none', id }, for the drawing and for the release after the vote. */
async function dealStage(sh, mode, pl) {
  const roster = S.players.map(p => p.name), link = { phones: 'none', id: null, mode };
  sh.cleanup(() => { if (link.phones !== 'none') api('cancel', {}); });
  const s0 = Math.max(0, S.players.findIndex(p => pl && p.id === pl.id)), order = roster.map((_, i) => roster[(s0 + i) % roster.length]);
  const st = NET.ok ? await api('status') : null;
  if (!st || st.error) { await dealManual(sh, mode); return link; }
  netTable();
  const on = (st.seats || []).filter(x => x.joined && roster.includes(x.name)).length;
  const how = await sh.show({ title: 'نقش‌ها چطور پخش شود؟', body: rules(['هر کس با گوشیِ خودش: کدِ روی تلویزیون را اسکن می‌کند و نقشش فقط روی گوشیِ خودش می‌آید.' + (on ? ' الان ' + fa(on) + ' از ' + fa(roster.length) + ' نفر وصل‌اند.' : ''), 'یک گوشی، دست‌به‌دست: بعد از آخرین نفر گوشی قفل می‌شود و جواب فقط از روی لپ‌تاپ باز می‌شود.', 'بدونِ گوشی: مثلِ قدیم.']),
    actions: [{ k: 'all', label: 'هر کس با گوشیِ خودش', kind: 'primary' }, { k: 'one', label: 'یک گوشی، دست‌به‌دست', kind: 'ghost' }, { k: 'none', label: 'بدونِ گوشی', kind: 'ghost' }] });
  if (how === 'none') { await dealManual(sh, mode); return link; }
  if (how === 'all' && await dealAll(sh, mode, roster, order, link)) return link;
  await dealOne(sh, mode, roster, order, link);
  return link;
}
function dealManual(sh, mode) {
  return sh.show({ title: 'پخشِ نقش با گوشی', body: rules(['روی یک گوشی همین صفحه را باز کن و «اتصالِ گوشی» را بزن.', mode === 'draw' ? 'حالتِ «نقاشی» را انتخاب کن.' : 'حالتِ «مکان» را انتخاب کن.', 'گوشی دست‌به‌دست می‌چرخد؛ هر کس نقشش را تنها می‌بیند.']), actions: [{ k: 'go', label: 'نقش‌ها پخش شد', kind: 'primary' }] });
}
/* One phone goes from hand to hand. The roles are drawn on that phone and stay there. */
async function dealOne(sh, mode, roster, order, link) {
  const made = await api('deal', { phones: 'one', mode, roster, order });
  if (!made || !made.id) { await dealManual(sh, mode); return; }
  const box = h('div', { class: 'wait' });
  let st = { done: 0, state: 'waiting', paired: made.paired, code: made.code }, settle, ready = false;
  const paint = () => setKids(box, 
    h('p', { class: 'bigtext' }, st.state === 'complete' ? 'همه نقش‌شان را دیدند.' : !st.paired ? 'گوشیِ نقش‌ها را وصل کنید.' : st.state === 'dealing' ? 'گوشی دست‌به‌دست می‌چرخد. هر کس فقط نقشِ خودش را می‌بیند.' : 'گوشی وصل است؛ پخش را روی گوشی شروع کنید.'),
    h('div', { class: 'count' }, fa(st.done) + ' از ' + fa(roster.length)),
    st.paired ? null : qrBlock(dealerUrl(st.code), st.code));
  const stage = () => sh.show(ready
    ? { title: 'نقش‌ها آماده است', body: box, actions: [{ k: 'go', label: 'شروعِ بازی', kind: 'primary' }] }
    : { title: 'نقش‌ها پخش می‌شود', body: box, actions: [{ k: 'go', label: 'بدونِ گوشیِ وصل ادامه بده', kind: 'ghost' }, { k: 'rep', label: 'گوشیِ دیگری وصل کن', kind: 'ghost' }, { k: 'back', label: 'یک نفر عقب برگرد', kind: 'ghost' }] }).then(k => settle(k));
  const iv = setInterval(async () => {
    const s = await api('status');
    if (!s || !s.deal || s.deal.id !== made.id) return;
    st = { done: s.deal.done, state: s.deal.state, paired: s.paired, code: s.code }; paint();
    if (s.deal.state === 'complete' && !ready) { ready = true; SFX.reveal(); stage(); }
  }, 1200);
  sh.cleanup(() => clearInterval(iv));
  paint();
  for (;;) {
    const k = await new Promise(res => { settle = res; stage(); });
    if (k === 'rep') { const s = await api('replace', {}); if (s && s.code) { st.paired = false; st.code = s.code; paint(); } continue; }
    if (k === 'back') { await api('back', {}); continue; }
    break;
  }
  clearInterval(iv);
  if (!ready) api('cancel', {}); else Object.assign(link, { phones: 'one', id: made.id });
}

/* ===== Phone: deal the roles, pass-and-play. Roles are drawn and kept on this phone only. ===== */
const DL = { mode: 'spy', n: 0, spies: 1, step: 'setup', i: 0, roles: [], word: '', cat: '', open: false, id: null, roster: null, token: null, link: 'off', err: '', released: false, back: 0, pub: null, board: false, lines: { strokes: [], cur: null, pending: null }, pad: null, q: Promise.resolve() };
const DEALKEY = 'shab24-deal-v2', TOKKEY = 'shab24-dealer-token';
let dealerDraw = null, dealerPoll = 0;
function drawSecret(key, list) {
  const used = fetchStore('shab24-dealer-used') || {}, u = used[key] || [];
  let pool = list.filter(w => !u.includes(w));
  if (!pool.length) { u.length = 0; pool = list.slice(); }
  const w = pick(pool); u.push(w); used[key] = u; store('shab24-dealer-used', used);
  return w;
}
const saveDeal = () => store(DEALKEY, DL.id ? { id: DL.id, mode: DL.mode, n: DL.n, spies: DL.spies, roles: DL.roles, word: DL.word, cat: DL.cat, i: DL.i, step: DL.step === 'role' ? 'pass' : DL.step, roster: DL.roster, back: DL.back } : null);
function report(state) { if (DL.id && DL.token) api('progress', { token: DL.token, id: DL.id, done: Math.min(DL.i, DL.n), state }); }
function dealRoles() {
  const idx = shuffle([...Array(DL.n).keys()]).slice(0, DL.spies);
  DL.roles = Array.from({ length: DL.n }, (_, i) => idx.includes(i));
  if (DL.mode === 'draw') { DL.cat = pick(Object.keys(DATA.drawWords)); DL.word = drawSecret('d:' + DL.cat, DATA.drawWords[DL.cat]); }
  else { DL.cat = ''; DL.word = drawSecret('s', DATA.spyPlaces); }
  DL.i = 0; DL.step = 'pass'; DL.open = false;
  saveDeal(); report('dealing');
}
async function dealerSync() {
  if (!NET.ok) return;
  DL.token = DL.token || fetchStore(TOKKEY);
  const code = new URLSearchParams(location.search).get('k');
  if (!DL.token && code && !DL.tried) {
    DL.tried = true;
    const r = await api('pair', { code });
    if (r && r.token) { DL.token = r.token; store(TOKKEY, r.token); } else DL.err = r && r.error === 409 ? 'یک گوشیِ دیگر قبلاً وصل شده است. از روی لپ‌تاپ جدایش کنید.' : 'این کد دیگر معتبر نیست. کدِ تازه‌ی روی تلویزیون را وارد کنید.';
  }
  if (!DL.token) { DL.link = 'pair'; if (dealerDraw) dealerDraw(); return; }
  const r = await api('deal?token=' + encodeURIComponent(DL.token) + '&have=' + DL.lines.strokes.length);
  if (!r) { DL.link = 'lost'; if (dealerDraw) dealerDraw(); return; }
  if (r.error === 401) { DL.token = null; store(TOKKEY, null); DL.link = 'pair'; DL.err = 'این گوشی دیگر وصل نیست.'; if (dealerDraw) dealerDraw(); return; }
  followLang(r.lang);
  const was = DL.link; DL.link = 'on'; DL.err = '';
  const d = r.deal;
  if (d && d.id !== DL.id && d.state !== 'complete' && d.state !== 'cancelled') {
    // a new round was prepared on the TV: take its game and seat list, and start hidden
    const saved = fetchStore(DEALKEY);
    const fresh = { open: false, released: false, back: d.back || 0, board: false, lines: { strokes: [], cur: null, pending: null }, pad: null };
    if (saved && saved.id === d.id) Object.assign(DL, fresh, saved, { open: false });
    else Object.assign(DL, { id: d.id, mode: d.mode, roster: d.roster, n: d.roster.length, spies: Math.min(DL.spies, Math.max(1, Math.floor(d.roster.length / 3))), step: 'confirm', i: 0, roles: [] }, fresh);
    if (dealerDraw) dealerDraw();
  } else if (was !== 'on' && dealerDraw) dealerDraw();
  DL.pub = d;
  if (d && d.id === DL.id) {
    // what only the laptop can do to this phone: open the answer after the vote, and send it one person back
    let ch = false;
    if (!!d.released !== DL.released) { DL.released = !!d.released; ch = true; }
    for (; DL.back < (d.back || 0); DL.back++) if (DL.roles.length) { if (DL.step !== 'role') DL.i = Math.max(0, Math.min(DL.n, DL.i) - 1); DL.step = 'pass'; ch = true; }
    if (ch) { saveDeal(); if (!DL.released) report('dealing'); }
    if (d.mode === 'draw') takeLines(DL.lines, d);
    if (!!d.board !== DL.board) { DL.board = !!d.board; ch = true; }
    if (ch && dealerDraw && !(DL.pad && DL.pad.busy())) dealerDraw();
    else if (DL.pad) { DL.pad.redraw(); dealerCaption(); }
  }
}
function dealerCaption() {
  const d = DL.pub, e = document.getElementById('deal-turn');
  if (!e || !d) return;
  const who = d.k < d.total ? d.order[d.k % d.order.length] : '';
  e.textContent = !who ? 'نقاشی تمام شد. گوشی را رو به پایین بگذار.' : DL.lines.pending ? 'ثبت شد…' : 'نوبتِ ' + who + ': فقط یک خط';
}
function dealerView() {
  if (!DL.n) DL.n = S && S.players ? S.players.length : 10;
  const seat = i => DL.roster ? DL.roster[i] : (S && S.players && S.players.length === DL.n) ? S.players[i].name : 'نفرِ ' + fa(i + 1);
  const page = h('div', { class: 'page dealer' });
  const step = (label, get, set, min, max) => { const out = h('b', { class: 'st-val' }, fa(get())); const mv = d => { set(Math.min(max(), Math.max(min, get() + d))); draw(); }; return h('div', { class: 'field' }, h('span', { class: 'f-l' }, label), h('div', { class: 'stepper' }, btn('کمتر', () => mv(-1), 'ghost sm'), out, btn('بیشتر', () => mv(1), 'ghost sm'))); };
  const modeName = () => DL.mode === 'draw' ? 'نقاشی' : 'مکان';
  function draw() {
    let kids;
    const synced = NET.ok && DL.link !== 'off';
    DL.pad = null;
    if (synced && DL.link === 'pair') {
      const inp = h('input', { id: 'pair-code', type: 'text', inputmode: 'numeric', maxlength: 4, dir: 'ltr', autocomplete: 'off', 'aria-label': 'کدِ چهاررقمی' });
      kids = [h('div', { class: 'kicker' }, 'گوشیِ نقش‌ها'), h('h1', { class: 'ctitle' }, 'کدِ روی تلویزیون'), h('p', { class: 'sub' }, DL.err || 'کدِ چهاررقمی را که روی تلویزیون است وارد کن.'), inp,
        h('div', { class: 'acts' }, btn('وصل شو', async () => {
          const r = await api('pair', { code: inp.value.trim().replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0) });
          if (r && r.token) { DL.token = r.token; store(TOKKEY, r.token); DL.err = ''; dealerSync(); }
          else { DL.err = r && r.error === 409 ? 'یک گوشیِ دیگر قبلاً وصل شده است. از روی لپ‌تاپ جدایش کنید.' : 'کد درست نبود. دوباره نگاه کن.'; draw(); }
        }, 'primary'))];
    } else if (synced && DL.link === 'lost') {
      kids = [h('div', { class: 'kicker' }, 'گوشیِ نقش‌ها'), h('h1', { class: 'ctitle' }, 'ارتباط قطع است'), rules(['گوشی و لپ‌تاپ باید روی یک وای‌فای باشند، نه شبکه‌ی مهمان.', 'برنامه‌ی راه‌انداز روی لپ‌تاپ باید باز مانده باشد.', 'اگر درست نشد، نقش‌ها را دستی پخش کنید.']),
        h('div', { class: 'acts' }, btn('دوباره امتحان کن', dealerSync, 'primary'), btn('پخشِ دستی', () => { DL.link = 'off'; DL.id = null; DL.roster = null; DL.step = 'setup'; draw(); }, 'ghost'))];
    } else if (synced && DL.link === 'wait') {
      kids = [h('div', { class: 'kicker' }, 'گوشیِ نقش‌ها'), h('h1', { class: 'ctitle' }, 'در حالِ اتصال…')];
    } else if (synced && !DL.id) {
      kids = [h('div', { class: 'kicker' }, 'گوشیِ نقش‌ها'), h('h1', { class: 'ctitle' }, 'وصل شد'), h('p', { class: 'sub' }, 'هر وقت بازی به پخشِ نقش برسد، همین‌جا پیدا می‌شود. گوشی را کنار بگذار.')];
    } else if (DL.step === 'confirm') {
      kids = [h('div', { class: 'kicker' }, 'دورِ تازه · ' + modeName()), h('h1', { class: 'ctitle' }, fa(DL.n) + ' نفر'), h('p', { class: 'sub' }, 'ترتیبِ دست‌به‌دست شدن: ' + DL.roster.join('، ')),
        step('تعدادِ جاسوس', () => DL.spies, v => { DL.spies = v; }, 1, () => Math.max(1, Math.floor(DL.n / 3))),
        h('div', { class: 'acts' }, btn('شروعِ پخش', () => { dealRoles(); draw(); }, 'primary'))];
    } else if (DL.step === 'setup') {
      kids = [h('div', { class: 'kicker' }, 'گوشیِ دست‌به‌دست'), h('h1', { class: 'ctitle' }, 'پخشِ نقش'),
        h('div', { class: 'row' }, btn('مکان', () => { DL.mode = 'spy'; draw(); }, DL.mode === 'spy' ? 'primary' : 'ghost'), btn('نقاشی', () => { DL.mode = 'draw'; draw(); }, DL.mode === 'draw' ? 'primary' : 'ghost')),
        step('تعدادِ بازیکن', () => DL.n, v => { DL.n = v; DL.spies = Math.min(DL.spies, Math.max(1, Math.floor(v / 3))); }, 3, () => 16),
        step('تعدادِ جاسوس', () => DL.spies, v => { DL.spies = v; }, 1, () => Math.max(1, Math.floor(DL.n / 3))),
        h('div', { class: 'acts' }, btn('شروعِ پخش', () => { dealRoles(); draw(); }, 'primary'), btn('بازگشت', () => { VIEW = 'main'; render(); }, 'ghost'))];
    } else if (DL.step === 'pass') {
      kids = [h('div', { class: 'kicker' }, fa(DL.i + 1) + ' از ' + fa(DL.n)), h('p', { class: 'sub' }, 'گوشی را بده به'), h('div', { class: 'bigword' }, seat(DL.i)),
        h('p', { class: 'sub' }, 'مطمئن شو کسی صفحه را نمی‌بیند.'),
        h('div', { class: 'acts' }, btn('منم؛ نقشم را نشان بده', () => { DL.step = 'role'; draw(); }, 'primary'),
          DL.i > 0 && !synced ? btn('برگرد به نفرِ قبل', () => { DL.i--; saveDeal(); report('dealing'); draw(); }, 'ghost') : null,
          btn('لغو و پخشِ دوباره', () => { dealRoles(); draw(); }, 'ghost'))];
    } else if (DL.step === 'role') {
      const spy = DL.roles[DL.i];
      kids = [h('div', { class: 'kicker' }, seat(DL.i)),
        spy ? h('div', { class: 'role spy' }, h('b', {}, 'تو جاسوسی!'), h('span', {}, DL.mode === 'draw' ? 'دسته: ' + DL.cat + '. کلمه را نمی‌دانی؛ وانمود کن می‌دانی.' : 'نمی‌دانی کجاییم. از سؤال‌ها سر دربیاور و لو نرو.'))
          : h('div', { class: 'role' }, h('small', {}, DL.mode === 'draw' ? 'دسته: ' + DL.cat : 'ما اینجاییم'), h('b', {}, DL.word), h('span', {}, DL.mode === 'draw' ? 'در نوبتت فقط یک خط بکش.' : 'جاسوس این را نمی‌داند.')),
        h('div', { class: 'acts' }, btn('دیدم؛ پنهان کن', () => { DL.i++; DL.step = DL.i >= DL.n ? 'done' : 'pass'; saveDeal(); report(DL.step === 'done' ? 'complete' : 'dealing'); draw(); }, 'primary'))];
    } else {
      const spies = DL.roles.map((r, i) => r ? seat(i) : null).filter(Boolean).join(' و ');
      const answer = () => h('div', { class: 'role' }, h('small', {}, 'جواب'), h('b', {}, DL.word), h('span', {}, 'جاسوس: ' + spies));
      if (synced) {
        // linked to the laptop: after the last role this phone is locked. Only the laptop opens the answer, after the vote.
        kids = [h('div', { class: 'kicker' }, 'همه نقش گرفتند')];
        if (DL.released) kids.push(h('h1', { class: 'ctitle' }, 'جواب آزاد شد'), answer());
        else if (DL.mode === 'draw' && DL.board) {
          DL.pad = sketch({ strokes: () => DL.lines.strokes, cur: () => DL.lines.pending || DL.lines.cur, color: i => inkOf(i, DL.n), turn: () => (DL.pub || {}).k || 0,
            can: () => { const p = DL.pub || {}; return !!p.board && p.k < p.total && !DL.lines.pending; },
            send: (pts, end) => { DL.q = DL.q.then(() => api('stroke', { token: DL.token, id: DL.id, pts, end })).then(() => { if (end) dealerSync(); }); },
            done: line => { DL.lines.pending = Object.assign(line, { done: true }); dealerCaption(); } });
          kids.push(h('div', { id: 'deal-turn', class: 'cv-who' }), DL.pad.el, h('p', { class: 'sub' }, 'هر نفر فقط یک خط می‌کشد و گوشی را به نفرِ بعد می‌دهد.'));
        } else kids.push(h('h1', { class: 'ctitle' }, 'گوشی قفل است'), h('p', { class: 'sub' }, DL.mode === 'draw' ? 'تا بوم روی تلویزیون باز شود، گوشی را رو به پایین بگذار. جواب فقط از روی لپ‌تاپ باز می‌شود.' : 'گوشی را رو به پایین بگذار. جواب بعد از رأی‌گیری، فقط از روی لپ‌تاپ باز می‌شود.'));
      } else {
        // not linked to a laptop: nothing can lock this phone, so opening the answer takes a long press and the phone says so aloud
        const hold = btn('بعد از رأی‌گیری: نگه دار تا جواب باز شود', () => {}, 'ghost');
        let t = 0;
        hold.addEventListener('pointerdown', () => { t = setTimeout(() => { SFX.buzz(); DL.open = true; draw(); }, 2500); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => hold.addEventListener(ev, () => clearTimeout(t)));
        kids = [h('div', { class: 'kicker' }, 'همه نقش گرفتند'), h('h1', { class: 'ctitle' }, 'گوشی را رو به پایین بگذار'), h('p', { class: 'sub' }, 'بازی روی تلویزیون ادامه دارد. گوشی وقتِ باز شدنِ جواب بوق می‌زند.'),
          DL.open ? answer() : null,
          h('div', { class: 'acts' }, DL.open ? null : hold, btn('دورِ بعد', () => { dealRoles(); draw(); }, 'primary'), btn('تنظیمات', () => { DL.step = 'setup'; draw(); }, 'ghost'))];
      }
    }
    setKids(page, h('section', { class: 'panel deal' }, kids));
    dealerCaption();
  }
  dealerDraw = draw;
  if (NET.ok && DL.link === 'off') { DL.link = 'wait'; dealerSync(); clearInterval(dealerPoll); dealerPoll = setInterval(dealerSync, 1500); }
  draw();
  return page;
}
// a locked or backgrounded phone never keeps a role on its screen
document.addEventListener('visibilitychange', () => { if (document.hidden && VIEW === 'dealer' && DL.step === 'role') { DL.step = 'pass'; if (dealerDraw) dealerDraw(); } });

/* ===== Render and boot ===== */
function render() {
  const app = document.getElementById('app');
  DARES = VIEW === 'main' && forfeitOf() === 'dares';
  applyPack(); applyTheme();
  setKids(app, VIEW === 'dealer' ? dealerView() : VIEW === 'seat' ? seatView() : !S ? setupView() : S.phase === 'tribes' ? tribesView() : boardView());
  document.title = BRAND.name ? BRAND.name + ' · ' + BRAND.sub : 'مسابقه‌ی ' + fa(S ? S.wall : wallOf(DRAFT, parseNames(DRAFT.text).length)) + ' در';
  document.body.classList.toggle('on-board', VIEW === 'main' && !!S && S.phase !== 'tribes');
  document.body.classList.toggle('is-dealer', VIEW !== 'main');
  tableSoon();
  decorate();
}
/* Keys. A button that prints a key answers to that key only. While the clock runs, Enter and the number keys do nothing,
   so a stray press can never end a round; held keys are ignored. */
document.addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  const top = modalRoot().lastElementChild;
  if (!top) return;
  if (e.code === 'Space' || e.key === 'Enter') e.preventDefault();
  if (e.repeat) return;
  const keyed = [...top.querySelectorAll('button[data-key]:not(:disabled)')].find(b => b.dataset.key === e.code);
  if (keyed) { keyed.click(); return; }
  if (top.firstElementChild.dataset.phase === 'live' || top.classList.contains('guard')) return;
  const acts = [...top.querySelectorAll('.acts:not(.guard) .btn:not(:disabled)')];
  const ae = document.activeElement, focused = ae && ae.tagName === 'BUTTON' && !ae.disabled && top.contains(ae) ? ae : null;
  const d = e.key.length === 1 ? Math.max('123456789'.indexOf(e.key), '۱۲۳۴۵۶۷۸۹'.indexOf(e.key)) : -1;
  if (e.key === 'Enter' || e.code === 'Space') { const b = focused || (e.key === 'Enter' ? acts[0] : null); if (b) b.click(); }
  else if (d >= 0 && acts[d]) acts[d].click();
});
document.addEventListener('keyup', e => { if (e.code === 'Space' && modalRoot().lastElementChild && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) e.preventDefault(); });
// after a mouse click the button lets go of focus, so the next key press cannot press it again
document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('button'); if (b && e.detail > 0) b.blur(); }, true);

function start(d) {
  d = d || {};
  const dr = d.DRAFT || fetchStore(DKEY) || fetchStore('shab24-draft-v1');
  if (dr && typeof dr.text === 'string') {
    DRAFT = Object.assign(DRAFT, dr, { exempt: dr.exempt || {} });
    // drafts saved before the wall sized itself carry a fixed number that nobody chose: start those on «خودکار»
    if (dr.v !== 3) DRAFT.wall = 0;
  }
  if (DRAFT.wall && !WALLS.some(w => w[0] === DRAFT.wall)) DRAFT.wall = 0;
  if (!STAKES[DRAFT.stakes]) DRAFT.stakes = 'fair';
  DRAFT.v = 3; DRAFT.lang = LANG;                      // saved with the names: this device was last set up in this language
  const saved = d.S || fetchStore(keyFor(DRAFT.rehearsal));
  if (saved && saved.v === 3 && Array.isArray(saved.players) && saved.players.length) { S = saved; LAST = JSON.stringify(S); }
  STORE_OK = store('shab24-probe', 1) && fetchStore('shab24-probe') === 1;
  if (location.hash === '#dealer') VIEW = 'dealer';
  if (location.hash === '#join') VIEW = 'seat';
  render();
  HOST.boot();
  setInterval(tickPace, 10000);
  netInit().then(() => { if (NET.ok && VIEW !== 'main') render(); HOST.relay(); netTable(); setInterval(netTable, 3000); });
  // a republished page restarts from the last finished step, never from the middle of an open card
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ S: LAST ? JSON.parse(LAST) : null, DRAFT })); } catch (e) { /* not hosted */ }
}
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
