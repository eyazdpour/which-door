/* ===== Version 3 scenery and motion: snowfall, the tree, sparks behind an opening door, a sleigh now and then ===== */
/* One switch for all of it, under «ابزار», in case a slow screen needs the scenery off. The game itself does not change. */
let FX = fetchStore('shab24-fx') !== 0;
function setFx(v) { FX = !!v; store('shab24-fx', FX ? 1 : 0); document.body.classList.toggle('fx-off', !FX); }
document.body.classList.toggle('fx-off', !FX);
function sparkle(el, n) {
  if (REDUCED || !FX || !el) return;
  const r = el.getBoundingClientRect(), box = h('div', { class: 'sparks', 'aria-hidden': 'true' });
  for (let i = 0; i < (n || 18); i++) {
    const a = Math.random() * 6.283, d = 4 + Math.random() * 9;
    box.append(h('i', { style: { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px', '--dx': (Math.cos(a) * d).toFixed(2) + 'rem', '--dy': (Math.sin(a) * d).toFixed(2) + 'rem', animationDelay: (Math.random() * 0.15).toFixed(2) + 's', background: pick(['#fff6d6', '#f4c35a', '#ffffff', '#ffd76a']) } }));
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 1400);
}

/* The tree is drawn once from fixed numbers: four scalloped tiers, a beaded garland, baubles, blinking lights and a star. */
function treeSVG() {
  const tiers = [[120, 222, 88], [84, 176, 72], [50, 130, 55], [20, 88, 38]];   // top, bottom, half width; the lowest tier first
  const o = ['<svg viewBox="0 0 200 262" aria-hidden="true"><defs><linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37c48b"/><stop offset="1" stop-color="#0a4c32"/></linearGradient><radialGradient id="tglow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>'];
  o.push('<ellipse cx="100" cy="246" rx="98" ry="15" fill="#dfeaf7"/><ellipse cx="74" cy="244" rx="60" ry="10" fill="#fff"/>');
  o.push('<rect x="90" y="212" width="20" height="30" rx="3" fill="#6b3f1d"/>');
  let li = 0;
  tiers.forEach(([top, bot, hw], ti) => {
    const steps = 7 - ti, w = 2 * hw / steps;
    let edge = 'M' + (100 + hw) + ' ' + bot;
    for (let k = 0; k < steps; k++) { const x1 = 100 + hw - k * w; edge += ' Q' + (x1 - w / 2).toFixed(1) + ' ' + (bot + 9) + ' ' + (x1 - w).toFixed(1) + ' ' + bot; }
    o.push('<path d="M100 ' + top + ' L' + edge.slice(1) + ' Z" fill="url(#tg)" stroke="#073a26" stroke-width="1.2" stroke-linejoin="round"/>');
    o.push('<path d="' + edge + '" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".9"/>');
    const gy = top + (bot - top) * 0.7, gh = hw * 0.62;
    o.push('<path d="M' + (100 - gh) + ' ' + (gy - 4) + ' Q100 ' + (gy + 15) + ' ' + (100 + gh) + ' ' + (gy - 9) + '" fill="none" stroke="#f4c35a" stroke-width="2.2" stroke-dasharray=".1 5" stroke-linecap="round"/>');
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6, y = bot - 16 - 9 * Math.sin(Math.PI * t), half = hw * (y - top) / (bot - top) * 0.86, x = 100 - half + 2 * half * t;
      o.push('<circle class="tl" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.7" fill="' + ['#fff6c8', '#ffd76a', '#ff8a98', '#bfe6ff'][li % 4] + '" style="animation-delay:' + ((li * 0.37) % 1.9).toFixed(2) + 's"/>');
      li++;
    }
  });
  [[92, 62, '#e5475c'], [110, 76, '#ffd76a'], [78, 104, '#8fd3ff'], [106, 98, '#e5475c'], [124, 118, '#ffd76a'], [62, 150, '#ffd76a'], [90, 138, '#e5475c'], [118, 150, '#8fd3ff'], [138, 166, '#e5475c'],
    [40, 204, '#e5475c'], [66, 188, '#8fd3ff'], [96, 198, '#ffd76a'], [126, 188, '#e5475c'], [154, 206, '#ffd76a'], [112, 212, '#8fd3ff']]
    .forEach(b => o.push('<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5.2" fill="' + b[2] + '" stroke="rgba(0,0,0,.28)" stroke-width=".8"/><circle cx="' + (b[0] - 1.6) + '" cy="' + (b[1] - 1.8) + '" r="1.5" fill="#fff" opacity=".85"/>'));
  o.push('<circle class="tl" cx="100" cy="17" r="20" fill="url(#tglow)"/>');
  const star = [];
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 5.6 : 13, a = -Math.PI / 2 + k * Math.PI / 5; star.push((100 + r * Math.cos(a)).toFixed(1) + ',' + (17 + r * Math.sin(a)).toFixed(1)); }
  o.push('<polygon class="tstar" points="' + star.join(' ') + '" fill="#ffd76a" stroke="#fff3c4" stroke-width="1"/>');
  o.push('<rect x="22" y="222" width="34" height="26" rx="2" fill="#c5283d"/><rect x="36" y="222" width="6" height="26" fill="#f8f4ea"/><rect x="22" y="231" width="34" height="5" fill="#f8f4ea"/>' +
    '<rect x="138" y="226" width="30" height="22" rx="2" fill="#1d6fb8"/><rect x="150.5" y="226" width="5" height="22" fill="#ffd76a"/><rect x="138" y="234" width="30" height="4" fill="#ffd76a"/>' +
    '<rect x="60" y="233" width="22" height="16" rx="2" fill="#f4c35a"/><rect x="69" y="233" width="4" height="16" fill="#c5283d"/>');
  o.push('</svg>');
  return o.join('');
}
const TREE = treeSVG();
let treeCount = 0;
function treeBox(cls) {
  const e = h('div', { class: cls, 'aria-hidden': 'true' }), n = ++treeCount;
  // a fixed drawing built above from numbers; no outside text goes in. Each copy gets its own gradient names,
  // because a copy that is hidden would otherwise take the colours away from the ones that are showing.
  e.innerHTML = TREE.replace(/id="tg/g, 'id="tg' + n).replace(/url\(#tg/g, 'url(#tg' + n);
  return e;
}
/* Called after every render: the tree stands by the title on the first screens and under the scoreboard during the show. */
function decorate() {
  const hero = document.querySelector('.hero');
  if (hero && !hero.querySelector('.hero-art')) hero.append(treeBox('hero-art'));
  const sc = document.querySelector('.score');
  if (sc && !sc.querySelector('.tree-box')) sc.append(treeBox('tree-box'));
}
(function scenery() {
  const app = document.getElementById('app');
  ['l', 'r'].forEach(s => document.body.insertBefore(treeBox('scenery ' + s), app));
})();

/* Snow on one canvas, about thirty frames a second. It holds still while a round is live, like the rest of the scenery. */
(function snowfall() {
  if (REDUCED) return;
  const cv = document.createElement('canvas');
  cv.id = 'snowfx'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, flakes = [], last = 0;
  const mk = any => { const z = Math.random(); return { x: Math.random() * W, y: any ? Math.random() * H : -8, r: (0.6 + z * 2) * (W / 1920 + 0.3), v: 16 + z * 46, ph: Math.random() * 6.28, sw: 0.4 + Math.random() * 0.9, a: 0.3 + z * 0.55 }; };
  function size() {
    W = cv.width = window.innerWidth; H = cv.height = window.innerHeight;
    flakes = Array.from({ length: Math.round(Math.min(200, W * H / 15000)) }, () => mk(true));
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (t - last < 33) return;
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    if (!FX || document.hidden || document.body.classList.contains('is-live')) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (const f of flakes) {
      f.y += f.v * dt * (H / 900); f.ph += f.sw * dt; f.x += Math.sin(f.ph) * 12 * dt * (W / 1920 + 0.3);
      if (f.y > H + 6) Object.assign(f, mk(false));
      ctx.globalAlpha = f.a; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
    }
  }
  window.addEventListener('resize', size);
  size(); requestAnimationFrame(frame);
})();

/* Now and then a sleigh crosses the sky behind everything, and a closed door catches the light. */
function sleigh() {
  if (REDUCED || !FX || document.hidden || document.body.classList.contains('is-live')) return;
  const e = h('div', { class: 'sleigh', 'aria-hidden': 'true' }, '🦌🦌🦌', h('span', { class: 'sl' }, '🛷', h('i', {}, '🎅')), h('em', {}, '✨'));
  document.body.insertBefore(e, document.getElementById('app'));
  setTimeout(() => e.remove(), 12000);
}
setTimeout(sleigh, 5000);
setInterval(sleigh, 50000);
setInterval(() => {
  if (REDUCED || !FX || document.body.classList.contains('is-live') || busy()) return;
  const d = document.querySelectorAll('.door:not(.done)');
  if (!d.length) return;
  const e = d[rnd(d.length)];
  e.classList.add('glint');
  setTimeout(() => e.classList.remove('glint'), 1200);
}, 1500);
