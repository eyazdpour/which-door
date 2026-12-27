'use strict';
/* ===== Content: every word the show can put on screen ===== */
/* The words the games draw from are not here: they live in packs/ as plain files, and the build puts the chosen ones into the page (packs/README.md).
   DATA holds the lists of the pack in use, plus the three tribes of the theme in use. */
const DATA = {
  tribes: [
    { name: 'گوزن‌ها', emoji: '🦌', color: '#f4c35a' },
    { name: 'آدم‌برفی‌ها', emoji: '⛄', color: '#8fd3ff' },
    { name: 'کاج‌ها', emoji: '🎄', color: '#55d18f' }
  ]
};
Object.assign(DATA, PACKS['fa-family'].lists);

/* The running order is built per pass from these lists (see buildPlan). Players believe the doors decide; the show does. */
const TEMPLATE = {
  first: ['who', 'gold', 'five', 'estimate', 'deal', 'memory', 'fate', 'dare', 'thief', 'give', 'five', 'luck', 'who', 'emoji'],
  middle: ['transfer', 'duel', 'order', 'trap', 'auction', 'clue', 'who', 'taste', 'queue', 'minute', 'split', 'five', 'move', 'dare'],
  last: ['fragments', 'council', 'thief', 'split', 'luck', 'who', 'transfer', 'five', 'trap', 'duel', 'give', 'taste', 'memory', 'likely']
};
/* Minutes each card usually takes, including the talk around it. The pace clock and the time estimate use these. */
const MIN = { who: 2.5, gold: 1, five: 1.5, deal: 2, charades: 6, thief: 1.5, drawspy: 9, auction: 3.5, split: 3.5, trap: 2, forehead: 9, council: 3.5, taste: 2.5, duel: 2.5, fate: 1, spy: 8, emoji: 2.5, likely: 2.5, dare: 2, luck: 1, estimate: 2, memory: 1.5, fragments: 1.5, clue: 2.5, order: 2, minute: 2, give: 1.2, move: 1.5, queue: 1, transfer: 1.5, exile: 1.5 };
const MIN_SHORT = { who: 2.2, charades: 5, drawspy: 8, forehead: 7 };
/* A rehearsal only cycles through mechanics, with placeholder words, and keeps its own save. */
const REHEARSAL = ['gold', 'who', 'five', 'gold', 'charades', 'who', 'five'];
const SYNTH = { whoFamous: n => 'اسمِ نمونه ' + fa(n), five: n => 'سه چیزِ نمونه، شماره‌ی ' + fa(n), charades: n => 'کلمه‌ی نمونه ' + fa(n) };
const INK = ['#c5283d', '#1d6fb8', '#1f9d6b', '#d97a00', '#7b3fb5', '#0e8f9c', '#b0336e', '#5a6b1e', '#8a4b2a', '#34495e', '#d1478f', '#2e7d32'];

/* The show's name and this edition's subtitle, in one place. With no name set, the title falls back to the size of the wall. */
const BRAND = { name: 'کدوم در؟', sub: 'مسابقه‌ی شبِ کریسمس' };
const brandName = wall => BRAND.name || fa(wall) + ' در';
