'use strict';
/* ===== The games and twists behind the doors =====
   A stage marked live:true is one where the clock runs or the order matters: the operator owns the
   controls (large buttons, printed keys), the host stays quiet, and nothing advances by itself. */

/* «کیستم؟»: back to the TV, the name sits over your head, yes/no questions only. */
async function hotSeat(sh, pl, sec, intro) {
  await sh.show({
    title: pl.name + ' روی صندلیِ داغ',
    say: intro || 'پشت به تلویزیون بنشین. یک اسم بالای سرت می‌آید؛ با سؤال‌های «آره یا نه» پیدایش کن.',
    body: rules(['فقط سؤالی بپرس که جوابش «آره» یا «نه» باشد.', fa(sec) + ' ثانیه وقت داری.', 'بقیه راستش را بگویند، ولی لو ندهند!']),
    actions: [{ k: 'go', label: 'پشتش به ماست؛ اسم را نشان بده', kind: 'primary' }]
  });
  let item = drawWho(pl.id), swapped = false, over = false, settle = null;
  const nameEl = h('div', { class: 'bigword', 'data-hush': '' }), catEl = h('div', { class: 'cat', 'data-hush': '' });
  const paint = () => { nameEl.textContent = item.name; catEl.textContent = item.cat; };
  const stage = () => {
    const acts = over
      ? [{ k: 'fail', label: 'وقت تمام شد؛ نشد', kind: 'hot', key: 'KeyN' }, { k: 'late', label: 'قبل از صفر درست گفته بود', kind: 'ghost' }]
      : [{ k: 'ok', label: 'درست گفت!', kind: 'primary xl', key: 'Space' }].concat(swapped ? [] : [{ k: 'swap', label: 'یک اسمِ دیگر', kind: 'ghost', key: 'KeyS' }], [{ k: 'fail', label: 'نشد', kind: 'hot', key: 'KeyN' }]);
    sh.show({ title: pl.name + ' کیست؟', live: !over, body: [catEl, nameEl, t.el], actions: acts }).then(r => settle(r));
  };
  // at zero the buttons change: nothing is scored by itself, and a guess made in time can still be honoured
  const t = sh.timer(sec, { onEnd: () => { over = true; stage(); } });
  paint(); t.start(); SFX.reveal();
  for (;;) {
    const r = await new Promise(res => { settle = res; stage(); });
    if (r === 'swap') { swapped = true; item = drawWho(pl.id); paint(); continue; }
    t.stop();
    return { ok: r === 'ok' || r === 'late', ms: t.ms() };
  }
}

/* Shared ending for both Spy games. */
async function spyVerdict(sh, link) {
  let spies = [];
  if (link && link.phones !== 'none') {
    // nothing on any screen has shown the answer so far: it is released here, after the vote, from the laptop only
    await sh.show({ title: 'رأی‌ها شمرده شد؟', body: big(link.phones === 'all' ? 'جواب تا این لحظه روی هیچ صفحه‌ای نیست. با این دکمه روی تلویزیون و گوشی‌ها باز می‌شود.' : 'گوشی قفل است. با این دکمه جواب روی همان گوشی باز می‌شود.'), actions: [{ k: 'go', label: 'جواب را آزاد کن', kind: 'primary' }] });
    const r = await api('release', {});
    if (r && r.answer) {
      spies = r.answer.spies.map(n => S.players.find(p => p.name === n)).filter(Boolean).map(p => p.id);
      await sh.show({ title: 'جاسوس: ' + r.answer.spies.join(' و '), body: [h('p', { class: 'cat' }, link.mode === 'draw' ? 'کلمه این بود' : 'ما اینجا بودیم'), h('p', { class: 'bigword' }, r.answer.word)], actions: [{ k: 'go', label: 'نتیجه را ثبت کن', kind: 'primary' }] });
    }
  }
  if (!spies.length) spies = await chooseMany({ kicker: 'لحظه‌ی حقیقت', title: 'جاسوس چه کسی بود؟', sub: 'اگر دو جاسوس داشتید، هر دو را انتخاب کنید.' });
  const r = await sh.show({
    title: 'جاسوس: ' + spies.map(i => P(i).name).join(' و '),
    body: rules(['لو رفت: بقیه هر کدام دو ستاره؛ جاسوس پای گردونه.', 'لو رفت ولی کلمه را درست حدس زد: جاسوس سه ستاره، بقیه یک ستاره.', 'در رفت: جاسوس پنج ستاره و یک کادو می‌برد و یک نفر را به گردونه می‌فرستد.']),
    actions: [{ k: 'c', label: 'لو رفت', kind: 'primary' }, { k: 'g', label: 'لو رفت، ولی کلمه را گفت', kind: 'ghost' }, { k: 'f', label: 'در رفت!', kind: 'hot' }]
  });
  if (r === 'c') {
    mutate(() => { S.players.forEach(p => { if (!spies.includes(p.id)) p.stars += 2; }); });
    for (const i of spies) await sauceFor(i, { reason: 'جاسوس لو رفت.' });
    return 'لو رفت';
  }
  if (r === 'g') { mutate(() => { S.players.forEach(p => { p.stars += spies.includes(p.id) ? 3 : 1; }); }); SFX.win(); return 'کلمه را گفت'; }
  mutate(() => { spies.forEach(i => { P(i).stars += 5; }); });
  SFX.win();
  for (const i of spies) await giveGift(i, 'جایزه‌ی جاسوسِ فراری.');
  const v = await choosePlayer({ kicker: 'انتخابِ جاسوس', title: P(spies[0]).name + ' چه کسی را به گردونه می‌فرستد؟', filter: p => !spies.includes(p.id) });
  if (v != null) await sauceFor(v, { reason: 'انتخابِ جاسوس.' });
  return 'در رفت';
}

/* The shared canvas: one stroke per turn, two laps. */
/* The shared canvas on the TV. With phones in the round, the lines arrive from the launcher as they are drawn and this screen only shows them;
   with no phone, players draw here with the mouse, one line each, as on the first night. */
function drawBoard(order, link, sh) {
  const total = order.length * 2, box = { strokes: [], cur: null, pending: null };
  let idx = 0, remote = !!link && link.phones !== 'none';
  const who = h('div', { class: 'cv-who' }), legend = h('div', { class: 'legend' }), hint = h('p', { class: 'cat' });
  const colorAt = i => inkOf(i, order.length);
  function paint() {
    if (idx >= total) { who.textContent = 'دو دور تمام شد. وقتِ رأی‌گیری!'; who.style.setProperty('--ink', '#f4c35a'); }
    else { who.textContent = 'دورِ ' + fa(Math.floor(idx / order.length) + 1) + ' از ۲ · نوبتِ ' + order[idx % order.length].name; who.style.setProperty('--ink', colorAt(idx)); }
    setKids(legend, ...order.map((p, i) => h('span', { class: 'lg' + (idx < total && i === idx % order.length ? ' on' : ''), style: { '--ink': INK[i % INK.length] } }, p.name)));
    hint.textContent = !remote ? '' : link.phones === 'all' ? 'هر کس در نوبتش روی گوشیِ خودش می‌کشد.' : 'گوشی دست‌به‌دست می‌چرخد؛ هر کس یک خط می‌کشد.';
  }
  const pad = sketch({ strokes: () => box.strokes, cur: () => box.cur, color: colorAt, turn: () => idx, can: () => !remote && idx < total, send: () => {},
    done: line => { box.strokes.push(Object.assign(line, { done: true })); idx++; SFX.tock(); paint(); } });
  if (remote) {
    api('draw/open', {});
    (async () => {
      let rv = null;
      while (remote) {
        const st = await api('status?have=' + box.strokes.length + (rv == null ? '' : '&rev=' + rv), null, 25000);
        if (!remote) break;
        if (!st || st.error) { rv = null; await nap(600); continue; }
        rv = st.rev;
        const d = st.deal;
        if (!d || d.id !== link.id || d.mode !== 'draw') continue;
        const was = idx;
        takeLines(box, d); idx = d.k;
        if (idx !== was) { if (idx > was) SFX.tock(); paint(); }
        pad.redraw();
      }
    })();
    if (sh) sh.cleanup(() => { remote = false; });
  }
  paint();
  const local = btn('با موسِ همین لپ‌تاپ می‌کشیم', () => { remote = false; box.cur = null; local.remove(); paint(); pad.redraw(); }, 'ghost sm');
  const tools = h('div', { class: 'row' },
    btn('خطِ آخر را پاک کن', () => { if (remote) { api('draw/undo', {}); return; } if (box.strokes.length) { box.strokes.pop(); idx = Math.max(0, idx - 1); paint(); pad.redraw(); } }, 'ghost sm'),
    btn('نوبتش را رد کن', () => { if (remote) { api('draw/skip', {}); return; } if (idx < total) { idx++; paint(); } }, 'ghost sm'),
    remote ? local : null);
  return { el: h('div', { class: 'cv-wrap' }, who, hint, pad.el, legend, tools) };
}

/* One tribe's turn at reverse charades. The operator scores; at zero the word hides and the count waits to be confirmed. */
function charadeRound(sh, t) {
  return new Promise(res => {
    let n = 0, over = false, late = false;
    const word = h('div', { class: 'bigword', 'data-hush': '' }), cnt = h('div', { class: 'count' });
    const count = () => { cnt.textContent = 'درست: ' + fa(n); };
    const next = () => { word.textContent = drawFrom('charades'); count(); };
    const tm = sh.timer(pace(S.short ? 45 : 60), { onEnd: () => { over = true; stage(); } });
    function stage() {
      if (over) { word.textContent = 'وقت تمام شد'; word.classList.add('sm'); }
      const pad = over
        ? h('div', { class: 'pad' }, btn('آخری را قبل از صفر گفته بود (یکی بیشتر)', function () { if (!late) { late = true; n++; count(); this.disabled = true; } }, 'ghost'))
        : h('div', { class: 'pad' }, kbtn('درست!', () => { n++; SFX.tick(); next(); }, 'primary xl', 'Space'), kbtn('رد', () => next(), 'ghost xl', 'KeyP'));
      sh.show({ title: 'قبیله‌ی ' + tName(t), live: !over, body: [word, cnt, pad, tm.el], actions: [over ? { k: 'e', label: 'امتیاز را ثبت کن', kind: 'primary' } : { k: 'e', label: 'پایانِ نوبت', kind: 'ghost', key: 'KeyE' }] }).then(() => { tm.stop(); res(n); });
    }
    next(); stage(); tm.start();
  });
}
const tScore = rows => h('div', { class: 'tscore' }, rows.map(x => h('div', { class: 'ts', style: { '--tc': DATA.tribes[x.t].color } }, h('b', {}, fa(x.v)), h('span', {}, tName(x.t)))));
/* A card that cannot be played right now (no legal target) pays a small consolation instead of stalling the show. */
async function fizzle(sh, pl, text) {
  const n = stake().empty;
  await sh.show({ title: 'این در امشب خالی بود', plain: true, body: big(n ? text + ' به جایش ' + pl.name + ' ' + starsWord(n) + ' می‌گیرد.' : text + ' این بار چیزی هم جایش نمی‌آید.') });
  if (n) addStars(pl.id, n);
  return n ? starsWord(n) : 'خالی';
}
/* Whole-room games: whoever opened the door plays double. What they win in the game is doubled; if they win nothing, it costs them. */
async function settleStake(sh, pl, before) {
  const p = P(pl.id);
  if (!p) return '';
  const won = p.stars - before, miss = stake().miss;
  if (won > 0) {
    addStars(p.id, won); SFX.win();
    await sh.show({ title: 'سهمِ صاحبِ در', plain: true, body: big(p.name + ' در این بازی ' + starsWord(won) + ' برد. چون در را خودش باز کرده بود، ' + starsWord(won) + ' دیگر هم می‌گیرد.') });
    return 'صاحبِ در: دوبرابر';
  }
  addStars(p.id, -miss); SFX.bad();
  await sh.show({ title: 'سهمِ صاحبِ در', plain: true, body: big(p.name + ' در را باز کرد و دستِ خالی ماند: ' + starsWord(miss) + ' می‌دهد.') });
  return 'صاحبِ در: ' + fa(-miss);
}
const levelOpts = note => Array.from({ length: S.sauceMax }, (_, i) => ({ k: i + 1, label: fa(i + 1), note: note(i + 1) }));

const TYPES = {
  who: { name: 'کیستم؟', icon: '🎭', tone: 'play',
    async run({ sh, pl }) {
      const r = await hotSeat(sh, pl, pace(60));
      if (r.ok) { addStars(pl.id, 3); SFX.win(); await sh.show({ title: 'درست بود!', body: big(pl.name + ' سه ستاره گرفت.') }); return 'سه ستاره'; }
      SFX.bad(); await sauceFor(pl.id, { reason: 'اسمش را پیدا نکرد.' }); return 'گردونه';
    } },

  gold: { name: 'درِ طلایی', icon: '🎁', tone: 'gift',
    async run({ sh, pl }) {
      SFX.win();
      await sh.show({ title: 'درِ طلایی!', say: 'تبریک ' + pl.name + '! پشتِ این در فقط جایزه بود.', body: big('یک جعبه از خزانه‌ی کادو انتخاب کن.'), actions: [{ k: 'go', label: 'خزانه را باز کن', kind: 'primary' }] });
      const n = await giveGift(pl.id);
      return n ? 'جعبه‌ی ' + fa(n) : 'سه ستاره';
    } },

  five: { name: 'ده ثانیه', icon: '⏱️', tone: 'play',
    async run({ sh, pl }) {
      await sh.show({ title: 'ده ثانیه!', say: pl.name + '، یک سؤال می‌آید. اول با حوصله برایت می‌خوانیم؛ بعد ده ثانیه وقت داری سه تا جواب بدهی.', body: rules(['سه جواب در ده ثانیه.', 'تا سؤال خوانده نشده، ساعت راه نمی‌افتد.', 'گفتی: دو ستاره.', 'نگفتی: گردونه‌ی سس.']), actions: [{ k: 'go', label: 'آماده است؛ سؤال را نشان بده', kind: 'primary' }] });
      const ok = await attempt(sh, { title: drawFrom('five'), sec: 10, body: h('p', { class: 'cat' }, 'سه جواب، ده ثانیه'), okLabel: 'هر سه را گفت', failLabel: 'نشد', endOk: 'هر سه را به‌موقع گفته بود' });
      if (ok) { addStars(pl.id, 2); SFX.win(); return 'دو ستاره'; }
      SFX.bad(); await sauceFor(pl.id, { reason: 'ده ثانیه تمام شد.' }); return 'گردونه';
    } },

  deal: { name: 'معامله با آتش', icon: '🔥', tone: 'fire',
    async run({ sh, pl }) {
      const r = await sh.show({ title: 'معامله با آتش', say: pl.name + '، این بار خودت انتخاب می‌کنی. یک شماره‌ی سس بردار؛ هر چه تندتر، ستاره‌ی بیشتر.', body: rules(['ستاره‌ات نصفِ شماره‌ی سس است، رو به بالا. سسِ آخر یعنی ' + fa(Math.ceil(S.sauceMax / 2)) + ' ستاره.', 'اگر نخوری، ستاره‌ای در کار نیست.']), actions: [{ k: 'go', label: 'معامله می‌کند', kind: 'hot' }, { k: 'no', label: 'معامله نمی‌کند', kind: 'ghost' }] });
      if (r === 'no') return 'رد کرد';
      const lv = await pickFrom({ kicker: 'معامله با آتش', title: pl.name + ' کدام سس را برمی‌دارد؟', cls: 'lvls', wide: true, options: levelOpts(n => fa(Math.ceil(n / 2)) + ' ستاره') });
      const s = await sauceFor(pl.id, { level: lv, voluntary: true });
      if (s.eaten) { addStars(pl.id, Math.ceil(lv / 2)); SFX.win(); return 'سسِ ' + fa(lv); }
      return 'پشیمان شد';
    } },

  charades: { name: 'نبردِ قبیله‌ها', icon: '🎬', tone: 'big',
    async run({ sh }) {
      const tribes = liveTribes(), sec = pace(S.short ? 45 : 60);
      await sh.show({ title: 'نبردِ قبیله‌ها', say: 'پانتومیمِ برعکس! یک نفر حدس می‌زند و بقیه‌ی قبیله بی‌صدا اجرا می‌کنند.', body: rules(['از هر قبیله یک نفر پشت به تلویزیون می‌نشیند.', 'کلمه روی تلویزیون می‌آید؛ هم‌قبیله‌ای‌ها بدونِ صدا اجرا می‌کنند.', 'هر قبیله ' + fa(sec) + ' ثانیه. هر کلمه‌ی درست یک امتیاز.', 'قبیله‌ی برنده: هر عضو سه ستاره و یک کادو برای قبیله. قبیله‌ی آخر: یک نفر پای گردونه.']), actions: [{ k: 'go', label: 'شروع', kind: 'primary' }] });
      const score = {};
      for (const t of tribes) {
        await sh.show({ title: 'نوبتِ قبیله‌ی ' + tName(t), say: 'یک نفر پشت به تلویزیون. بقیه آماده! از اینجا کنترل با اپراتور است.', body: big(members(t).map(p => p.name).join('، ')), actions: [{ k: 'go', label: fa(sec) + ' ثانیه؛ برو!', kind: 'primary' }] });
        score[t] = await charadeRound(sh, t);
      }
      const max = Math.max(...tribes.map(t => score[t])), min = Math.min(...tribes.map(t => score[t]));
      await sh.show({ title: 'نتیجه‌ی نبرد', body: tScore(tribes.map(t => ({ t, v: score[t] }))) });
      const top = tribes.filter(t => score[t] === max);
      let w = top[0];
      if (top.length > 1) w = await pickFrom({ kicker: 'مساوی!', title: 'سنگ، کاغذ، قیچی بینِ مساوی‌ها. کدام قبیله برد؟', options: top.map(t => ({ k: t, label: tName(t) })) });
      mutate(() => { members(w).forEach(p => { p.stars += 3; }); });
      SFX.win();
      const lucky = pick(members(w));
      await dialog({ kicker: 'جایزه‌ی قبیله', title: 'قرعه‌ی کادو: ' + lucky.name, body: big('کادوی قبیله‌ی ' + tName(w) + ' به او می‌رسد.') });
      await giveGift(lucky.id, 'کادوی قبیله‌ی برنده.');
      const low = tribes.filter(t => score[t] === min && t !== w);
      if (low.length) {
        let l = low[0];
        if (low.length > 1) l = await pickFrom({ kicker: 'مساوی در قعر', title: 'سنگ، کاغذ، قیچی. کدام قبیله آخر شد؟', options: low.map(t => ({ k: t, label: tName(t) })) });
        const v = await choosePlayer({ kicker: 'حکمِ برنده', title: 'قبیله‌ی ' + tName(w) + ' یک نفر از ' + tName(l) + ' را به گردونه می‌فرستد', filter: p => p.tribe === l });
        if (v != null) await sauceFor(v, { reason: 'قبیله‌اش آخر شد.' });
      }
      return DATA.tribes[w].name;
    } },

  thief: { name: 'دزدِ شبِ کریسمس', icon: '🦹', tone: 'twist',
    async run({ sh, pl }) {
      await sh.show({ title: THEME().words.thief.name, say: THEME().words.thief.say(pl.name), body: rules(['اگر طرف سپر داشته باشد، می‌تواند جلوی دزدی را بگیرد.', 'اگر جعبه‌ای برای دزدیدن نباشد، از خزانه برمی‌داری.']), actions: [{ k: 'go', label: 'قربانی را انتخاب کن', kind: 'hot' }] });
      const n = await stealGift(pl.id);
      return n ? 'جعبه‌ی ' + fa(n) : 'ناکام';
    } },

  drawspy: { name: 'جاسوسِ نقاش', icon: '🎨', tone: 'big',
    async run({ sh, pl }) {
      await sh.show({ title: 'جاسوسِ نقاش', say: 'همه یک کلمه را می‌دانند و با هم نقاشی‌اش می‌کنند. جاسوس فقط دسته‌اش را می‌داند… و باید وانمود کند.', body: rules(['نقش‌ها روی گوشی پخش می‌شود؛ هر کس نقشش را تنها می‌بیند.', 'هر نفر در نوبتش فقط یک خط می‌کشد: دست را که برداشتی، نوبتِ بعدی است.', 'دو دور می‌چرخیم. خطت آن‌قدر واضح نباشد که جاسوس کلمه را بفهمد.']), actions: [{ k: 'go', label: 'گوشیِ نقش‌ها را آماده کن', kind: 'primary' }] });
      const link = await dealStage(sh, 'draw', pl);
      const s = Math.max(0, S.players.findIndex(p => p.id === pl.id));
      const order = S.players.map((_, i) => S.players[(s + i) % S.players.length]);
      await sh.show({ title: 'بومِ مشترک', live: true, body: drawBoard(order, link, sh).el, actions: [{ k: 'v', label: 'نقاشی تمام؛ رأی‌گیری', kind: 'primary' }] });
      await sh.show({ title: 'رأی‌گیری', say: 'با شمارشِ من همه به مظنون‌شان اشاره کنند. اگر جاسوس گیر افتاد یک شانس دارد: کلمه را درست بگوید.', actions: [{ k: 'r', label: 'نتیجه را ثبت کن', kind: 'primary' }] });
      return spyVerdict(sh, link);
    } },

  auction: { name: 'مزایده‌ی آتش', icon: '🔨', tone: 'fire',
    async run({ sh, pl, door }) {
      await sh.show({ title: 'مزایده‌ی آتش', say: 'یک کادوی دربسته روی میز است. پول قبول نمی‌کنیم؛ فقط سس! هر کس شماره‌ی بالاتری بخورد، کادو مالِ اوست.', body: rules(['با صدای بلند پیشنهاد بدهید: «من چهار می‌خورم!»، «من هفت!»', 'بالاترین پیشنهاد باید همان سس را بخورد تا کادو را ببرد.', 'اگر نخورد، مزایده دوباره باز می‌شود.']), actions: [{ k: 'go', label: 'چکش خورد؛ برنده را ثبت کن', kind: 'primary' }] });
      for (;;) {
        const w = await choosePlayer({ kicker: 'مزایده', title: 'بالاترین پیشنهاد مالِ چه کسی بود؟', none: 'کسی پیشنهاد نداد' });
        if (w == null) return 'بی‌برنده';
        const lv = await pickFrom({ kicker: 'مزایده', title: P(w).name + ' چه شماره‌ای پیشنهاد داد؟', cls: 'lvls', wide: true, options: levelOpts(n => heatName(n, S.sauceMax)) });
        const s = await sauceFor(w, { level: lv, voluntary: true });
        if (s.eaten) {
          await giveGift(w, 'جایزه‌ی مزایده.');
          if (door && w === pl.id) { addStars(pl.id, 3); SFX.win(); await sh.show({ title: 'سهمِ صاحبِ در', body: big(pl.name + ' مزایده‌ی درِ خودش را برد: سه ستاره هم رویش.') }); }
          return P(w).name;
        }
        const again = await sh.show({ title: 'نخورد!', body: big('کادو روی میز ماند. نفرِ بعدی؟'), actions: [{ k: 'y', label: 'نفرِ بعدی را ثبت کن', kind: 'primary' }, { k: 'n', label: 'مزایده تمام', kind: 'ghost' }] });
        if (again === 'n') return 'بی‌برنده';
      }
    } },

  split: { name: 'تقسیم یا دزدی', icon: '🤝', tone: 'twist',
    async run({ sh, pl }) {
      await sh.show({ title: 'تقسیم یا دزدی', say: 'دو کادو روی میز است. دو نفر، دو کارت، یک تصمیمِ مخفی. اعتماد می‌کنی… یا خیانت؟', body: rules([pl.name + ' یک شریک انتخاب می‌کند.', 'هر کدام دو کارت می‌گیرد: قرمز یعنی «تقسیم»، سیاه یعنی «دزدی».', 'سی ثانیه حرف بزنید و قول بدهید؛ بعد یک کارت را رو به پایین بگذارید.']), actions: [{ k: 'go', label: 'شریک را انتخاب کن', kind: 'primary' }] });
      const oid = await choosePlayer({ kicker: 'تقسیم یا دزدی', title: 'شریکِ ' + pl.name + ' کیست؟', filter: p => p.id !== pl.id });
      if (oid == null) return 'لغو';
      const op = P(oid), t = sh.timer(30);
      const tb = btn('سی ثانیه گفت‌وگو', () => { t.start(); tb.disabled = true; }, 'ghost sm');
      const outs = [['هر دو تقسیم', 'هر کدام یک کادو'], ['یکی تقسیم، یکی دزدی', 'دزد هر دو کادو را می‌برد'], ['هر دو دزدی', 'کادو بی کادو؛ هر دو پای گردونه‌ی سس']];
      const r = await sh.show({
        title: pl.name + ' و ' + op.name,
        body: [h('table', { class: 'outs' }, h('tbody', {}, outs.map(x => h('tr', {}, h('th', { scope: 'row' }, x[0]), h('td', {}, x[1]))))), t.el, h('div', { class: 'row' }, tb)],
        actions: [{ k: 'ss', label: 'هر دو تقسیم', kind: 'primary' }, { k: 'a', label: pl.name + ' دزدید', kind: 'hot' }, { k: 'b', label: op.name + ' دزدید', kind: 'hot' }, { k: 'tt', label: 'هر دو دزدی', kind: 'ghost' }]
      });
      t.stop();
      if (r === 'ss') { SFX.win(); await giveGift(pl.id); await giveGift(op.id); return 'تقسیم'; }
      if (r === 'a' || r === 'b') { const w = r === 'a' ? pl : op; SFX.bad(); await giveGift(w.id, 'کادوی اول.'); await giveGift(w.id, 'و کادوی دوم!'); return w.name + ' دزدید'; }
      SFX.bad(); await sauceFor(pl.id, { reason: 'هر دو دزدی کردند.' }); await sauceFor(op.id, { reason: 'هر دو دزدی کردند.' });
      return 'هر دو دزدی';
    } },

  trap: { name: 'سیب‌زمینیِ داغ', icon: '💣', tone: 'fire',
    async run({ sh, pl }) {
      const n = S.sauceMax, lv = Math.min(n, Math.ceil(n / 2) + rnd(Math.floor(n / 2) + 1));
      let holder = pl, passes = 0;
      const seen = [pl.id];
      for (;;) {
        const canPass = passes < 4 && canSpend(holder, 2) && S.players.some(p => !seen.includes(p.id));
        const acts = [{ k: 'eat', label: holder.name + ' می‌خورد', kind: 'hot' }];
        if (canPass) acts.push({ k: 'pass', label: 'دو ستاره می‌دهد و پاس می‌دهد', kind: 'primary' });
        const r = await sh.show({
          title: passes ? 'تله حالا دستِ ' + holder.name + ' است' : 'تله!',
          say: passes ? '' : 'این در را نباید باز می‌کردی… ولی شاید بشود از زیرش در رفت.',
          body: [h('div', { class: 'sauce-big' }, h('small', {}, 'سسِ شماره‌ی'), h('b', {}, fa(lv)), h('em', {}, heatName(lv, n))),
            rules(['یا بخور، یا دو ستاره بده و آن را به یک نفرِ دیگر پاس بده.', 'به کسی که قبلاً دستش بوده نمی‌شود پاس داد. حداکثر چهار پاس.', canPass ? holder.name + ' ' + fa(holder.stars) + ' ستاره دارد.' : 'راهِ فراری نمانده!'])],
          actions: acts
        });
        if (r === 'pass') {
          const to = await choosePlayer({ kicker: 'پاس', title: holder.name + ' تله را به چه کسی می‌دهد؟', filter: p => !seen.includes(p.id) });
          if (to == null) continue;
          const hid = holder.id;
          mutate(() => { P(hid).stars -= 2; });
          holder = P(to); seen.push(to); passes++; SFX.tock();
          continue;
        }
        await sauceFor(holder.id, { level: lv, reason: 'تله در دستش ماند.' });
        return holder.name;
      }
    } },

  forehead: { name: 'پیشانی‌نوشت', icon: '🏷️', tone: 'big',
    async run({ sh }) {
      const sec = S.short ? 360 : 480;
      await sh.show({ title: 'پیشانی‌نوشت', say: 'هر کس یک اسم روی پیشانی‌اش دارد که همه می‌بینند، جز خودش.', body: rules(['هر کس برای نفرِ سمتِ راستش یک اسم روی برچسب بنویسد و به پیشانیِ او بچسباند. اسم باید برای همه آشنا باشد.', 'نوبتی یک سؤالِ «آره یا نه» بپرس. جواب «آره» بود دوباره بپرس؛ «نه» بود، نوبت می‌رود نفرِ بعد.', 'نفرِ اول: پنج ستاره و یک کادو. دوم: سه ستاره. سوم: دو ستاره. هر کس دیگری که بفهمد: یک ستاره.', fa(sec / 60) + ' دقیقه وقت دارید. هر کس جا ماند… گردونه.']), actions: [{ k: 'go', label: 'برچسب‌ها چسبید؛ شروع', kind: 'primary' }] });
      const order = [], grid = h('div', { class: 'pgrid' }), note = h('p', { class: 'cat' }, 'هر کس اسمش را درست گفت، همان لحظه روی نامش بزن. ترتیب مهم است.');
      const t = sh.timer(sec, { onEnd: () => { note.textContent = 'وقت تمام شد. فقط کسی را ثبت کن که قبل از صفر گفته بود.'; } });
      const paint = () => {
        setKids(grid, ...S.players.map(p => {
          const r = order.indexOf(p.id);
          const b = playerBtn(p, () => { if (r >= 0) order.splice(r, 1); else order.push(p.id); SFX.tock(); paint(); });
          if (r >= 0) { b.classList.add('on'); b.append(h('span', { class: 'rankb' }, fa(r + 1))); }
          return b;
        }));
      };
      paint(); t.start();
      await sh.show({ title: 'چه کسی فهمید؟', live: true, body: [t.el, note, grid], actions: [{ k: 'e', label: 'پایانِ دور', kind: 'primary', key: 'KeyE' }] });
      t.stop();
      const pts = [5, 3, 2];
      mutate(() => { order.forEach((id, i) => { P(id).stars += pts[i] || 1; }); });
      if (order.length) { SFX.win(); await giveGift(order[0], 'جایزه‌ی نفرِ اولِ پیشانی‌نوشت.'); }
      const left = S.players.filter(p => !order.includes(p.id));
      let loser = null;
      if (left.length) loser = pick(left); else if (order.length > 1) loser = P(order[order.length - 1]);
      if (loser) {
        if (left.length > 1) await dialog({ kicker: 'قرعه بینِ جامانده‌ها', title: 'قرعه به نامِ ' + loser.name + ' افتاد', body: big(fa(left.length) + ' نفر جا ماندند؛ یک نفر باید تاوان بدهد.') });
        await sauceFor(loser.id, { reason: left.length ? 'اسمش را نفهمید.' : 'آخرین نفر بود.' });
      }
      return order.length ? P(order[0]).name : 'هیچ‌کس';
    } },

  council: { name: 'شورای خانواده', icon: '🗳️', tone: 'twist',
    async run({ sh, pl, door }) {
      const t = sh.timer(30);
      const tb = btn('سی ثانیه پچ‌پچ', () => { t.start(); tb.disabled = true; }, 'ghost sm');
      await sh.show({ title: 'شورای خانواده', say: 'وقتِ رأی است. یک نفر امشب با رأیِ همین جمع پای گردونه می‌رود. ولی حواستان باشد: او هم یکی از شما را با خودش می‌برد.', body: [rules(['اول کمی پچ‌پچ و معامله؛ هر قولی آزاد است.', 'با شمارشِ «یک، دو، سه» همه هم‌زمان به یک نفر اشاره کنید.', 'بیشترین رأی: گردونه‌ی سس. بعد او از بینِ رأی‌دهنده‌هایش یکی را انتخاب می‌کند تا او هم بچرخاند!']), t.el, h('div', { class: 'row' }, tb)], actions: [{ k: 'v', label: 'رأی دادند؛ نتیجه را ثبت کن', kind: 'primary' }] });
      t.stop();
      const v = await choosePlayer({ kicker: 'شورا', title: 'بیشترین رأی به چه کسی رسید؟' });
      if (v == null) return 'لغو';
      mutate(() => { S.victim = v; });
      if (door) {
        const g = await choosePlayer({ kicker: 'سهمِ صاحبِ در', title: pl.name + ' خودش به چه کسی اشاره کرده بود؟', none: 'به کسی اشاره نکرد' });
        const hit = g === v;
        addStars(pl.id, hit ? 2 : -stake().miss); if (hit) SFX.win(); else SFX.bad();
        await sh.show({ title: 'سهمِ صاحبِ در', body: big(hit ? pl.name + ' با جمع هم‌نظر بود: دو ستاره می‌گیرد.' : pl.name + ' با جمع هم‌نظر نبود: ' + starsWord(stake().miss) + ' می‌دهد.') });
      }
      await sauceFor(v, { reason: 'رأیِ شورا.' });
      const x = await choosePlayer({ kicker: 'انتقام', title: P(v).name + ' کدام رأی‌دهنده را با خودش می‌برد؟', filter: p => p.id !== v, none: 'بخشید؛ هیچ‌کس' });
      if (x != null) await sauceFor(x, { reason: 'انتقامِ ' + P(v).name + '.' });
      return P(v).name;
    } },

  taste: { name: 'سس‌شناس', icon: '👅', tone: 'fire',
    async run({ sh, pl }) {
      let eater = pl;
      if (pl.exempt) {
        const c = await choosePlayer({ kicker: 'بدونِ سس', title: pl.name + ' یک داوطلب می‌خواهد', sub: 'او می‌چشد و حدس می‌زند؛ جایزه به ' + pl.name + ' می‌رسد. فقط اگر خودش قبول کند.', filter: p => !p.exempt, none: 'کسی داوطلب نشد' });
        if (c == null) return fizzle(sh, pl, 'کسی داوطلبِ چشیدن نشد.');
        eater = P(c);
      }
      const go = await sh.show({ title: 'سس‌شناس', say: eater.name + '، پشت به تلویزیون! یک سسِ ناشناس می‌چشی و باید شماره‌اش را بگویی.', body: rules(['دقیق گفتی: یک کادو و سه ستاره.', 'با یک شماره اختلاف: سه ستاره.', 'بیشتر از آن: هیچ… فقط سوختی!']), actions: [{ k: 'go', label: 'پشتش به ماست؛ شماره را نشان بده', kind: 'primary' }, { k: 'no', label: 'نمی‌خواهد بچشد', kind: 'ghost' }] });
      if (go === 'no') return 'رد کرد';
      const lv = 1 + rnd(S.sauceMax);
      await sh.show({ title: 'این سس را به او بدهید', body: [h('div', { class: 'sauce-big', 'data-hush': '' }, h('small', {}, 'سسِ شماره‌ی'), h('b', {}, fa(lv))), big('هیس! هیچ‌کس شماره را نگوید.')], actions: [{ k: 'g', label: 'چشید؛ حدسش را ثبت کن', kind: 'primary' }] });
      const g = await pickFrom({ kicker: 'سس‌شناس', title: eater.name + ' می‌گوید شماره‌ی چند بود؟', cls: 'lvls', wide: true, options: levelOpts(() => '') });
      const d = Math.abs(g - lv), eid = eater.id;
      mutate(() => { const e = P(eid); e.sauces++; e.maxSauce = Math.max(e.maxSauce || 0, lv); });
      if (d === 0) { SFX.win(); await sh.show({ title: 'دقیق!', body: big('سسِ شماره‌ی ' + fa(lv) + ' بود. یک کادو و سه ستاره!') }); addStars(pl.id, 3); await giveGift(pl.id, 'جایزه‌ی سس‌شناس.'); return 'دقیق'; }
      if (d === 1) { SFX.win(); await sh.show({ title: 'خیلی نزدیک!', body: big('سسِ شماره‌ی ' + fa(lv) + ' بود. سه ستاره.') }); addStars(pl.id, 3); return 'نزدیک'; }
      SFX.bad(); await sh.show({ title: 'نه!', body: big('سسِ شماره‌ی ' + fa(lv) + ' بود؛ ' + eater.name + ' گفت ' + fa(g) + '.') });
      return 'سوخت';
    } },

  duel: { name: 'دوئل', icon: '⚔️', tone: 'play',
    async run({ sh, pl }) {
      await sh.show({ title: 'دوئل', say: pl.name + '، یک نفر را به مبارزه دعوت کن. برنده سه ستاره می‌برد؛ بازنده می‌رود پای گردونه.', actions: [{ k: 'go', label: 'حریف را انتخاب کن', kind: 'primary' }] });
      const oid = await choosePlayer({ kicker: 'دوئل', title: 'حریفِ ' + pl.name + ' کیست؟', filter: p => p.id !== pl.id });
      if (oid == null) return 'لغو';
      const op = P(oid);
      let g = drawFrom('duels'), re = false, r;
      for (;;) {
        const acts = [{ k: 'a', label: pl.name + ' برد', kind: 'primary' }, { k: 'b', label: op.name + ' برد', kind: 'primary' }];
        if (!re) acts.push({ k: 're', label: 'یک بازیِ دیگر', kind: 'ghost' });
        r = await sh.show({ title: g.t, kicker: pl.name + ' در برابرِ ' + op.name, body: big(g.d), actions: acts });
        if (r === 're') { re = true; g = drawFrom('duels'); continue; }
        break;
      }
      const w = r === 'a' ? pl : op, l = r === 'a' ? op : pl;
      addStars(w.id, 3); SFX.win();
      await sauceFor(l.id, { reason: 'دوئل را به ' + w.name + ' باخت.' });
      return w.name;
    } },

  fate: { name: 'دوراهی', icon: '🚪', tone: 'gift',
    async run({ sh, pl }) {
      const r = await sh.show({ title: 'دوراهی', say: pl.name + '، این در یک انتخاب دارد: جایزه‌ی مطمئن، یا شانسِ فینال؟', body: rules(['یک کادو از خزانه، همین حالا.', 'یا پنج ستاره، که شاید تو را به فینالِ جایزه‌ی بزرگ برساند.']), actions: [{ k: 'g', label: 'کادو را برمی‌دارد', kind: 'primary' }, { k: 's', label: 'پنج ستاره می‌خواهد', kind: 'hot' }] });
      if (r === 'g') { const n = await giveGift(pl.id); return n ? 'جعبه‌ی ' + fa(n) : 'سه ستاره'; }
      addStars(pl.id, 5); SFX.win(); return 'پنج ستاره';
    } },

  spy: { name: 'جاسوس', icon: '🕵️', tone: 'big',
    async run({ sh, pl }) {
      await sh.show({ title: 'جاسوس', say: 'همه‌ی ما در یک جا هستیم… جز یک نفر، که نمی‌داند کجاست و دارد نقش بازی می‌کند.', body: rules(['نقش‌ها روی گوشی پخش می‌شود؛ هر کس نقشش را تنها می‌بیند.', 'بعد نوبتی از هم سؤال می‌پرسیم.']), actions: [{ k: 'go', label: 'گوشیِ نقش‌ها را آماده کن', kind: 'primary' }] });
      const link = await dealStage(sh, 'spy', pl);
      const t = sh.timer(300); t.start();
      await sh.show({ title: 'بازجویی', say: 'نوبتی از هر کس که خواستی یک سؤال درباره‌ی «آنجا» بپرس. نه آن‌قدر واضح که جاسوس بفهمد، نه آن‌قدر گنگ که خودت مشکوک شوی.', body: [t.el, h('div', { class: 'row' }, btn('یک دقیقه بیشتر', () => t.add(60), 'ghost sm'), btn('یک دقیقه کمتر', () => t.add(-60), 'ghost sm'))], actions: [{ k: 'v', label: 'وقتِ رأی‌گیری', kind: 'primary' }] });
      t.stop();
      await sh.show({ title: 'رأی‌گیری', say: 'با شمارشِ من همه به مظنون‌شان اشاره کنند. اگر جاسوس گیر افتاد یک شانس دارد: اسمِ آنجا را درست بگوید.', actions: [{ k: 'r', label: 'نتیجه را ثبت کن', kind: 'primary' }] });
      return spyVerdict(sh, link);
    } },

  emoji: { name: 'ضرب‌المثلِ تصویری', icon: '🧩', tone: 'play',
    async run({ sh }) {
      await sh.show({ title: 'ضرب‌المثلِ تصویری', say: 'این یکی برای همه است. سه ضرب‌المثل با شکلک می‌آید؛ هر کس زودتر درست گفت، دو ستاره.', actions: [{ k: 'go', label: 'اولی را نشان بده', kind: 'primary' }] });
      for (let i = 0; i < 3; i++) {
        const q = drawFrom('proverbs');
        await sh.show({ title: 'ضرب‌المثلِ ' + fa(i + 1) + ' از ۳', live: true, body: h('div', { class: 'emojis' }, q.e), actions: [{ k: 'a', label: 'یکی گفت؛ جواب را نشان بده', kind: 'primary', key: 'Space' }] });
        await sh.show({ title: q.a, body: h('div', { class: 'emojis sm' }, q.e), actions: [{ k: 'w', label: 'برنده را ثبت کن', kind: 'primary' }] });
        const w = await choosePlayer({ kicker: 'برنده', title: 'چه کسی زودتر گفت؟', none: 'هیچ‌کس' });
        if (w != null) { addStars(w, 2); SFX.win(); }
      }
      return 'همه';
    } },

  likely: { name: 'انگشتِ اتهام', icon: '👉', tone: 'twist',
    async run({ sh }) {
      await sh.show({ title: 'انگشتِ اتهام', say: 'سؤال را می‌خوانم. با شمارشِ «یک، دو، سه» همه هم‌زمان به یک نفر اشاره کنید.', body: rules(['دو سؤالِ اول: کسی که بیشترین انگشت به سمتش رفت یک ستاره می‌گیرد.', 'سؤالِ سوم: بیشترین انگشت یعنی گردونه‌ی سس!']), actions: [{ k: 'go', label: 'سؤالِ اول', kind: 'primary' }] });
      for (let i = 0; i < 3; i++) {
        const q = drawFrom('likely');
        await sh.show({ title: 'چه کسی بیشتر احتمال دارد…', kicker: i < 2 ? 'سؤالِ ' + fa(i + 1) + ' از ۳ · جایزه: یک ستاره' : 'سؤالِ آخر · مجازات: گردونه‌ی سس', body: h('p', { class: 'bigword sm' }, q), actions: [{ k: 'p', label: 'اشاره کردند؛ نتیجه را ثبت کن', kind: 'primary' }] });
        const w = await choosePlayer({ kicker: 'رأیِ جمع', title: 'بیشترین انگشت به سمتِ چه کسی بود؟' });
        if (w == null) continue;
        if (i < 2) { addStars(w, 1); SFX.win(); } else await sauceFor(w, { reason: 'جمع او را انتخاب کرد.' });
      }
      return 'همه';
    } },

  dare: { name: 'جرئت', icon: '🎤', tone: 'play',
    async run({ sh, pl }) {
      const q = drawFrom('dares');
      const r = await sh.show({ title: 'جرئت', say: pl.name + '، اجرا کن و سه ستاره ببر. یا جا بزن و برو پای گردونه.', body: h('p', { class: 'bigword sm' }, q), actions: [{ k: 'ok', label: 'اجرا کرد', kind: 'primary' }, { k: 'fail', label: 'جا زد', kind: 'hot' }] });
      if (r === 'ok') { addStars(pl.id, 3); SFX.win(); return 'سه ستاره'; }
      await sauceFor(pl.id, { reason: 'جا زد.' }); return 'گردونه';
    } },

  luck: { name: 'سه پاکت', icon: '✉️', tone: 'twist',
    async run({ sh, pl }) {
      const kinds = shuffle(['shield', 'bandit', 'robin']);
      await sh.show({ title: 'سه پاکت', say: pl.name + '، سه پاکتِ دربسته داری. یکی را بردار؛ دو تای دیگر برای همیشه بسته می‌مانند.', actions: [{ k: 'go', label: 'پاکت‌ها را بیاور', kind: 'primary' }] });
      const i = await pickFrom({ kicker: 'سه پاکت', title: 'کدام پاکت؟', cls: 'envs', options: [0, 1, 2].map(k => ({ k, label: 'پاکتِ ' + fa(k + 1) })) });
      const kind = kinds[i];
      if (kind === 'shield' && !stake().shields) { addStars(pl.id, 2); SFX.win(); await sh.show({ title: 'ستاره‌ی شانس', body: big('دو ستاره‌ی بی‌دردسر مالِ توست.') }); return 'دو ستاره'; }
      if (kind === 'shield') { mutate(() => { P(pl.id).shield++; }); SFX.win(); await sh.show({ title: 'سپرِ یخی', body: big('یک بار جلوی سس یا دزدی را می‌گیرد. هر وقت خواستی خرجش کن.') }); return 'سپر'; }
      if (kind === 'bandit') {
        let got = 0;
        mutate(() => { S.players.forEach(p => { if (p.id !== pl.id) { p.stars--; got++; } }); P(pl.id).stars += got; });
        SFX.win(); await sh.show({ title: 'راهزن', body: big('از هر بازیکن یک ستاره گرفتی: روی هم ' + fa(got) + ' ستاره.') }); return 'راهزن';
      }
      const sorted = S.players.slice().sort((a, b) => b.stars - a.stars), rich = sorted[0], poor = sorted[sorted.length - 1], amt = Math.max(0, Math.min(3, rich.stars));
      if (rich.id !== poor.id) mutate(() => { P(rich.id).stars -= amt; P(poor.id).stars += amt; });
      SFX.reveal(); await sh.show({ title: 'رابین‌هود', body: big(rich.id === poor.id || !amt ? 'همه مساوی‌اند؛ اتفاقی نیفتاد.' : rich.name + ' ' + fa(amt) + ' ستاره به ' + poor.name + ' می‌دهد.') });
      return 'رابین‌هود';
    } },

  /* ----- formats added for the three-pass show: seated, prop-free and sauce-free ----- */
  estimate: { name: 'نزدیک‌ترین حدس', icon: '🎯', tone: 'play',
    async run({ sh }) {
      const q = drawFrom('estimate');
      await sh.show({ title: 'نزدیک‌ترین حدس', say: 'این یکی برای همه است. هر کس یک عدد بگوید؛ بعد واقعاً می‌شماریم. نزدیک‌ترین حدس دو ستاره می‌برد.', body: [h('p', { class: 'bigword sm' }, q), rules(['همه حدس‌شان را بلند بگویند و سرِ حرف‌شان بمانند.', 'بعد بشمارید!', 'اگر دو نفر به یک اندازه نزدیک بودند، هر دو می‌برند.'])], actions: [{ k: 'go', label: 'شمردیم؛ برنده را ثبت کن', kind: 'primary' }] });
      const w = await chooseMany({ kicker: 'نزدیک‌ترین حدس', title: 'چه کسی نزدیک‌تر بود؟', sub: 'اگر مساوی شد، هر دو را انتخاب کن.', max: 2, none: 'هیچ‌کس' });
      if (w.length) { mutate(() => { w.forEach(i => { P(i).stars += 2; }); }); SFX.win(); }
      return w.length ? w.map(i => P(i).name).join(' و ') : 'بی‌برنده';
    } },

  memory: { name: 'قفسه‌ی حافظه', icon: '🧠', tone: 'play',
    async run({ sh, pl }) {
      const look = pace(10);
      await sh.show({ title: 'قفسه‌ی حافظه', say: pl.name + '، خوب نگاه کن. قفسه چند ثانیه دیده می‌شود، بعد پرده می‌افتد و یک چیز عوض می‌شود.', body: rules([look === 10 ? 'هشت چیز روی قفسه است؛ ده ثانیه نگاه کن.' : 'هشت چیز روی قفسه است؛ ' + fa(look) + ' ثانیه نگاه کن.', 'بعد از پرده بگو کدام عوض شده.', 'درست گفتی: دو ستاره.']), actions: [{ k: 'go', label: 'قفسه را نشان بده', kind: 'primary' }] });
      const items = shuffle(DATA.shelf).slice(0, 9), shown = items.slice(0, 8), slot = rnd(8);
      const grid = h('div', { class: 'shelf', 'data-hush': '' }), note = h('div', { class: 'cat' });
      const paint = (arr, mode) => { setKids(grid, ...arr.map((e, i) => h('div', { class: 'slot' + (mode === 'cover' ? ' cover' : '') + (mode === 'mark' && i === slot ? ' hit' : '') }, mode === 'cover' ? '' : e))); };
      paint(shown); note.textContent = 'خوب نگاه کن…';
      sh.show({ title: 'قفسه‌ی حافظه', live: true, body: [grid, note], actions: [] });
      await sh.wait(look * 1000);
      paint(shown, 'cover'); note.textContent = 'پرده!'; SFX.tock();
      await sh.wait(1800);
      const after = shown.slice(); after[slot] = items[8];
      paint(after); note.textContent = 'کدام عوض شد؟'; SFX.reveal();
      const r = await sh.show({ title: 'کدام عوض شد؟', body: [grid, note], actions: [{ k: 'ok', label: 'درست گفت', kind: 'primary' }, { k: 'no', label: 'غلط گفت', kind: 'hot' }] });
      paint(after, 'mark'); note.textContent = 'این یکی عوض شده بود.';
      if (r === 'ok') { addStars(pl.id, 2); SFX.win(); } else SFX.bad();
      await sh.show({ title: r === 'ok' ? 'آفرین!' : 'نه!', body: [grid, note] });
      return r === 'ok' ? 'دو ستاره' : 'هیچ';
    } },

  fragments: { name: 'تکه‌تکه', icon: '🖼️', tone: 'play',
    async run({ sh, pl }) {
      await sh.show({ title: 'تکه‌تکه', say: pl.name + '، یک تصویر کم‌کم پیدا می‌شود. هر وقت فهمیدی بگو «قفل!». هر چه زودتر، ستاره‌ی بیشتر. ولی فقط یک بار می‌توانی حدس بزنی.', body: rules(['تا چهار تکه: چهار ستاره. تا هشت: سه. تا دوازده: دو. بعد از آن: یکی.', 'غلط بگویی، هیچ.']), actions: [{ k: 'go', label: 'شروع', kind: 'primary' }] });
      const pic = drawFrom('pictures'), order = shuffle([...Array(16).keys()]);
      let open = 0, locked = false;
      const tiles = Array.from({ length: 16 }, () => h('i', {}));
      const frame = h('div', { class: 'frag', 'data-hush': '' }, h('span', { class: 'frag-pic' }, pic), h('div', { class: 'frag-cover' }, tiles));
      const cnt = h('div', { class: 'count' });
      const paint = () => { cnt.textContent = fa(open) + ' تکه از ۱۶'; };
      const iv = setInterval(() => { if (locked || open >= 16) return; tiles[order[open]].classList.add('off'); open++; paint(); SFX.tock(); }, 2200);
      sh.cleanup(() => clearInterval(iv));
      paint();
      await sh.show({ title: 'تکه‌تکه', live: true, body: [frame, cnt], actions: [{ k: 'lock', label: 'قفل!', kind: 'primary xl', key: 'Space' }] });
      locked = true; clearInterval(iv);
      const stars = open <= 4 ? 4 : open <= 8 ? 3 : open <= 12 ? 2 : 1;
      await sh.show({ title: 'حدسش چیست؟', body: [frame, big('اول حدسش را بلند بگوید؛ بعد تصویر را کامل می‌کنیم.')], actions: [{ k: 'show', label: 'تصویر را کامل کن', kind: 'primary' }] });
      tiles.forEach(t => t.classList.add('off'));
      const v = await sh.show({ title: 'درست بود؟', body: [frame], actions: [{ k: 'ok', label: 'درست گفته بود', kind: 'primary' }, { k: 'no', label: 'غلط گفته بود', kind: 'hot' }] });
      if (v === 'ok') { addStars(pl.id, stars); SFX.win(); return fa(stars) + ' ستاره'; }
      SFX.bad(); return 'هیچ';
    } },

  clue: { name: 'رله‌ی سرنخ', icon: '🔗', tone: 'play',
    async run({ sh, pl }) {
      const mates = members(pl.tribe).filter(p => p.id !== pl.id).map(p => p.id);
      await sh.show({ title: 'رله‌ی سرنخ', say: pl.name + ' پشت به تلویزیون می‌نشیند. هم‌قبیله‌ای‌ها نوبتی فقط یک کلمه سرنخ می‌دهند. با سرنخِ کمتر، ستاره‌ی بیشتر.', body: [big('سرنخ‌دهنده‌ها: ' + (mates.length ? mates.map(i => P(i).name).join('، ') : 'همه‌ی جمع')), rules(['هر سرنخ فقط یک کلمه؛ خودِ کلمه و هم‌خانواده‌اش ممنوع.', 'حداکثر پنج سرنخ. بعد از هر سرنخ یک حدس.', 'با یک سرنخ: چهار ستاره. دو یا سه: سه ستاره. چهار یا پنج: دو ستاره.'])], actions: [{ k: 'go', label: 'پشتش به ماست؛ کلمه را نشان بده', kind: 'primary' }] });
      const w = drawFrom('clueWords'), word = h('div', { class: 'bigword', 'data-hush': '' }, w), cnt = h('div', { class: 'count' });
      let n = 1;
      for (;;) {
        cnt.textContent = 'سرنخِ ' + fa(n) + ' از ۵';
        const acts = [{ k: 'ok', label: 'درست گفت!', kind: 'primary xl', key: 'Space' }];
        if (n < 5) acts.push({ k: 'more', label: 'نشد؛ سرنخِ بعدی', kind: 'ghost', key: 'KeyP' });
        acts.push({ k: 'fail', label: 'تمام؛ نفهمید', kind: 'hot', key: 'KeyN' });
        const r = await sh.show({ title: 'رله‌ی سرنخ', live: true, body: [word, cnt], actions: acts });
        if (r === 'more') { n++; SFX.tock(); continue; }
        if (r === 'ok') {
          const s = n === 1 ? 4 : n <= 3 ? 3 : 2;
          mutate(() => { P(pl.id).stars += s; mates.forEach(i => { P(i).stars += 1; }); });
          SFX.win(); await sh.show({ title: 'درست!', body: big(pl.name + ' ' + fa(s) + ' ستاره گرفت' + (mates.length ? '؛ هر سرنخ‌دهنده هم یک ستاره.' : '.')) });
          return fa(s) + ' ستاره';
        }
        SFX.bad(); await sh.show({ title: 'نشد!', body: big('کلمه «' + w + '» بود.') });
        return 'هیچ';
      }
    } },

  order: { name: 'صفِ بی‌صدا', icon: '🤫', tone: 'play',
    async run({ sh }) {
      const sec = pace(60), q = drawFrom('orders'), t = sh.timer(sec);
      await sh.show({ title: 'صفِ بی‌صدا', say: 'همه با هم، بدونِ یک کلمه حرف! به ترتیبی که می‌گویم صف بکشید. اگر درست بود، همه ستاره می‌گیرند.', body: [h('p', { class: 'bigword sm' }, q), rules(['حرف زدن و لب‌خوانی ممنوع؛ فقط اشاره.', 'هر کس نمی‌خواهد بلند شود، نشسته با اشاره جایش را بگوید.', sec === 60 ? 'یک دقیقه وقت دارید.' : fa(sec) + ' ثانیه وقت دارید.'])], actions: [{ k: 'go', label: 'شروع', kind: 'primary' }] });
      t.start();
      await sh.show({ title: q, live: true, body: [t.el], actions: [{ k: 'chk', label: 'صف آماده است؛ بررسی کنیم', kind: 'primary xl', key: 'Space' }] });
      t.stop();
      const r = await sh.show({ title: 'از سرِ صف، یکی‌یکی بگویید', body: big('ترتیب درست بود؟'), actions: [{ k: 'ok', label: 'درست چیدند', kind: 'primary' }, { k: 'no', label: 'غلط بود', kind: 'hot' }] });
      if (r === 'ok') { mutate(() => { S.players.forEach(p => { p.stars += 1; }); }); SFX.win(); return 'همه یک ستاره'; }
      SFX.bad(); return 'نشد';
    } },

  minute: { name: 'دقیقه‌ی کور', icon: '⏳', tone: 'play',
    async run({ sh }) {
      await sh.show({ title: 'دقیقه‌ی کور', say: 'همه چشم‌ها را ببندند. هر وقت فکر کردی دقیقاً یک دقیقه گذشته، دستت را بالا ببر. نزدیک‌ترین نفر به شصت ثانیه سه ستاره می‌برد.', body: rules(['چشم‌ها بسته؛ شمردن با صدای بلند ممنوع.', 'هر کس فقط یک بار دست بالا می‌برد.', 'اپراتور همان لحظه روی اسمش می‌زند.']), actions: [{ k: 'go', label: 'چشم‌ها بسته؛ شروع', kind: 'primary' }] });
      const t0 = performance.now(), marks = {}, grid = h('div', { class: 'pgrid' });
      const paint = () => {
        setKids(grid, ...S.players.map(p => {
          const b = playerBtn(p, () => { if (marks[p.id] == null) { marks[p.id] = (performance.now() - t0) / 1000; SFX.tock(); paint(); } });
          if (marks[p.id] != null) { b.classList.add('on'); b.disabled = true; }
          return b;
        }));
      };
      paint();
      await sh.show({ title: 'دست‌ها را ببین', live: true, body: [h('p', { class: 'cat' }, 'ساعت پنهان است. هر کس دست بالا برد، همان لحظه روی اسمش بزن.'), grid], actions: [{ k: 'e', label: 'همه دست بالا بردند', kind: 'primary', key: 'KeyE' }] });
      const res = Object.keys(marks).map(id => ({ id: +id, s: marks[id], d: Math.abs(marks[id] - 60) })).sort((a, b) => a.d - b.d);
      if (!res.length) return 'بی‌برنده';
      mutate(() => { P(res[0].id).stars += 3; });
      SFX.win();
      await sh.show({ title: 'نزدیک‌ترین: ' + P(res[0].id).name, body: h('ol', { class: 'rank' }, res.map((x, i) => h('li', { class: i ? '' : 'fin' }, h('span', { class: 'r-i' }, fa(i + 1)), h('span', { class: 'r-n' }, P(x.id).name), h('b', { class: 'r-s' }, fa(x.s.toFixed(1)) + ' ث')))) });
      return P(res[0].id).name;
    } },

  /* ----- reversals: each checks for a legal target first and commits its whole effect at once ----- */
  give: { name: 'بابانوئلِ اجباری', icon: '🎅', tone: 'twist',
    async run({ sh, pl }) {
      await sh.show({ title: THEME().words.give.name, say: THEME().words.give.say(pl.name), body: rules(['یک نفر را انتخاب کن.', 'بعد خودت جعبه‌اش را از خزانه انتخاب می‌کنی.']), actions: [{ k: 'go', label: 'گیرنده را انتخاب کن', kind: 'primary' }] });
      const to = await choosePlayer({ kicker: THEME().words.give.name, title: pl.name + ' به چه کسی کادو می‌دهد؟', filter: p => p.id !== pl.id });
      if (to == null) return 'لغو';
      const n = await giveGift(to, 'جعبه را ' + pl.name + ' انتخاب می‌کند.', 'یک جعبه برای ' + P(to).name);
      return P(to).name + (n ? ' · جعبه‌ی ' + fa(n) : ' · سه ستاره');
    } },

  move: { name: 'جابه‌جایی', icon: '🔀', tone: 'twist',
    async run({ sh, pl }) {
      const dest = from => S.players.filter(x => x.id !== pl.id && x.id !== from && canTake(from, x.id));
      const owners = targets(p => p.id !== pl.id && giftsOf(p.id).length > 0 && dest(p.id).length > 0);
      if (!owners.length) return fizzle(sh, pl, 'هنوز جعبه‌ای برای جابه‌جا کردن نیست.');
      await sh.show({ title: 'جابه‌جایی', say: pl.name + '، دستت به جعبه‌ی خودت نمی‌رسد؛ ولی می‌توانی جعبه‌ی یک نفر را برداری و به یک نفرِ دیگر بدهی.', body: rules(['صاحبِ جعبه اگر سپر داشته باشد می‌تواند جلویش را بگیرد.', 'گیرنده نمی‌تواند خودت باشی.']), actions: [{ k: 'go', label: 'صاحبِ جعبه را انتخاب کن', kind: 'hot' }] });
      const from = await choosePlayer({ kicker: 'جابه‌جایی', title: 'جعبه‌ی چه کسی؟', list: owners });
      if (from == null) return 'لغو';
      if (await shieldBlocks(from, 'جابه‌جایی')) return 'سپر';
      const n = await pickBoxOf(from, 'جابه‌جایی');
      const to = await choosePlayer({ kicker: 'جابه‌جایی', title: 'جعبه‌ی ' + fa(n) + ' به چه کسی برسد؟', list: dest(from) });
      if (to == null) return 'لغو';
      mutate(() => { S.gifts.find(g => g.n === n).owner = to; S.victim = from; });
      SFX.bad();
      await handoff(n, from, to);
      return 'جعبه‌ی ' + fa(n);
    } },

  queue: { name: 'تهِ صف!', icon: '⏪', tone: 'twist',
    async run({ sh, pl }) {
      const later = [...new Set(S.queue.slice(1))].filter(id => id !== pl.id);
      const list = targets(p => later.includes(p.id));
      if (!list.length) return fizzle(sh, pl, 'کسی بعد از تو در این دور نمانده.');
      await sh.show({ title: 'تهِ صف!', say: pl.name + '، یک نفر را که هنوز در این دور نوبت دارد بفرست تهِ صف. نوبتش نمی‌سوزد؛ فقط دیرتر می‌رسد.', actions: [{ k: 'go', label: 'انتخاب کن', kind: 'hot' }] });
      const t = await choosePlayer({ kicker: 'تهِ صف!', title: 'چه کسی برود تهِ صف؟', list });
      if (t == null) return 'لغو';
      mutate(() => { const i = S.queue.indexOf(t, 1); if (i > 0) { S.queue.splice(i, 1); S.queue.push(t); } S.victim = t; });
      SFX.reveal();
      await sh.show({ title: P(t).name + ' رفت تهِ صف', body: [big('ترتیبِ بقیه‌ی این دور:'), h('div', { class: 'stars-row' }, S.queue.slice(1).map((id, i) => h('span', { class: 'chip' }, fa(i + 1) + '. ' + P(id).name)))] });
      return P(t).name;
    } },

  transfer: { name: 'حواله', icon: '💸', tone: 'twist',
    async run({ sh, pl }) {
      const donors = targets(p => p.id !== pl.id);
      if (!donors.length || S.players.length < 3) return fizzle(sh, pl, 'کسی نیست که ستاره‌اش جابه‌جا شود.');
      await sh.show({ title: 'حواله', say: pl.name + '، قدرتِ بانک دستِ توست. تا سه ستاره از حسابِ یک نفر بردار و به حسابِ یک نفرِ دیگر بریز.', body: rules(['نه دهنده می‌توانی خودت باشی، نه گیرنده.', 'تصمیمت که قفل شد، دیگر برگشتی نیست.']), actions: [{ k: 'go', label: 'دهنده را انتخاب کن', kind: 'hot' }] });
      const from = await choosePlayer({ kicker: 'حواله', title: 'ستاره از حسابِ چه کسی؟', list: donors });
      if (from == null) return 'لغو';
      const to = await choosePlayer({ kicker: 'حواله', title: 'به حسابِ چه کسی؟', filter: p => p.id !== pl.id && p.id !== from });
      if (to == null) return 'لغو';
      const amt = await pickNumber({ kicker: 'حواله', title: 'چند ستاره؟', min: 1, max: 3, start: 3 });
      await sh.show({ title: 'قفل شد', say: 'صبر کنید… بانک یک کارمزد هم دارد.', body: big(fa(amt) + ' ستاره از ' + P(from).name + ' به ' + P(to).name + '.'), actions: [{ k: 'go', label: 'کارمزد را نشان بده', kind: 'hot' }] });
      // second reveal: the actor pays half of it too, rounded up, to the same person. Both moves are one change.
      const who = [P(from), P(to), P(pl.id)], before = who.map(p => p.stars);
      const fee = Math.ceil(amt / 2);
      mutate(() => { P(from).stars -= amt; P(pl.id).stars -= fee; P(to).stars += amt + fee; S.victim = from; });
      SFX.reveal();
      const after = [P(from), P(to), P(pl.id)].map(p => p.stars), role = ['دهنده', 'گیرنده', 'صاحبِ حواله'];
      await sh.show({ title: 'کارمزد: ' + fa(fee) + ' ستاره از جیبِ ' + pl.name, say: 'نصفِ هر چه جابه‌جا کردی را خودت هم به همان گیرنده می‌دهی!',
        body: h('table', { class: 'outs' }, h('tbody', {}, who.map((p, i) => h('tr', {}, h('th', { scope: 'row' }, p.name), h('td', {}, role[i]), h('td', {}, fa(before[i]) + ARROW + fa(after[i])))))) });
      return fa(amt) + ' و ' + fa(fee);
    } },

  /* Optional, enabled only from the private desk: one player loses direct entry to the final but can still be brought back. */
  exile: { name: 'تحریمِ فینال', icon: '🚫', tone: 'twist',
    async run({ sh, pl }) {
      const field = S.players.filter(p => !p.out && !p.noDirect);
      const list = targets(p => p.id !== pl.id && !p.out && !p.noDirect);
      if (field.length <= 3 || !list.length) return fizzle(sh, pl, 'این در الان کاری از دستش برنمی‌آید.');
      await sh.show({ title: 'تحریمِ فینال', say: pl.name + '، یک نفر را از ورودِ مستقیم به فینال محروم کن. او هنوز بازی می‌کند، کادو می‌برد… و شاید یک نفر او را برگرداند.', actions: [{ k: 'go', label: 'انتخاب کن', kind: 'hot' }] });
      const t = await choosePlayer({ kicker: 'تحریمِ فینال', title: 'چه کسی مستقیم به فینال نرود؟', list });
      if (t == null) return 'لغو';
      mutate(() => { P(t).noDirect = true; S.victim = t; });
      SFX.bad();
      await sh.show({ title: P(t).name + ' تحریم شد', body: rules(['مستقیم به فینال نمی‌رود، هر چند ستاره‌اش زیاد باشد.', 'نوبت‌هایش سرِ جایش است و هنوز ستاره و کادو جمع می‌کند.', 'راهِ برگشت هنوز بسته نشده.']) });
      return P(t).name;
    } }
};
