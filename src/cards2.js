/* ===== Version 3: ten more formats. They walk through the same stages as the rest: talk, read, live, settle. ===== */
/* A number of stars in words. None and one are whole phrases, so that a language can say them its own way ("no stars", "one star"). */
const starsWord = n => n === 0 ? 'هیچ ستاره' : n === 1 ? 'یک ستاره' : (['دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نُه', 'ده'][n - 2] || fa(n)) + ' ستاره';

/* One attempt against the clock. The prompt is shown with the clock stopped, so it can be read out calmly first;
   the operator starts the clock with S. With survive:true the player wins by lasting until zero. */
async function attempt(sh, o) {
  let over = false, settle = null;
  const t = sh.timer(o.sec, { onEnd: () => { over = true; stage(); } });
  const liveActs = (o.survive ? [] : [{ k: 'ok', label: o.okLabel || 'شد!', kind: 'primary xl', key: 'Space' }]).concat([{ k: 'fail', label: o.failLabel || 'نشد', kind: 'hot' + (o.survive ? ' xl' : ''), key: 'KeyN' }]);
  const endActs = o.survive
    ? [{ k: 'ok', label: o.endOk || 'دوام آورد!', kind: 'primary' }, { k: 'fail', label: o.endFail || 'لحظه‌ی آخر باخت', kind: 'ghost' }]
    : [{ k: 'fail', label: 'وقت تمام شد؛ نشد', kind: 'hot', key: 'KeyN' }, { k: 'ok', label: o.endOk || 'قبل از صفر انجام داده بود', kind: 'ghost' }];
  const stage = () => sh.show({ title: o.title, live: !over, flag: o.flag, body: [o.body, t.el], actions: over ? endActs : liveActs }).then(r => settle(r));
  await sh.show({ title: o.title, body: [o.body, t.el], actions: [{ k: 'go', label: o.startLabel || 'خوانده شد؛ ساعت را بزن', kind: 'primary xl', key: 'KeyS' }] });
  t.start(); SFX.tick();
  const r = await new Promise(res => { settle = res; stage(); });
  t.stop();
  return r === 'ok';
}

/* A round the operator scores: Space adds one, P skips. A skip never counts. Returns how many were right. */
function tallyRound(sh, o) {
  return new Promise(res => {
    let n = 0, over = false, late = false;
    const face = h('div', o.hush ? { class: 'tally-face', 'data-hush': '' } : { class: 'tally-face' }), cnt = h('div', { class: 'count' });
    const full = () => !!o.max && n >= o.max;
    const count = () => { cnt.textContent = 'درست: ' + fa(n) + (o.max ? ' از ' + fa(o.max) : ''); };
    const next = () => { setKids(face, o.draw()); count(); };
    const tm = sh.timer(o.sec, { onEnd: () => { over = true; stage(); } });
    const right = () => { if (full()) return; n++; SFX.tick(); if (!o.max) { next(); return; } count(); if (full()) { tm.stop(); over = true; stage(); } };
    function stage() {
      if (over && !o.keep) setKids(face, h('div', { class: 'bigword sm' }, 'وقت تمام شد'));
      const pad = over
        ? (full() ? null : h('div', { class: 'pad' }, btn('آخری را قبل از صفر گفته بود (یکی بیشتر)', function () { if (!late && !full()) { late = true; n++; count(); this.disabled = true; } }, 'ghost')))
        : h('div', { class: 'pad' }, kbtn(o.okLabel || 'درست!', right, 'primary xl', 'Space'), o.max ? null : kbtn('رد', () => next(), 'ghost xl', 'KeyP'));
      sh.show({ title: o.title, live: !over, flag: o.flag, body: [face, cnt, pad, tm.el], actions: [over ? { k: 'e', label: 'امتیاز را ثبت کن', kind: 'primary' } : { k: 'e', label: 'پایان', kind: 'ghost', key: 'KeyE' }] }).then(() => { tm.stop(); res(n); });
    }
    next(); stage(); tm.start();
  });
}
async function survived(sh, pl, ok, stars, ask) {
  if (ok) { addStars(pl.id, stars); SFX.win(); await sh.show({ title: 'دوام آورد!', body: big(pl.name + ' ' + starsWord(stars) + ' گرفت.') }); return starsWord(stars); }
  SFX.bad();
  const w = await choosePlayer({ kicker: 'آفرین به شکارچی', title: ask, filter: p => p.id !== pl.id, none: 'کارِ همه با هم بود' });
  if (w != null) { addStars(w, 2); return 'دو ستاره برای ' + P(w).name; }
  return 'باخت';
}
async function payTeam(sh, pl, mates, n) {
  const s = Math.min(4, n), bonus = n >= 3 && mates.length > 0;
  if (s) { mutate(() => { P(pl.id).stars += s; if (bonus) mates.forEach(i => { P(i).stars += 1; }); }); SFX.win(); } else SFX.bad();
  await sh.show({ title: fa(n) + ' تا درست', body: big(s ? pl.name + ' ' + starsWord(s) + ' گرفت' + (bonus ? '؛ هر هم‌قبیله‌ای هم یک ستاره.' : '.') : 'این بار نشد!') });
  return s ? starsWord(s) : 'هیچ';
}

Object.assign(TYPES, {
  yesno: { name: 'آره و نه ممنوع', icon: '🙊', tone: 'play',
    async run({ sh, pl }) {
      const sec = pace(45);
      await sh.show({ title: 'آره و نه ممنوع', say: pl.name + '، ' + fa(sec) + ' ثانیه زیرِ رگبارِ سؤال! فقط حواست باشد: «آره» و «نه» ممنوع است. سر تکان دادن هم قبول نیست.', body: rules(['همه می‌توانند تندتند سؤال بپرسند؛ مجری هم.', 'باید جواب بدهی، ولی بدونِ «آره»، «نه»، «بله» و «نخیر».', 'دوام بیاوری: چهار ستاره.', 'از دهانت پرید: دو ستاره برای کسی که مچت را گرفت.']), actions: [{ k: 'go', label: 'آماده است', kind: 'primary' }] });
      const hints = h('div', { class: 'stars-row hints' }, shuffle(DATA.yesno).slice(0, 6).map(q => h('span', { class: 'chip' }, q)));
      const ok = await attempt(sh, { title: 'آره و نه ممنوع', sec, survive: true, flag: 'مجری و جمع سؤال می‌پرسند · داوری با اپراتور', body: [h('p', { class: 'cat' }, 'سؤال‌بارانش کنید!'), hints], startLabel: 'شروع؛ ساعت را بزن', failLabel: 'گفت!', endOk: 'دوام آورد!', endFail: 'لحظه‌ی آخر گفت' });
      return survived(sh, pl, ok, 4, 'چه کسی مچش را گرفت؟');
    } },

  poker: { name: 'نخند!', icon: '😐', tone: 'play',
    async run({ sh, pl }) {
      const sec = pace(30);
      await sh.show({ title: 'نخند!', say: pl.name + '، ' + fa(sec) + ' ثانیه صورتِ سنگی. بقیه هر کاری بلدند بکنند تا بخندی… فقط بدونِ دست زدن!', body: rules(['لبخند هم حساب است.', 'قلقلک و دست زدن ممنوع؛ شکلک، جوک و ادا آزاد.', 'نخندی: سه ستاره.', 'بخندی: دو ستاره برای کسی که خنداندت.']), actions: [{ k: 'go', label: 'آماده است', kind: 'primary' }] });
      const ok = await attempt(sh, { title: 'نخند!', sec, survive: true, flag: 'همه آزادند · داوری با اپراتور', body: h('div', { class: 'emojis' }, '😐'), startLabel: 'شروع؛ ساعت را بزن', failLabel: 'خندید!', endOk: 'نخندید!', endFail: 'لحظه‌ی آخر خندید' });
      return survived(sh, pl, ok, 3, 'چه کسی خنداندش؟');
    } },

  twister: { name: 'تندگو', icon: '🌀', tone: 'play',
    async run({ sh, pl }) {
      const q = drawFrom('twisters'), sec = pace(15);
      await sh.show({ title: 'تندگو', say: pl.name + '، یک جمله می‌آید. سه بار پشتِ سرِ هم، تند و بدونِ غلط بگو.', body: rules(['اول یک بار آرام برایت می‌خوانیم.', sec === 15 ? 'بعد پانزده ثانیه وقت داری سه بار پشتِ هم بگویی.' : 'بعد ' + fa(sec) + ' ثانیه وقت داری سه بار پشتِ هم بگویی.', 'گفتی: سه ستاره. نشد: فقط خنده!']), actions: [{ k: 'go', label: 'جمله را نشان بده', kind: 'primary' }] });
      const ok = await attempt(sh, { title: 'تندگو', sec, body: h('p', { class: 'bigword sm' }, q), okLabel: 'سه بار گفت!', failLabel: 'زبانش گرفت', endOk: 'سه بار را به‌موقع گفته بود' });
      if (ok) { addStars(pl.id, 3); SFX.win(); return 'سه ستاره'; }
      SFX.bad(); return 'زبانش گرفت';
    } },

  lips: { name: 'لب‌خوانی', icon: '👄', tone: 'play',
    async run({ sh, pl }) {
      const mates = members(pl.tribe).filter(p => p.id !== pl.id).map(p => p.id), sec = pace(50);
      await sh.show({ title: 'لب‌خوانی', say: pl.name + ' پشت به تلویزیون می‌نشیند. هم‌قبیله‌ای‌ها جمله را فقط لب می‌زنند: بدونِ صدا!', body: [big('لب‌زن‌ها: ' + (mates.length ? mates.map(i => P(i).name).join('، ') : 'همه‌ی جمع')), rules(['صدا و اشاره ممنوع؛ فقط لب.', fa(sec) + ' ثانیه. هر جمله‌ی درست یک ستاره، تا چهار ستاره.', 'اگر سه تا یا بیشتر شد، هر لب‌زن هم یک ستاره می‌گیرد.'])], actions: [{ k: 'go', label: 'پشتش به ماست؛ برو!', kind: 'primary' }] });
      const n = await tallyRound(sh, { title: 'لب‌خوانی', sec, hush: true, draw: () => h('div', { class: 'bigword sm' }, drawFrom('lips')) });
      return payTeam(sh, pl, mates, n);
    } },

  taboo: { name: 'کلمه‌ی ممنوعه', icon: '🚫', tone: 'play',
    async run({ sh, pl }) {
      const mates = members(pl.tribe).filter(p => p.id !== pl.id).map(p => p.id), sec = pace(60);
      await sh.show({ title: 'کلمه‌ی ممنوعه', say: 'این بار هم‌قبیله‌ای‌های ' + pl.name + ' پشت به تلویزیون می‌نشینند و او کلمه را توضیح می‌دهد… بدونِ سه کلمه‌ای که قرمز شده.', body: [big('حدس‌زن‌ها: ' + (mates.length ? mates.map(i => P(i).name).join('، ') : 'همه‌ی جمع')), rules(['خودِ کلمه و سه کلمه‌ی قرمز ممنوع است؛ ادا درآوردن هم.', 'بقیه مراقب‌اند: کلمه‌ی ممنوعه شنیدید، بگویید «بوق!» تا آن کلمه رد شود.', fa(sec) + ' ثانیه. هر کلمه یک ستاره، تا چهار ستاره.'])], actions: [{ k: 'go', label: 'پشت‌شان به ماست؛ برو!', kind: 'primary' }] });
      const n = await tallyRound(sh, { title: 'کلمه‌ی ممنوعه', sec, hush: true, draw: () => { const c = drawFrom('taboo'); return [h('div', { class: 'bigword sm' }, c.w), h('div', { class: 'stars-row ban' }, c.x.map(x => h('span', { class: 'chip bad' }, x)))]; } });
      return payTeam(sh, pl, mates, n);
    } },

  meld: { name: 'هم‌فکری', icon: '🔮', tone: 'play',
    async run({ sh, pl }) {
      await sh.show({ title: 'هم‌فکری', say: pl.name + '، یک هم‌فکر انتخاب کن. با شمارشِ من هر دو هم‌زمان یک کلمه می‌گویید. اگر یکی بود، بُردید!', body: rules(['موضوع روی صفحه می‌آید. مشورت و اشاره ممنوع.', 'سه شانس دارید و موضوع عوض نمی‌شود.', 'بارِ اول یکی شد: هر کدام چهار ستاره. بارِ دوم: سه. بارِ سوم: دو.']), actions: [{ k: 'go', label: 'هم‌فکر را انتخاب کن', kind: 'primary' }] });
      const oid = await choosePlayer({ kicker: 'هم‌فکری', title: 'هم‌فکرِ ' + pl.name + ' کیست؟', filter: p => p.id !== pl.id });
      if (oid == null) return 'لغو';
      const q = drawFrom('meld'), cnt = h('div', { class: 'count' });
      for (let n = 1; ; n++) {
        cnt.textContent = 'شانسِ ' + fa(n) + ' از ۳';
        const r = await sh.show({ title: pl.name + ' و ' + P(oid).name, say: n === 1 ? 'آماده؟ سه… دو… یک… بگو!' : '', body: [h('p', { class: 'bigword sm' }, q), cnt], actions: [{ k: 'ok', label: 'یکی گفتند!', kind: 'primary' }, n < 3 ? { k: 'more', label: 'یکی نبود؛ دوباره', kind: 'ghost' } : { k: 'fail', label: 'نشد', kind: 'hot' }] });
        if (r === 'more') { SFX.tock(); continue; }
        if (r !== 'ok') { SFX.bad(); return 'نشد'; }
        const s = 5 - n;
        mutate(() => { P(pl.id).stars += s; P(oid).stars += s; });
        SFX.win(); await sh.show({ title: 'یک فکر!', body: big('هر کدام ' + starsWord(s) + ' گرفتند.') });
        return starsWord(s);
      }
    } },

  truths: { name: 'دو راست، یک دروغ', icon: '🤥', tone: 'play',
    async run({ sh, pl }) {
      const r = await sh.show({ title: 'دو راست، یک دروغ', say: pl.name + '، سه چیز درباره‌ی خودت بگو: دو تا راست، یکی دروغ. بقیه باید دروغ را پیدا کنند.', body: [h('p', { class: 'cat' }, 'موضوعِ پیشنهادی: ' + drawFrom('truthTopics')), rules(['کمی فکر کن، بعد هر سه را با صورتِ جدی بگو.', 'با شمارش، همه با انگشت نشان بدهند کدام دروغ بود: یک، دو یا سه.', 'بیشترِ جمع اشتباه کردند: ' + pl.name + ' سه ستاره می‌گیرد.', 'بیشترِ جمع فهمیدند: هر کس درست گفته بود یک ستاره.'])], actions: [{ k: 'a', label: 'جمع را گول زد', kind: 'primary' }, { k: 'b', label: 'جمع فهمید', kind: 'hot' }] });
      if (r === 'a') { addStars(pl.id, 3); SFX.win(); return 'گول‌شان زد'; }
      const w = await chooseMany({ kicker: 'دروغ‌یاب‌ها', title: 'چه کسانی درست حدس زدند؟', list: S.players.filter(p => p.id !== pl.id), none: 'ثبت نکن' });
      if (w.length) { mutate(() => { w.forEach(i => { P(i).stars += 1; }); }); SFX.win(); }
      return 'لو رفت';
    } },

  famil: { name: 'اسم‌فامیلِ برق‌آسا', icon: '✏️', tone: 'play',
    async run({ sh, pl }) {
      const sec = pace(30), letter = drawFrom('letters'), cats = shuffle(DATA.familCats).slice(0, 5);
      await sh.show({ title: 'اسم‌فامیلِ برق‌آسا', say: pl.name + '، یک حرف و پنج ستون. برای هر ستون یک کلمه که با آن حرف شروع شود.', body: rules([fa(sec) + ' ثانیه وقت داری؛ به هر ترتیبی که خواستی بگو.', 'پنج تا از پنج تا: چهار ستاره. سه یا چهار تا: دو ستاره.', 'جمع داور است: کلمه‌ی من‌درآوردی قبول نیست!']), actions: [{ k: 'go', label: 'حرف را نشان بده', kind: 'primary' }] });
      const n = await tallyRound(sh, { title: 'با حرفِ «' + letter + '»', sec, max: 5, keep: true, okLabel: 'قبول!', draw: () => [h('div', { class: 'bigword' }, letter), h('div', { class: 'stars-row cats' }, cats.map(c => h('span', { class: 'chip gold big' }, c)))] });
      const s = n >= 5 ? 4 : n >= 3 ? 2 : 0;
      if (s) { addStars(pl.id, s); SFX.win(); } else SFX.bad();
      await sh.show({ title: fa(n) + ' از ۵', body: big(s ? pl.name + ' ' + starsWord(s) + ' گرفت.' : 'این بار نشد!') });
      return s ? starsWord(s) : 'هیچ';
    } },

  hoop: { name: 'هوپ!', icon: '🔢', tone: 'play',
    async run({ sh, pl }) {
      const r = await sh.show({ title: 'هوپ!', say: 'این یکی برای همه است. از ' + pl.name + ' شروع می‌کنیم و دورِ اتاق می‌شماریم. فقط یک قانون دارد…', body: [h('p', { class: 'bigword sm' }, 'به جای ' + drawFrom('hoops') + ' بگو «هوپ!»'), rules(['با حوصله بشمارید؛ عجله‌ای نیست، ولی مکثِ خیلی طولانی هم باخت است.', 'اولین نفری که اشتباه کرد می‌رود پای گردونه.', 'بقیه هر کدام یک ستاره می‌گیرند.'])], actions: [{ k: 'go', label: 'یکی سوخت؛ ثبت کن', kind: 'primary' }, { k: 'no', label: 'تا سی رفتیم و کسی نسوخت!', kind: 'ghost' }] });
      if (r === 'no') { mutate(() => { S.players.forEach(p => { p.stars += 1; }); }); SFX.win(); return 'همه یک ستاره'; }
      const l = await choosePlayer({ kicker: 'هوپ!', title: 'چه کسی اشتباه کرد؟' });
      if (l == null) return 'لغو';
      mutate(() => { S.players.forEach(p => { if (p.id !== l) p.stars += 1; }); });
      await sauceFor(l, { reason: 'در «هوپ» سوخت.' });
      return P(l).name;
    } },

  hotbox: { name: 'کادوی داغ', icon: '🎶', tone: 'gift',
    async run({ sh, pl, door }) {
      if (!freeGifts().length) return fizzle(sh, pl, 'خزانه خالی شده.');
      await sh.show({ title: 'کادوی داغ', say: 'یک جعبه از خزانه بیرون می‌آید و دست‌به‌دست می‌چرخد. ساعتِ مخفی که زنگ زد، جعبه دستِ هر کس بود… مالِ خودش!', body: rules([pl.name + ' جعبه را انتخاب می‌کند و اول دستِ اوست.', 'جعبه را فقط به نفرِ کناری بده؛ نگه داشتن ممنوع!', 'هیچ‌کس نمی‌داند ساعت کِی زنگ می‌زند.']), actions: [{ k: 'go', label: 'جعبه را انتخاب کن', kind: 'primary' }] });
      const n = await vaultPick({ title: pl.name + '، جعبه‌ی این دور را انتخاب کن', sub: 'هنوز مالِ هیچ‌کس نیست!' });
      const box = h('div', { class: 'hot-parcel' }, parcel(n, 'xl'));
      await sh.show({ title: 'جعبه‌ی ' + fa(n) + ' آماده است', body: [box, big('جعبه‌ی واقعی را به ' + pl.name + ' بدهید.')], actions: [{ k: 'go', label: 'دستش است؛ ساعتِ مخفی را بزن', kind: 'primary xl', key: 'KeyS' }] });
      const iv = setInterval(() => SFX.tock(), 420);
      sh.cleanup(() => clearInterval(iv));
      box.classList.add('go');
      sh.show({ title: 'بچرخان! بچرخان!', live: true, flag: 'ساعتِ مخفی دارد می‌دود', body: [box, h('p', { class: 'cat' }, 'دست‌به‌دست…')], actions: [] });
      await sh.wait(9000 + rnd(14000));
      clearInterval(iv); box.classList.remove('go'); box.classList.add('stop'); SFX.buzz();
      await sh.show({ title: 'ایست!', body: [box, big('جعبه دستِ هر کس هست، همان‌جا بماند.')], actions: [{ k: 'w', label: 'ثبت کن دستِ کیست', kind: 'primary' }] });
      const w = await choosePlayer({ kicker: 'کادوی داغ', title: 'جعبه‌ی ' + fa(n) + ' دستِ چه کسی ماند؟' });
      if (w == null) return 'لغو';
      if (door && (w === pl.id || P(w).tribe === pl.tribe)) { addStars(pl.id, 2); await sh.show({ title: 'سهمِ صاحبِ در', body: big('جعبه در قبیله‌ی ' + pl.name + ' ماند: دو ستاره برای او.') }); }
      if (!canGrant(w)) {
        await dialog({ kicker: 'خزانه‌ی کادو', title: 'این جعبه برای آخرِ شب کنار گذاشته شده', body: big('به جای کادو، ' + P(w).name + ' سه ستاره می‌گیرد.') });
        addStars(w, 3); return P(w).name + ' · سه ستاره';
      }
      mutate(() => { S.gifts.find(g => g.n === n).owner = w; });
      SFX.win(); await handoff(n, null, w);
      return P(w).name + ' · جعبه‌ی ' + fa(n);
    } }
});
