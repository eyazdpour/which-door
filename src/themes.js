/* ===== Themes: one game, dressed for the occasion =====
   A theme sets the palette and the door style (themes.css, by the theme's id), the scenery drawn here, what drifts across
   the screen, the subtitle, the three tribes and the occasion words in two game titles. Nothing else about the game changes.
   To add one: an entry here, a drawing in ART, and a block in themes.css. CONTRIBUTING.md has the list of what a theme must set. */
const THEMES = {
  christmas: { name: 'کریسمس', icon: '🎄', sub: 'مسابقه‌ی شبِ کریسمس', greet: 'شبِ کریسمس مبارک!', drift: 'snow', flyer: ['🦌🦌🦌', '🛷', '🎅', '✨'],
    tribes: [{ name: 'گوزن‌ها', emoji: '🦌', color: '#f4c35a' }, { name: 'آدم‌برفی‌ها', emoji: '⛄', color: '#8fd3ff' }, { name: 'کاج‌ها', emoji: '🎄', color: '#55d18f' }],
    words: { thief: { name: 'دزدِ شبِ کریسمس', say: n => n + '، امشب بابانوئل تویی… برعکس! یک کادو از هر کس که دوست داری بردار.' },
      give: { name: 'بابانوئلِ اجباری', say: n => n + '، امشب تو بابانوئلی. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } },
  newyear: { name: 'سالِ نو', icon: '🎆', sub: 'مسابقه‌ی شبِ سالِ نو', greet: 'سالِ نو مبارک!', drift: 'confetti', flyer: ['✨', '🎆', '', '🎇'],
    tribes: [{ name: 'فشفشه‌ها', emoji: '🎆', color: '#ff8ad1' }, { name: 'ساعت‌ها', emoji: '🕛', color: '#9fd8ff' }, { name: 'جام‌ها', emoji: '🥂', color: '#f6d27a' }],
    words: { thief: { name: 'دزدِ نیمه‌شب', say: n => n + '، ساعت دارد دوازده می‌شود و تو هنوز دنبالِ کادویی! یکی را از هر کس که دوست داری بردار.' },
      give: { name: 'عیدیِ اجباری', say: n => n + '، سالِ نو با دستِ پُر شروع می‌شود… ولی نه دستِ خودت. یک جعبه از خزانه، برای یک نفرِ دیگر.' } } },
  nowruz: { name: 'نوروز', icon: '🌱', sub: 'مسابقه‌ی نوروزی', greet: 'نوروزتان پیروز!', drift: 'petals', flyer: ['🐦', '🐦', '', '🌸'],
    tribes: [{ name: 'ماهی‌قرمزها', emoji: '🐟', color: '#ff9a4d' }, { name: 'سبزه‌ها', emoji: '🌱', color: '#86e07a' }, { name: 'شکوفه‌ها', emoji: '🌸', color: '#ffa9cc' }],
    words: { thief: { name: 'دزدِ عیدی', say: n => n + '، عید است و عیدیِ همه رسیده… جز تو! عیدیِ هر کس را که دوست داری بردار.' },
      give: { name: 'عمو نوروزِ اجباری', say: n => n + '، امسال عمو نوروز تویی. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } },
  yalda: { name: 'یلدا', icon: '🍉', sub: 'مسابقه‌ی شبِ یلدا', greet: 'یلداتان مبارک!', drift: 'embers', flyer: ['✨', '🌙', '', '✨'],
    tribes: [{ name: 'هندوانه‌ها', emoji: '🍉', color: '#6fdc92' }, { name: 'شمع‌ها', emoji: '🕯️', color: '#ffd76a' }, { name: 'ماه‌ها', emoji: '🌙', color: '#cdbcff' }],
    words: { thief: { name: 'دزدِ شبِ یلدا', say: n => n + '، بلندترین شبِ سال برای دزدی وقت زیاد دارد! یک کادو از هر کس که دوست داری بردار.' },
      give: { name: 'حاتم‌طاییِ اجباری', say: n => n + '، امشب حاتم‌طایی تویی. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } },
  canadaday: { name: 'روزِ کانادا', icon: '🍁', sub: 'مسابقه‌ی روزِ کانادا', greet: 'روزِ کانادا مبارک!', drift: 'confetti', ink: ['#ff4d5a', '#ffffff', '#ffd27a', '#ff8a8f', '#ffffff'], flyer: ['✨', '🎆', '', '🍁'],
    tribes: [{ name: 'افراها', emoji: '🍁', color: '#ff8a8f' }, { name: 'قایق‌ها', emoji: '🛶', color: '#a8dcff' }, { name: 'خرس‌ها', emoji: '🐻', color: '#ffd27a' }],
    words: { thief: { name: 'دزدِ شبِ آتش‌بازی', say: n => n + '، همه سرشان به آتش‌بازی گرم است… بهترین وقت برای دزدی! یک کادو از هر کس که دوست داری بردار.' },
      give: { name: 'مهمان‌نوازِ اجباری', say: n => n + '، هیچ‌کس دستِ خالی به مهمانیِ روزِ کانادا نمی‌آید. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } },
  thanksgiving: { name: 'شکرگزاری', icon: '🎃', sub: 'مسابقه‌ی شبِ شکرگزاری', greet: 'شکرگزاری مبارک!', drift: 'leaves', flyer: ['🍂', '🍁', '', '🍂'],
    tribes: [{ name: 'کدوتنبل‌ها', emoji: '🎃', color: '#ffa94d' }, { name: 'بلوط‌ها', emoji: '🌰', color: '#e7c08a' }, { name: 'بوقلمون‌ها', emoji: '🦃', color: '#ff9c8a' }],
    words: { thief: { name: 'دزدِ سرِ میزِ شام', say: n => n + '، همه حواس‌شان به کیکِ کدوتنبل است! یک کادو از هر کس که دوست داری بردار.' },
      give: { name: 'شکرگزارِ اجباری', say: n => n + '، امشب تشکرت را با کادو نشان می‌دهی. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } },
  aurora: { name: 'شفقِ قطبی', icon: '🌌', sub: 'مسابقه‌ی شبِ زمستانی', greet: 'از سرما خوش آمدید!', drift: 'snow', flyer: ['✨', '🌠', '', '✨'],
    tribes: [{ name: 'اسکیت‌ها', emoji: '⛸️', color: '#8ff5d0' }, { name: 'دستکش‌ها', emoji: '🧤', color: '#c3b0ff' }, { name: 'سورتمه‌ها', emoji: '🛷', color: '#ffdb8a' }],
    words: { thief: { name: 'دزدِ شبِ برفی', say: n => n + '، برف ردِ پایت را می‌پوشاند! یک کادو از هر کس که دوست داری بردار.' },
      give: { name: 'همسایه‌ی خوبِ اجباری', say: n => n + '، امشب تو همان همسایه‌ای هستی که برفِ همه را پارو می‌کند. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } },
  party: { name: 'جشن', icon: '🎈', sub: 'مسابقه‌ی جشنِ ما', greet: 'خوش آمدید!', drift: 'confetti', flyer: ['🎈', '🎈', '', '🎈'], own: true,
    tribes: [{ name: 'بادکنک‌ها', emoji: '🎈', color: '#ff7f9c' }, { name: 'کیک‌ها', emoji: '🎂', color: '#ffd76a' }, { name: 'شیپورها', emoji: '🎺', color: '#7fdcff' }],
    words: { thief: { name: 'دزدِ کادو', say: n => n + '، جشن بدونِ کمی شیطنت نمی‌شود! یک کادو از هر کس که دوست داری بردار.' },
      give: { name: 'حاتم‌طاییِ اجباری', say: n => n + '، امشب حاتم‌طایی تویی. یک جعبه از خزانه بیرون می‌آید… ولی نه برای خودت.' } } }
};
/* The theme a date suggests. Christmas and the turn of the year are suggested everywhere. Yalda and the weeks of Nowruz are suggested
   where the screen is in Persian. Canada Day, Thanksgiving weekend (the second Monday of October and the three days before it) and
   the northern lights of deep winter are suggested where the laptop's clock is set to a Canadian time zone. Otherwise: a plain celebration.
   Every theme can still be picked by hand in every language; `where` is for tests. */
function themeForDate(d, where) {
  const w = where || {}, persian = (w.lang || LANG) === 'fa', canada = w.canada == null ? IN_CANADA() : !!w.canada;
  const k = (d.getMonth() + 1) * 100 + d.getDate();
  if (persian && k >= 1219 && k <= 1221) return 'yalda';
  if (k >= 1222 && k <= 1226) return 'christmas';
  if (k >= 1227 || k <= 102) return 'newyear';
  if (persian && k >= 314 && k <= 402) return 'nowruz';
  if (canada) {
    if (k >= 628 && k <= 702) return 'canadaday';
    if (d.getMonth() === 9) { const first = new Date(d.getFullYear(), 9, 1).getDay(), monday = 8 + (8 - first) % 7; if (d.getDate() >= monday - 3 && d.getDate() <= monday) return 'thanksgiving'; }
    if (k >= 103 && k <= 228) return 'aurora';
  }
  return 'party';
}
/* A show keeps the theme it was given; a show saved before themes existed keeps the look of the first night.
   A guest's phone wears whatever the TV is wearing. */
const themeId = () => { const id = VIEW === 'seat' && SEAT.theme ? SEAT.theme : S ? (S.theme || 'christmas') : (DRAFT.theme || themeForDate(new Date())); return THEMES[id] ? id : 'christmas'; };
const THEME = () => THEMES[themeId()];
const occasion = () => { const t = THEME(), own = S ? S.occasion : DRAFT.occasion; return t.own && own ? own : t.sub; };

/* The words that follow the theme: the tribes, the subtitle and two game titles. Called before every render. */
function applyTheme() {
  const t = THEME();
  DATA.tribes = t.tribes; BRAND.sub = occasion();
  ['thief', 'give'].forEach(k => { if (TYPES[k]) TYPES[k].name = t.words[k].name; });
}

/* ----- Scenery: one drawing per theme, built from fixed numbers on the same 200 by 262 canvas as the tree ----- */
const ART = {
  christmas: () => TREE,
  newyear() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><radialGradient id="tg" cx=".38" cy=".32"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#e9dfc0"/></radialGradient><linearGradient id="tgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#a97a26"/></linearGradient></defs>'];
    // three bursts of fireworks over the clock
    [[52, 46, 30, '#ff8ad1'], [150, 36, 26, '#9fd8ff'], [104, 20, 17, '#f6d27a']].forEach(([cx, cy, r, c], bi) => {
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6, x1 = cx + r * 0.3 * Math.cos(a), y1 = cy + r * 0.3 * Math.sin(a), x2 = cx + r * Math.cos(a), y2 = cy + r * Math.sin(a);
        o.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>');
        o.push('<circle class="tl" cx="' + (cx + (r + 5) * Math.cos(a)).toFixed(1) + '" cy="' + (cy + (r + 5) * Math.sin(a)).toFixed(1) + '" r="2" fill="' + c + '" style="animation-delay:' + ((k * 0.17 + bi * 0.5) % 1.9).toFixed(2) + 's"/>');
      }
    });
    // the clock, a few minutes before midnight
    o.push('<rect x="84" y="206" width="32" height="40" rx="4" fill="#3a2a12"/><ellipse cx="100" cy="248" rx="70" ry="9" fill="rgba(0,0,0,.35)"/>');
    o.push('<circle cx="100" cy="150" r="70" fill="url(#tgb)" stroke="#5d3f12" stroke-width="2"/><circle cx="100" cy="150" r="60" fill="url(#tg)" stroke="#b98a3a" stroke-width="1.5"/>');
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, big = k % 3 === 0; o.push('<line x1="' + (100 + (big ? 46 : 50) * Math.sin(a)).toFixed(1) + '" y1="' + (150 - (big ? 46 : 50) * Math.cos(a)).toFixed(1) + '" x2="' + (100 + 56 * Math.sin(a)).toFixed(1) + '" y2="' + (150 - 56 * Math.cos(a)).toFixed(1) + '" stroke="#2c2416" stroke-width="' + (big ? 4 : 2) + '" stroke-linecap="round"/>'); }
    o.push('<line x1="100" y1="150" x2="88" y2="116" stroke="#2c2416" stroke-width="6" stroke-linecap="round"/><line x1="100" y1="150" x2="92" y2="100" stroke="#b5179e" stroke-width="3.4" stroke-linecap="round"/><circle cx="100" cy="150" r="6" fill="#b98a3a" stroke="#2c2416" stroke-width="1.5"/>');
    const star = []; for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 10, a = -Math.PI / 2 + k * Math.PI / 5; star.push((100 + r * Math.cos(a)).toFixed(1) + ',' + (74 + r * Math.sin(a)).toFixed(1)); }
    o.push('<polygon class="tstar" points="' + star.join(' ') + '" fill="#ffd76a" stroke="#fff3c4" stroke-width="1"/></svg>');
    return o.join('');
  },
  nowruz() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9af08a"/><stop offset="1" stop-color="#2f8f3a"/></linearGradient><radialGradient id="tgb" cx=".35" cy=".3"><stop offset="0" stop-color="#e9fbff"/><stop offset="1" stop-color="#7fd0e6"/></radialGradient></defs>'];
    // the cloth, and a mirror standing at the back of the spread
    o.push('<ellipse cx="100" cy="236" rx="98" ry="20" fill="#0f8f93"/><ellipse cx="100" cy="233" rx="86" ry="14" fill="#18b3b0"/>');
    o.push('<path d="M72 170 V110 Q72 76 100 76 Q128 76 128 110 V170 Z" fill="#e9c46a" stroke="#8a6a1c" stroke-width="2"/><path d="M79 166 V111 Q79 84 100 84 Q121 84 121 111 V166 Z" fill="url(#tgb)"/><path d="M86 150 L104 96" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>');
    // sabzeh: a dish of sprouts tied with a red ribbon
    for (let k = 0; k < 19; k++) { const x = 22 + k * 3.1, hgt = 46 + 9 * Math.sin(k * 1.7) + (k % 3) * 4, lean = (k - 9) * 0.9; o.push('<path d="M' + x.toFixed(1) + ' 214 Q' + (x + lean * 0.4).toFixed(1) + ' ' + (214 - hgt * 0.6).toFixed(1) + ' ' + (x + lean).toFixed(1) + ' ' + (214 - hgt).toFixed(1) + '" stroke="url(#tg)" stroke-width="3" fill="none" stroke-linecap="round"/>'); }
    o.push('<path d="M16 208 H86 L80 232 H22 Z" fill="#f4f1e6" stroke="#b9b29a" stroke-width="1.5"/><rect x="18" y="200" width="66" height="9" rx="3" fill="#d81e3f"/><path d="M48 204 l-9 -8 v16 z M54 204 l9 -8 v16 z" fill="#f04a66"/>');
    // the goldfish bowl
    o.push('<circle cx="150" cy="198" r="34" fill="url(#tgb)" opacity=".92" stroke="#dff6ff" stroke-width="2"/><path d="M120 186 Q150 196 180 186" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>');
    o.push('<g class="tstar"><ellipse cx="150" cy="206" rx="12" ry="7" fill="#ff7a2e"/><path d="M162 206 l11 -8 v16 z" fill="#ff9a4d"/><circle cx="144" cy="204" r="1.6" fill="#1c1208"/></g>');
    // candles, eggs and an apple
    [[58, 158], [142, 150]].forEach(([x, y], i) => o.push('<rect x="' + (x - 4) + '" y="' + y + '" width="8" height="34" rx="2" fill="#fff6e0"/><path class="tl" d="M' + x + ' ' + (y - 16) + ' q7 9 0 16 q-7 -7 0 -16z" fill="#ffc94d" style="animation-delay:' + (i * 0.6) + 's"/>'));
    [[96, 226, '#ff8fb3'], [112, 230, '#7fdcff'], [82, 232, '#ffe07a']].forEach(([x, y, c]) => o.push('<ellipse cx="' + x + '" cy="' + y + '" rx="7.5" ry="10" fill="' + c + '" stroke="rgba(0,0,0,.2)"/><path d="M' + (x - 6) + ' ' + y + ' q6 -4 12 0" stroke="#fff" stroke-width="1.6" fill="none"/>'));
    // blossom branch across the top
    o.push('<path d="M8 60 Q70 30 130 46 T196 22" stroke="#6b3f1d" stroke-width="4" fill="none" stroke-linecap="round"/>');
    [[26, 50], [52, 38], [80, 36], [108, 42], [136, 44], [162, 34], [186, 26], [66, 54], [122, 30]].forEach(([x, y], i) => { for (let k = 0; k < 5; k++) { const a = k * 1.2566 + i; o.push('<circle cx="' + (x + 5.5 * Math.cos(a)).toFixed(1) + '" cy="' + (y + 5.5 * Math.sin(a)).toFixed(1) + '" r="4.4" fill="' + (i % 2 ? '#ffd1e3' : '#ffa9cc') + '"/>'); } o.push('<circle class="tl" cx="' + x + '" cy="' + y + '" r="2.4" fill="#ffe07a" style="animation-delay:' + ((i * 0.31) % 1.9).toFixed(2) + 's"/>'); });
    o.push('</svg>');
    return o.join('');
  },
  yalda() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><radialGradient id="tg" cx=".35" cy=".3"><stop offset="0" stop-color="#ff6b81"/><stop offset="1" stop-color="#8f0f2c"/></radialGradient><linearGradient id="tgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#f4c35a"/></linearGradient></defs>'];
    // the moon of the longest night, and its stars
    o.push('<circle cx="150" cy="44" r="26" fill="#fff3c4"/><circle cx="161" cy="37" r="24" fill="#2a0d2e"/>');
    [[30, 30], [62, 58], [96, 22], [120, 70], [182, 84], [20, 84], [78, 96]].forEach(([x, y], i) => o.push('<circle class="tl" cx="' + x + '" cy="' + y + '" r="' + (1.6 + (i % 3) * 0.7) + '" fill="#fff3c4" style="animation-delay:' + ((i * 0.43) % 1.9).toFixed(2) + 's"/>'));
    // the cloth
    o.push('<ellipse cx="100" cy="238" rx="98" ry="19" fill="#6d1030"/><ellipse cx="100" cy="235" rx="88" ry="13" fill="#8f1a3e"/>');
    for (let k = 0; k < 12; k++) o.push('<circle cx="' + (22 + k * 14.2).toFixed(1) + '" cy="' + (238 + 6 * Math.sin(k * 0.55 + 0.4)).toFixed(1) + '" r="2.4" fill="#f4c35a"/>');
    // a watermelon wedge
    o.push('<path d="M18 214 A60 60 0 0 0 122 214 Z" fill="#2f9a52"/><path d="M24 214 A53 53 0 0 0 116 214 Z" fill="#e9f7e1"/><path d="M28 214 A48 48 0 0 0 112 214 Z" fill="#ef3e5c"/>');
    [[48, 226], [62, 238], [78, 228], [92, 240], [70, 250], [56, 244], [86, 250]].forEach(([x, y]) => o.push('<ellipse cx="' + x + '" cy="' + y + '" rx="2" ry="3.2" fill="#2a1410"/>'));
    // a pomegranate, open, with its crown
    o.push('<path d="M136 150 l-7 -16 l8 6 l5 -9 l5 9 l8 -6 l-7 16 z" fill="#b3122f"/><circle cx="142" cy="192" r="44" fill="url(#tg)" stroke="#5c0a1c" stroke-width="2"/>');
    o.push('<path d="M118 176 Q142 160 170 180 Q176 206 152 224 Q124 222 118 176 Z" fill="#fde7d0" stroke="#e9b9a0"/>');
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5 - (r % 2); k++) { const x = 128 + k * 9.5 + (r % 2) * 4.5, y = 180 + r * 9.5; o.push('<circle cx="' + x + '" cy="' + y + '" r="4.3" fill="#d81e3f" stroke="#8f0f2c" stroke-width=".8"/><circle cx="' + (x - 1.3) + '" cy="' + (y - 1.4) + '" r="1.2" fill="#ffc2cd"/>'); }
    // a candle
    o.push('<rect x="20" y="150" width="12" height="62" rx="3" fill="url(#tgb)"/><circle class="tl" cx="26" cy="134" r="15" fill="#ffb347" opacity=".35"/><path class="tstar" d="M26 120 q10 14 0 26 q-10 -12 0 -26z" fill="#ffd76a"/></svg>');
    return o.join('');
  },
  canadaday() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6670"/><stop offset="1" stop-color="#b3121f"/></linearGradient><linearGradient id="tgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d73ad"/><stop offset="1" stop-color="#0b2540"/></linearGradient></defs>'];
    // fireworks over the lake, in the flag's red and white
    [[44, 46, 28, '#ff4d5a'], [158, 38, 24, '#ffffff'], [102, 20, 15, '#ffd27a']].forEach(([cx, cy, r, c], bi) => {
      for (let k = 0; k < 12; k++) {
        const a = k * Math.PI / 6, x1 = cx + r * 0.3 * Math.cos(a), y1 = cy + r * 0.3 * Math.sin(a), x2 = cx + r * Math.cos(a), y2 = cy + r * Math.sin(a);
        o.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + c + '" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>');
        o.push('<circle class="tl" cx="' + (cx + (r + 5) * Math.cos(a)).toFixed(1) + '" cy="' + (cy + (r + 5) * Math.sin(a)).toFixed(1) + '" r="2" fill="' + c + '" style="animation-delay:' + ((k * 0.17 + bi * 0.5) % 1.9).toFixed(2) + 's"/>');
      }
    });
    // pines on the far shore
    [[14, 214, 44], [34, 216, 32], [168, 216, 34], [188, 214, 46]].forEach(([x, y, t]) => {
      o.push('<rect x="' + (x - 1.5) + '" y="' + (y - 6) + '" width="3" height="8" fill="#3a2414"/>');
      for (let k = 0; k < 3; k++) { const w = t * (0.2 + k * 0.1), top = y - t + k * t * 0.24; o.push('<path d="M' + x + ' ' + top.toFixed(1) + ' l' + w.toFixed(1) + ' ' + (t * 0.38).toFixed(1) + ' h-' + (w * 2).toFixed(1) + ' z" fill="' + (k % 2 ? '#15574a' : '#0f4238') + '"/>'); }
    });
    // the lake, and the light of the fireworks on it
    o.push('<ellipse cx="100" cy="238" rx="98" ry="21" fill="url(#tgb)"/>');
    [[70, 232, 22, '#ff8a8f'], [128, 244, 26, '#ffffff'], [96, 250, 16, '#ffd27a'], [150, 232, 14, '#ff8a8f']].forEach(([x, y, w, c], i) => o.push('<path class="tl" d="M' + x + ' ' + y + ' h' + w + '" stroke="' + c + '" stroke-width="1.6" stroke-linecap="round" opacity=".6" style="animation-delay:' + (i * 0.45).toFixed(2) + 's"/>'));
    // the leaf
    const half = [[0, -54], [8, -39], [17, -43], [14, -22], [33, -35], [31, -24], [49, -23], [43, -11], [54, -2], [39, 8], [43, 18], [19, 14], [22, 27], [3.2, 21], [3.2, 46]];
    const pts = half.concat(half.slice().reverse().map(([x, y]) => [-x, y])).map(([x, y]) => (100 + x * 1.1).toFixed(1) + ',' + (124 + y * 1.1).toFixed(1));
    o.push('<polygon points="' + pts.join(' ') + '" fill="url(#tg)" stroke="#7d0f1b" stroke-width="1.6" stroke-linejoin="round"/>');
    o.push('<path d="M100 170 V80 M100 150 L128 118 M100 150 L72 118 M100 128 L118 96 M100 128 L82 96" stroke="#ffb3b8" stroke-width="1.2" fill="none" opacity=".55" stroke-linecap="round"/>');
    // a red canoe pulled up for the evening, its paddle across it
    o.push('<path d="M40 212 Q100 238 160 212 L153 223 Q100 241 47 223 Z" fill="#c8202f" stroke="#7d0f1b" stroke-width="1.4" stroke-linejoin="round"/><path d="M42 213 Q100 238 158 213" stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linecap="round"/>');
    o.push('<path d="M74 204 L132 226" stroke="#e7c08a" stroke-width="3" stroke-linecap="round"/><ellipse cx="68" cy="201.5" rx="8" ry="4.2" transform="rotate(21 68 201.5)" fill="#e7c08a" stroke="#9a7440" stroke-width="1"/>');
    o.push('</svg>');
    return o.join('');
  },
  thanksgiving() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><radialGradient id="tg" cx=".4" cy=".3"><stop offset="0" stop-color="#ffb85c"/><stop offset="1" stop-color="#c95a12"/></radialGradient><linearGradient id="tgb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#c98f3a"/></linearGradient></defs>'];
    const leaf = (x, y, a, c, s, cls) => '<path' + (cls ? ' class="' + cls + '"' : '') + ' d="M0 -10 Q8 -2 0 11 Q-8 -2 0 -10 M0 -6 V9" transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')" fill="' + c + '" stroke="rgba(60,20,0,.45)" stroke-width=".8"/>';
    // a branch that has kept some of its leaves, and three that are on their way down
    o.push('<path d="M4 58 Q62 28 122 42 T198 22" stroke="#5a3418" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M70 40 l-10 -16 M132 42 l12 -18" stroke="#5a3418" stroke-width="2.4" fill="none" stroke-linecap="round"/>');
    [[18, 60, -40, '#e2572b'], [36, 46, 20, '#f2c14e'], [56, 28, -20, '#f59a3c'], [64, 50, 150, '#c0392b'], [88, 44, 30, '#f2c14e'], [104, 34, -30, '#e2572b'], [124, 52, 160, '#f59a3c'], [146, 26, 15, '#c0392b'], [152, 46, 140, '#f2c14e'], [174, 36, -25, '#f59a3c'], [190, 30, 35, '#e2572b']].forEach(([x, y, a, c]) => o.push(leaf(x, y, a, c, 1.15)));
    [[30, 104, 60, '#f59a3c'], [164, 92, -50, '#e2572b'], [118, 112, 100, '#f2c14e']].forEach(([x, y, a, c], i) => o.push('<g class="tstar" style="animation-delay:' + (i * 0.8) + 's">' + leaf(x, y, a, c, 1) + '</g>'));
    // the cloth
    o.push('<ellipse cx="100" cy="240" rx="98" ry="19" fill="#6b1428"/><ellipse cx="100" cy="237" rx="88" ry="13" fill="#8f1f3a"/>');
    // a sheaf of wheat, tied
    for (let k = 0; k < 7; k++) {
      const tx = 136 + k * 9, ty = 112 + Math.abs(k - 3) * 7;
      o.push('<path d="M160 232 Q' + (160 + (tx - 160) * 0.3).toFixed(1) + ' 180 ' + tx + ' ' + ty + '" stroke="url(#tgb)" stroke-width="2" fill="none"/>');
      for (let g = 0; g < 5; g++) { const t = g / 5, gx = tx + (160 - tx) * t * 0.16, gy = ty + g * 7; o.push('<ellipse cx="' + (gx + (g % 2 ? 2.6 : -2.6)).toFixed(1) + '" cy="' + gy.toFixed(1) + '" rx="2.6" ry="4.4" transform="rotate(' + (g % 2 ? 24 : -24) + ' ' + gx.toFixed(1) + ' ' + gy.toFixed(1) + ')" fill="#f2c14e" stroke="#b98a3a" stroke-width=".6"/>'); }
    }
    o.push('<rect x="150" y="186" width="21" height="7" rx="3" fill="#b3243c"/>');
    // the big pumpkin, with its stem and a curl of vine
    o.push('<ellipse cx="84" cy="196" rx="52" ry="38" fill="url(#tg)" stroke="#8a3a0c" stroke-width="2"/>');
    [34, 16].forEach(rx => o.push('<ellipse cx="84" cy="196" rx="' + rx + '" ry="38" fill="none" stroke="#a44a10" stroke-width="1.6" opacity=".8"/>'));
    o.push('<path d="M79 160 q1 -15 13 -18 l4 7 q-7 3 -6 12 z" fill="#6c8a34" stroke="#3d5218" stroke-width="1.4" stroke-linejoin="round"/><path d="M92 156 q13 -9 18 2 q2 9 -7 7 q-5 -2 -2 -6" fill="none" stroke="#6c8a34" stroke-width="2" stroke-linecap="round"/>');
    // a small pale pumpkin beside it
    o.push('<ellipse cx="30" cy="222" rx="24" ry="16" fill="#f6ead2" stroke="#bfa77a" stroke-width="1.6"/><ellipse cx="30" cy="222" rx="12" ry="16" fill="none" stroke="#cdb78c" stroke-width="1.2"/><path d="M28 207 q0 -8 7 -9 l2 4 q-4 1 -4 6 z" fill="#6c8a34" stroke="#3d5218" stroke-width="1"/>');
    // a pie, still warm
    o.push('<ellipse cx="150" cy="238" rx="36" ry="9" fill="#e8ecf5"/><ellipse cx="150" cy="232" rx="31" ry="9" fill="#e0a352" stroke="#a86a22" stroke-width="1.6"/><ellipse cx="150" cy="231" rx="24" ry="6.4" fill="#d9661a"/><circle cx="150" cy="229" r="6" fill="#fffaf0" stroke="#e6dcc6"/>');
    [138, 150, 162].forEach((x, i) => o.push('<path class="tl" d="M' + x + ' 220 q-5 -6 0 -11 q5 -5 0 -11" stroke="#fdf5e8" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7" style="animation-delay:' + (i * 0.5) + 's"/>'));
    o.push('</svg>');
    return o.join('');
  },
  aurora() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5dffb0" stop-opacity="0"/><stop offset=".45" stop-color="#5dffb0" stop-opacity=".85"/><stop offset="1" stop-color="#a98bff" stop-opacity="0"/></linearGradient><radialGradient id="tgb" cx=".5" cy=".45"><stop offset="0" stop-color="#fff6cf"/><stop offset="1" stop-color="#ffb347"/></radialGradient></defs>'];
    // the lights: three ribbons that breathe, each at its own pace
    [['M6 98 Q28 20 66 52 T140 34 T194 62 Q168 62 132 88 T58 80 T6 98 Z', 0], ['M8 62 Q40 4 84 30 T170 12 T196 30 Q168 36 128 52 T46 46 T8 62 Z', 0.7], ['M10 128 Q44 72 92 98 T190 92 Q150 106 104 124 T10 128 Z', 1.3]].forEach(([d, t]) => o.push('<path class="tl" d="' + d + '" fill="url(#tg)" style="animation-duration:5.2s;animation-delay:' + t + 's"/>'));
    [[22, 20], [58, 12], [96, 62], [132, 10], [168, 44], [186, 16], [40, 96], [150, 100]].forEach(([x, y], i) => o.push('<circle class="tl" cx="' + x + '" cy="' + y + '" r="' + (1.2 + (i % 3) * 0.5) + '" fill="#f2fbf8" style="animation-delay:' + ((i * 0.37) % 1.9).toFixed(2) + 's"/>'));
    // snow on the ground
    o.push('<ellipse cx="100" cy="246" rx="100" ry="22" fill="#cfe6f2"/><ellipse cx="100" cy="242" rx="92" ry="16" fill="#eef9ff"/>');
    // pines carrying snow
    [[20, 236, 76], [182, 238, 84], [44, 240, 46]].forEach(([x, y, t]) => {
      o.push('<rect x="' + (x - 2) + '" y="' + (y - 8) + '" width="4" height="10" fill="#3a2414"/>');
      for (let k = 0; k < 3; k++) { const w = t * (0.17 + k * 0.09), top = y - t + k * t * 0.25, b = top + t * 0.4; o.push('<path d="M' + x + ' ' + top.toFixed(1) + ' L' + (x + w).toFixed(1) + ' ' + b.toFixed(1) + ' H' + (x - w).toFixed(1) + ' Z" fill="#0f4a3c"/><path d="M' + x + ' ' + top.toFixed(1) + ' L' + (x + w * 0.55).toFixed(1) + ' ' + (top + t * 0.22).toFixed(1) + ' Q' + x + ' ' + (top + t * 0.14).toFixed(1) + ' ' + (x - w * 0.55).toFixed(1) + ' ' + (top + t * 0.22).toFixed(1) + ' Z" fill="#f2fbff"/>'); }
    });
    // the cabin: logs, a roof under snow, smoke from the chimney, and the lamp left on
    o.push('<rect x="121" y="140" width="13" height="26" fill="#59606c"/><rect x="119" y="137" width="17" height="5" rx="2" fill="#f2fbff"/>');
    [[128, 126, 5], [133, 114, 6.5], [127, 100, 8]].forEach(([x, y, r], i) => o.push('<circle class="tl" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#dfeaf2" opacity=".5" style="animation-delay:' + (i * 0.6) + 's"/>'));
    o.push('<rect x="60" y="176" width="84" height="56" fill="#6b4226"/>');
    for (let y = 185; y < 232; y += 9) o.push('<path d="M60 ' + y + ' H144" stroke="#4a2c17" stroke-width="1.6"/>');
    o.push('<path d="M50 180 L102 134 L154 180 Z" fill="#3d2616"/><path d="M46 182 L102 131 L158 182 L147 182 L102 143 L57 182 Z" fill="#f2fbff"/>');
    o.push('<rect x="93" y="196" width="20" height="36" rx="2" fill="#3d2616" stroke="#2a180c"/><circle cx="109" cy="215" r="1.6" fill="#ffdb8a"/>');
    [[67, 190], [121, 190]].forEach(([x, y], i) => o.push('<rect x="' + (x - 2) + '" y="' + (y - 2) + '" width="22" height="22" rx="2" fill="#2a180c"/><rect class="tl" x="' + x + '" y="' + y + '" width="18" height="18" fill="url(#tgb)" style="animation-duration:3.6s;animation-delay:' + (i * 0.9) + 's"/><path d="M' + (x + 9) + ' ' + y + ' v18 M' + x + ' ' + (y + 9) + ' h18" stroke="#2a180c" stroke-width="1.6"/>'));
    o.push('<path d="M54 234 Q102 226 150 234" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round"/></svg>');
    return o.join('');
  },
  party() {
    const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6e6"/><stop offset="1" stop-color="#f1d7b4"/></linearGradient><radialGradient id="tgb" cx=".35" cy=".3"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>'];
    // three balloons on their strings
    [[52, 58, '#ff7f9c', 34], [104, 36, '#ffd76a', 30], [152, 62, '#39cfd6', 32]].forEach(([x, y, c, r], i) => {
      o.push('<path d="M' + x + ' ' + (y + r + 6) + ' Q' + (x + (i - 1) * 14) + ' ' + (y + 96) + ' ' + (100 + (i - 1) * 8) + ' 168" stroke="#f8f4ea" stroke-width="1.4" fill="none" opacity=".8"/>');
      o.push('<g class="tstar" style="animation-delay:' + (i * 0.7) + 's"><ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * 0.84).toFixed(1) + '" ry="' + r + '" fill="' + c + '"/><ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * 0.84).toFixed(1) + '" ry="' + r + '" fill="url(#tgb)"/><path d="M' + (x - 5) + ' ' + (y + r + 7) + ' l5 -8 l5 8 z" fill="' + c + '"/></g>');
    });
    // a two-tier cake with candles
    o.push('<ellipse cx="100" cy="248" rx="86" ry="11" fill="rgba(0,0,0,.35)"/><ellipse cx="100" cy="240" rx="78" ry="10" fill="#e8ecf5"/>');
    o.push('<rect x="34" y="200" width="132" height="42" rx="10" fill="url(#tg)" stroke="#caa57a"/><path d="M34 212 q11 14 22 0 t22 0 t22 0 t22 0 t22 0 t22 0 v-12 h-132 z" fill="#ff7f9c"/>');
    o.push('<rect x="58" y="166" width="84" height="38" rx="9" fill="url(#tg)" stroke="#caa57a"/><path d="M58 177 q10.5 12 21 0 t21 0 t21 0 t21 0 v-11 h-84 z" fill="#39cfd6"/>');
    [[74, '#ffd76a'], [91, '#ff7f9c'], [109, '#7fdcff'], [126, '#ffd76a']].forEach(([x, c], i) => o.push('<rect x="' + (x - 2.5) + '" y="146" width="5" height="22" rx="2" fill="' + c + '"/><path class="tl" d="M' + x + ' 132 q6 8 0 14 q-6 -6 0 -14z" fill="#ffc94d" style="animation-delay:' + (i * 0.4) + 's"/>'));
    [[48, 226, '#ffd76a'], [70, 230, '#7fdcff'], [100, 226, '#ff7f9c'], [130, 230, '#ffd76a'], [152, 226, '#7fdcff']].forEach(([x, y, c]) => o.push('<circle cx="' + x + '" cy="' + y + '" r="4" fill="' + c + '"/>'));
    o.push('</svg>');
    return o.join('');
  }
};
