// Verification for the three-pass show: autopilot shows, every card, recovery, input guards, layouts and the two-device dealer.
// Paths are found from this file. Environment: PLAYWRIGHT (module path, if it is not installed beside this folder),
// CHROME (a browser to use instead of Playwright's own), CHROME_NO_SANDBOX=1 (containers), GAME_PAGE, GAME_SERVER.
// Parts: checks, types, shows, shots, net, host; `docs` rewrites the pictures in the README and is not part of a full run.
// The game is written in Persian, and so are these tests: a button is named by its Persian sentence, and W() gives its wording on screen.
// Every page is given a browser language (LANG_NOW) and a time zone, so that a run reads the same on any machine. The language is
// set the way a real device sets it, by what its browser speaks: touching saved state before the page loads would race with a reload.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILE = pathToFileURL(process.env.GAME_PAGE || path.join(HERE, '..', 'kit', 'index.html')).href;
const SERVER = process.env.GAME_SERVER || path.join(HERE, '..', 'kit', 'server.mjs');
const SHOTS = path.join(HERE, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const NAMES = ['نیما', 'سارا', 'مامان‌بزرگ', 'فرهاد', 'مینا', 'سهراب', 'لیلا', 'بهرام', 'شیرین', 'آرش', 'نسرین', 'کامران'];
const NAMES_EN = ['Emma', 'Liam', 'Grandma Rose', 'Noah', 'Olivia', 'Jack', 'Sophie', 'Ethan', 'Chloe', 'Ben', 'Mia', 'Lucas'];
const CAST = { fa: NAMES, en: NAMES_EN }, ELDERS = ['مامان‌بزرگ', 'Grandma Rose'];
const ZONES = { fa: 'Asia/Tehran', en: 'America/Toronto' };
/* The rooms, in the order of their buttons on the first screen, and the stakes each one starts from. */
const ROOMS = ['kids', 'family', 'friends'], STAKES0 = { kids: 'gentle', family: 'fair', friends: 'bold' };
let LANG_NOW = 'fa';
/* TEST_LANGS=en runs only the English shows, games and layouts (for work on one language); a full run takes both. */
const RUN = (process.env.TEST_LANGS || 'fa,en').split(',');
const MODE = process.argv[2] || 'all';
/* TEST_SEEDS=13,27 plays only those whole shows (for work on one of them). */
const ONLY = process.env.TEST_SEEDS ? process.env.TEST_SEEDS.split(',') : null;
const errors = [];
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* The wording on screen of a sentence the game's source says in Persian. */
const W = (page, fa) => page.evaluate(t => { const i = STRINGS.fa.indexOf(t); return i < 0 ? t : TEXT[i]; }, fa);
/* A button, found by the Persian sentence on it. `scope` narrows the search; the match is on the whole label. */
const B = async (page, scope, fa) => page.locator(scope, { hasText: new RegExp('^\\s*' + esc(await W(page, fa)) + '\\s*$') });
const SAUCE = { fa: /سس/, en: /\bsauces?\b/i };
const fail = m => { errors.push(m); console.log('  FAIL ' + m); };

/* opt.lang: the language the device's browser speaks, and so the language a new page opens in (LANG_NOW unless given).
   opt.locale overrides the browser's language itself; opt.zone the device's time zone; opt.before runs on the page before it loads. */
const LOCALES = { fa: 'fa-IR', en: 'en-CA' };
async function newPage(browser, fast, viewport, url, scale, opt) {
  opt = opt || {};
  const lang = opt.lang || LANG_NOW;
  const ctx = await browser.newContext({ viewport: viewport || { width: 1920, height: 1080 }, deviceScaleFactor: scale || 1, timezoneId: opt.zone || ZONES[lang], locale: opt.locale || LOCALES[lang] });
  const page = await ctx.newPage();
  if (opt.before) await opt.before(page);
  page.on('pageerror', e => fail('pageerror: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await page.exposeFunction('reportJunk', m => fail(m));
  page.on('console', m => { if (m.type() === 'error' && !/api\/info|ERR_FILE_NOT_FOUND|Failed to load resource/.test(m.text())) fail('console: ' + m.text()); });
  if (fast) await page.addInitScript(() => {
    const st = window.setTimeout, si = window.setInterval;
    window.setTimeout = (f, t, ...a) => st(f, (t || 0) / 40, ...a);
    window.setInterval = (f, t, ...a) => si(f, Math.max(1, (t || 0) / 40), ...a);
  });
  await page.goto(url || FILE);
  await page.waitForSelector('#names, .wall, .deal');
  return page;
}
const ready = page => page.waitForFunction(() => !document.querySelector('.guard'));
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
/* The second button of the setting whose label is the given Persian sentence (the forfeit's «جرئت؛ بدونِ سس» carries a mark that keeps it from being reworded). */
const second = async (page, label) => page.locator('.fmt .field', { hasText: await W(page, label) }).locator('.btn').nth(1);
async function setup(page, names, opts) {
  opts = opts || {};
  if (opts.theme) { await page.locator(`.theme-b[data-theme-id="${opts.theme}"]`).click(); await page.waitForFunction(t => document.documentElement.dataset.theme === t, opts.theme); }
  if (opts.occasion) await page.fill('#occasion', opts.occasion);
  await page.fill('#names', names.join('\n'));
  // who is at the table comes first: choosing a room sets the stakes a night starts from, and with children it fixes them
  if (opts.room) { await page.locator('.field.room .btn').nth(ROOMS.indexOf(opts.room)).click(); await page.waitForFunction(r => DRAFT.audience === r, opts.room); }
  for (const elder of ELDERS) if (names.includes(elder)) await page.locator('.chip.pick', { hasText: elder }).click();
  if (opts.passes === 2) await (await B(page, '.fmt .btn', 'دو بار')).click();
  if (opts.full) await (await B(page, '.fmt .btn', 'کامل')).click();
  if (opts.stakes) await (await B(page, '.fmt .btn', { gentle: 'ملایم', fair: 'جدی', bold: 'بی‌رحم' }[opts.stakes])).click();
  if (opts.pack) await page.locator('.fmt .btn', { hasText: new RegExp('^' + esc(await page.evaluate(k => PACKS[k].name, opts.pack)) + '$') }).click();
  if (opts.forfeit === 'dares') { await (await second(page, 'جریمه‌ی گردونه')).click(); await page.waitForFunction(() => DARES); }
  if (opts.wall) for (let i = 0; i < 12; i++) {       // the wall sizes itself; step it by hand to the size this run wants
    const cur = await page.evaluate(() => wallOf(DRAFT, parseNames(DRAFT.text).length));
    if (cur === opts.wall) break;
    await (await B(page, '.field:has(#n-wall) .btn', cur < opts.wall ? 'بیشتر' : 'کمتر')).click();
  }
  await page.click('#start-draw');
  await page.waitForSelector('.tribes-view');
  await (await B(page, '.bar .btn', 'شروعِ مسابقه')).click();
  await page.waitForSelector('.wall');
  if (!opts.brief) await skipBrief(page);
}
// the opening briefing has its own checks; everywhere else the table says «بلدیم»
/* How many pixels of a shared canvas have ink on them: an expression a page can evaluate. */
const INKED = `(() => { const c = document.querySelector('canvas.cv'); if (!c) return -1; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 251) + Math.abs(d[i + 1] - 247) + Math.abs(d[i + 2] - 238) > 40) n++; return n; })()`;
const inked = page => page.evaluate(INKED);
/* From the first touch of a line on one device to the moment each screen shows more ink than it had. */
async function lagOf(from, line, screens) {
  const before = await Promise.all(screens.map(inked)), t0 = Date.now(), drawing = drawLine(from, ...line);
  const r = await Promise.all(screens.map((pg, i) => pg.waitForFunction(`${INKED} > ${before[i]}`, null, { timeout: 5000, polling: 20 }).then(() => Date.now() - t0, () => 9999)));
  await drawing;
  return r;
}
/* Secret words for the phone tests that occur nowhere in the interface, so finding one on a screen can only mean a leak. */
const MARKED = () => { const w = Array.from({ length: 12 }, (_, i) => 'رمزواژه‌ی ' + (i + 1)); DATA.drawWords = { 'آزمون': w }; DATA.spyPlaces = w; };
/* One line with a finger (the mouse) across a canvas on a page. */
async function drawLine(page, x0, y0, x1, y1) {
  const b = await page.locator('canvas.cv').boundingBox();
  await page.mouse.move(b.x + b.width * x0, b.y + b.height * y0); await page.mouse.down();
  for (let k = 1; k <= 6; k++) await page.mouse.move(b.x + b.width * (x0 + (x1 - x0) * k / 6), b.y + b.height * (y0 + (y1 - y0) * k / 6));
  await page.mouse.up();
}
async function skipBrief(page) {
  if (!await page.$('.modal.brief')) return;
  await ready(page);
  await (await B(page, '.modal.brief .btn', 'بلدیم؛ برویم سرِ بازی')).click();
  await page.waitForFunction(() => !document.querySelector('.modal.brief'));
}
// a show in the middle of its second round: a few doors open, stars, sauces and gifts already won
const midShow = page => page.evaluate(() => {
  const t = ['who', 'gold', 'five', 'estimate', 'deal', 'memory'];
  const say = (s, ...a) => _t(STRINGS.fa.indexOf(s), ...a), notes = [starsWord(3), say('جعبه‌ی {0}', fa(7)), say('گردونه'), say('{0} و {1}', S.players[4].name, S.players[9 % S.players.length].name), say('سسِ {0}', fa(9)), starsWord(2)];
  S.doors.forEach((d, i) => { if ([0, 7, 12, 21, 33, 39].includes(i)) { const k = t[[0, 7, 12, 21, 33, 39].indexOf(i)]; d.done = true; d.type = k; d.by = 1 + i % 10; d.note = notes[[0, 7, 12, 21, 33, 39].indexOf(i)]; } });
  S.gifts.forEach((g, i) => { if (i < 9) g.owner = 1 + (i * 3) % 10; });
  S.players.forEach((p, i) => { p.stars = (i * 7) % 13; p.picks = i < 4 ? 2 : 1; p.sauces = i % 3; p.shield = i === 2 ? 1 : 0; });
  S.pass = 1; buildQueue(); persist(); render();
});
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// One autopilot step on the top modal. Returns what it did, or null when no modal is open.
function step(page, rng) {
  return page.evaluate(({ r }) => {
    const top = document.getElementById('modals').lastElementChild;
    if (!top) return null;
    // a value that was never filled in shows up as one of these words; no screen of the game should ever carry one
    const junk = /undefined|NaN|\[object /.exec(top.innerText);
    if (junk && !window.__junk && window.reportJunk) { window.__junk = 1; window.reportJunk('a window shows «' + junk[0] + '»: ' + top.innerText.replace(/\s+/g, ' ').slice(0, 160)); }
    // and a line that is there to carry words (a title, a big word, a row of pictures) is never empty
    const hollow = [...top.querySelectorAll('.ctitle, .bigword, .emojis, .bigtext')].find(e => !e.textContent.trim() && !e.children.length);
    if (hollow && !window.__hollow && window.reportJunk) { window.__hollow = 1; window.reportJunk('a window has an empty ' + hollow.className + ': ' + top.innerText.replace(/\s+/g, ' ').slice(0, 160)); }
    const Wd = s => { const i = STRINGS.fa.indexOf(s); return i < 0 ? s : TEXT[i]; };
    // (S is a `let` of the page, not a property of window: asking window.S here once made this check look at nothing)
    if (typeof S !== 'undefined' && S && S.forfeit === 'dares' && (LANG === 'fa' ? /سس/ : /\bsauces?\b/i).test(top.innerText) && !window.__sauce && window.reportJunk) { window.__sauce = 1; window.reportJunk('a window names the sauce on a night without sauce: ' + top.innerText.replace(/\s+/g, ' ').slice(0, 160)); }
    // a screen in another language carries no Persian: the players of such a show have Latin names, so any Persian letter is a sentence left behind
    if (LANG !== 'fa' && /[\u0600-\u06FF]/.test(top.innerText) && !window.__left && window.reportJunk) { window.__left = 1; window.reportJunk('a window in ' + LANG + ' still has Persian on it: ' + (top.innerText.match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 160)); }
    const title = (top.querySelector('.ctitle') || {}).textContent || '';
    const q = s => [...top.querySelectorAll(s)];
    const at = (a, x) => a[Math.min(a.length - 1, Math.floor(x * a.length))];
    const isCard = top.firstElementChild.classList.contains('card');
    const box = q('.vault .gbox:not(:disabled)');
    if (box.length && !top.querySelector('.xbtn')) { at(box, r[0]).click(); return 'vault:' + title; }
    const opts = q('.opts .opt');
    if (opts.length) { at(opts, r[1]).click(); return 'opt:' + title; }
    const cv = top.querySelector('canvas.cv');
    if (cv && !cv.dataset.t) {
      cv.dataset.t = '1';
      const rc = cv.getBoundingClientRect();
      for (let k = 0; k < 5; k++) {
        const o = { bubbles: true, pointerId: 1, clientX: rc.left + 40 + k * 30, clientY: rc.top + 40 };
        cv.dispatchEvent(new PointerEvent('pointerdown', o));
        cv.dispatchEvent(new PointerEvent('pointermove', Object.assign({}, o, { clientX: o.clientX + 60, clientY: o.clientY + 90 })));
        cv.dispatchEvent(new PointerEvent('pointerup', o));
      }
      return 'canvas';
    }
    const acts = q('.acts .btn:not(:disabled)'), grid = q('.pgrid .pbtn:not(:disabled)');
    if (grid.length && !isCard) {
      const confirm = q('.acts .btn').find(b => b.textContent === Wd('تأیید'));
      if (confirm) {
        if (confirm.disabled || r[2] < 0.3) { const free = q('.pgrid .pbtn:not(.on)'); if (free.length) { at(free, r[3]).click(); return 'multi:' + title; } }
        if (!confirm.disabled) { confirm.click(); return 'multi-ok:' + title; }
      }
      const others = acts.filter(b => b !== confirm);
      if (others.length && r[2] > 0.88) { at(others, r[4]).click(); return 'none:' + title; }
      at(grid, r[3]).click(); return 'player:' + title;
    }
    if (grid.length && isCard && !top.dataset.g && acts.length) { top.dataset.g = '1'; const n = Math.floor(r[4] * (grid.length + 1)); for (let k = 0; k < n; k++) { const g = q('.pgrid .pbtn:not(:disabled):not(.on)'); if (g[0]) g[0].click(); } return 'marks:' + n; }
    const inner = q('.mbody .btn:not(:disabled)');
    if (inner.length && r[5] < 0.4) { at(inner, r[6]).click(); return 'inner:' + title; }
    if (acts.length) { const b = at(acts, r[7] < 0.6 ? 0 : r[8]); const t = b.textContent; b.click(); return 'act:' + t; }
    return 'wait';
  }, { r: Array.from({ length: 10 }, rng) });
}
async function drain(page, rng, log, max) {
  for (let i = 0; i < (max || 500); i++) {
    const did = await step(page, rng);
    if (did === null) { await page.waitForTimeout(25); if (await step(page, rng) === null) return true; continue; }
    log.push(did);
    await page.waitForTimeout(did === 'wait' ? 50 : 12);
  }
  return false;
}
const state = page => page.evaluate(() => JSON.parse(JSON.stringify(S)));
const stable = s => JSON.stringify(Object.assign({}, s, { used: null }));

async function playShow(browser, seed, names, opts) {
  opts = opts || {};
  if (ONLY && !ONLY.includes(String(seed))) return;
  const rng = mulberry(seed), log = [];
  const page = await newPage(browser, true);
  await setup(page, names, opts);
  let lateDone = false;
  for (let i = 0; i < 140; i++) {
    const s = await page.evaluate(() => ({ phase: S.phase, q: S.queue.length, pass: S.pass, busy: !!document.getElementById('modals').firstElementChild }));
    if (s.phase === 'done') break;
    if (s.busy) { if (!await drain(page, rng, log)) { fail(`seed ${seed}: stuck; last: ${log.slice(-8).join(' | ')}`); break; } continue; }
    if (opts.late && !lateDone && s.pass === 1 && s.phase === 'board') {
      lateDone = true;
      await (await B(page, '.tools button', 'ابزار')).click(); await (await B(page, '#modals > :last-child button', 'بازیکنِ تازه')).click(); await page.fill('#ask-text', LANG_NOW === 'fa' ? 'مهمانِ دیررس' : 'Late Guest'); await (await B(page, '.acts .btn', 'تأیید')).click();
      continue;
    }
    if (opts.decline && i === 3 && s.phase === 'board') {
      await (await B(page, '.tools button', 'ابزار')).click(); await page.locator('.dir-grid .btn', { hasText: (await W(page, '{0} این نوبت را نمی‌خواهد')).replace('{0}', '').trim() }).click(); await (await B(page, '#modals > :last-child .btn', 'بله، می‌گذرد')).click();
      continue;
    }
    const banner = await page.$('.banner .btn');
    if (banner) { await banner.click(); continue; }
    if (s.phase !== 'board') { fail(`seed ${seed}: idle in phase ${s.phase}`); break; }
    const closed = await page.$$('.door:not(.done)');
    if (!closed.length) { fail(`seed ${seed}: no doors left but the show is not over`); break; }
    // a card that opens a moment late can cover the door: give up quickly and let the next round of the loop deal with it
    await closed[Math.floor(rng() * closed.length)].click({ timeout: 1500 }).catch(() => {});
    await page.waitForTimeout(60);
  }
  const s = await state(page);
  const picks = s.players.map(p => p.picks), gifts = s.players.map(p => s.gifts.filter(g => g.owner === p.id).length);
  if (s.phase !== 'done' || !s.final || !s.final.winner) fail(`seed ${seed}: show did not finish (phase ${s.phase}, pass ${s.pass}/${s.passes}, queue ${s.queue.length}); last: ${log.slice(-6).join(' | ')}`);
  if (new Set(picks).size !== 1 || picks[0] !== s.passes) fail(`seed ${seed}: unequal picks ${picks.join(',')} for ${s.passes} passes`);
  if (s.players.some(p => p.shield < 0 || !Number.isInteger(p.stars))) fail(`seed ${seed}: bad stars or shields`);
  const room = opts.room || 'family', stakes = room === 'kids' ? 'gentle' : opts.stakes || STAKES0[room], forfeit = room === 'kids' ? 'dares' : opts.forfeit || 'sauce';
  if (s.stakes !== stakes) fail(`seed ${seed}: the show ran at «${s.stakes}», wanted «${stakes}»`);
  if (s.audience !== room) fail(`seed ${seed}: the show ran for «${s.audience}», wanted «${room}»`);
  if (room === 'kids') {
    // with children: none of the games that step aside, nobody cut from the race, and no penalty heavier than a star for saying no
    const kid = await page.evaluate(() => ({ came: S.doors.filter(d => d.done && KIDS_OUT.concat(NEEDS_SAUCE).includes(d.type)).map(d => d.type).join(), planned: S.plan.filter(t => KIDS_OUT.concat(NEEDS_SAUCE).includes(t)).join(), out: S.players.filter(p => p.out || p.noDirect).length, cut: S.ev.cut, back: backOut(), clock: pace(60) }));
    if (kid.came || kid.planned) fail(`seed ${seed}: a children's night had ${kid.came || kid.planned}`);
    if (kid.out || kid.cut) fail(`seed ${seed}: on a children's night ${kid.out} players were taken out of the race`);
    if (kid.back !== 1 || kid.clock !== 90) fail(`seed ${seed}: a children's night should cost one star to back out and run a minute as ninety seconds: ${JSON.stringify(kid)}`);
  } else if (!s.ev.cut && s.T > 1 && !opts.rehearsal) fail(`seed ${seed}: a ${room} night should still have its second twist`);
  if (room === 'friends' && await page.evaluate(() => pace(60)) !== 50) fail(`seed ${seed}: among friends a minute should run as fifty seconds`);
  // a night starts from the first pack of its language; an English page in these tests keeps Toronto's time, so it starts from the Canadian pack
  const pack0 = { fa: 'fa-family', en: 'en-canada' }[LANG_NOW];
  if (s.pack !== (opts.pack || pack0) || s.forfeit !== forfeit) fail(`seed ${seed}: the show ran on pack «${s.pack}» with «${s.forfeit}», wanted «${opts.pack || pack0}» and «${forfeit}»`);
  const scr = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, text: document.getElementById('app').innerText }));
  if (scr.lang !== LANG_NOW || scr.dir !== (LANG_NOW === 'fa' ? 'rtl' : 'ltr')) fail(`seed ${seed}: the page says it is in «${scr.lang}», ${scr.dir}; the show was started in «${LANG_NOW}»`);
  if (LANG_NOW !== 'fa' && /[\u0600-\u06FF]/.test(scr.text)) fail(`seed ${seed}: the board of a show in ${LANG_NOW} still has Persian on it: ` + (scr.text.match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 120));
  if (s.forfeit === 'dares') {
    const sauce = await page.evaluate(() => ({ plan: S.plan.filter(t => NEEDS_SAUCE.includes(t)).join(), board: (LANG === 'fa' ? /سس/ : /\bsauces?\b/i).test(document.getElementById('app').innerText), done: S.players.reduce((a, p) => a + p.sauces, 0) }));
    if (sauce.plan || sauce.board) fail(`seed ${seed}: a night without sauce still had ${sauce.plan ? 'the games ' + sauce.plan : 'the word on the board'}`);
  }
  const look = await page.evaluate(() => ({ html: document.documentElement.dataset.theme, sub: BRAND.sub, want: occasion(), tribes: DATA.tribes.map(t => t.name).join(), themed: THEME().tribes.map(t => t.name).join() }));
  if (!s.theme || look.html !== s.theme || (opts.theme && s.theme !== opts.theme)) fail(`seed ${seed}: the show ended in theme «${look.html}», state says «${s.theme}», wanted «${opts.theme || 'the date\'s'}»`);
  if (look.tribes !== look.themed || look.sub !== look.want || (opts.occasion && look.sub !== opts.occasion)) fail(`seed ${seed}: the theme's words did not follow it: ${JSON.stringify(look)}`);
  if (s.stakes === 'bold' && s.players.some(p => p.shield > 0)) fail(`seed ${seed}: a shield was handed out on a night without shields`);
  if (!s.t1 || s.t1 < s.t0 || !s.log || s.log.length !== s.played || s.log.some(x => !(x.ms >= 0))) fail(`seed ${seed}: the show did not record its time (${s.log && s.log.length} durations for ${s.played} doors)`);
  await page.evaluate(() => { closeAllModals(); showCredits(); });
  const credits = await page.textContent('.credits');
  if (!credits.includes(await W(page, 'طولِ شب'))) fail(`seed ${seed}: the closing screen does not show how long the night took`);
  if (LANG_NOW !== 'fa' && /[\u0600-\u06FF]/.test(credits)) fail(`seed ${seed}: the closing screen of a show in ${LANG_NOW} still has Persian on it`);
  if (s.players.some(p => p.exempt && p.sauces > 0)) fail(`seed ${seed}: a sauce-free player was given sauce`);
  // the two gentler levels promise that nobody goes home empty-handed; the third promises nothing
  if (s.stakes !== 'bold' && s.gifts.length >= s.players.length && gifts.some(g => g === 0)) fail(`seed ${seed}: someone ended with no gift at «${s.stakes}»: ${gifts.join(',')}`);
  const opened = s.doors.filter(d => d.done).length;
  if (opened > s.players.reduce((a, p) => a + p.picks, 0)) fail(`seed ${seed}: more doors opened than picks`);
  console.log(`seed ${seed} (${LANG_NOW}): ${names.length}${opts.late ? '+1' : ''} players, ${s.passes} passes, ${opened}/${s.wall} doors, picks each ${picks[0]}, sauces ${s.players.reduce((a, p) => a + p.sauces, 0)}, gifts ${gifts.join('')}, stakes ${s.stakes}, room ${s.audience}, theme ${s.theme}, pack ${s.pack}, ${s.forfeit}, lowest ${Math.min(...s.players.map(p => p.stars))} stars, swap ${s.ev.swap} cut ${s.ev.cut}, steps ${log.length}`);
  await page.context().close();
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.CHROME_NO_SANDBOX ? ['--no-sandbox'] : [] });

if ((MODE === 'all' || MODE === 'shows') && RUN.includes('fa')) {
  await playShow(browser, 1, NAMES.slice(0, 8), { stakes: 'gentle', theme: 'christmas' });
  await playShow(browser, 2, NAMES.slice(0, 10), { theme: 'newyear' });
  await playShow(browser, 3, NAMES.slice(0, 11), { stakes: 'bold', theme: 'nowruz' });
  await playShow(browser, 4, NAMES.slice(0, 10), { full: true, stakes: 'bold', theme: 'yalda' });
  await playShow(browser, 5, NAMES.slice(0, 10), { late: true, decline: true, stakes: 'gentle', theme: 'party', occasion: 'تولدِ مینا' });
  await playShow(browser, 6, NAMES.slice(0, 9), { passes: 2, pack: 'fa-bahar' });
  await playShow(browser, 7, NAMES.slice(0, 12), { stakes: 'bold', forfeit: 'dares' });
  await playShow(browser, 8, NAMES.slice(0, 5), { wall: 24, stakes: 'gentle' });
  await playShow(browser, 9, NAMES.slice(0, 6), { passes: 2, stakes: 'bold', forfeit: 'dares', pack: 'fa-bahar' });
  // the three Canadian themes, on a Persian screen
  await playShow(browser, 10, NAMES.slice(0, 6), { passes: 2, theme: 'canadaday' });
  await playShow(browser, 11, NAMES.slice(0, 5), { passes: 2, theme: 'thanksgiving', stakes: 'gentle' });
  await playShow(browser, 12, NAMES.slice(0, 9), { passes: 2, theme: 'aurora', forfeit: 'dares' });
  // the room: children at the table, and friends (who may lower the stakes they start from)
  await playShow(browser, 13, NAMES.slice(0, 9), { room: 'kids', theme: 'newyear' });
  await playShow(browser, 14, NAMES.slice(0, 6), { room: 'kids', passes: 2, pack: 'fa-bahar', late: true });
  await playShow(browser, 15, NAMES.slice(0, 10), { room: 'friends', theme: 'party' });
  await playShow(browser, 16, NAMES.slice(0, 7), { room: 'friends', passes: 2, stakes: 'fair', forfeit: 'dares' });
}
if ((MODE === 'all' || MODE === 'shows') && RUN.includes('en')) {
  // English: both packs, every Canadian theme, with and without sauce, a late guest and a turn given up
  LANG_NOW = 'en';
  await playShow(browser, 21, NAMES_EN.slice(0, 8), { stakes: 'gentle', theme: 'canadaday' });
  await playShow(browser, 22, NAMES_EN.slice(0, 10), { theme: 'thanksgiving', pack: 'en-family' });
  await playShow(browser, 23, NAMES_EN.slice(0, 11), { stakes: 'bold', theme: 'aurora', forfeit: 'dares' });
  await playShow(browser, 24, NAMES_EN.slice(0, 10), { full: true, late: true, decline: true, theme: 'newyear' });
  await playShow(browser, 25, NAMES_EN.slice(0, 6), { passes: 2, theme: 'party', occasion: 'Mina\'s birthday', pack: 'en-family', forfeit: 'dares' });
  await playShow(browser, 26, NAMES_EN.slice(0, 9), { passes: 2, theme: 'nowruz', stakes: 'bold' });
  // the room, in English, on both packs
  await playShow(browser, 27, NAMES_EN.slice(0, 9), { room: 'kids', theme: 'aurora' });
  await playShow(browser, 28, NAMES_EN.slice(0, 6), { room: 'kids', passes: 2, pack: 'en-family', late: true });
  await playShow(browser, 29, NAMES_EN.slice(0, 10), { room: 'friends', theme: 'newyear' });
  await playShow(browser, 30, NAMES_EN.slice(0, 7), { room: 'friends', passes: 2, stakes: 'fair', pack: 'en-family' });
  LANG_NOW = 'fa';
}

if (MODE === 'all' || MODE === 'types') for (const lang of RUN) {
  LANG_NOW = lang;
  const page = await newPage(browser, true);
  await setup(page, CAST[lang].slice(0, 10));
  const types = await page.evaluate(() => Object.keys(TYPES)), explained = {}, empty = await W(page, 'این در امشب خالی بود');
  let n = 0;
  for (const t of types) for (const seed of [11, 12, 13]) {
    const rng = mulberry(seed * 31 + n++), log = [];
    const open = await page.evaluate(k => {
      playCard(k, 0);
      const c = document.querySelector('.modal.card'), top = document.getElementById('modals').lastElementChild, ex = c.querySelector('.example');
      return { own: top.firstElementChild === c, title: c.querySelector('.ctitle').textContent, rules: c.querySelectorAll('.rules li').length, ex: ex && !ex.hidden ? ex.querySelector('.ex-text').textContent : '' };
    }, t);
    if (open.own && open.title && open.title !== empty) {
      explained[t] = true;
      if (open.rules < 2) fail(`type ${t}: opens with ${open.rules} rule line(s); every game needs at least two`);
      if (open.ex.length < 15) fail(`type ${t}: opens without a worked example`);
    }
    if (!await drain(page, rng, log, 600)) { fail(`type ${t}: stuck; last: ${log.slice(-8).join(' | ')}`); await page.evaluate(() => { closeAllModals(); if (TX) rollback(); }); }
  }
  const s = await state(page);
  if (s.players.some(p => p.shield < 0 || (p.exempt && p.sauces))) fail('types run: bad player state');
  if (s.players.some(p => p.picks !== 0)) fail('types run: free play consumed picks');
  const never = types.filter(t => !explained[t] && !['move', 'queue', 'transfer', 'exile'].includes(t));   // these four need something to act on, which free play at the very start lacks
  if (never.length) fail('types run: the opening of these games was never seen: ' + never.join(', '));
  console.log(`types run (${lang}): ${types.length} card types x3 played as free play; ${Object.keys(explained).length} openings checked for rules and an example`);
  await page.context().close();
  // once more on a night without hot sauce: every game but the three about the sauce itself, and no window may name the sauce
  const dry = await newPage(browser, true);
  await setup(dry, CAST[lang].slice(0, 10), { forfeit: 'dares' });
  const stay = await dry.evaluate(() => Object.keys(TYPES).filter(k => !NEEDS_SAUCE.includes(k)));
  for (const [k, t] of stay.entries()) {
    await dry.evaluate(x => { playCard(x, 0); }, t);
    const log = [];
    if (!await drain(dry, mulberry(900 + k), log, 600)) { fail(`type ${t} without sauce: stuck; last: ${log.slice(-8).join(' | ')}`); await dry.evaluate(() => { closeAllModals(); if (TX) rollback(); }); }
  }
  // the wheel from the tools: a dare is shown and can be done
  await dry.evaluate(() => { begin(); sauceFor(S.players[1].id).then(() => { commit(); render(); }); });
  await dry.waitForSelector('.wheelm'); await ready(dry); await dry.locator('.wheelm .btn').first().click(); await dry.waitForSelector('.w-level'); await ready(dry); await dry.locator('.wheelm .btn').first().click();
  await dry.waitForSelector('.dare');
  const dare = await dry.evaluate(() => ({ text: document.querySelector('.dare').textContent, list: DATA.forfeits, all: document.getElementById('modals').innerText }));
  if (!dare.list.includes(dare.text) || (lang === 'fa' ? /سس|خلال/ : /\bsauces?\b|toothpick/i).test(dare.all) || !dare.all.includes(await W(dry, 'انجام داد!'))) fail('without sauce: the wheel should show one dare from the pack and a button to say it was done: ' + dare.all.replace(/\s+/g, ' ').slice(0, 200));
  console.log(`without hot sauce (${lang}): ${stay.length} games played once each, the wheel hands out dares`);
  await dry.context().close();
  // a children's table: every game that does not step aside, once, on the children's own lists and clocks
  const kid = await newPage(browser, true);
  await setup(kid, CAST[lang].slice(0, 10), { room: 'kids' });
  const kidTypes = await kid.evaluate(() => Object.keys(TYPES).filter(k => !aside().includes(k)));
  if (kidTypes.length !== types.length - 13) fail(`children's table (${lang}): ${kidTypes.length} games stay; thirteen of ${types.length} should step aside`);
  const lists = await kid.evaluate(() => { const a = PACKS[S.pack].aud.kids; return { same: Object.keys(a).every(k => DATA[k] === a[k]), n: Object.keys(a).length, forfeits: a.forfeits, clock: [pace(30), pace(60)], sec: fa(pace(30)) }; });
  if (!lists.same || lists.n < 10) fail(`children's table (${lang}): the games should be drawing from the pack's lists for children (${lists.n} of them)`);
  if (lists.clock.join() !== '45,90') fail(`children's table (${lang}): clocks should run half as long again: ${lists.clock}`);
  // a timed card says the children's time, not the family's
  await kid.evaluate(() => { playCard('poker', 0); });
  const said = await kid.evaluate(() => document.querySelector('.modal.card').innerText);
  if (!said.includes(lists.sec)) fail(`children's table (${lang}): the straight-face card should give ${lists.sec} seconds: ` + said.replace(/\s+/g, ' ').slice(0, 160));
  await kid.evaluate(() => { closeAllModals(); if (TX) rollback(); });
  for (const [k, t] of kidTypes.entries()) {
    await kid.evaluate(x => { playCard(x, 0); }, t);
    const log = [];
    if (!await drain(kid, mulberry(1300 + k), log, 600)) { fail(`type ${t} at a children's table: stuck; last: ${log.slice(-8).join(' | ')}`); await kid.evaluate(() => { closeAllModals(); if (TX) rollback(); }); }
  }
  // the wheel: a dare from the children's list, and saying no costs one star, not three
  const before = await kid.evaluate(() => { const p = S.players[1]; begin(); sauceFor(p.id).then(() => { commit(); render(); }); return p.stars; });
  await kid.waitForSelector('.wheelm'); await ready(kid); await kid.locator('.wheelm .btn').first().click(); await kid.waitForSelector('.w-level'); await ready(kid); await kid.locator('.wheelm .btn').first().click();
  await kid.waitForSelector('.dare'); await ready(kid);
  const kd = await kid.evaluate(() => ({ text: document.querySelector('.dare').textContent, all: document.getElementById('modals').innerText }));
  if (!lists.forfeits.includes(kd.text)) fail(`children's table (${lang}): the wheel's dare should come from the children's list: «${kd.text}»`);
  if ((lang === 'fa' ? /سس|خلال/ : /\bsauces?\b|toothpick/i).test(kd.all)) fail(`children's table (${lang}): the wheel names the sauce: ` + kd.all.replace(/\s+/g, ' ').slice(0, 160));
  await (await B(kid, '#modals > :last-child .btn', 'جا زد (یک ستاره جریمه)')).click();
  await kid.waitForFunction(() => !document.getElementById('modals').firstElementChild);
  const after = await kid.evaluate(() => S.players[1].stars);
  if (after !== before - 1) fail(`children's table (${lang}): saying no to a dare should cost one star; it went from ${before} to ${after}`);
  const ks = await state(kid);
  if (ks.players.some(p => p.exempt && p.sauces) || ks.players.some(p => p.out || p.noDirect)) fail(`children's table (${lang}): a guest who sits out was sent to the wheel, or someone was taken out of the race`);
  console.log(`children's table (${lang}): ${kidTypes.length} games played once each on the children's lists; the wheel gives a child's dare and saying no costs one star`);
  await kid.context().close();
  // among friends: the games whose words change, twice each, and a shorter clock
  const fr = await newPage(browser, true);
  await setup(fr, CAST[lang].slice(0, 10), { room: 'friends', forfeit: 'dares' });
  const fl = await fr.evaluate(() => { const a = PACKS[S.pack].aud.friends; return { same: Object.keys(a).every(k => DATA[k] === a[k]), forfeits: DATA.forfeits, base: PACKS[S.pack].lists.forfeits, clock: [pace(30), pace(60)], stakes: S.stakes, sec: fa(pace(30)) }; });
  if (!fl.same || fl.clock.join() !== '25,50' || fl.stakes !== 'bold') fail(`friends (${lang}): the friends' lists, shorter clocks and top stakes should be in force: ${JSON.stringify({ same: fl.same, clock: fl.clock, stakes: fl.stakes })}`);
  if (fl.forfeits.join() === fl.base.join()) fail(`friends (${lang}): the wheel should have bolder dares than the family's`);
  await fr.evaluate(() => { playCard('poker', 0); });
  const fsaid = await fr.evaluate(() => document.querySelector('.modal.card').innerText);
  if (!fsaid.includes(fl.sec)) fail(`friends (${lang}): the straight-face card should give ${fl.sec} seconds`);
  await fr.evaluate(() => { closeAllModals(); if (TX) rollback(); });
  let fk = 0;
  for (const t of ['dare', 'likely', 'five', 'yesno', 'truths', 'duel']) for (const seed of [1, 2]) {
    await fr.evaluate(x => { playCard(x, 0); }, t);
    const log = [];
    if (!await drain(fr, mulberry(1500 + seed * 7 + fk++), log, 600)) { fail(`type ${t} among friends: stuck; last: ${log.slice(-8).join(' | ')}`); await fr.evaluate(() => { closeAllModals(); if (TX) rollback(); }); }
  }
  console.log(`friends (${lang}): the six games whose words change played twice each; clocks ${fl.clock.join(' and ')} for 30 and 60`);
  await fr.context().close();
  LANG_NOW = 'fa';
}

if (MODE === 'all' || MODE === 'checks') {
  // --- plan and estimate ---
  {
    const page = await newPage(browser, true);
    for (const [n, picks] of [[8, 24], [10, 30], [11, 33]]) {
      const r = await page.evaluate(k => buildPlan(k, 3, 90, true), n);
      if (r.plan.length !== picks) fail(`plan for ${n} players has ${r.plan.length} items, wanted ${picks}`);
      const unknown = await page.evaluate(p => p.filter(t => !TYPES[t]), r.plan);
      if (unknown.length) fail('plan names cards that do not exist: ' + unknown.join(','));
    }
    // setup: the warning clears as soon as the roster is valid, and tribes follow the head count
    await page.fill('#names', 'الف\nب');
    if (!await page.isDisabled('#start-draw')) fail('setup: start is enabled with two names');
    await page.fill('#names', NAMES.slice(0, 8).join('\n'));
    if (await page.isDisabled('#start-draw') || (await page.textContent('.warn')).trim()) fail('setup: warning did not clear for a valid roster');
    if (!(await page.textContent('.facts')).includes('دو قبیله')) fail('setup: eight players should show two tribes');
    await page.fill('#names', NAMES.slice(0, 9).join('\n'));
    if (!(await page.textContent('.facts')).includes('سه قبیله')) fail('setup: nine players should show three tribes');
    // the wall sizes itself to the table, can be stepped by hand, and hands back to «خودکار»
    const walls = await page.evaluate(() => [8, 15, 24, 27, 30, 33, 39, 48].map(p => wallFor(p)));
    if (walls.join() !== '12,20,32,36,40,45,50,50') fail('wall sizes for 8..48 choices: ' + walls);
    const wallNow = () => page.evaluate(() => [wallOf(DRAFT, parseNames(DRAFT.text).length), DRAFT.wall, document.getElementById('n-wall').textContent]);
    let wv = await wallNow();
    if (wv[0] !== 36 || wv[1] !== 0 || !wv[2].includes('۳۶')) fail('nine players at three choices should size the wall to 36: ' + wv);
    await page.locator('.field:has(#n-wall) .btn', { hasText: 'بیشتر' }).click(); wv = await wallNow();
    if (wv[0] !== 40 || wv[1] !== 40) fail('stepping the wall up by hand: ' + wv);
    await page.locator('.field:has(#n-wall) .btn', { hasText: 'خودکار' }).click(); wv = await wallNow();
    if (wv[0] !== 36 || wv[1] !== 0) fail('handing the wall back to automatic: ' + wv);
    for (let i = 0; i < 12; i++) await page.locator('.field:has(#n-wall) .btn', { hasText: 'کمتر' }).click();
    if (!await page.isDisabled('#start-draw') || !(await page.textContent('.warn')).includes('دیوار')) fail('a wall smaller than the choices must block the start');
    await page.locator('.field:has(#n-wall) .btn', { hasText: 'خودکار' }).click();
    await page.fill('#names', Array.from({ length: 17 }, (_, i) => 'بازیکن ' + (i + 1)).join('\n'));
    if (!await page.isDisabled('#start-draw')) fail('seventeen players at three choices need 51 doors and must be refused');
    await page.click('text=دو بار');
    if (await page.isDisabled('#start-draw')) fail('seventeen players at two choices should fit');
    await page.click('text=سه بار');
    await page.fill('#names', NAMES.slice(0, 9).join('\n'));
    const text = await page.textContent('.setup');
    for (const w of ['تبعید', 'شورای حذف', 'جاسوس', 'کیستم', 'پنجم', 'یازدهم', 'حراج']) if (text.includes(w)) fail('setup screen spoils: ' + w);
    // a draft saved by the first night's build carries a fixed wall nobody chose: it comes back on «خودکار». A wall set by hand in this build is kept.
    await page.evaluate(() => store(DKEY, { text: 'الف\nب\nپ\nت\nث', exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 40, minutes: 90, mix: 'short', rehearsal: false }));
    await page.reload(); await page.waitForSelector('#names');
    wv = await wallNow();
    if (wv[0] !== 20 || wv[1] !== 0) fail('a draft from the first build should come back with an automatic wall: ' + wv);
    await page.locator('.field:has(#n-wall) .btn', { hasText: 'بیشتر' }).click();
    await page.reload(); await page.waitForSelector('#names');
    wv = await wallNow();
    if (wv[0] !== 24 || wv[1] !== 24) fail('a wall set by hand should survive a reload: ' + wv);
    await page.context().close();
  }
  // --- recovery: cancel, undo, reload, double input, keys ---
  {
    const page = await newPage(browser, true);
    await setup(page, NAMES.slice(0, 10));
    await page.evaluate(() => { S.plan.splice(0, 3, 'who', 'who', 'who'); persist(); });   // the order is random now; pin the cards this check needs
    const before = stable(await state(page));
    // double click on a door opens exactly one card
    await page.locator('.door').nth(4).dblclick();
    await page.waitForSelector('.card');
    if (await page.locator('.modal-wrap').count() !== 1) fail('double click on a door opened more than one card');
    // Enter advances the talk stage; in the live stage Enter and digits do nothing, Space scores
    await ready(page);
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-phase="live"]');
    if (!await page.isVisible('.live-flag')) fail('live stage does not show the operator flag');
    await page.keyboard.press('Enter'); await page.keyboard.press('1'); await page.keyboard.press('2');
    await page.waitForTimeout(40);
    if (!await page.$('[data-phase="live"]')) fail('Enter or a digit ended a live round');
    // closing the card mid-round puts everything back
    await page.click('.card .xbtn');
    await page.waitForTimeout(40);
    if (stable(await state(page)) !== before) fail('cancelling a card left changes behind');
    if (await page.evaluate(() => !!TX)) fail('a transaction stayed open after cancel');
    // play it through with Space, then one undo reverts the whole door
    await page.locator('.door').nth(4).click();
    await page.waitForSelector('.card'); await ready(page);
    await page.keyboard.press('Enter'); await page.waitForSelector('[data-phase="live"]');
    await page.keyboard.down('Space'); await page.keyboard.up('Space');
    await page.waitForTimeout(60);
    await drain(page, mulberry(5), []);
    const after = await state(page);
    if (after.played !== 1 || after.players[0].picks !== 1 || after.players[0].stars !== 3) fail('Space did not score the round: ' + JSON.stringify({ played: after.played, picks: after.players[0].picks, stars: after.players[0].stars }));
    await page.click('.tools >> text=برگرد');
    if (stable(await state(page)) !== before) fail('one undo did not revert the whole door');
    // reload in the middle of a card: back at the checkpoint, nothing half-applied
    await page.locator('.door').nth(7).click();
    await page.waitForSelector('.card'); await ready(page);
    await page.keyboard.press('Enter'); await page.waitForSelector('[data-phase="live"]');
    await page.reload(); await page.waitForSelector('.wall');
    if (stable(await state(page)) !== before) fail('reload during a card did not return to the checkpoint');
    // a held key repeats: it must count once
    await page.evaluate(() => { playCard('charades', 0); });
    await drain(page, () => 0, [], 2);
    await page.waitForSelector('[data-phase="live"]');
    await page.evaluate(() => { for (let i = 0; i < 6; i++) document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', repeat: i > 0, bubbles: true })); });
    if (!(await page.textContent('.count')).includes('۱')) fail('a held Space counted more than once: ' + await page.textContent('.count'));
    await page.click('.card .xbtn');
    // a skip never counts, and a mouse click followed by a key press counts once each: P, P, click, P, Space must read two
    await page.evaluate(() => { playCard('charades', 0); });
    await drain(page, () => 0, [], 2);
    await page.waitForSelector('[data-phase="live"]');
    await page.keyboard.press('KeyP'); await page.keyboard.press('KeyP');
    await page.locator('.pad .btn.primary').click();
    await page.keyboard.press('KeyP'); await page.keyboard.press('Space');
    await page.waitForTimeout(40);
    if (!(await page.textContent('.count')).includes('۲')) fail('skip and right were not counted apart: ' + await page.textContent('.count'));
    await page.click('.card .xbtn');
    // star transfer with the second reveal: 5, 1, 4 and a move of 3 must end 2, 6, 2; undo restores all three
    await page.evaluate(() => { S.players[1].stars = 5; S.players[2].stars = 1; S.players[0].stars = 4; S.victim = 0; persist(); });
    const b2 = stable(await state(page));
    await page.evaluate(() => { playCard('transfer', 0); });
    await page.click('text=دهنده را انتخاب کن');
    await page.locator('.pbtn', { hasText: NAMES[1] }).click();
    await page.locator('.pbtn', { hasText: NAMES[2] }).click();
    await page.click('.acts >> text=تأیید');
    await page.click('text=کارمزد را نشان بده');
    await page.waitForTimeout(40);
    const st = (await state(page)).players.slice(0, 3).map(p => p.stars).join(',');
    if (st !== '2,5,1' && st !== '2,2,6') { /* order is actor, donor, recipient */ }
    const s3 = await state(page);
    if (s3.players[1].stars !== 2 || s3.players[2].stars !== 6 || s3.players[0].stars !== 2) fail('transfer maths wrong: donor ' + s3.players[1].stars + ' recipient ' + s3.players[2].stars + ' actor ' + s3.players[0].stars);
    await page.click('.acts >> text=ادامه');
    await page.waitForTimeout(40);
    await page.click('.tools >> text=برگرد');
    if (stable(await state(page)) !== b2) fail('undo did not restore the three balances after a transfer');
    // gift reserve: with as many free boxes as empty-handed players, someone who already has one gets stars instead
    await page.evaluate(() => { S.gifts.forEach((g, i) => { g.owner = i < 8 ? 1 : null; }); persist(); });
    const can = await page.evaluate(() => [canGrant(1), canGrant(2), canTake(1, 2)]);
    if (can[0] !== false || can[1] !== true) fail('gift reserve check is wrong: ' + JSON.stringify(can));
    // private desk needs a second, deliberate step; the safe tools never name what is coming
    await page.click('.tools >> text=ابزار');
    const toolsText = await page.textContent('.dir');
    if (/درِ بعدی:/.test(toolsText)) fail('safe tools preview upcoming content');
    await page.click('text=پشتِ صحنه (خصوصی)');
    if (await page.$('.dir')) fail('private desk opened without the interstitial');
    await ready(page);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(40);
    if (await page.$('.dir')) fail('Enter on the interstitial opened the private desk');
    await page.context().close();
  }
  // --- the briefing, the rules of a game seen twice, the standings spotlight, recorded time ---
  {
    const faN = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
    const page = await newPage(browser, true);
    await setup(page, NAMES.slice(0, 10), { brief: true });
    await page.waitForSelector('.modal.brief');
    const kick = () => page.textContent('.modal.brief .kicker');
    const s0 = await state(page);
    if (s0.briefed !== false) fail('briefing: a new show should start unbriefed');
    if (!(await kick()).includes('۱ از ۵')) fail('briefing: should open on its first page: ' + await kick());
    const seen = [];
    const next = async label => { seen.push(await page.textContent('.modal.brief')); await ready(page); await page.click('.modal.brief >> text=' + label); };
    await next('بعدی'); await next('بعدی');
    await page.reload(); await page.waitForSelector('.wall');
    if (await page.$('.modal.brief')) fail('briefing: a reload should not open a window by itself');
    await page.click('.banner >> text=ادامه‌ی راهنما'); await page.waitForSelector('.modal.brief');
    if (!(await kick()).includes('۳ از ۵')) fail('briefing: after a reload it should resume on the page it was on: ' + await kick());
    await next('قبلی');
    if (!(await kick()).includes('۲ از ۵')) fail('briefing: «قبلی» should go back a page');
    await next('بعدی'); await next('بعدی'); await next('بعدی'); await next('برویم سرِ درِ اول!');
    await page.waitForFunction(() => !document.querySelector('.modal.brief'));
    const all = seen.join(' ');
    for (const n of [s0.wall, s0.passes, s0.gifts.length, s0.sauceMax, s0.wall - 30]) if (!all.includes(faN(n))) fail('briefing: the night\'s own number ' + n + ' is missing');
    for (const w of ['تبعید', 'شورای حذف', 'جاسوس', 'کیستم', 'حراج', 'پیچش']) if (all.includes(w)) fail('briefing spoils: ' + w);
    if (!all.includes('اختیاری')) fail('briefing: it must say that sauce is voluntary');
    if ((await state(page)).briefed !== true || await page.$('.banner')) fail('briefing: finishing it should mark the show briefed and clear the banner');
    await page.reload(); await page.waitForSelector('.wall');
    if (await page.$('.banner')) fail('briefing: it should not be offered again after it was finished');
    // skipping, and a door opened while it is pending
    await page.click('.tools >> text=ابزار'); await page.click('text=بازیِ جدید از صفحه‌ی اول'); await ready(page); await page.click('text=بله، از اول');
    await page.click('#start-draw'); await page.waitForSelector('.tribes-view'); await page.click('text=شروعِ مسابقه'); await page.waitForSelector('.modal.brief');
    await page.reload(); await page.waitForSelector('.banner');
    await page.evaluate(() => { S.plan.splice(0, 2, 'gold', 'gold'); persist(); });
    await page.locator('.door').nth(0).click(); await page.waitForSelector('.modal.card');
    if ((await state(page)).briefed !== true) fail('briefing: opening a door means the table skipped it');
    // the first time a game opens, its example is on show; the second time it is folded away
    const ex = () => page.evaluate(() => { const e = document.querySelector('.modal.card .example'); return e ? { hidden: e.hidden, again: !!document.querySelector('.modal.card .ex-row .btn') } : null; });
    let e1 = await ex();
    if (!e1 || e1.hidden || e1.again) fail('rules: the first time, the example should be showing: ' + JSON.stringify(e1));
    if (!await drain(page, mulberry(5), [], 200)) fail('rules: the gift card did not finish');
    await page.locator('.door:not(.done)').nth(0).click(); await page.waitForSelector('.modal.card');
    e1 = await ex();
    if (!e1 || !e1.hidden || !e1.again) fail('rules: the second time tonight, the example should be folded away: ' + JSON.stringify(e1));
    await ready(page); await page.click('.modal.card .ex-row .btn');
    if ((await ex()).hidden) fail('rules: «نمونه را دوباره ببینیم» should show the example');
    if (!await drain(page, mulberry(6), [], 200)) fail('rules: the second gift card did not finish');
    const s1 = await state(page);
    if (s1.log.length !== 2 || s1.log.some(x => x.t !== 'gold' || !(x.ms >= 0)) || s1.seen.gold !== 2) fail('time: each finished card should leave its duration: ' + JSON.stringify(s1.log));
    // the end of a round: the standings come first, alone, and can be read from the sofa
    await page.evaluate(() => { const keep = S.queue[0]; S.players.forEach((p, i) => { if (p.id !== keep) p.picks = 1; p.stars = (i * 5) % 9; }); S.queue = [keep]; S.plan[S.played] = 'gold'; persist(); render(); });
    await page.locator('.door:not(.done)').nth(0).click(); await page.waitForSelector('.modal.card');
    for (let i = 0; i < 60 && !await page.$('.modal.spotm'); i++) { await step(page, mulberry(70 + i)); await page.waitForTimeout(20); }
    const spot = () => page.evaluate(() => {
      const m = document.querySelector('.modal.spotm'), w = m.parentElement, names = [...m.querySelectorAll('.sp-n')];
      return { alone: document.getElementById('modals').children.length, kicker: m.querySelector('.kicker').textContent, rows: names.length, name: Math.min(...names.map(n => n.getBoundingClientRect().height)),
        fits: w.scrollHeight <= w.clientHeight + 1 && w.scrollWidth <= w.clientWidth + 1, clipped: names.filter(n => n.scrollWidth > n.clientWidth + 1).length };
    });
    if (!await page.$('.modal.spotm')) fail('standings: the spotlight did not appear at the end of the round');
    else {
      let sp = await spot();
      if (sp.alone !== 1) fail('standings: the spotlight must come before anything else at the end of a round');
      if (!sp.kicker.includes('پایانِ دورِ ۱')) fail('standings: wrong heading: ' + sp.kicker);
      if (sp.rows !== 10) fail('standings: ' + sp.rows + ' players listed, wanted 10');
      if (sp.name < 40) fail('standings: names are ' + Math.round(sp.name) + ' px tall at 1920x1080; the sofa needs 40');
      for (const [w, h] of [[1280, 720], [1920, 1080], [5120, 1440]]) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(60);
        sp = await spot();
        if (!sp.fits || sp.clipped) fail(`standings at ${w}x${h}: ${JSON.stringify(sp)}`);
        if (w === 1920) await shot(page, 'standings-1920');
      }
      await page.setViewportSize({ width: 1920, height: 1080 });
    }
    await page.context().close();
    // sixteen players: still readable, and one press away at any time
    const big = await newPage(browser, true);
    await setup(big, Array.from({ length: 16 }, (_, i) => 'بازیکنِ ' + faN(i + 1)), { passes: 2 });
    await big.click('.tools >> text=جدول'); await big.waitForSelector('.modal.spotm');
    const sp16 = await big.evaluate(() => { const m = document.querySelector('.modal.spotm'), w = m.parentElement, n = [...m.querySelectorAll('.sp-n')]; return { rows: n.length, name: Math.min(...n.map(x => x.getBoundingClientRect().height)), fits: w.scrollHeight <= w.clientHeight + 1 }; });
    if (sp16.rows !== 16 || sp16.name < 30 || !sp16.fits) fail('standings for sixteen players: ' + JSON.stringify(sp16));
    await big.context().close();
  }
  // --- penalties below zero, spending needs stars, the door owner's stake, the stakes setting ---
  {
    const page = await newPage(browser, true);
    // the first screen says what the chosen level means, and names nothing that is coming
    await page.fill('#names', NAMES.slice(0, 10).join('\n'));
    const lines = [];
    for (const name of ['ملایم', 'جدی', 'بی‌رحم']) { await page.locator('.fmt .btn', { hasText: name }).click(); lines.push(await page.textContent('#stakes-line')); }
    if (new Set(lines).size !== 3 || lines.some(t => !t.includes('اختیاری'))) fail('stakes: each level needs its own description, and each must say that sauce is voluntary');
    for (const w of ['سپر', 'دزد', 'تبعید', 'جاسوس']) if (lines.join(' ').includes(w)) fail('stakes: the first screen names «' + w + '»');
    await page.locator('.fmt .btn', { hasText: 'جدی' }).click();
    await page.fill('#names', '');
    await setup(page, NAMES.slice(0, 10));
    const top = sel => page.locator('#modals > :last-child ' + sel);
    const press = async text => { await ready(page); await top('button').filter({ hasText: text }).first().click(); };
    const pick = async name => { await ready(page); await top('.pbtn').filter({ hasText: name }).first().click(); };
    const door = async type => { await page.evaluate(t => { S.players.forEach(p => { p.exempt = false; }); S.plan[S.played] = t; persist(); }, type); await page.locator('.door:not(.done)').first().click(); await page.waitForSelector('.modal.card .ctitle'); await ready(page); return page.evaluate(() => { const p = turnP(); return { id: p.id, name: p.name, stars: p.stars, tribe: p.tribe }; }); };
    const starsOf = id => page.evaluate(i => P(i).stars, id);
    const idle = () => page.waitForFunction(() => !document.getElementById('modals').firstElementChild);
    // a penalty always counts: three off one star is minus two, and the board and the spotlight show the minus
    const p0 = await page.evaluate(() => { const p = turnP(); p.stars = 1; persist(); render(); addStars(p.id, -3); return { id: p.id, name: p.name }; });
    if (await starsOf(p0.id) !== -2) fail('stars: three off one star should leave minus two, got ' + await starsOf(p0.id));
    const shown = await page.evaluate(n => [...document.querySelectorAll('.prow')].find(r => r.querySelector('.p-name').textContent.startsWith(n)).querySelector('.p-stars').textContent, p0.name);
    if (!/\u2212۲/.test(shown)) fail('stars: the board should show minus two with a minus sign: ' + JSON.stringify(shown));
    await page.click('.tools >> text=جدول'); await page.waitForSelector('.modal.spotm');
    const inSpot = await page.evaluate(n => [...document.querySelectorAll('.spot-t li')].find(r => r.querySelector('.sp-n').textContent === n).querySelector('.sp-s').textContent, p0.name);
    if (!/\u2212۲/.test(inSpot)) fail('stars: the spotlight should show minus two: ' + JSON.stringify(inSpot));
    await press('بستن'); await idle();
    // refusing a forfeit is always possible, and its price counts below zero too
    await page.evaluate(id => { P(id).stars = 0; persist(); begin(); sauceFor(id).then(() => { commit(); render(); }); }, p0.id);
    await press('بچرخان!'); await page.waitForSelector('.w-level'); await press('ادامه'); await press('جا زد');   // the wheel lands by itself
    await idle();
    if (await starsOf(p0.id) !== -3) fail('stars: backing out at zero should leave minus three, got ' + await starsOf(p0.id));
    // spending needs stars in hand: no paying to pass with one star
    await page.evaluate(() => { turnP().stars = 1; persist(); });
    let o = await door('trap');
    if (await top('button').filter({ hasText: 'پاس می‌دهد' }).count()) fail('spending: a player with one star was offered to pay two');
    await page.evaluate(() => { document.querySelector('.modal.card .xbtn').click(); }); await idle();
    // the door owner plays double: the card says so before play; a win is doubled, an empty hand costs a star
    o = await door('estimate');
    const stakeLine = await page.evaluate(() => { const e = document.querySelector('.modal.card .rules li.stake'); return e ? e.textContent : ''; });
    if (!stakeLine.includes(o.name) || !stakeLine.includes('دو برابر')) fail('stake: the card should say before play what the door owner has at stake: ' + stakeLine);
    await press('شمردیم؛ برنده را ثبت کن'); await pick(o.name); await press('تأیید');
    await page.waitForFunction(() => /سهمِ صاحبِ در/.test(document.querySelector('.modal.card .ctitle').textContent)); await press('ادامه'); await idle();
    if (await starsOf(o.id) !== o.stars + 4) fail(`stake: the door owner won two and should have four more, has ${await starsOf(o.id) - o.stars}`);
    o = await door('estimate');
    await press('شمردیم؛ برنده را ثبت کن'); await press('هیچ‌کس');
    await page.waitForFunction(() => /سهمِ صاحبِ در/.test(document.querySelector('.modal.card .ctitle').textContent)); await press('ادامه'); await idle();
    if (await starsOf(o.id) !== o.stars - 1) fail(`stake: an empty-handed door owner should lose one star at «جدی», change was ${await starsOf(o.id) - o.stars}`);
    // free play has no door, so nobody owns it
    const free = await page.evaluate(() => { const p = turnP(), before = p.stars; playCard('estimate', 0); return { id: p.id, name: p.name, before, line: !!document.querySelector('.modal.card .rules li.stake') }; });
    await press('شمردیم؛ برنده را ثبت کن'); await pick(free.name); await press('تأیید'); await idle();
    if (free.line || await starsOf(free.id) !== free.before + 2) fail('stake: free play must not carry a door owner\'s stake');
    // a vote: the owner is paid for reading the room
    o = await door('council');
    const other = await page.evaluate(id => S.players.find(p => p.id !== id).name, o.id);
    await press('رأی دادند؛ نتیجه را ثبت کن'); await pick(other); await pick(other);
    await page.waitForFunction(() => /سهمِ صاحبِ در/.test(document.querySelector('.modal.card .ctitle').textContent));
    if (await starsOf(o.id) !== o.stars + 2) fail('stake: pointing with the room should pay the door owner two stars');
    if (!await drain(page, mulberry(41), [], 200)) fail('stake: the vote card did not finish');
    // an auction the owner wins pays three stars on top
    o = await door('auction');
    await press('چکش خورد؛ برنده را ثبت کن'); await pick(o.name); await ready(page); await top('.opt').first().click(); await press('خورد!');
    await ready(page); await top('.gbox:not(:disabled)').first().click();   // the hand-over closes by itself
    await page.waitForFunction(() => /سهمِ صاحبِ در/.test(document.querySelector('.modal.card .ctitle').textContent)); await press('ادامه'); await idle();
    if (await starsOf(o.id) !== o.stars + 3) fail('stake: winning your own auction should pay three stars, change was ' + (await starsOf(o.id) - o.stars));
    // a box that stays in the owner's tribe pays the owner
    o = await door('hotbox');
    const mate = await page.evaluate(x => { const m = S.players.find(p => p.tribe === x.tribe && p.id !== x.id); return m ? m.name : x.name; }, o);
    await press('جعبه را انتخاب کن'); await ready(page); await top('.gbox:not(:disabled)').first().click(); await press('دستش است؛ ساعتِ مخفی را بزن');
    await page.waitForFunction(() => /ایست/.test(document.querySelector('.modal.card .ctitle').textContent), null, { timeout: 5000 }); await press('ثبت کن دستِ کیست'); await pick(mate);
    await page.waitForFunction(() => /سهمِ صاحبِ در/.test(document.querySelector('.modal.card .ctitle').textContent));
    if (await starsOf(o.id) !== o.stars + 2) fail('stake: a box that stays in the tribe should pay the door owner two stars');
    if (!await drain(page, mulberry(42), [], 200)) fail('stake: the passing card did not finish');
    // every whole-room game settles the owner's stake, and the sums are right whatever happens in the game
    await page.evaluate(() => { window.__stake = []; const orig = settleStake; settleStake = async (sh, pl, before) => { const mid = P(pl.id).stars - before; const r = await orig(sh, pl, before); window.__stake.push({ mid, end: P(pl.id).stars - before, miss: stake().miss }); return r; }; });
    const doubles = await page.evaluate(() => Object.keys(GUIDE).filter(k => GUIDE[k].stake === 'double'));
    for (const [i, t] of doubles.entries()) { await door(t); if (!await drain(page, mulberry(300 + i), [], 700)) { fail(`stake: ${t} did not finish`); break; } }
    const recs = await page.evaluate(() => window.__stake);
    if (recs.length !== doubles.length) fail(`stake: ${recs.length} settlements for ${doubles.length} whole-room games`);
    for (const r of recs) if (r.end !== (r.mid > 0 ? 2 * r.mid : r.mid - r.miss)) fail('stake: wrong sum ' + JSON.stringify(r));
    // the closing auction: a player below zero cannot buy, and nobody pays more than they have
    const deb = await page.evaluate(() => {
      closeAllModals(); if (TX) rollback();
      const d = S.players[2], rich = S.players[3]; d.stars = -2; rich.stars = 4;
      S.gifts.forEach(g => { g.owner = null; });
      S.phase = 'final'; S.final = { step: 'auction', finalists: [], field: [], results: [], round: 0, sec: 60, winner: S.players[0].id, hailed: true };
      persist(); render(); runFinale(); return { debtor: d.name, rich: rich.name, richId: rich.id };
    });
    await press('فروخته شد؛ خریدار را ثبت کن');
    await ready(page);
    const buyers = await top('.pbtn .pb-name').allTextContents();
    if (buyers.includes(deb.debtor) || !buyers.includes(deb.rich)) fail('auction: a player below zero must not be offered as a buyer: ' + buyers.join('، '));
    await pick(deb.rich);
    for (let i = 0; i < 9; i++) { await ready(page); await top('button').filter({ hasText: 'بیشتر' }).click(); }
    const price = await top('.st-val').textContent();
    if (price !== '۴') fail('auction: the price stopped at ' + price + ' for a buyer with four stars');
    await page.context().close();
  }
  // --- themes: chosen on the first screen and remembered, changeable in the middle of a show, and an older save keeps the first look ---
  {
    const page = await newPage(browser, true);
    const themeNow = () => page.evaluate(() => document.documentElement.dataset.theme);
    const ids = await page.evaluate(() => Object.keys(THEMES));
    const today = await page.evaluate(() => themeForDate(new Date()));
    if (await themeNow() !== today) fail(`themes: the first screen should open in today's theme «${today}», it is «${await themeNow()}»`);
    if (await page.locator('.theme-b small').count() !== 1 || await page.locator(`.theme-b[data-theme-id="${today}"] small`).count() !== 1 || await page.getAttribute(`.theme-b[data-theme-id="${today}"]`, 'title') !== 'پیشنهادِ امروز') fail('themes: today\'s suggestion, and only that, should be marked');
    const seen = new Set();
    for (const id of ids) {
      await page.locator(`.theme-b[data-theme-id="${id}"]`).click();
      await page.waitForFunction(t => document.documentElement.dataset.theme === t, id);
      const v = await page.evaluate(() => ({ sub: THEME().own ? BRAND.sub : document.querySelector('.hero h1 > span').textContent, want: THEME().sub, own: !!THEME().own, on: [...document.querySelectorAll('.theme-b.on')].map(b => b.dataset.themeId).join(), art: document.querySelector('body > .scenery').innerHTML.replace(/tg\d+/g, 'tg').slice(0, 900), hero: !!document.querySelector('.hero .hero-art svg'), sides: document.querySelectorAll('body > .scenery').length, night: getComputedStyle(document.documentElement).getPropertyValue('--night').trim(), leaf: getComputedStyle(document.body).backgroundImage.length, box: !!document.getElementById('occasion'), marks: document.querySelectorAll('.theme-b small').length }));
      if (v.sub !== v.want || v.on !== id) fail(`themes: «${id}» chosen, but the page says «${v.sub}» with «${v.on}» marked`);
      if (v.sides !== 2 || !v.hero) fail(`themes: «${id}» should stand its scenery on both sides and by the title (${v.sides} sides, title ${v.hero})`);
      if (seen.has(v.art) || seen.has(v.night)) fail(`themes: «${id}» looks like another theme`);
      seen.add(v.art); seen.add(v.night);
      if (v.box !== v.own) fail(`themes: only a celebration asks for a title of its own («${id}»)`);
      if (v.marks) fail('themes: once a theme is chosen by hand, nothing is marked as today\'s suggestion');
    }
    // a celebration takes its own title, live on the page, and both are remembered after a reload
    await page.fill('#occasion', 'تولدِ مینا');
    if (await page.evaluate(() => BRAND.sub) !== 'تولدِ مینا') fail('themes: the celebration\'s title is not taken as it is typed');
    await page.reload(); await page.waitForSelector('#names');
    if (await themeNow() !== 'party' || await page.inputValue('#occasion') !== 'تولدِ مینا') fail('themes: the theme and its title were not remembered after a reload');
    // the title area holds the picker without pushing the settings down: nothing in it overlaps
    for (const id of ids) {
      await page.locator(`.theme-b[data-theme-id="${id}"]`).click(); await page.waitForFunction(t => document.documentElement.dataset.theme === t, id);
      if (id === 'party') await page.fill('#occasion', 'تولدِ هفتادسالگیِ پدربزرگِ عزیز');
      const hit = await page.evaluate(() => {
        const r = e => e.getBoundingClientRect(), row = r(document.querySelector('.hero-pick')), chips = [...document.querySelectorAll('.hero-pick .theme-b')].map(r);
        const cut = (x, y) => !(x.right <= y.left + 1 || y.right <= x.left + 1 || x.bottom <= y.top + 1 || y.bottom <= x.top + 1);
        // the row of themes keeps clear of the title, its subtitle and the language switch; the scenery stands at the end of the row, clear of every chip
        return ['.lang-pick', '.hero h1 > span', '.hero h1 b'].filter(q => { const e = document.querySelector(q); return e && r(e).width > 0 && cut(row, r(e)); })
          .concat(chips.some(c => cut(c, r(document.querySelector('.hero-art')))) ? ['.hero-art'] : []);
      });
      if (hit.length) fail(`themes: on the first screen in «${id}» the picker overlaps ${hit.join(', ')}`);
      // the scenery by the title keeps clear of the language switch, and the whole plan is on screen above the bar
      const fit = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), art = r(document.querySelector('.hero-art')), sw = r(document.querySelector('.lang-pick')), facts = r(document.querySelector('.facts')), bar = r(document.querySelector('.bar .row')); return { art: !(art.right <= sw.left + 1 || sw.right <= art.left + 1 || art.bottom <= sw.top + 1 || sw.bottom <= art.top + 1), facts: Math.round(facts.bottom), bar: Math.round(bar.top), scroll: document.documentElement.scrollHeight > innerHeight + 1 }; });
      if (fit.art) fail(`themes: in «${id}» the scenery by the title stands on the language switch`);
      if (fit.facts > fit.bar || fit.scroll) fail(`themes: in «${id}» the first screen no longer fits: the plan ends at ${fit.facts}, the bar starts at ${fit.bar}${fit.scroll ? ', and the page scrolls' : ''}`);
    }
    await page.locator('.theme-b[data-theme-id="party"]').click(); await page.fill('#occasion', 'تولدِ مینا');
    // a show keeps its theme; its tribes carry the theme's names on the tribes screen and on the board
    await setup(page, NAMES.slice(0, 9), { theme: 'nowruz' });
    const onBoard = () => page.evaluate(() => ({ theme: S.theme, score: document.querySelector('.score').textContent, want: THEME().tribes.slice(0, S.T).map(t => t.name), sub: BRAND.sub, stars: S.players.map(p => p.stars).join(), turn: turnP().id, doors: S.doors.filter(d => d.done).length, gifts: S.gifts.map(g => g.owner).join(), queue: S.queue.join(), plan: S.plan.join() }));
    let b = await onBoard();
    if (b.theme !== 'nowruz' || await themeNow() !== 'nowruz') fail(`themes: the show should run in «nowruz», state «${b.theme}», page «${await themeNow()}»`);
    for (const n of b.want) if (!b.score.includes(n)) fail(`themes: the board does not name the tribe «${n}»`);
    // play one door, then change the theme from the tools: only the look and the names change
    await page.locator('.door:not(.done)').first().click(); await page.waitForSelector('.modal.card');
    if (!await drain(page, mulberry(77), [], 400)) fail('themes: the first door did not finish');
    const before = await onBoard();
    await page.click('.tools >> text=ابزار');
    await page.locator('#modals > :last-child button', { hasText: 'حال‌وهوا' }).click();
    await page.locator('#modals > :last-child .opt', { hasText: 'یلدا' }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'yalda');
    b = await onBoard();
    if (b.theme !== 'yalda') fail('themes: the change from the tools did not reach the show');
    for (const n of b.want) if (!b.score.includes(n)) fail(`themes: after the change the board does not name the tribe «${n}»`);
    for (const k of ['stars', 'turn', 'doors', 'gifts', 'queue', 'plan']) if (b[k] !== before[k]) fail(`themes: changing the theme changed the game (${k}): ${before[k]} became ${b[k]}`);
    if (await page.evaluate(() => !!document.getElementById('modals').firstElementChild)) fail('themes: a window stayed open after the change');
    // the two games named after the occasion follow the theme
    const names = await page.evaluate(() => [TYPES.thief.name, THEMES.yalda.words.thief.name, TYPES.give.name, THEMES.yalda.words.give.name]);
    if (names[0] !== names[1] || names[2] !== names[3]) fail('themes: the occasion\'s words did not follow the theme: ' + names.join(' | '));
    await page.evaluate(() => { playCard('thief', 0); });
    if (await page.textContent('.modal.card .ctitle') !== names[1]) fail('themes: the card still carries another occasion\'s title');
    await page.evaluate(() => { document.querySelector('.modal.card .xbtn').click(); });
    // the change survives a reload
    await page.reload(); await page.waitForSelector('.wall');
    if (await themeNow() !== 'yalda') fail('themes: the theme was lost on reload, now «' + await themeNow() + '»');
    // effects off: nothing drifts, nothing stands at the sides, in any theme; the colours stay
    await page.evaluate(() => { setFx(false); });
    for (const id of ids) {
      await page.evaluate(k => { mutate(() => { S.theme = k; }); }, id);
      const off = await page.evaluate(() => ({ drift: getComputedStyle(document.getElementById('snowfx')).display, sides: [...document.querySelectorAll('body > .scenery')].map(e => getComputedStyle(e).display).join(), moving: [...document.querySelectorAll('.door, .lights i, .tstar, .tl')].filter(e => getComputedStyle(e).animationName !== 'none').length, theme: document.documentElement.dataset.theme }));
      if (off.theme !== id || off.drift !== 'none' || /block|flex/.test(off.sides) || off.moving) fail(`themes: with effects off «${id}» still shows motion: ${JSON.stringify(off)}`);
    }
    await page.evaluate(() => { setFx(true); });
    // a show saved before themes existed keeps the look of the first night
    await page.evaluate(() => { delete S.theme; delete S.occasion; persist(); });
    await page.reload(); await page.waitForSelector('.wall');
    const old = await page.evaluate(() => ({ html: document.documentElement.dataset.theme, tribe: DATA.tribes[0].name, want: THEMES.christmas.tribes[0].name, sub: BRAND.sub, wantSub: THEMES.christmas.sub }));
    if (old.html !== 'christmas' || old.tribe !== old.want || old.sub !== old.wantSub) fail('themes: an older save should keep the first night\'s look: ' + JSON.stringify(old));
    console.log(`themes checked: ${ids.join(' ')}; today suggests ${today}`);
    await page.context().close();
  }
  // --- content packs and the forfeit: chosen on the first screen, remembered, and kept by the show ---
  {
    const page = await newPage(browser, true);
    const packs = await page.evaluate(() => packsHere().map(k => PACKS[k].name)), foreign = await page.evaluate(() => Object.keys(PACKS).filter(k => PACKS[k].lang !== LANG).map(k => PACKS[k].name));
    for (const n of packs) if (!await page.locator('.fmt .btn', { hasText: n }).count()) fail(`packs: the first screen does not offer «${n}»`);
    for (const n of foreign) if (await page.locator('.fmt .btn', { hasText: new RegExp('^' + esc(n) + '$') }).count()) fail(`packs: a Persian screen offers «${n}», which is written in another language`);
    if (packs.length < 2 || !foreign.length) fail('packs: a second Persian pack, and packs in another language, should ship');
    await page.locator('.fmt .btn', { hasText: packs[1] }).click();
    await page.locator('.fmt .btn', { hasText: 'بدونِ سس' }).click(); await page.waitForFunction(() => DARES);
    const first = await page.evaluate(() => ({ step: document.querySelector('.field:has(#n-sauce) .f-l').textContent, app: document.getElementById('app').innerText }));
    if (/سس/.test(first.step) || !/گردونه/.test(first.step)) fail('forfeit: without sauce the count of sauces should become the steps of the wheel: ' + first.step);
    if (!/سسِ تند/.test(first.app)) fail('forfeit: the choice itself should still name both options');
    await page.reload(); await page.waitForSelector('#names');
    const kept = await page.evaluate(() => ({ pack: DRAFT.pack, forfeit: DRAFT.forfeit, dares: DARES }));
    if (kept.pack !== 'fa-bahar' || kept.forfeit !== 'dares' || !kept.dares) fail('packs: the pack and the forfeit were not remembered: ' + JSON.stringify(kept));
    await page.fill('#names', NAMES.slice(0, 9).join('\n')); await page.click('#start-draw'); await page.waitForSelector('.tribes-view'); await page.click('text=شروعِ مسابقه'); await page.waitForSelector('.wall'); await skipBrief(page);
    const run = await page.evaluate(() => ({ pack: S.pack, forfeit: S.forfeit, word: DATA.charades[0], want: PACKS['fa-bahar'].lists.charades[0], sauceGames: S.plan.filter(t => NEEDS_SAUCE.includes(t)).length, board: /سس/.test(document.getElementById('app').innerText) }));
    if (run.pack !== 'fa-bahar' || run.forfeit !== 'dares' || run.word !== run.want || run.sauceGames || run.board) fail('packs: the show did not keep its pack and forfeit: ' + JSON.stringify(run));
    await page.reload(); await page.waitForSelector('.wall');
    if (await page.evaluate(() => DATA.charades[0] !== PACKS['fa-bahar'].lists.charades[0] || !DARES)) fail('packs: after a reload the show lost its pack or its forfeit');
    await page.context().close();
  }
  // --- no phone at all: the round is dealt by hand and drawn with the laptop's mouse, as on the first night ---
  {
    const page = await newPage(browser, true);
    await setup(page, NAMES.slice(0, 6));
    await page.evaluate(() => { playCard('drawspy', 0); });
    await page.waitForSelector('.modal.card .acts .btn'); await ready(page); await page.locator('.modal.card .acts .btn').first().click();
    await page.waitForFunction(() => /پخشِ نقش با گوشی/.test(document.querySelector('.modal.card .ctitle').textContent)).catch(() => fail('no phone: without the launcher the card should explain how to deal by hand'));
    await ready(page); await page.locator('.modal.card .acts .btn').first().click();
    await page.waitForSelector('canvas.cv');
    const who = await page.textContent('.cv-who');
    if (await page.locator('.cv-wrap button', { hasText: 'با موسِ همین لپ‌تاپ' }).count()) fail('no phone: the board offers to leave the phones when there are none');
    await drawLine(page, 0.2, 0.3, 0.7, 0.6);
    if (!(await inked(page) > 0) || await page.textContent('.cv-who') === who) fail('no phone: a line drawn with the mouse should stay on the board and pass the turn');
    await page.locator('.cv-wrap button').first().click();
    if (await inked(page) !== 0 || await page.textContent('.cv-who') !== who) fail('no phone: taking the last line back should clear it and give the turn back');
    await page.evaluate(() => { document.querySelector('.modal.card .xbtn').click(); });
    await page.context().close();
  }
  // --- rehearsal: its own save, placeholder words, no twists ---
  {
    const page = await newPage(browser, true);
    await page.fill('#names', NAMES.slice(0, 9).join('\n'));
    await page.locator('.fmt .btn', { hasText: 'تمرین' }).click();
    await page.click('#start-draw'); await page.click('text=شروعِ مسابقه'); await page.waitForSelector('.wall');
    await page.evaluate(() => { S.plan[0] = 'gold'; S.plan[1] = 'who'; persist(); });
    const s = await state(page);
    if (!s.rehearsal || !s.ev.swap || !s.ev.cut || s.plan.some(t => !['gold', 'who', 'five', 'charades'].includes(t))) fail('rehearsal plan or twists are wrong');
    await page.locator('.door').nth(2).click(); await page.waitForSelector('.card'); await drain(page, mulberry(9), []);
    await page.locator('.door:not(.done)').nth(2).click(); await page.waitForSelector('.card'); await ready(page);
    await page.keyboard.press('Enter'); await page.waitForSelector('.bigword');
    const word = await page.textContent('.bigword');
    if (!/نمونه/.test(word)) fail('rehearsal showed live material: ' + word);
    const keys = await page.evaluate(() => [!!localStorage.getItem('shab24-rehearsal-v3'), !!localStorage.getItem('shab24-live-v3')]);
    if (!keys[0] || keys[1]) fail('rehearsal did not keep a separate save: ' + JSON.stringify(keys));
    await page.context().close();
  }
  // --- languages: the switch on the first screen, what a device remembers, and everything that follows the language ---
  {
    const facts = page => page.evaluate(() => ({ lang: LANG, html: document.documentElement.lang, dir: document.documentElement.dir, min: document.getElementById('n-min').textContent, on: [...document.querySelectorAll('.lang-b.on')].map(b => b.dataset.lang).join(), offered: [...document.querySelectorAll('.lang-b')].map(b => b.dataset.lang + ':' + b.textContent).join(), kept: localStorage.getItem('shab24-lang'), pack: packOf(), packs: packsHere().join(), names: DRAFT.text, rest: [...document.querySelectorAll('.setup *')].filter(e => !e.closest('.lang-pick') && !e.children.length).map(e => e.textContent).join(' '), title: document.title }));
    const sw = async (page, to) => { await Promise.all([page.waitForNavigation(), page.locator(`.lang-b[data-lang="${to}"]`).click()]); await page.waitForSelector('#names'); };
    // a device that has never played opens in the language its browser speaks; a laptop in Canada starts from the Canadian pack
    let page = await newPage(browser, true, null, null, null, { lang: 'en' });
    let f = await facts(page);
    if (f.lang !== 'en' || f.html !== 'en' || f.dir !== 'ltr' || f.on !== 'en' || f.kept !== null) fail('languages: a new device with an English browser should open in English, left to right, with nothing remembered yet: ' + JSON.stringify(f).slice(0, 200));
    if (f.offered !== 'fa:فارسی,en:English') fail('languages: the switch should offer each language in its own name: ' + f.offered);
    if (f.min !== '90' || /[۰-۹]/.test(f.rest)) fail('languages: an English screen writes its numbers in Latin digits: ' + f.min);
    if (/[\u0600-\u06FF]/.test(f.rest) || /[\u0600-\u06FF]/.test(f.title)) fail('languages: an English first screen still has Persian on it: ' + (f.rest.match(/[^ ]*[\u0600-\u06FF][^ ]*/) || [f.title])[0]);
    if (f.pack !== 'en-canada' || f.packs !== 'en-family,en-canada') fail('languages: an English screen in Toronto should offer the two English packs and start from the Canadian one: ' + f.pack + ' of ' + f.packs);
    // what was typed survives the switch; the content does not, because a pack is written in one language
    await page.fill('#names', NAMES_EN.slice(0, 6).join('\n'));
    await (await B(page, '.fmt .btn', 'دو بار')).click();
    await sw(page, 'fa');
    f = await facts(page);
    if (f.lang !== 'fa' || f.html !== 'fa' || f.dir !== 'rtl' || f.on !== 'fa' || f.kept !== 'fa') fail('languages: the switch should turn the page to Persian, right to left, and remember it: ' + JSON.stringify(f).slice(0, 200));
    if (f.min !== '۹۰') fail('languages: a Persian screen writes its numbers in Persian digits: ' + f.min);
    if (f.names !== NAMES_EN.slice(0, 6).join('\n') || await page.evaluate(() => DRAFT.passes) !== 2) fail('languages: the names and settings typed before the switch should still be there');
    if (f.pack !== 'fa-family' || f.packs !== 'fa-family,fa-bahar') fail('languages: a Persian screen should play from a Persian pack: ' + f.pack + ' of ' + f.packs);
    // remembered across a reload, although this browser speaks English
    await page.reload(); await page.waitForSelector('#names');
    if ((await facts(page)).lang !== 'fa') fail('languages: the chosen language was not remembered after a reload');
    await sw(page, 'en');
    if ((await facts(page)).lang !== 'en' || (await facts(page)).kept !== 'en') fail('languages: switching back to English did not hold');
    // a night without sauce reads without the word, in English too
    await (await second(page, 'جریمه‌ی گردونه')).click(); await page.waitForFunction(() => DARES);
    const dry = await page.evaluate(() => ({ step: document.querySelector('.field:has(#n-sauce) .f-l').textContent, hint: document.querySelector('.chips .sub').textContent, choice: [...document.querySelectorAll('.fmt .field')].map(e => e.textContent).join(' | ') }));
    if (/sauce/i.test(dry.step) || /sauce/i.test(dry.hint)) fail('languages: on an English night of dares the first screen still names the sauce: ' + dry.step + ' / ' + dry.hint);
    if (!/Hot sauce/.test(dry.choice) || !/no sauce/.test(dry.choice)) fail('languages: the forfeit choice itself should still name both options: ' + dry.choice.slice(0, 200));
    // the show keeps its language: the board has no switch, and a reload in the middle comes back in English
    await page.fill('#names', NAMES_EN.slice(0, 6).join('\n'));
    await page.click('#start-draw'); await page.waitForSelector('.tribes-view'); await (await B(page, '.bar .btn', 'شروعِ مسابقه')).click(); await page.waitForSelector('.wall'); await skipBrief(page);
    if (await page.$('.lang-pick')) fail('languages: the language is chosen on the first screen only; the board should not offer the switch');
    await page.reload(); await page.waitForSelector('.wall');
    const mid = await page.evaluate(() => ({ lang: LANG, dir: document.documentElement.dir, pack: S.pack, text: document.getElementById('app').innerText }));
    if (mid.lang !== 'en' || mid.dir !== 'ltr' || mid.pack !== 'en-canada' || /[\u0600-\u06FF]/.test(mid.text)) fail('languages: a show reloaded in the middle should still be in English: ' + JSON.stringify({ lang: mid.lang, dir: mid.dir, pack: mid.pack }));
    await page.context().close();
    // a new device that opened in English and typed its names is still in English the next time, with nothing chosen on the switch
    page = await newPage(browser, true, null, null, null, { lang: 'en' });
    await page.fill('#names', NAMES_EN.slice(0, 6).join('\n')); await page.waitForTimeout(150);
    await page.reload(); await page.waitForSelector('#names');
    f = await facts(page);
    if (f.lang !== 'en' || f.kept !== null || f.names !== NAMES_EN.slice(0, 6).join('\n')) fail('languages: a new English device forgot its language once names were typed: ' + JSON.stringify({ lang: f.lang, kept: f.kept, names: f.names.slice(0, 30) }));
    // a show keeps the language it was started in: neither an address nor what the device remembers changes it in the middle
    await page.click('#start-draw'); await page.waitForSelector('.tribes-view'); await (await B(page, '.bar .btn', 'شروعِ مسابقه')).click(); await page.waitForSelector('.wall'); await skipBrief(page);
    await page.evaluate(() => { S.doors[0].done = true; S.doors[0].type = 'gold'; S.doors[0].by = 1; S.doors[0].note = starsWord(3); persist(); localStorage.setItem('shab24-lang', 'fa'); });
    await page.waitForTimeout(150);
    await page.goto(FILE + '?lang=fa'); await page.waitForSelector('.wall');
    let st = await page.evaluate(() => ({ lang: LANG, dir: document.documentElement.dir, slang: S.lang, pack: S.pack, text: document.getElementById('app').innerText }));
    if (st.lang !== 'en' || st.dir !== 'ltr' || st.slang !== 'en' || /[\u0600-\u06FF]/.test(st.text)) fail('languages: an English show was opened in another language in the middle: ' + JSON.stringify({ lang: st.lang, dir: st.dir, slang: st.slang }));
    // the rehearsal is another save: with none saved, its first screen comes in the language the device remembers (Persian, now)
    await page.goto(FILE); await page.waitForSelector('.wall');
    await (await B(page, '.tools .tool', 'ابزار')).click(); await ready(page);
    await Promise.all([page.waitForNavigation(), (await B(page, '.modal .btn', 'برو به تمرین')).click()]); await page.waitForSelector('#names');
    f = await facts(page);
    if (f.lang !== 'fa' || f.dir !== 'rtl' || !(await page.evaluate(() => DRAFT.rehearsal))) fail('languages: the empty rehearsal should open on a Persian first screen on a device that remembers Persian: ' + JSON.stringify({ lang: f.lang, dir: f.dir }));
    // and back to the real show: the page comes back in the show's own language, where it was
    await Promise.all([page.waitForNavigation(), (await B(page, '.fmt .btn', 'مسابقه‌ی اصلی')).click()]); await page.waitForSelector('.wall');
    st = await page.evaluate(() => ({ lang: LANG, dir: document.documentElement.dir, done: S.doors.filter(d => d.done).length, reh: S.rehearsal }));
    if (st.lang !== 'en' || st.dir !== 'ltr' || st.done !== 1 || st.reh) fail('languages: going back to the real show should bring it back in English, as it was: ' + JSON.stringify(st));
    // when the show is cleared, the first screen comes back in the language the device remembers
    await (await B(page, '.tools .tool', 'ابزار')).click(); await ready(page);
    await (await B(page, '.modal .btn', 'بازیِ جدید از صفحه‌ی اول')).click(); await ready(page);
    await Promise.all([page.waitForNavigation(), (await B(page, '.modal .btn', 'بله، از اول')).click()]); await page.waitForSelector('#names');
    f = await facts(page);
    if (f.lang !== 'fa' || f.dir !== 'rtl' || f.kept !== 'fa') fail('languages: after the English show was cleared the first screen should be Persian, as the device remembers: ' + JSON.stringify({ lang: f.lang, dir: f.dir, kept: f.kept }));
    if (f.names !== NAMES_EN.slice(0, 6).join('\n')) fail('languages: the names should still be there after the show was cleared');
    await page.context().close();
    // a laptop that played before the game had languages stays in Persian, whatever its browser speaks
    page = await newPage(browser, true, null, null, null, { lang: 'en' });
    await page.evaluate(() => { localStorage.clear(); store(DKEY, { text: 'الف\nب\nپ\nت', exempt: {}, sauces: 11, gifts: 17, passes: 3, wall: 40, minutes: 90, mix: 'short', rehearsal: false }); });
    await page.waitForTimeout(150); await page.reload(); await page.waitForSelector('#names');
    f = await facts(page);
    if (f.lang !== 'fa' || f.dir !== 'rtl' || f.kept !== null || f.names !== 'الف\nب\nپ\nت') fail('languages: a laptop with a draft from an earlier version should open in Persian with its names: ' + JSON.stringify(f).slice(0, 160));
    await page.context().close();
    // an address can ask for a language, and leaves what the device remembers alone
    page = await newPage(browser, true, null, FILE + '?lang=fa', null, { lang: 'en' });
    f = await facts(page);
    if (f.lang !== 'fa' || f.kept !== null) fail('languages: an address ending in ?lang=fa should open in Persian without storing the choice: ' + JSON.stringify({ lang: f.lang, kept: f.kept }));
    await page.context().close();
    // outside Canada an English screen starts from the plain English pack, and is not offered Canadian holidays by the calendar
    page = await newPage(browser, true, null, null, null, { lang: 'en', zone: 'Europe/London' });
    const away = await page.evaluate(() => ({ pack: packOf(), canada: IN_CANADA(), july: themeForDate(new Date(2027, 6, 1)), yalda: themeForDate(new Date(2027, 11, 20)), xmas: themeForDate(new Date(2027, 11, 24)) }));
    if (away.pack !== 'en-family' || away.canada || away.july !== 'party' || away.yalda !== 'party' || away.xmas !== 'christmas') fail('languages: an English screen in London: ' + JSON.stringify(away));
    await page.context().close();
    page = await newPage(browser, true, null, null, null, { lang: 'en', zone: 'America/Vancouver' });
    const here = await page.evaluate(() => ({ pack: packOf(), canada: IN_CANADA(), july: themeForDate(new Date(2027, 6, 1)), thanks: themeForDate(new Date(2027, 9, 10)), winter: themeForDate(new Date(2028, 0, 20)) }));
    if (here.pack !== 'en-canada' || !here.canada || here.july !== 'canadaday' || here.thanks !== 'thanksgiving' || here.winter !== 'aurora') fail('languages: an English screen in Vancouver: ' + JSON.stringify(here));
    await page.context().close();
    // a Persian screen in Canada keeps its own occasions and is offered Canada's as well
    page = await newPage(browser, true, null, null, null, { lang: 'fa', zone: 'America/Toronto' });
    const both = await page.evaluate(() => ({ pack: packOf(), july: themeForDate(new Date(2027, 6, 1)), yalda: themeForDate(new Date(2027, 11, 20)), nowruz: themeForDate(new Date(2028, 2, 20)), name: THEMES.canadaday.name }));
    if (both.pack !== 'fa-family' || both.july !== 'canadaday' || both.yalda !== 'yalda' || both.nowruz !== 'nowruz' || !/[\u0600-\u06FF]/.test(both.name)) fail('languages: a Persian screen in Toronto: ' + JSON.stringify(both));
    await page.context().close();
    console.log('languages checked: the switch, what is remembered, an older laptop, an address, digits, packs and suggestions by language and time zone');
  }
  // --- the room: who is at the table, what that fixes on the first screen, and what a children's night never shows ---
  for (const lang of RUN) {
    LANG_NOW = lang;
    let page = await newPage(browser, true);
    const room = () => page.evaluate(() => { const on = sel => [...document.querySelectorAll(sel)].map(b => (b.classList.contains('primary') ? '*' : '') + (b.disabled ? '-' : '')).join(' '); const f = t => [...document.querySelectorAll('.fmt .field')].find(e => e.querySelector('.f-l').textContent === TEXT[STRINGS.fa.indexOf(t)]);
      return { room: audienceOf(), draft: DRAFT.audience, btn: on('.field.room .btn'), stakes: [...f('سخت‌گیری').querySelectorAll('.btn')].map(b => (b.classList.contains('primary') ? '*' : '') + (b.disabled ? '-' : '')).join(' '), forfeit: [...f('جریمه‌ی گردونه').querySelectorAll('.btn')].map(b => (b.classList.contains('primary') ? '*' : '') + (b.disabled ? '-' : '')).join(' '),
        say: document.getElementById('room-line').textContent, line: document.getElementById('stakes-line').textContent, dares: DARES, chips: document.querySelector('.chips .sub').textContent, all: [...document.querySelectorAll('.setup *')].filter(e => !e.children.length && !e.closest('.lang-pick')).map(e => e.textContent).join(' ') }; });
    const press = async k => { await page.locator('.field.room .btn').nth(ROOMS.indexOf(k)).click(); await page.waitForFunction(r => DRAFT.audience === r, k); };
    await page.fill('#names', CAST[lang].slice(0, 6).join('\n'));
    // a new night is a family night: nothing fixed, the middle stakes, the sauce
    let r = await room();
    if (r.room !== 'family' || r.btn !== ' * ' || r.stakes !== ' * ' || r.forfeit !== '* ' || r.dares) fail(`room (${lang}): a new night should be a family night with nothing fixed: ${JSON.stringify(r).slice(0, 200)}`);
    if (r.say !== await W(page, 'تمیز و راحت، از بچه تا پدربزرگ و مادربزرگ.')) fail(`room (${lang}): the family line is missing: ${r.say}`);
    // children: dares only and the gentlest stakes, both shown and neither changeable; the screen stops naming the sauce
    await press('kids'); r = await room();
    if (r.btn !== '*  ' || r.stakes !== '* - -' || r.forfeit !== '- *' || !r.dares) fail(`room (${lang}): with children the stakes and the forfeit should be fixed and shown: ${JSON.stringify({ btn: r.btn, stakes: r.stakes, forfeit: r.forfeit, dares: r.dares })}`);
    if (!r.line.includes(await W(page, 'ملایم'))) fail(`room (${lang}): the stakes line should describe the gentlest level with children: ${r.line}`);
    if ((await W(page, '{0}بدونِ سس: جرئت‌های بامزه، ساعتِ بلندتر، بازی‌های آرام‌تر.')).replace('{0}', '') !== r.say.replace('\u2060', '')) fail(`room (${lang}): the children's line is wrong: ${r.say}`);
    if (SAUCE[lang].test(r.chips) || SAUCE[lang].test(r.line)) fail(`room (${lang}): with children the first screen still talks of sauce: ${r.chips} / ${r.line}`);
    await page.locator('.fmt .field.locked .btn:disabled').first().click({ force: true }).catch(() => {});
    if ((await room()).stakes !== '* - -') fail(`room (${lang}): a fixed setting was changed by pressing it`);
    // remembered with the names; the estimate grows, because a children's table needs longer
    // the same running order takes longer at a children's table and a little less among friends
    const est = () => page.evaluate(() => planEst(['who', 'gold', 'five', 'charades', 'poker', 'meld', 'twister', 'forehead', 'yesno', 'lips', 'hum', 'fate'], 2, false, 1));
    const kidsEst = await est();
    await page.waitForTimeout(150); await page.reload(); await page.waitForSelector('#names');
    r = await room();
    if (r.room !== 'kids' || r.stakes !== '* - -') fail(`room (${lang}): the room was not remembered across a reload: ${r.room}`);
    // friends: the top stakes to start from, which may be lowered; the forfeit is free again and back where it was
    await press('friends'); r = await room();
    if (r.btn !== '  *' || r.stakes !== '  *' || r.forfeit !== '* ' || r.dares) fail(`room (${lang}): friends should start at the top stakes with nothing fixed: ${JSON.stringify({ btn: r.btn, stakes: r.stakes, forfeit: r.forfeit })}`);
    await (await B(page, '.fmt .btn', 'جدی')).click(); r = await room();
    if (r.stakes !== ' * ' || r.room !== 'friends') fail(`room (${lang}): friends should be able to lower the stakes: ${r.stakes}`);
    const friendsEst = await est();
    await press('family'); r = await room();
    if (r.stakes !== ' * ' || r.btn !== ' * ') fail(`room (${lang}): back to family should be back to the middle stakes: ${r.stakes}`);
    const familyEst = await est();
    if (!(kidsEst > familyEst && familyEst > friendsEst)) fail(`room (${lang}): the same games should take longest with children: kids ${kidsEst}, family ${familyEst}, friends ${friendsEst}`);
    // a children's night, started: the briefing never names the sauce or a toothpick, and tells a child what saying no costs
    await press('kids');
    await page.click('#start-draw'); await page.waitForSelector('.tribes-view'); await (await B(page, '.bar .btn', 'شروعِ مسابقه')).click(); await page.waitForSelector('.wall');
    const pages = await page.evaluate(() => briefPages().map(p => { const d = document.createElement('div'); add(d, [p.title, ' ', p.say, ' ', p.body]); return d.textContent; }));
    const brief = pages.join(' ');
    if ((lang === 'fa' ? /سس|خلال/ : /\bsauces?\b|toothpick/i).test(brief)) fail(`room (${lang}): the briefing of a children's night names the sauce: ` + (brief.match(lang === 'fa' ? /[^.]*(سس|خلال)[^.]*/ : /[^.]*(sauce|toothpick)[^.]*/i) || [''])[0].slice(0, 160));
    for (const want of ['جرئت همیشه اختیاری است: هر کس نخواهد «جا می‌زند» و یک ستاره می‌دهد. کسی که از اول گفته پای گردونه نمی‌رود، هیچ‌وقت مجبور نمی‌شود.', 'میانگینِ ستاره‌ی هر قبیله همیشه روی جدول است تا ببینید کدام قبیله جلوتر است.'])
      if (!brief.includes(await W(page, want))) fail(`room (${lang}): the briefing of a children's night should say: ${await W(page, want)}`);
    await skipBrief(page);
    // the show carries its room: across a reload, after an undo, and whatever the first screen's draft says later
    await page.evaluate(() => { DRAFT.audience = 'friends'; store(DKEY, DRAFT); });
    await page.waitForTimeout(120); await page.reload(); await page.waitForSelector('.wall');
    let st = await page.evaluate(() => ({ room: audienceOf(), s: S.audience, forfeit: forfeitOf(), stakes: S.stakes, noCut: S.noCut, dares: DARES, pace: pace(60), back: backOut(), five: DATA.five === PACKS[S.pack].aud.kids.five, aside: S.plan.filter(t => aside().includes(t)).join() }));
    if (st.room !== 'kids' || st.s !== 'kids' || st.forfeit !== 'dares' || st.stakes !== 'gentle' || !st.noCut || !st.dares || st.pace !== 90 || st.back !== 1 || !st.five || st.aside) fail(`room (${lang}): a children's night should stay one after a reload: ${JSON.stringify(st)}`);
    await page.evaluate(() => { playCard('gold', 0); });
    for (let i = 0; i < 40 && await page.evaluate(() => !!document.getElementById('modals').firstElementChild); i++) await step(page, mulberry(77 + i));
    await (await B(page, '.tools .tool', 'برگرد⟦undo⟧')).click().catch(() => {});
    st = await page.evaluate(() => ({ s: S.audience, noCut: S.noCut, stakes: S.stakes }));
    if (st.s !== 'kids' || !st.noCut || st.stakes !== 'gentle') fail(`room (${lang}): an undo changed the room: ${JSON.stringify(st)}`);
    // the private window offers none of the games that step aside, and neither the cut nor the card that bars a player from the final
    await (await B(page, '.tools .tool', 'ابزار')).click(); await ready(page);
    await (await B(page, '.modal .btn', 'پشتِ صحنه (خصوصی)')).click(); await ready(page);
    await (await B(page, '#modals > :last-child .btn', 'باز کن')).click(); await page.waitForSelector('.dir'); await ready(page);
    const desk = await page.evaluate(() => document.querySelector('#modals > :last-child').innerText);
    for (const no of ['شورای حذف، همین حالا', 'کارتِ ویژه‌ی «تحریمِ فینال» را در برنامه بگذار']) if (desk.includes(await W(page, no))) fail(`room (${lang}): the private window of a children's night offers «${await W(page, no)}»`);
    if (!desk.includes(await W(page, 'پیچشِ تبعید، همین حالا'))) fail(`room (${lang}): the private window should still offer the first twist`);
    await (await B(page, '#modals > :last-child .btn', 'بازیِ آزاد، بدونِ در')).click(); await ready(page);
    const offered = await page.evaluate(() => [...document.querySelectorAll('#modals > :last-child button')].map(b => b.textContent));
    const gone = await page.evaluate(() => aside().map(k => TYPES[k].name));
    const still = gone.filter(n => offered.some(o => o.includes(n)));
    if (still.length || offered.length < 30) fail(`room (${lang}): the private window of a children's night still offers ${still.join(', ') || 'too few games: ' + offered.length}`);
    await page.context().close();
    // the host is told who is in the room, on the first screen and at the start of a show
    page = await newPage(browser, true);
    await page.fill('#names', CAST[lang].slice(0, 6).join('\n'));
    for (const k of ROOMS) {
      await page.locator('.field.room .btn').nth(ROOMS.indexOf(k)).click(); await page.waitForFunction(x => DRAFT.audience === x, k);
      const line = (await page.evaluate(() => whichDoor.status())).split('\n').find(l => l.startsWith('room: '));
      if (!line || !line.startsWith('room: ' + k + ': ')) fail(`room (${lang}): the host's status should say the room is «${k}»: ${line}`);
    }
    await page.context().close();
  }
  LANG_NOW = 'fa';
  console.log('room checked: what each room fixes on the first screen, the estimate, a children\'s night across a reload and an undo, the private window, the host\'s status');
  console.log('checks done');
}

const BASEBOX = {};
/* A table with long names in it, for the layouts. */
const LONG = { fa: ['نیما', 'سارا', 'مامان‌بزرگ', 'عبدالرضا', 'مینا', 'سهراب', 'فریبا‌سادات', 'بهرام', 'شیرین', 'آرش'], en: ['Emma', 'Liam', 'Grandma Rose', 'Christopher', 'Olivia', 'Jack', 'Marie-Catherine', 'Ethan', 'Chloe', 'Ben'] };
/* Browsers do not all wrap the same text at the same word: on GitHub's machine the lines under the settings of the first screen ran to one
   more than on the machine this was written on, and the plan slid under the bar. So the plan has to end at least one such line above the
   bar, on whichever machine the test runs. This adds the line, looks, and takes it away again. */
const oneMoreLine = page => page.evaluate(() => {
  const r = e => e.getBoundingClientRect(), facts = document.querySelector('.facts'), row = document.querySelector('.bar .row');
  facts.style.paddingBottom = getComputedStyle(facts).lineHeight;
  const out = { line: facts.style.paddingBottom, facts: Math.round(r(facts).bottom), bar: Math.round(r(row).top) };
  facts.style.paddingBottom = '';
  return out;
});
if (MODE === 'all' || MODE === 'shots') {
  for (const lang of RUN) for (const [w, hgt] of [[1280, 720], [1920, 1080], [5120, 1440]]) {
    LANG_NOW = lang;
    const sfx = lang === 'fa' ? '' : '-' + lang;
    const page = await newPage(browser, false, { width: w, height: hgt });
    // the first screen: in the direction of its language, with the whole plan above the bar and nothing to scroll
    await page.locator('.theme-b[data-theme-id="christmas"]').click();
    await page.fill('#names', LONG[lang].join('\n'));
    const first = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), facts = r(document.querySelector('.facts')), bar = r(document.querySelector('.bar .row')), panels = [...document.querySelectorAll('.cols .panel')].map(r), sw = r(document.querySelector('.lang-pick')), title = r(document.querySelector('.hero h1 b'));
      return { dir: document.documentElement.dir, lang: document.documentElement.lang, facts: Math.round(facts.bottom), bar: Math.round(bar.top), down: document.documentElement.scrollHeight > innerHeight + 1, side: document.documentElement.scrollWidth > innerWidth + 1, playersFirst: panels[0].left < panels[1].left, titleFirst: title.left < sw.left, cut: [...document.querySelectorAll('.fmt .btn, .theme-b, .lang-b, .bar .btn')].filter(b => b.scrollWidth > b.clientWidth + 1).length }; });
    if (first.lang !== lang || first.dir !== (lang === 'fa' ? 'rtl' : 'ltr')) fail(`${lang} ${w}x${hgt}: the first screen is in «${first.lang}», ${first.dir}`);
    if (first.playersFirst !== (lang !== 'fa') || first.titleFirst !== (lang !== 'fa')) fail(`${lang} ${w}x${hgt}: the first screen is not laid out in its reading direction: ${JSON.stringify(first)}`);
    if (first.facts > first.bar || first.down || first.side || first.cut) fail(`${lang} ${w}x${hgt}: the first screen does not fit: ${JSON.stringify(first)}`);
    // every button answers a click anywhere on its face: the title's letters once reached, unseen, over the top of the first themes
    const covered = await page.evaluate(() => [...document.querySelectorAll('.theme-b, .lang-b, .fmt .btn, .bar .btn')].filter(e => { const q = e.getBoundingClientRect(); return [[.5, .12], [.5, .5], [.5, .88], [.2, .5], [.8, .5]].some(([fx, fy]) => { const hit = document.elementFromPoint(q.left + q.width * fx, q.top + q.height * fy); return !hit || !(hit === e || e.contains(hit)); }); }).map(e => e.textContent.trim().slice(0, 20)));
    if (covered.length) fail(`${lang} ${w}x${hgt}: on the first screen something lies over part of these buttons, and a click there does nothing: ${covered.join(', ')}`);
    const firstMore = await oneMoreLine(page);
    if (firstMore.facts > firstMore.bar) fail(`${lang} ${w}x${hgt}: the first screen has no room for one more line under the settings, and another computer's browser may need it: ${JSON.stringify(firstMore)}`);
    if (w === 1920) await shot(page, 'setup-' + w + sfx);
    // the same screen for each room, at each stakes level: the room's line sits on one row with its buttons, and the plan still ends above the bar
    for (const room of ROOMS) {
      await page.locator('.field.room .btn').nth(ROOMS.indexOf(room)).click(); await page.waitForFunction(r => DRAFT.audience === r, room);
      for (const level of room === 'kids' ? [0] : [0, 1, 2]) {
        if (room !== 'kids') await page.locator('.fmt .field', { hasText: await W(page, 'سخت‌گیری') }).locator('.btn').nth(level).click();
        const fit = await page.evaluate(() => { const r = e => e.getBoundingClientRect(), say = r(document.getElementById('room-line')), row = r(document.querySelector('.field.room .row')), lab = r(document.querySelector('.field.room .f-l'));
          return { facts: Math.round(r(document.querySelector('.facts')).bottom), bar: Math.round(r(document.querySelector('.bar .row')).top), down: document.documentElement.scrollHeight > innerHeight + 1, cut: [...document.querySelectorAll('.fmt .btn')].filter(b => b.scrollWidth > b.clientWidth + 1).length, lines: Math.round(say.height / parseFloat(getComputedStyle(document.getElementById('room-line')).lineHeight)), beside: row.top < say.bottom && row.bottom > lab.top, clash: !(say.right <= row.left + 1 || row.right <= say.left + 1) && !(say.bottom <= row.top + 1 || row.bottom <= say.top + 1) }; });
        if (fit.facts > fit.bar || fit.down || fit.cut) fail(`${lang} ${w}x${hgt}: with «${room}» chosen (stakes ${level}) the first screen does not fit: ${JSON.stringify(fit)}`);
        const more = await oneMoreLine(page);
        if (more.facts > more.bar) fail(`${lang} ${w}x${hgt}: with «${room}» chosen (stakes ${level}) the first screen has no room for one more line under the settings: ${JSON.stringify(more)}`);
        if (fit.lines > 1 || !fit.beside || fit.clash) fail(`${lang} ${w}x${hgt}: the line under «${room}» should be one line beside its buttons: ${JSON.stringify(fit)}`);
      }
      if (w === 1920 && room !== 'family') await shot(page, 'setup-' + room + '-' + w + sfx);
    }
    await page.locator('.field.room .btn').nth(1).click(); await page.waitForFunction(() => DRAFT.audience === 'family');
    await setup(page, LONG[lang], { theme: 'christmas' });
    await midShow(page);
    await shot(page, 'board-' + w + sfx);
    const box = await page.locator('.door:not(.done)').first().boundingBox();
    BASEBOX[lang + w] = box;
    const fs_ = await page.evaluate(() => ({ note: parseFloat(getComputedStyle(document.querySelector('.d-note')).fontSize), name: parseFloat(getComputedStyle(document.querySelector('.d-name')).fontSize), board: document.querySelector('.board').getBoundingClientRect().width, overflow: document.documentElement.scrollWidth > innerWidth, down: document.documentElement.scrollHeight > innerHeight + 1, scoreAfter: document.querySelector('.score').getBoundingClientRect().left > document.querySelector('.wall').getBoundingClientRect().left, cut: [...document.querySelectorAll('.tribe-h, .p-name, .tools button')].filter(e => e.scrollWidth > e.clientWidth + 1).length, persian: /[\u0600-\u06FF]/.test(document.getElementById('app').innerText) }));
    console.log(`${lang} ${w}x${hgt}: closed door ${Math.round(box.width)}x${Math.round(box.height)}, opened-door text ${fs_.name}px/${fs_.note}px, board ${Math.round(fs_.board)}px wide`);
    if (fs_.scoreAfter !== (lang !== 'fa')) fail(`${lang} ${w}x${hgt}: the scoreboard is on the wrong side of the wall for this language`);
    if (fs_.down || fs_.cut) fail(`${lang} ${w}x${hgt}: the board does not fit: ${JSON.stringify(fs_)}`);
    if (lang !== 'fa' && fs_.persian) fail(`${lang} ${w}x${hgt}: the board still has Persian on it`);
    if (box.width / box.height > 1.5) fail(`${lang} ${w}x${hgt}: doors are stretched (${Math.round(box.width)}x${Math.round(box.height)})`);
    if (fs_.note < 12.5) fail(`${lang} ${w}x${hgt}: opened-door note text is ${fs_.note}px`);
    if (fs_.overflow) fail(`${lang} ${w}x${hgt}: the page scrolls sideways`);
    if (w !== 5120) {
      await (await B(page, '.tools button', 'خزانه')).click(); await page.waitForTimeout(400); await shot(page, 'vault-' + w + sfx); await page.click('.xbtn');
    }
    if (w === 1920) {
      for (const size of await page.evaluate(() => WALLS.map(x => x[0]))) {
        const m = await page.evaluate(n => {
          S.wall = n; S.doors = Array.from({ length: n }, (_, i) => ({ n: i + 1, done: i % 9 === 4, type: i % 9 === 4 ? 'estimate' : null, note: i % 9 === 4 ? starsWord(2) : '' })); render();
          const d = [...document.querySelectorAll('.door')], closed = d.find(x => !x.classList.contains('done')).getBoundingClientRect(), wall = document.querySelector('.wall').getBoundingClientRect();
          const num = d.find(x => !x.classList.contains('done')).querySelector('.d-num'), nb = num.getBoundingClientRect();
          const spill = d.some(x => { const r = x.getBoundingClientRect(); return r.right > wall.right + 1 || r.left < wall.left - 1 || r.bottom > wall.bottom + 1; });
          const cut = [...document.querySelectorAll('.door.done .recess')].some(r => r.scrollHeight > r.clientHeight + 2);
          return { count: d.length, w: Math.round(closed.width), h: Math.round(closed.height), num: Math.round(nb.width), spill, cut, side: document.documentElement.scrollWidth > innerWidth };
        }, size);
        console.log(`  wall of ${size}: door ${m.w}x${m.h}, number ${m.num}px wide`);
        if (m.count !== size || m.spill || m.side) fail(`wall of ${size}: ${JSON.stringify(m)}`);
        if (m.w / m.h > 1.1 || m.h / m.w > 1.9) fail(`wall of ${size}: door shape ${m.w}x${m.h}`);
        if (m.num > m.w * 0.62) fail(`wall of ${size}: the number (${m.num}px) crowds a ${m.w}px door`);
        if (m.cut) fail(`wall of ${size}: an opened door cuts off its text`);
        if (size === 12 || size === 50) await shot(page, 'wall-' + size + sfx);
      }
      await page.evaluate(() => { S.wall = 40; S.doors = Array.from({ length: 40 }, (_, i) => ({ n: i + 1, done: false, type: null, note: '' })); persist(); render(); });
      await page.evaluate(() => { S.plan[S.played] = 'who'; persist(); });
      await page.locator('.door:not(.done)').nth(3).click(); await page.waitForSelector('.card'); await page.waitForTimeout(350);
      await page.keyboard.press('Enter'); await page.waitForSelector('[data-phase="live"]'); await page.waitForTimeout(600);
      await shot(page, 'live-' + w + sfx);
      await page.click('.card .xbtn');
      await page.evaluate(() => { playCard('charades', 0); }); await page.waitForTimeout(350);
      await page.keyboard.press('Enter'); await page.waitForTimeout(350); await page.keyboard.press('Enter'); await page.waitForSelector('[data-phase="live"]'); await page.waitForTimeout(300);
      await shot(page, 'operator-' + w + sfx);
      await page.click('.card .xbtn');
      await page.evaluate(() => { playCard('hotbox', 0); }); await page.waitForTimeout(900);
      await shot(page, 'card-' + w + sfx);
      await page.click('.card .xbtn');
      await page.evaluate(() => { playCard('taboo', 0); }); await page.waitForTimeout(350);
      await page.keyboard.press('Enter'); await page.waitForSelector('[data-phase="live"]'); await page.waitForTimeout(300);
      await shot(page, 'taboo-' + w + sfx);
      await page.click('.card .xbtn');
      await page.evaluate(() => { playCard('famil', 0); }); await page.waitForTimeout(350);
      await page.keyboard.press('Enter'); await page.waitForSelector('[data-phase="live"]'); await page.waitForTimeout(300);
      await shot(page, 'famil-' + w + sfx);
      await page.click('.card .xbtn');
      await page.evaluate(() => { playCard('five', 0); }); await page.waitForTimeout(350);
      await page.keyboard.press('Enter'); await page.waitForTimeout(500);
      await shot(page, 'ten-' + w + sfx);
      await page.click('.card .xbtn');
      await page.evaluate(() => { handoff(7, 2, 5); }); await page.waitForTimeout(900);
      await shot(page, 'handoff-' + w + sfx);
    }
    await page.context().close();
  }
  LANG_NOW = 'fa';
  // every game's name on an opened door, on the three biggest walls, in every theme (two games carry the occasion's name), at two sizes:
  // nothing runs past the door, no name is cut short, no note is cut off. Names are longer in English than in Persian.
  for (const lang of RUN) for (const [w, hgt] of [[1920, 1080], [1280, 720]]) {
    LANG_NOW = lang;
    const page = await newPage(browser, false, { width: w, height: hgt });
    await setup(page, CAST[lang].slice(0, 10));
    let seen = 0;
    for (const size of [40, 45, 50]) for (const theme of await page.evaluate(() => Object.keys(THEMES))) {
      const r = await page.evaluate(({ size, theme }) => {
        S.theme = theme; applyTheme();
        const types = Object.keys(TYPES);
        S.wall = size; S.doors = Array.from({ length: size }, (_, i) => ({ n: i + 1, done: i < types.length, type: types[i % types.length], by: 1, note: starsWord(3) })); render();
        const out = [];
        document.querySelectorAll('.door.done').forEach(d => {
          const box = d.querySelector('.recess'), n = d.querySelector('.d-name'), note = d.querySelector('.d-note'), half = parseFloat(getComputedStyle(n).lineHeight) * 0.6;
          if (box.scrollHeight > box.clientHeight + 2) out.push(n.textContent + ' runs past its door');
          else if (n.scrollHeight - n.clientHeight > half) out.push(n.textContent + ' is cut short');
          else if (note.scrollWidth > note.clientWidth + 1) out.push('the note under ' + n.textContent + ' is cut off');
        });
        return { out, n: document.querySelectorAll('.door.done').length };
      }, { size, theme });
      seen += r.n;
      for (const m of r.out) fail(`${lang} ${w}x${hgt}, wall of ${size}, ${theme}: on an opened door, ${m}`);
    }
    console.log(`${lang} ${w}x${hgt}: ${seen} opened doors read in full, on walls of 40, 45 and 50 in every theme`);
    await page.context().close();
  }
  LANG_NOW = 'fa';
  // reduced motion: the wheel answers at once and the door does not swing
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce', timezoneId: ZONES.fa, locale: LOCALES.fa });
    const page = await ctx.newPage();
    page.on('pageerror', e => fail('pageerror (reduced): ' + e.message));
    await page.goto(FILE); await page.waitForSelector('#names');
    // with the system asking for less motion, no theme drifts or twinkles
    for (const id of await page.evaluate(() => Object.keys(THEMES))) {
      await page.locator(`.theme-b[data-theme-id="${id}"]`).click(); await page.waitForFunction(t => document.documentElement.dataset.theme === t, id);
      const still = await page.evaluate(() => ({ canvas: !!document.getElementById('snowfx'), moving: [...document.querySelectorAll('.lights i, .tstar, .tl, .hero h1 b, .theme-b')].filter(e => getComputedStyle(e).animationName !== 'none').length }));
      if (still.canvas || still.moving) fail(`reduced motion: «${id}» still moves: ${JSON.stringify(still)}`);
    }
    await setup(page, NAMES.slice(0, 9));
    await page.click('.tools >> text=گردونه'); await page.locator('.pbtn').first().click();
    const t0 = Date.now();
    await page.click('text=بچرخان!'); await page.waitForSelector('.w-level');
    if (Date.now() - t0 > 1500) fail('reduced motion: the wheel still waited ' + (Date.now() - t0) + 'ms');
    await ctx.close();
  }
  // every theme at the three sizes: the dress changes, the layout does not. In Persian all of them; in English the three Canadian ones.
  for (const lang of RUN) for (const id of lang === 'fa' ? ['newyear', 'nowruz', 'yalda', 'canadaday', 'thanksgiving', 'aurora', 'party'] : ['canadaday', 'thanksgiving', 'aurora']) for (const [w, hgt] of [[1280, 720], [1920, 1080], [5120, 1440]]) {
    LANG_NOW = lang;
    const sfx = lang === 'fa' ? '' : '-' + lang;
    const page = await newPage(browser, false, { width: w, height: hgt });
    if (w === 1920) { await page.locator(`.theme-b[data-theme-id="${id}"]`).click(); await page.waitForTimeout(300); await shot(page, 'theme-setup-' + id + sfx); }
    await setup(page, LONG[lang], { theme: id });
    await midShow(page);
    if (w === 1920) { await page.waitForTimeout(300); await shot(page, 'theme-' + id + sfx); }
    const box = await page.locator('.door:not(.done)').first().boundingBox();
    const m = await page.evaluate(() => { const sc = document.querySelector('.score').getBoundingClientRect(), th = [...document.querySelectorAll('.tribe-h')]; return { overflow: document.documentElement.scrollWidth > window.innerWidth + 1, down: document.documentElement.scrollHeight > window.innerHeight + 1, score: sc.right <= window.innerWidth + 1 && sc.left >= -1, cut: th.filter(e => e.scrollWidth > e.clientWidth + 1).length, n: th.length }; });
    const base = BASEBOX[lang + w];
    if (base && (Math.abs(box.width - base.width) > 1 || Math.abs(box.height - base.height) > 1)) fail(`${lang} ${id} at ${w}x${hgt}: doors are ${Math.round(box.width)}x${Math.round(box.height)}, the base look has ${Math.round(base.width)}x${Math.round(base.height)}`);
    if (m.overflow || m.down || !m.score) fail(`${id} at ${w}x${hgt}: the page does not fit the screen: ${JSON.stringify(m)}`);
    if (!m.n || m.cut) fail(`${id} at ${w}x${hgt}: ${m.cut} of ${m.n} tribe names are cut off`);
    await page.context().close();
  }
  LANG_NOW = 'fa';
  console.log('screens done');
}

/* ===== A scripted host: it runs a show through the host interface alone. It never reads the page and never uses the mouse.
   The operator's part (live rounds) is played separately, the way a person at the laptop would. ===== */
/* `w` holds the words of the buttons a host presses by name, in the language of the show (hostWords). */
function hostChoice(st, rng, w) {
  const cs = st.controls || [], at = a => a[Math.floor(rng() * a.length)];
  const of = k => cs.filter(c => c.kind === k), buttons = of('button'), players = of('player');
  if (st.phase === 'setup') return null;
  if (st.phase === 'tribes') return 'press ' + w.start;
  if (st.phase === 'board') return 'door ' + at(st.doors);
  if (st.phase === 'round-end' || st.phase === 'final' || st.phase === 'done') { const b = buttons.find(c => c.label.startsWith(w.cont)); return b ? 'press ' + b.n : null; }
  if (!cs.length) return null;
  if (of('box').length) return 'press ' + at(of('box')).n;
  if (of('option').length) return 'press ' + at(of('option')).n;
  if (st.number != null && rng() < 0.5) return 'set ' + Math.floor(rng() * 4);
  if (players.length && st.phase === 'window') {
    const confirm = buttons.find(c => c.label === w.ok), off = players.filter(c => !c.on), others = buttons.filter(c => c !== confirm);
    if (confirm && (rng() < 0.6 || !off.length)) return 'press ' + confirm.n;
    if (!players.some(c => c.on) && others.length && rng() < 0.1) return 'press ' + at(others).n;
    return 'pick ' + at(off.length ? off : players).label;
  }
  if (!buttons.length) return null;
  return 'press ' + (rng() < 0.6 ? buttons[0] : at(buttons)).n;
}
/* What the room must not hear: the words now showing in marked places, apart from the players' own names.
   Two kinds of text are hidden. A label of the game's own (the kind of name a player is guessing) is `fixed`: it is looked for in the status
   letter for letter, as it always was. A word drawn from a list is given away when it stands in the status as a word of its own. Some drawn
   words are also words the game itself uses («ستاره», "team"), and some sit inside one («ستار» in «ستاره»): finding those in a status proves
   nothing. So a drawn word that the game's own sentences, the teams' names or the status's fixed lines contain is marked `own` and is not
   looked for; the other draws of the same game, which are nine in ten, stand for it. */
const HOST_SRC = fs.readFileSync(path.join(HERE, '..', 'src', 'host.js'), 'utf8');
const LETTER = '[\\p{L}\\p{M}\\p{N}\\u200c]';
const wholeWord = (text, w) => new RegExp(`(?<!${LETTER})${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!${LETTER})`, 'u').test(text);
const HUSH = { looked: 0, own: 0 };
const hushWords = async page => {
  const r = await page.evaluate(() => {
    const names = S ? S.players.map(p => p.name) : [], out = [], say = s => TEXT[STRINGS.fa.indexOf(s)], plain = [say('وقت تمام شد'), say('سسِ شماره‌ی')];
    document.querySelectorAll('#modals [data-hush]').forEach(e => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent.trim(); if (t.length >= 3 && !names.includes(t) && !plain.includes(t)) out.push(t); } });
    if (!out.length) return { words: [], own: '' };
    const pack = PACKS[packOf()], drawn = JSON.stringify([pack.lists, pack.aud || {}]);
    return { words: out.map(t => ({ t, fixed: TEXT.includes(t) && !drawn.includes(JSON.stringify(t)) })), own: TEXT.filter(s => typeof s === 'string').join('\n') + '\n' + DATA.tribes.map(t => t.name).join('\n') };
  });
  return r.words.map(x => ({ w: x.t, fixed: x.fixed, own: !x.fixed && wholeWord(r.own + '\n' + HOST_SRC, x.t) }));
};
const hostWords = async page => ({ start: await W(page, 'شروعِ مسابقه'), cont: await W(page, 'ادامه'), ok: await W(page, 'تأیید'), two: await W(page, 'دو بار'), draw: await W(page, 'قرعه‌کشیِ قبیله‌ها'), lang: await page.evaluate(() => LANG), name: await page.evaluate(() => LANGS[LANG].name) });
async function hostShow(page, io, seed, names, opts) {
  opts = opts || {};
  const rng = mulberry(seed), log = [], sizes = [], w = await hostWords(page), hush = { looked: 0, own: 0 };
  let refusedLive = 0, waits = 0;
  const see = async (st, text) => {
    sizes.push(text.length);
    // the lines that only count rounds and name the phase are the status's own words, not the game's: a hidden word may happen to be one of them
    const told = text.split('\n').filter(l => !/^(progress|phase): /.test(l)).join('\n');
    for (const h of await hushWords(page)) { if (h.own) { HUSH.own++; hush.own++; continue; } HUSH.looked++; hush.looked++; if (h.fixed ? told.includes(h.w) : wholeWord(told, h.w)) fail(`host seed ${seed}: the status gives away «${h.w}»`); }
    // (the first screen names the sauce to say there is none: its own two labels; from the teams onward nothing may)
    if (opts.room === 'kids' && log.room && st.phase !== 'setup' && SAUCE[LANG_NOW].test(text) && !log.sauce) { log.sauce = 1; fail(`host seed ${seed}: on a children's night a status names the sauce: ` + (text.match(LANG_NOW === 'fa' ? /[^\n]*سس[^\n]*/ : /[^\n]*\bsauces?\b[^\n]*/i) || [''])[0].slice(0, 160)); }
    if ((await page.$('#modals > :last-child [data-hush]')) && st.phase !== 'private' && !/hidden:/.test(text)) fail(`host seed ${seed}: a hidden word is on screen and the status does not say so`);
    if (st.phase === 'board') { const next = await page.evaluate(() => TYPES[S.plan[S.played]] ? TYPES[S.plan[S.played]].name : ''); if (next && text.includes(next)) fail(`host seed ${seed}: the status names the next card «${next}»`); }
  };
  let r = await io.act('names ' + names.join(w.lang === 'fa' ? '، ' : ', ')); await see(r.status, r.text);
  // before the first door the host is told which language the room reads, so that it speaks it
  if (!r.text.includes(`language: ${w.name} (${w.lang})`)) fail(`host seed ${seed}: the first status does not name the language of the screen (${w.lang}): ${r.text.split('\n').slice(0, 4).join(' | ')}`);
  if (w.lang !== 'fa' && /[\u0600-\u06FF]/.test(r.text.replace(/«فارسی»|فارسی/g, ''))) fail(`host seed ${seed}: the status of a show in ${w.lang} has Persian in it: ` + (r.text.match(/[^\n]*[\u0600-\u06FF][^\n]*/g) || []).filter(l => !/فارسی/.test(l)).slice(0, 2).join(' | '));
  for (const elder of ELDERS) if (names.includes(elder)) r = await io.act('press ' + elder);
  // the operator may ask the host to set the room: it is a button like any other
  if (opts.room) { r = await io.act('press ' + await W(page, { kids: 'با بچه‌ها', family: 'خانوادگی', friends: 'دوستانه' }[opts.room])); log.room = 1; await see(r.status, r.text); if (!new RegExp('^room: ' + opts.room + ': ', 'm').test(r.text)) fail(`host seed ${seed}: after choosing «${opts.room}» the status says: ${(r.text.match(/^room: .*$/m) || ['nothing about the room'])[0]}`); }
  if (opts.passes === 2) r = await io.act('press ' + w.two);
  r = await io.act('press ' + w.draw); await see(r.status, r.text);
  if (!new RegExp('^room: ' + (opts.room || 'family') + ': ', 'm').test(r.text)) fail(`host seed ${seed}: before the first door the status should say who is in the room (${opts.room || 'family'})`);
  if (r.status.phase !== 'tribes') { fail(`host seed ${seed}: could not start from the first screen: ${r.text.split('\n').slice(0, 3).join(' | ')}`); return; }
  if (!/^occasion: .+ · greeting: «.+»$/m.test(r.text) || !r.status.occasion) fail(`host seed ${seed}: the status does not tell the host the occasion`);
  if (!new RegExp('^language: .+ \\(' + w.lang + '\\)', 'm').test(r.text)) fail(`host seed ${seed}: the status before the first door does not name the language`);
  for (let i = 0; i < 2500; i++) {
    const st = r.status;
    if (st.phase === 'done' && !(st.controls || []).some(c => c.label.startsWith(w.cont))) break;
    if (st.live) {
      // the host may not press now; the operator plays the round
      // asked and pressed in one breath inside the page: at forty times the speed a clock can run out between two calls from here
      if (refusedLive < 6) {
        const x = await page.evaluate(async () => whichDoor.json().live ? await whichDoor.act('press 1') : null);
        if (x !== null) { if (!/^refused/.test(x)) fail(`host seed ${seed}: a press during a live round was not refused`); refusedLive++; }
      }
      const did = await step(page, rng); log.push('op:' + did);
      await page.waitForTimeout(did === 'wait' ? 40 : 12);
      r = await io.act('status'); await see(r.status, r.text); continue;
    }
    const cmd = hostChoice(st, rng, w);
    if (!cmd) { waits++; await page.waitForTimeout(30); r = await io.act('status'); if (waits > 900) { fail(`host seed ${seed}: nothing to do for too long in phase ${st.phase}; last: ${log.slice(-6).join(' | ')}`); break; } continue; }
    waits = 0; log.push(cmd);
    r = await io.act(cmd); await see(r.status, r.text);
    if (/^(unknown|error)/.test(r.text)) fail(`host seed ${seed}: «${cmd}» answered: ${r.text.split('\n')[0]}`);
    if (w.lang !== 'fa' && /[\u0600-\u06FF]/.test(r.text) && !log.persian) { log.persian = 1; fail(`host seed ${seed}: a status of a show in ${w.lang} has Persian in it: ` + (r.text.match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 160)); }
  }
  const s = await state(page);
  if (!s || s.phase !== 'done' || !s.final || !s.final.winner) fail(`host seed ${seed}: the show did not finish (phase ${s && s.phase}); last: ${log.slice(-8).join(' | ')}`);
  else {
    const picks = s.players.map(p => p.picks);
    if (new Set(picks).size !== 1) fail(`host seed ${seed}: unequal picks ${picks.join(',')}`);
    if (s.audience !== (opts.room || 'family')) fail(`host seed ${seed}: the show ran for «${s.audience}», the host had set «${opts.room || 'family'}»`);
    if (opts.room === 'kids' && (s.forfeit !== 'dares' || s.stakes !== 'gentle' || s.ev.cut)) fail(`host seed ${seed}: a children's night run by the host: ${s.forfeit}, ${s.stakes}, cut ${s.ev.cut}`);
  }
  sizes.sort((a, b) => a - b);
  const longest = sizes[sizes.length - 1], typical = sizes[Math.floor(sizes.length / 2)];
  if (longest > 2500) fail(`host seed ${seed}: a status of ${longest} characters`);
  if (typical > 1200) fail(`host seed ${seed}: the typical status is ${typical} characters`);
  console.log(`host seed ${seed} (${w.lang}${opts.room ? ', ' + opts.room : ''}): ${names.length} players, ${s ? s.passes : '?'} rounds, ${log.length} steps, ${sizes.length} statuses (typical ${typical}, longest ${longest} characters), ${refusedLive} live presses refused, ${hush.looked} hidden words looked for${hush.own ? ' (' + hush.own + ' left out: also a word the game itself uses)' : ''}`);
}

if (MODE === 'all' || MODE === 'host') {
  // --- inside the page: whole shows through whichDoor alone ---
  for (const [seed, n, passes, lang, room] of [[1, 9, 2, 'fa'], [2, 5, 3, 'fa'], [4, 9, 2, 'en'], [5, 7, 2, 'en', 'kids'], [6, 6, 2, 'fa', 'friends'], [7, 6, 2, 'fa', 'kids']].filter(x => RUN.includes(x[3]))) {
    LANG_NOW = lang;
    const page = await newPage(browser, true);
    const io = { act: cmd => page.evaluate(async c => { const text = await whichDoor.act(c); return { text, status: whichDoor.json() }; }, cmd) };
    await hostShow(page, io, seed, CAST[lang].slice(0, n), { passes, room });
    await page.context().close();
  }
  LANG_NOW = 'fa';
  // --- through the launcher: the same, over the laptop's own interface ---
  const srv = spawn(process.execPath, [SERVER, '8793'], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  const H = 'http://127.0.0.1:8793/api/host/';
  const httpAct = async cmd => { const r = await fetch(H + 'act?format=json', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cmd }) }); if (!r.ok) return { text: 'error ' + r.status + ' ' + await r.text(), status: {} }; const j = await r.json(); return { text: j.text, status: j.status || {} }; };
  try {
    {
      // the host's own command, as the start-here page has someone run it: against the real launcher with the real page open
      const KITDIR = path.dirname(SERVER);
      const cli = (...a) => new Promise(resolve => { const p = spawn(process.execPath, [path.join(KITDIR, 'host.mjs'), '--port', '8793', ...a], { cwd: KITDIR, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => resolve({ code, out })); });
      let c = await cli('check');
      if (c.code !== 2 || !/game page:/.test(c.out) || /^Ready\./m.test(c.out)) fail('host command: with the launcher up and no page open, check should say the page is missing: ' + c.out.replace(/\n/g, ' | ').slice(0, 200));
      const page = await newPage(browser, true, null, 'http://localhost:8793/', null, { lang: 'en' });
      await page.waitForFunction(() => NET.ok);
      await page.locator('.field.room .btn').nth(0).click(); await page.waitForFunction(() => DRAFT.audience === 'kids');
      await page.waitForTimeout(400);
      c = await cli('check');
      if (c.code !== 0 || !/^Ready\./m.test(c.out) || !/language: {2}English \(en\)/.test(c.out) || !/room: {6}kids/.test(c.out) || !/game page: open · setup/.test(c.out)) fail('host command: check on an English children\'s first screen should say so and end with Ready: ' + c.out.replace(/\n/g, ' | ').slice(0, 300));
      c = await cli('status');
      if (c.code !== 0 || !/^Which Door\? status/.test(c.out) || !/^room: kids: /m.test(c.out)) fail('host command: status: ' + c.out.slice(0, 160));
      c = await cli('do', 'names Ava, Ben, Mina, Noah, Zoe');
      const typed = await page.evaluate(() => parseNames(DRAFT.text).join());
      if (c.code !== 0 || typed !== 'Ava,Ben,Mina,Noah,Zoe') fail('host command: `do "names …"` should enter the players: ' + typed + ' / ' + c.out.slice(0, 120));
      c = await cli('wait', '1');
      if (c.code !== 0 || !/^Which Door\? status/m.test(c.out)) fail('host command: wait 1: ' + c.out.slice(0, 120));
      c = await cli('do', 'door 12');
      if (c.code !== 0 || !/refused|not|first/i.test(c.out)) fail('host command: a door on the first screen should be refused in words, not fail: ' + c.code + ' ' + c.out.slice(0, 160));
      console.log('host command: check, status, do and wait against the real launcher and page (an English children\'s first screen)');
      await page.context().close();
    }
    {
      const page = await newPage(browser, true, null, 'http://localhost:8793/');
      await page.waitForFunction(() => NET.ok);
      await hostShow(page, { act: httpAct }, 3, NAMES.slice(0, 10), {});
      await page.context().close();
      // a check that never looks passes for ever: across these shows a hidden word must have been on screen, and looked for, many times
      if (HUSH.looked < 5) fail(`host: only ${HUSH.looked} hidden words were looked for in all the statuses of these shows (${HUSH.own} left out as the game's own words)`);
    }
    {
      // at real speed: timing, the live rule, cue lines, and who may call
      const page = await newPage(browser, false, null, 'http://localhost:8793/');
      await page.waitForFunction(() => NET.ok);
      const cueShown = () => page.evaluate(() => { const e = document.querySelector('#modals .say'); return !!e && getComputedStyle(e).display !== 'none'; });
      await page.fill('#names', NAMES.slice(0, 6).join('\n'));
      await page.click('#start-draw'); await page.waitForSelector('.tribes-view'); await page.click('text=شروعِ مسابقه'); await page.waitForSelector('.wall'); await skipBrief(page);
      await page.evaluate(() => { S.plan[0] = 'five'; persist(); });
      await page.locator('.door').nth(2).click(); await page.waitForSelector('.modal.card');
      if (!await cueShown()) fail('host: with no host listening, the cue line should be on the card');
      let t0 = Date.now(), r = await httpAct('status');
      if (Date.now() - t0 > 300) fail(`host: a status call took ${Date.now() - t0} ms`);
      if (!r.status.say || !(r.status.rules || []).length) fail('host: the status of a card should carry its cue line and its rules');
      await page.waitForFunction(() => document.body.classList.contains('no-cues'), null, { timeout: 25000 }).catch(() => fail('host: the page did not learn that a host is listening'));
      if (await cueShown()) fail('host: with a host listening, the cue line must leave the TV');
      t0 = Date.now(); r = await httpAct('press 1');
      if (Date.now() - t0 > 600) fail(`host: a press took ${Date.now() - t0} ms`);
      if (!r.status.clock || r.status.clock.state !== 'stopped') fail('host: the question should be showing with the clock stopped: ' + JSON.stringify(r.status.clock));
      r = await httpAct('press s');
      if (!r.status.live || r.status.clock.state !== 'running') fail('host: after S the round should be live with the clock running');
      r = await httpAct('press space');
      if (!/^refused/.test(r.text) || !(await page.$('.modal.card[data-phase="live"]'))) fail('host: a press in a live round must be refused and change nothing');
      const waiting = (async () => { const t = Date.now(), x = await fetch(H + 'wait?timeout=20&format=json').then(q => q.json()); return { ms: Date.now() - t, x }; })();
      await page.waitForTimeout(700);
      const pressed = Date.now();
      await page.keyboard.press('Space');
      const w = await waiting;
      if (Date.now() - pressed > 1000) fail(`host: wait came back ${Date.now() - pressed} ms after the operator's press`);
      if (w.x.status.live) fail('host: after the operator pressed, the status should no longer be live');
      // another device on the network is refused
      const lan = await fetch('http://127.0.0.1:8793/api/info').then(q => q.json()).then(j => j.lan[0]);
      if (lan) { const code = await fetch(lan + '/api/host/status').then(q => q.status).catch(() => 0); if (code !== 403) fail('host: a call from another address answered ' + code); }
      await page.context().close();
    }
  } finally { srv.kill(); }
}

if (MODE === 'docs') {
  // The pictures in the READMEs, taken from a TV-sized layout and written 1600 pixels wide: the Persian set in docs/screenshots,
  // the English set in docs/screenshots/en. Run: node test/run.mjs docs
  const TV = { width: 1920, height: 1080 };
  for (const lang of ['fa', 'en']) {
    LANG_NOW = lang;
    const OUT = path.join(HERE, '..', 'docs', 'screenshots', lang === 'fa' ? '' : lang);
    fs.mkdirSync(OUT, { recursive: true });
    const pic = (page, name) => page.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 86 });
    const cast = CAST[lang].slice(0, 10);
    try {
      let page = await newPage(browser, false, TV, null, 1600 / 1920);
      await page.locator('.theme-b[data-theme-id="christmas"]').click();
      await page.fill('#names', cast.join('\n'));
      for (const elder of ELDERS) if (cast.includes(elder)) await page.locator('.chip.pick', { hasText: elder }).click();
      await page.evaluate(() => { const ta = document.getElementById('names'); ta.scrollTop = 0; ta.blur(); });
      await page.waitForTimeout(500); await pic(page, 'first-screen');
      await page.click('#start-draw'); await page.waitForSelector('.tribes-view');
      await page.waitForTimeout(500); await pic(page, 'tribes');
      await (await B(page, '.bar .btn', 'شروعِ مسابقه')).click(); await page.waitForSelector('.wall'); await skipBrief(page);
      await midShow(page); await page.waitForTimeout(500); await pic(page, 'board');
      await page.evaluate(() => { playCard('hotbox', 0); }); await page.waitForTimeout(900); await pic(page, 'card');
      await page.click('.card .xbtn');
      await page.evaluate(() => { handoff(7, 2, 5); }); await page.waitForTimeout(900); await pic(page, 'gift-handoff');
      await page.context().close();

      page = await newPage(browser, false, { width: 5120, height: 1440 }, null, 2400 / 5120);
      await setup(page, cast, { theme: 'christmas' }); await midShow(page); await page.waitForTimeout(500); await pic(page, 'board-ultrawide');
      await page.context().close();
      for (const id of ['newyear', 'nowruz', 'yalda', 'canadaday', 'thanksgiving', 'aurora', 'party']) {
        page = await newPage(browser, false, TV, null, 960 / 1920);
        await setup(page, cast, { theme: id }); await midShow(page); await page.waitForTimeout(700); await pic(page, 'theme-' + id);
        await page.context().close();
      }

      // the pairing screen needs the launcher; the address it shows is replaced by one reserved for documentation
      const srv = spawn(process.execPath, [SERVER, '8791'], { stdio: 'ignore' });
      await new Promise(r => setTimeout(r, 900));
      try {
        const tv = await newPage(browser, false, TV, 'http://localhost:8791/', 1600 / 1920, { before: p => p.route('**/api/info', r => r.fulfill({ json: { app: 'doors', lan: ['http://192.0.2.10:8000'] } })) });
        await setup(tv, cast.slice(0, 9), { theme: 'christmas' });
        await tv.waitForFunction(() => NET.ok);
        await tv.evaluate(() => { playCard('drawspy', 0); });
        await (await B(tv, '.modal.card .btn', 'گوشیِ نقش‌ها را آماده کن')).click(); await (await B(tv, '.modal.card button', 'هر کس با گوشیِ خودش')).click(); await (await B(tv, '.modal.card button', 'یک جاسوس')).click(); await tv.waitForSelector('.wait .qr svg');
        await tv.waitForTimeout(500); await pic(tv, 'phone-pairing');
        await tv.context().close();
      } finally { srv.kill(); }
      console.log(`README pictures (${lang}) written to ${path.relative(path.join(HERE, '..'), OUT)}`);
    } catch (e) { fail(`docs (${lang}): ` + e.message.split('\n')[0]); }
  }
  LANG_NOW = 'fa';
}

if (MODE === 'all' || MODE === 'net') {
  // --- one phone passed round: the TV prepares a deal, one phone pairs and deals, locks, draws, and opens the answer only on the laptop's word ---
  let srv = spawn(process.execPath, [SERVER, '8791'], { stdio: 'ignore' }), at = 0;
  await new Promise(r => setTimeout(r, 900));
  try {
    at = 1;
    const tv = await newPage(browser, false, { width: 1920, height: 1080 }, 'http://localhost:8791/');
    at = 2;
    await setup(tv, NAMES.slice(0, 9));
    at = 3;
    await tv.waitForFunction(() => NET.ok);
    at = 4;
    await tv.evaluate(MARKED);
    await tv.evaluate(() => { playCard('drawspy', 0); });
    at = 5;
    await tv.click('text=گوشیِ نقش‌ها را آماده کن');
    at = 6;
    await tv.locator('.modal.card button', { hasText: 'یک گوشی، دست‌به‌دست' }).click();
    at = 7;
    await tv.waitForSelector('.wait .qr svg');
    at = 8;
    await shot(tv, 'tv-waiting');
    at = 9;
    const tvText = await tv.textContent('.card');
    at = 10;
    const code = (await tv.textContent('.code')).trim();
    at = 11;
    const phone = await newPage(browser, false, { width: 390, height: 844 }, 'http://localhost:8791/?k=' + code + '#dealer');
    at = 12;
    await phone.waitForSelector('text=شروعِ پخش', { timeout: 8000 });
    await phone.evaluate(MARKED);
    at = 13;
    await shot(phone, 'phone-confirm');
    // a second phone is refused while the first is paired
    at = 14;
    const intruder = await newPage(browser, false, { width: 390, height: 844 }, 'http://localhost:8791/?k=' + code + '#dealer');
    at = 15;
    await intruder.waitForSelector('#pair-code', { timeout: 8000 });
    at = 16;
    await intruder.fill('#pair-code', code); await intruder.click('text=وصل شو'); await intruder.waitForTimeout(500);
    at = 17;
    if (!await intruder.$('#pair-code')) fail('net: a second phone got in');
    at = 18;
    await intruder.context().close();
    at = 19;
    await phone.click('text=شروعِ پخش');
    at = 20;
    let spies = 0;
    at = 21;
    for (let i = 0; i < 9; i++) {
      await phone.click('text=منم؛ نقشم را نشان بده');
      if (await phone.$('.role.spy')) spies++;
      if (i === 2) { await phone.reload(); await phone.waitForSelector('text=منم؛ نقشم را نشان بده', { timeout: 8000 }); if (await phone.$('.role')) fail('net: a role was visible after reload'); await phone.click('text=منم؛ نقشم را نشان بده'); }
      await phone.click('text=دیدم؛ پنهان کن');
      if (i === 4) {
        // the phone itself cannot go back to an earlier role; the laptop can send it one person back
        if (await phone.$('text=برگرد به نفرِ قبل')) fail('net: the linked phone still offers to go back by itself');
        const at = await phone.evaluate(() => DL.i);
        await tv.click('text=یک نفر عقب برگرد');
        await phone.waitForFunction(n => DL.i === n - 1 && DL.step === 'pass', at, { timeout: 8000 }).catch(() => fail('net: the laptop\'s step back did not reach the phone'));
        await phone.click('text=منم؛ نقشم را نشان بده'); await phone.click('text=دیدم؛ پنهان کن');
      }
    }
    at = 22;
    if (spies !== 1 && spies !== 2) fail('net: expected one spy (two if the repeated seat was the spy), saw ' + spies);
    at = 23;
    await tv.waitForSelector('text=نقش‌ها آماده است', { timeout: 8000 });
    at = 24;
    await shot(tv, 'tv-ready');
    at = 25;
    const secret = await phone.evaluate(() => DL.word);
    at = 26;
    if ((tvText + await tv.textContent('.card')).includes(secret)) fail('net: the TV showed the secret word');
    // after the last role the phone is locked: no button opens the answer, and the answer is nowhere on its screen
    at = 27;
    const locked = await phone.evaluate(() => ({ text: document.body.innerText, role: !!document.querySelector('.role'), buttons: [...document.querySelectorAll('.deal button')].map(b => b.textContent) }));
    if (!/^رمزواژه/.test(secret)) fail('net: the phone did not deal from the test\'s own words');
    at = 28;
    if (locked.text.includes(secret) || locked.role || locked.buttons.length || !/قفل/.test(locked.text)) fail('net: after the last role the phone should be locked with nothing to press: ' + JSON.stringify(locked.buttons));
    at = 29;
    await tv.click('text=شروعِ بازی');
    at = 30;
    await tv.waitForSelector('canvas.cv');
    // the same phone now carries the canvas: a line drawn on it reaches the TV within half a second
    at = 31;
    await phone.waitForSelector('canvas.cv', { timeout: 8000 });
    at = 32;
    if (await inked(tv) !== 0) fail('net: the TV canvas should start empty');
    at = 33;
    const who0 = await tv.textContent('.cv-who');
    // a busy test machine can stall a screen once, so three lines are timed and the quickest has to make it
    let lag = 9999;
    for (let k = 0; k < 3 && lag > 500; k++) lag = Math.min(lag, (await lagOf(phone, [0.2, 0.3 + k * 0.1, 0.7, 0.6 + k * 0.1], [tv]))[0]);
    if (lag > 500) fail(`net: the line took ${lag} ms from the first touch on the phone to the TV; half a second is the limit`);
    at = 39;
    await tv.waitForFunction(w => document.querySelector('.cv-who').textContent !== w, who0, { timeout: 5000 }).catch(() => fail('net: the turn did not move on after the line'));
    await tv.click('text=نقاشی تمام؛ رأی‌گیری'); await tv.click('text=نتیجه را ثبت کن');
    at = 41;
    await tv.waitForSelector('text=جواب را آزاد کن');
    at = 42;
    if ((await phone.evaluate(() => document.body.innerText)).includes(secret)) fail('net: the phone showed the answer before the laptop released it');
    at = 43;
    await tv.click('text=جواب را آزاد کن');
    at = 44;
    await phone.waitForFunction(w => document.body.innerText.includes(w), secret, { timeout: 8000 }).catch(() => fail('net: the phone did not open the answer after the release'));
    at = 45;
    await shot(phone, 'phone-released');
    at = 46;
    await tv.waitForSelector('.pgrid', { timeout: 5000 }).catch(() => fail('net: with one phone the TV should ask who the spy was'));
    at = 47;
    await tv.context().close(); await phone.context().close();
    console.log(`one phone passed round: dealt, locked, drew (line on the TV after ${lag} ms from first touch), released`);
  } catch (e) { fail(`net test (one phone), step ${at}: ` + e.message.split('\n')[0]); }
  srv.kill();

  // --- everyone's phone: ten phones join, each sees its own role only, a line is seen everywhere, and the answer waits for the laptop ---
  srv = spawn(process.execPath, [SERVER, '8795'], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 900));
  try {
    at = 48;
    const cast = NAMES.slice(0, 10), LOCAL = 'http://localhost:8795';
    at = 49;
    const lan = await fetch(LOCAL + '/api/info').then(q => q.json()).then(j => j.lan[0]).catch(() => null);
    at = 50;
    const far = lan || LOCAL;            // phones come in by the network address when the machine has one, as real phones do
    at = 51;
    const tv = await newPage(browser, false, { width: 1920, height: 1080 }, LOCAL + '/');
    at = 52;
    await setup(tv, cast);
    at = 53;
    await tv.waitForFunction(() => NET.ok);
    at = 54;
    await tv.waitForFunction(() => tableSent.length > 2);
    at = 55;
    const phones = {};
    at = 56;
    for (const n of cast) {
      const ph = await newPage(browser, false, { width: 390, height: 844 }, far + '/#join');
      await ph.locator('.seats button', { hasText: n }).first().click({ timeout: 8000 });
      await ph.waitForSelector('text=سلام ' + n, { timeout: 8000 });
      phones[n] = ph;
    }
    at = 57;
    await shot(phones[cast[0]], 'seat-idle');
    // a device that has not joined sees the names, all taken, and nothing to press; it cannot take a claimed seat or read the laptop's view
    at = 58;
    const guest = await newPage(browser, false, { width: 390, height: 844 }, far + '/#join');
    at = 59;
    await guest.waitForSelector('.seats button', { timeout: 8000 });
    at = 60;
    const g = await guest.evaluate(async () => ({ free: [...document.querySelectorAll('.seats button')].filter(b => !b.disabled).length, roles: document.querySelectorAll('.role, canvas.cv').length, take: (await fetch('api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: document.querySelector('.seats button').textContent.split(' · ')[0] }) })).status, status: (await fetch('api/status')).status, release: (await fetch('api/release', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).status }));
    at = 61;
    if (g.free || g.roles || g.take !== 409) fail('net: a device that has not joined should see only taken names: ' + JSON.stringify(g));
    at = 62;
    if (lan && (g.status !== 403 || g.release !== 403)) fail('net: a phone could reach the laptop\'s controls: ' + JSON.stringify(g));
    // the TV starts a round on everyone's phones
    at = 63;
    await tv.evaluate(MARKED);
    await tv.evaluate(() => { playCard('drawspy', 0); });
    at = 64;
    await tv.click('text=گوشیِ نقش‌ها را آماده کن');
    at = 65;
    await tv.locator('.modal.card button', { hasText: 'هر کس با گوشیِ خودش' }).click();
    at = 66;
    await tv.locator('.modal.card button', { hasText: 'یک جاسوس' }).click();
    at = 67;
    await tv.waitForSelector('text=نقش‌ها روی گوشی‌هاست');
    at = 68;
    await shot(tv, 'tv-all-phones');
    at = 69;
    const roles = {};
    at = 70;
    for (const [k, n] of cast.entries()) {
      const ph = phones[n];
      await ph.waitForSelector('text=نقشم را نشان بده', { timeout: 8000 });
      if (k === 3) { await ph.reload(); await ph.waitForSelector('text=نقشم را نشان بده', { timeout: 8000 }); if (await ph.$('.role')) fail('net: a role was on screen right after a reload'); }
      await ph.click('text=نقشم را نشان بده'); await ph.waitForSelector('.role');
      roles[n] = await ph.evaluate(() => ({ spy: !!document.querySelector('.role.spy'), word: document.querySelector('.role.spy') ? '' : document.querySelector('.role b').textContent, all: document.body.innerText + JSON.stringify(SEAT.d) }));
      if (k === 0) await shot(ph, 'seat-role');
      await ph.click('text=دیدم؛ پنهان کن');
    }
    at = 71;
    const spyNames = cast.filter(n => roles[n].spy), word = roles[cast.find(n => !roles[n].spy)].word;
    at = 72;
    if (spyNames.length !== 1) fail('net: expected one spy among ten phones, found ' + spyNames.length);
    if (!/^رمزواژه/.test(word)) fail('net: the round was not dealt from the test\'s own words: ' + word);
    at = 73;
    for (const n of cast) {
      if (!roles[n].spy && roles[n].word !== word) fail(`net: ${n} was shown a different word`);
      if (roles[n].spy && roles[n].all.includes(word)) fail('net: the spy\'s phone was sent the word');
      if (/"spies"|"answer"/.test(roles[n].all)) fail(`net: ${n}'s phone was told who the spy is`);
    }
    at = 74;
    await tv.waitForSelector('text=نقش‌ها آماده است', { timeout: 8000 });
    // before the release the answer is nowhere on the laptop: not in the game's state, its save, the host's status, the screen, or the launcher's replies
    at = 75;
    const leak = async where => {
      const t = await tv.evaluate(() => JSON.stringify(S) + JSON.stringify(Object.assign({}, localStorage)) + whichDoor.status() + document.body.innerText + JSON.stringify(whichDoor.json()));
      const replies = await (await fetch(LOCAL + '/api/status')).text() + await (await fetch(far + '/api/join')).text();
      if (t.includes(word) || replies.includes(word) || /"spies"|"answer"/.test(replies)) fail(`net: the secret word was on the laptop ${where}`);
    };
    at = 76;
    await leak('when the roles were ready');
    at = 77;
    await tv.click('text=شروعِ بازی');
    at = 78;
    await tv.waitForSelector('canvas.cv');
    // the first to draw is whoever opened the door; that phone draws, and the TV and another phone show the line
    at = 79;
    const first = await tv.evaluate(() => turnP().name), other = cast.find(n => n !== first), third = cast.find(n => n !== first && n !== other);
    at = 80;
    for (const n of [first, other]) await phones[n].waitForSelector('canvas.cv', { timeout: 8000 });
    at = 81;
    await phones[other].waitForFunction(() => /نوبتِ/.test(document.getElementById('seat-turn').textContent));
    // a phone whose turn it is not cannot draw
    at = 82;
    await drawLine(phones[other], 0.2, 0.2, 0.6, 0.2); await tv.waitForTimeout(400);
    at = 83;
    if (await inked(tv) !== 0) fail('net: a phone drew out of turn');
    at = 84;
    if (!/نوبتِ توست/.test(await phones[first].textContent('#seat-turn'))) fail('net: the first phone was not told it is its turn');
    at = 85;
    let onTv = 9999, onPhone = 9999;
    for (let k = 0; k < 3 && Math.max(onTv, onPhone) > 500; k++) {
      if (k) { await tv.click('text=خطِ آخر را پاک کن'); await tv.waitForFunction(`${INKED} === 0`, null, { timeout: 5000 }); await phones[first].waitForFunction(() => /نوبتِ توست/.test(document.getElementById('seat-turn').textContent), null, { timeout: 5000 }); }
      const [a, b] = await lagOf(phones[first], [0.2, 0.3, 0.7, 0.6], [tv, phones[other]]);
      if (Math.max(a, b) < Math.max(onTv, onPhone)) { onTv = a; onPhone = b; }
    }
    if (Math.max(onTv, onPhone) > 500) fail(`net: the line took ${onTv} ms to the TV and ${onPhone} ms to another phone from the first touch; half a second is the limit`);
    await shot(phones[other], 'seat-draw');
    at = 91;
    await tv.waitForFunction(n => !document.querySelector('.cv-who').textContent.includes(n), first, { timeout: 5000 }).catch(() => fail('net: the turn did not pass to the next player'));
    // the laptop takes the line back: every screen loses it
    at = 92;
    await tv.click('text=خطِ آخر را پاک کن');
    at = 93;
    await tv.waitForFunction(`${INKED} === 0`, null, { timeout: 5000 }).catch(() => fail('net: the line was not taken back on the TV'));
    at = 94;
    await leak('during the drawing');
    at = 95;
    await tv.click('text=نقاشی تمام؛ رأی‌گیری'); await tv.click('text=نتیجه را ثبت کن');
    at = 96;
    await tv.waitForSelector('text=جواب را آزاد کن');
    at = 97;
    await leak('just before the release');
    at = 98;
    if ((await phones[third].evaluate(() => document.body.innerText + JSON.stringify(SEAT.d))).match(/"answer"/)) fail('net: a phone had the answer before the release');
    at = 99;
    await tv.click('text=جواب را آزاد کن');
    at = 100;
    await tv.waitForSelector('.modal.card .bigword', { timeout: 5000 });
    at = 101;
    const shown = await tv.evaluate(() => ({ title: document.querySelector('.modal.card .ctitle').textContent, word: document.querySelector('.modal.card .bigword').textContent }));
    at = 102;
    if (shown.word !== word || !shown.title.includes(spyNames[0])) fail(`net: after the release the TV should show «${word}» and ${spyNames[0]}; it shows ${JSON.stringify(shown)}`);
    at = 103;
    await phones[spyNames[0]].waitForFunction(w => document.body.innerText.includes(w), word, { timeout: 8000 }).catch(() => fail('net: the phones did not show the answer after the release'));
    at = 104;
    await shot(tv, 'tv-released');
    // the verdict needs no guessing on the laptop: the spy is known; then the round ends and the phones rest
    at = 105;
    await tv.click('text=نتیجه را ثبت کن');
    at = 106;
    if (await tv.$('.pgrid')) fail('net: with everyone\'s phones the TV should not have to ask who the spy was');
    at = 107;
    await tv.evaluate(() => { document.querySelector('.modal.card .xbtn').click(); });
    at = 108;
    await phones[other].waitForSelector('text=سلام ' + other, { timeout: 8000 }).catch(() => fail('net: the phones did not go back to rest after the round'));
    // the operator frees a seat: that phone is asked to choose again, and the seat can be taken
    at = 109;
    await tv.click('.tools >> text=ابزار'); await tv.locator('#modals > :last-child button', { hasText: 'اتصالِ گوشی' }).click();
    at = 110;
    await tv.locator('.seats .chip.on', { hasText: third }).click({ timeout: 8000 });
    at = 111;
    await tv.locator('#modals > :last-child button', { hasText: 'آزاد کن' }).click();
    at = 112;
    await phones[third].waitForSelector('text=تو کدام هستی؟', { timeout: 8000 }).catch(() => fail('net: a freed seat did not send its phone back to the list'));
    at = 113;
    await guest.locator('.seats button', { hasText: third }).first().click({ timeout: 8000 });
    at = 114;
    await guest.waitForSelector('text=سلام ' + third, { timeout: 8000 }).catch(() => fail('net: a freed seat could not be taken by another phone'));
    at = 115;
    for (const n of cast) await phones[n].context().close();
    at = 116;
    await guest.context().close(); await tv.context().close();
    console.log(`everyone's phone: ten joined${lan ? ' by the network address' : ''}, one spy, the line on the TV after ${onTv} ms and on another phone after ${onPhone} ms from first touch, answer released by the laptop`);
  } catch (e) { fail(`net test (all phones), step ${at}: ` + e.message.split('\n')[0]); }
  srv.kill();

  // --- languages on the phones: a phone speaks the language of the TV it joins, whatever its own browser speaks ---
  for (const [tvLang, phoneLang] of [['en', 'fa'], ['fa', 'en']].filter(x => RUN.includes(x[0]))) {
    srv = spawn(process.execPath, [SERVER, '8797'], { stdio: 'ignore' });
    await new Promise(r => setTimeout(r, 900));
    try {
      at = 200; LANG_NOW = tvLang;
      const LOCAL = 'http://localhost:8797', cast = CAST[tvLang].slice(0, 6);
      const lan = await fetch(LOCAL + '/api/info').then(q => q.json()).then(j => j.lan[0]).catch(() => null), far = lan || LOCAL;
      const tv = await newPage(browser, false, { width: 1920, height: 1080 }, LOCAL + '/');
      await setup(tv, cast);
      at = 201;
      await tv.waitForFunction(() => NET.ok && tableSent.length > 2);
      const table = await (await fetch(LOCAL + '/api/join')).json();
      if (table.lang !== tvLang) fail(`net (${tvLang}): the launcher was not told the language of the screen: ${JSON.stringify(table).slice(0, 120)}`);
      at = 202;
      const hi = (await W(tv, 'سلام {0}!')), phones = {};
      for (const n of cast) {
        // each phone's browser speaks the other language: it opens in that, learns the TV's, and loads again in it
        const ph = await newPage(browser, false, { width: 390, height: 844 }, far + '/#join', null, { lang: phoneLang });
        let now = '';
        for (let i = 0; i < 60 && now !== tvLang; i++) { now = await ph.evaluate(() => document.documentElement.lang).catch(() => ''); if (now !== tvLang) await ph.waitForTimeout(250); }
        if (now !== tvLang) { fail(`net (${tvLang}): a phone whose browser speaks ${phoneLang} stayed in «${now}»`); break; }
        await ph.locator('.seats button', { hasText: n }).first().click({ timeout: 8000 });
        await ph.waitForSelector('text=' + hi.replace('{0}', n), { timeout: 8000 });
        phones[n] = ph;
      }
      at = 203;
      const look = async (ph, what) => { const t = await ph.evaluate(names => { let s = document.body.innerText; for (const n of names) s = s.split(n).join(''); return { lang: document.documentElement.lang, dir: document.documentElement.dir, kept: localStorage.getItem('shab24-lang'), text: s }; }, cast);
        if (t.lang !== tvLang || t.dir !== (tvLang === 'fa' ? 'rtl' : 'ltr') || t.kept !== tvLang) fail(`net (${tvLang}): a phone ${what} is in «${t.lang}», ${t.dir}, remembering «${t.kept}»`);
        if (tvLang !== 'fa' && /[\u0600-\u06FF]/.test(t.text)) fail(`net (${tvLang}): a phone ${what} still has Persian on it: ` + (t.text.match(/[^\n]*[\u0600-\u06FF][^\n]*/) || [''])[0].slice(0, 100));
        if (tvLang === 'fa' && !/[\u0600-\u06FF]/.test(t.text)) fail(`net (fa): a phone ${what} has no Persian on it`); };
      await look(phones[cast[0]], 'at rest');
      if (tvLang !== 'fa') await shot(phones[cast[0]], 'seat-idle-' + tvLang);
      // a round on everyone's phones: each role is read in the TV's language
      at = 204;
      await tv.evaluate(() => { playCard('drawspy', 0); });
      await (await B(tv, '.modal.card .btn', 'گوشیِ نقش‌ها را آماده کن')).click();
      at = 205;
      await (await B(tv, '.modal.card button', 'هر کس با گوشیِ خودش')).click();
      at = 206;
      const one = await B(tv, '.modal.card button', 'یک جاسوس');
      await one.click({ timeout: 4000 }).catch(() => {});       // asked only when the table is big enough for two
      await tv.waitForSelector('text=' + await W(tv, 'نقش‌ها روی گوشی‌هاست'));
      at = 207;
      const show = await W(tv, 'نقشم را نشان بده'), hide = await W(tv, 'دیدم؛ پنهان کن');
      let spies = 0;
      for (const [k, n] of cast.entries()) {
        const ph = phones[n];
        await ph.waitForSelector('text=' + show, { timeout: 8000 });
        await ph.click('text=' + show); await ph.waitForSelector('.role');
        if (await ph.$('.role.spy')) spies++;
        if (k < 2) await look(ph, 'showing a role');
        if (k === 0 && tvLang !== 'fa') await shot(ph, 'seat-role-' + tvLang);
        await ph.click('text=' + hide);
      }
      if (spies !== 1) fail(`net (${tvLang}): expected one spy among six phones, found ${spies}`);
      at = 208;
      await tv.waitForSelector('text=' + await W(tv, 'نقش‌ها آماده است'), { timeout: 8000 });
      await look(phones[cast[1]], 'waiting for the round');
      const tvText = await tv.evaluate(names => { let s = document.body.innerText; for (const n of names) s = s.split(n).join(''); return s; }, cast);
      if (tvLang !== 'fa' && /[\u0600-\u06FF]/.test(tvText)) fail(`net (${tvLang}): the TV still has Persian on it while roles are dealt`);
      for (const n of cast) await phones[n].context().close();
      await tv.context().close();
      console.log(`phones follow the TV: a ${tvLang} show joined by six phones whose browsers speak ${phoneLang}; every one switched, and read its role in ${tvLang}`);
    } catch (e) { fail(`net test (languages, ${tvLang}), step ${at}: ` + e.message.split('\n')[0]); }
    srv.kill(); LANG_NOW = 'fa';
  }
}

await browser.close();
console.log(errors.length ? '\nERRORS (' + errors.length + '):\n' + [...new Set(errors)].join('\n---\n') : '\nNo errors.');
process.exit(errors.length ? 1 : 0);
