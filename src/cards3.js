/* ===== 1.5: six more formats. Same stages as the rest: talk, read, live, settle. ===== */

/* Words come up one at a time and the room reacts; the operator moves on with Space.
   The verdict on a word appears only together with the next word, so nobody can read the answer off the screen. */
function flightRound(sh, words) {
  return new Promise(res => {
    let i = 0, over = false;
    const face = h('div', { class: 'tally-face' }), was = h('div', { class: 'count' });
    const verdict = x => x.w + (x.f ? ' می‌پرد.' : ' نمی‌پرد!');
    const paint = () => { setKids(face, h('div', { class: 'bigword' }, words[i].w + '… پر!')); was.textContent = i ? 'قبلی: ' + verdict(words[i - 1]) : ''; };
    const tm = sh.timer(75, { onEnd: () => { over = true; stage(); } });
    const next = () => { if (over) return; if (i >= words.length - 1) { tm.stop(); over = true; stage(); return; } i++; SFX.tick(); paint(); };
    function stage() {
      if (over) { setKids(face, h('div', { class: 'bigword sm' }, 'ایست!')); was.textContent = 'آخری: ' + verdict(words[i]); }
      sh.show({ title: 'کلاغ پر', live: !over, flag: 'همه بازی می‌کنند · داوری با اپراتور', body: [face, was, over ? null : h('div', { class: 'pad' }, kbtn('بعدی', next, 'primary xl', 'Space')), tm.el],
        actions: [over ? { k: 'e', label: 'برنده‌ها را ثبت کن', kind: 'primary' } : { k: 'e', label: 'فقط دو نفر مانده‌اند؛ پایان', kind: 'ghost', key: 'KeyE' }] }).then(() => { tm.stop(); res(); });
    }
    paint(); stage(); tm.start();
  });
}
/* A solo round against the clock: a star for each one, four at most; nothing at all sends the player to the wheel. */
async function paySolo(sh, pl, n, reason) {
  const s = Math.min(4, n);
  if (!s) { SFX.bad(); await sauceFor(pl.id, { reason }); return 'گردونه'; }
  addStars(pl.id, s); SFX.win();
  await sh.show({ title: fa(n) + ' تا درست', body: big(pl.name + ' ' + starsWord(s) + ' گرفت.') });
  return starsWord(s);
}

Object.assign(TYPES, {
  golpooch: { name: 'گل یا پوچ', icon: '✊', tone: 'play',
    async run({ sh, pl }) {
      const team = members(pl.tribe).map(p => p.id), hands = team.length * 2, calls = Math.max(0, Math.min(3, hands - 2)), miss = stake().miss;
      await sh.show({ title: 'گل یا پوچ', say: 'قبیله‌ی ' + tName(pl.tribe) + ' یک چیزِ کوچک برمی‌دارد: یک سکه، یک پسته، هر چه دمِ دست است. دست‌ها پشتِ کمر، و «گل» در یکی از مشت‌ها قایم می‌شود. بعد یک نفر از قبیله‌ای دیگر باید پیدایش کند.',
        body: [big('گل دستِ این‌هاست: ' + team.map(i => P(i).name).join('، ')), rules([
          calls ? 'شکارچی می‌تواند تا ' + fa(calls) + ' مشت را «پوچ» بگوید تا باز شود. اگر گل در همان مشت بود، باخته است.' : 'فقط دو مشت هست: شکارچی یک بار حدس می‌زند.',
          'آخر سر روی یک مشت می‌زند و می‌گوید «گل!»',
          'پیدا کرد: دو ستاره برای شکارچی، و ' + pl.name + ' ' + starsWord(miss) + ' می‌بازد.',
          'پیدا نکرد: دو ستاره برای ' + pl.name + (team.length > 1 ? ' و یک ستاره برای هر هم‌قبیله‌ای.' : '.')])],
        actions: [{ k: 'go', label: 'شکارچی را انتخاب کنیم', kind: 'primary' }] });
      const g = await choosePlayer({ kicker: 'گل یا پوچ', title: 'چه کسی دنبالِ گل می‌گردد؟', sub: pl.name + ' یک نفر از قبیله‌های دیگر را صدا می‌زند.', filter: p => p.tribe !== pl.tribe });
      if (g == null) return 'لغو';
      const r = await sh.show({ title: P(g).name + ' دنبالِ گل می‌گردد', live: true, flag: 'مشت‌ها جلو · داوری با اپراتور', body: big('گل را قایم کنید… و مشت‌ها جلو!'),
        actions: [{ k: 'found', label: 'گل را پیدا کرد', kind: 'primary xl', key: 'Space' }, { k: 'miss', label: 'پوچ درآمد!', kind: 'hot xl', key: 'KeyN' }] });
      if (r === 'found') {
        mutate(() => { P(g).stars += 2; P(pl.id).stars -= miss; }); SFX.win();
        await sh.show({ title: 'گل!', body: big(P(g).name + ' گل را پیدا کرد: دو ستاره. ' + pl.name + ' ' + starsWord(miss) + ' باخت.') });
        return P(g).name + ' پیدا کرد';
      }
      mutate(() => { team.forEach(i => { P(i).stars += i === pl.id ? 2 : 1; }); }); SFX.win();
      await sh.show({ title: 'پوچ!', body: big('گل پیدا نشد: دو ستاره برای ' + pl.name + (team.length > 1 ? ' و یک ستاره برای هر هم‌قبیله‌ای.' : '.')) });
      return 'گل پیدا نشد';
    } },

  kalagh: { name: 'کلاغ پر', icon: '🐦', tone: 'play',
    async run({ sh }) {
      await sh.show({ title: 'کلاغ پر', say: 'این یکی برای همه است. انگشتِ اشاره روی زانو! هر چه روی صفحه آمد، اگر پرواز می‌کند انگشتت را بالا ببر؛ اگر نمی‌کند، تکان نخور.',
        body: rules(['اشتباه کردی یا دیر جنبیدی: بیرون می‌روی.', 'هر چه جلوتر برویم، تندتر می‌شود.', 'دو نفری که تا آخر بمانند هر کدام دو ستاره می‌برند.']),
        actions: [{ k: 'go', label: 'انگشت‌ها آماده؛ برو!', kind: 'primary' }] });
      await flightRound(sh, [{ w: 'کلاغ', f: true }].concat(Array.from({ length: 25 }, () => drawFrom('flies'))));
      const w = await chooseMany({ kicker: 'کلاغ پر', title: 'چه کسانی تا آخر ماندند؟', sub: 'حداکثر دو نفر.', max: 2, none: 'هیچ‌کس' });
      if (w.length) { mutate(() => { w.forEach(i => { P(i).stars += 2; }); }); SFX.win(); }
      return w.length ? w.map(i => P(i).name).join(' و ') : 'بی‌برنده';
    } },

  whisper: { name: 'گوش‌به‌گوش', icon: '👂', tone: 'play',
    async run({ sh, pl }) {
      let chain = members(pl.tribe).map(p => p.id);
      // the owner whispers first
      chain = [pl.id].concat(chain.filter(i => i !== pl.id));
      const need = Math.max(0, 3 - chain.length), line = drawFrom('whispers');
      await sh.show({ title: 'گوش‌به‌گوش', say: 'قبیله‌ی ' + tName(pl.tribe) + ' یک صف می‌شود و ' + pl.name + ' سرِ صف می‌ایستد. یک جمله درِ گوشی از اولِ صف تا آخرش می‌رود. ببینیم از آن طرف چه بیرون می‌آید!',
        body: rules(['فقط ' + pl.name + ' جمله را روی صفحه می‌بیند؛ بقیه‌ی صف پشت به تلویزیون.', 'هر کس فقط یک بار و آهسته درِ گوشِ نفرِ بعدی می‌گوید. تکرار نداریم!', 'نفرِ آخر جمله را بلند می‌گوید.',
          'مو به مو همان بود: سه ستاره برای ' + pl.name + ' و یک ستاره برای هر نفرِ صف.', 'فقط معنی‌اش سالم رسید: یک ستاره برای ' + pl.name + '.']
          .concat(need ? ['صف باید دست‌کم سه نفر باشد: ' + pl.name + ' ' + (need === 1 ? 'یک یارِ کمکی' : 'دو یارِ کمکی') + ' از بقیه انتخاب می‌کند.'] : [])),
        actions: [{ k: 'go', label: need ? 'یارِ کمکی انتخاب کنیم' : 'صف بکشید', kind: 'primary' }] });
      if (need) chain = chain.concat(await chooseMany({ kicker: 'گوش‌به‌گوش', title: need === 1 ? 'یک یارِ کمکی برای صف' : 'دو یارِ کمکی برای صف', sub: pl.name + ' انتخاب می‌کند.', list: S.players.filter(p => p.tribe !== pl.tribe), min: need, max: need }));
      await sh.show({ title: 'فقط ' + pl.name + ' نگاه کند', body: [big('صف: ' + chain.map(i => P(i).name).join(ARROW)), big('بقیه‌ی صف پشت به تلویزیون. آماده؟')], actions: [{ k: 'go', label: 'بقیه نمی‌بینند؛ جمله را نشان بده', kind: 'primary' }] });
      await sh.show({ title: 'فقط ' + pl.name + ' بخواند', body: h('p', { class: 'bigword sm', 'data-hush': '' }, line), actions: [{ k: 'go', label: 'خواند؛ پنهانش کن', kind: 'primary xl', key: 'KeyS' }] });
      const tm = sh.timer(75); tm.start();
      await sh.show({ title: 'درِ گوشی…', live: true, flag: 'بقیه ساکت · داوری با اپراتور', body: [h('div', { class: 'emojis' }, '🤫'), tm.el], actions: [{ k: 'go', label: 'نفرِ آخر بلند گفت', kind: 'primary xl', key: 'Space' }] });
      tm.stop();
      const r = await sh.show({ title: 'جمله این بود', body: h('p', { class: 'bigword sm' }, line), actions: [{ k: 'same', label: 'مو به مو همان بود', kind: 'primary' }, { k: 'near', label: 'معنی‌اش رسید', kind: 'ghost' }, { k: 'lost', label: 'چیزِ دیگری شد!', kind: 'hot' }] });
      if (r === 'same') { mutate(() => { chain.forEach(i => { P(i).stars += i === pl.id ? 3 : 1; }); }); SFX.win(); return 'مو به مو'; }
      if (r === 'near') { addStars(pl.id, 1); SFX.win(); return 'معنی رسید'; }
      SFX.bad(); return 'گم شد';
    } },

  hum: { name: 'زمزمه', icon: '🎶', tone: 'play',
    async run({ sh, pl }) {
      const mates = members(pl.tribe).filter(p => p.id !== pl.id).map(p => p.id), sec = pace(60);
      await sh.show({ title: 'زمزمه', say: pl.name + ' پشت به تلویزیون می‌نشیند. هم‌قبیله‌ای‌ها آهنگ را فقط زمزمه می‌کنند: بدونِ حتی یک کلمه!',
        body: [big('زمزمه‌کن‌ها: ' + (mates.length ? mates.map(i => P(i).name).join('، ') : 'همه‌ی جمع')), rules(['فقط «هوم‌هوم» و «لالالا»؛ شعر، اسمِ خواننده و اشاره ممنوع.', fa(sec) + ' ثانیه. هر آهنگِ درست یک ستاره، تا چهار ستاره.', 'اگر سه تا یا بیشتر شد، هر زمزمه‌کن هم یک ستاره می‌گیرد.'])],
        actions: [{ k: 'go', label: 'پشتش به ماست؛ برو!', kind: 'primary' }] });
      const n = await tallyRound(sh, { title: 'زمزمه', sec, hush: true, draw: () => h('div', { class: 'bigword sm' }, drawFrom('tunes')) });
      return payTeam(sh, pl, mates, n);
    } },

  proverb: { name: 'تهِ ضرب‌المثل', icon: '📜', tone: 'play',
    async run({ sh, pl }) {
      const sec = pace(45);
      await sh.show({ title: 'تهِ ضرب‌المثل', say: pl.name + '، نیمه‌ی اولِ یک ضرب‌المثل روی صفحه می‌آید. تو باید تمامش کنی.',
        body: rules([fa(sec) + ' ثانیه. هر ضرب‌المثلِ درست یک ستاره، تا چهار ستاره.', 'بلد نبودی بگو «رد»؛ رد کردن جریمه ندارد.', 'داور جمع است: اگر معنی همان بود، قبول است.', 'هیچ‌کدام نشد: گردونه‌ی سس.']),
        actions: [{ k: 'go', label: 'آماده است؛ برو!', kind: 'primary' }] });
      const n = await tallyRound(sh, { title: 'تهِ ضرب‌المثل', sec, draw: () => h('div', { class: 'bigword sm' }, drawFrom('proverbHalves') + '…') });
      return paySolo(sh, pl, n, 'هیچ ضرب‌المثلی کامل نشد.');
    } },

  songword: { name: 'کلمه در آهنگ', icon: '🎤', tone: 'play',
    async run({ sh, pl }) {
      const sec = pace(50);
      await sh.show({ title: 'کلمه در آهنگ', say: pl.name + '، یک کلمه روی صفحه می‌آید. یک تکه از هر آهنگی بخوان که آن کلمه تویش باشد.',
        body: rules([fa(sec) + ' ثانیه. هر کلمه‌ای که با آهنگ جواب دادی یک ستاره، تا چهار ستاره.', 'هر آهنگی به هر زبانی قبول است؛ فقط از خودت نساز!', 'گیر کردی بگو «رد»؛ رد کردن جریمه ندارد.', 'هیچ‌کدام نشد: گردونه‌ی سس.']),
        actions: [{ k: 'go', label: 'آماده است؛ برو!', kind: 'primary' }] });
      const n = await tallyRound(sh, { title: 'کلمه در آهنگ', sec, draw: () => h('div', { class: 'bigword' }, drawFrom('songwords')) });
      return paySolo(sh, pl, n, 'هیچ آهنگی پیدا نشد.');
    } }
});
