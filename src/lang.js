/* ===== Languages =====
   The game is written in Persian. The build (lang/strings.mjs) gathers every sentence into STRINGS, one list per language, and rewrites
   the code to ask for a sentence by number: _t(12, name). A language is a file in lang/; the page carries only the complete ones.
   The language belongs to the device, not to one show: it is chosen on the first screen, remembered, and applied by loading the page again. */
const LANGKEY = 'shab24-lang';
/* A show that is on this device keeps the language it was started in: what its opened doors say and the words it plays with are in it.
   A show saved before the game had languages carries none, and is Persian. A phone's own page never shows a show, so it never asks. */
function showLang() {
  try {
    if (/^#(join|dealer)$/.test(location.hash || '')) return null;
    const d = JSON.parse(localStorage.getItem('shab24-draft-v2') || 'null');
    const s = JSON.parse(localStorage.getItem(d && d.rehearsal ? 'shab24-rehearsal-v3' : 'shab24-live-v3') || 'null');
    const l = s && s.v === 3 && Array.isArray(s.players) && s.players.length ? s.lang || 'fa' : null;
    return l && STRINGS[l] ? l : null;
  } catch (e) { return null; }
}
/* The language of this device when no show is on it: what the address asks for (…/?lang=en, for a link; it changes nothing that is
   remembered), then what was chosen here with the switch, then the language the names and settings on this device were last typed in
   (Persian, if they were typed before the game had languages), then what the browser speaks, and English for everyone else. */
function deviceLang() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (q && STRINGS[q]) return q; } catch (e) { /* no address to read */ }
  try {
    const v = localStorage.getItem(LANGKEY);
    if (v && STRINGS[v]) return v;
    const d = JSON.parse(localStorage.getItem('shab24-draft-v2') || localStorage.getItem('shab24-draft-v1') || 'null');
    if (d) return d.lang && STRINGS[d.lang] ? d.lang : 'fa';
    for (const k of ['shab24-live-v3', 'shab24-rehearsal-v3']) { const s = JSON.parse(localStorage.getItem(k) || 'null'); if (s) return s.lang && STRINGS[s.lang] ? s.lang : 'fa'; }
  } catch (e) { /* no storage */ }
  if (!STRINGS.en) return 'fa';
  const speaks = ((typeof navigator !== 'undefined' && navigator.language) || '').toLowerCase().split('-')[0];
  return STRINGS[speaks] ? speaks : 'en';
}
const LANG = typeof FORCE_LANG === 'string' && STRINGS[FORCE_LANG] ? FORCE_LANG : showLang() || deviceLang();
const RTL = LANGS[LANG].dir === 'rtl';
if (typeof document !== 'undefined' && document.documentElement) { document.documentElement.lang = LANG; document.documentElement.dir = LANGS[LANG].dir; }
/* A Persian sentence may end in a note, 'برگرد⟦undo⟧', that tells two uses of the same words apart for other languages. It is never shown. */
const TEXT = LANG === 'fa' ? STRINGS.fa.map(s => s.replace(/⟦[^⟦⟧]+⟧$/, '')) : STRINGS[LANG];
const numberIn = v => Number(String(v).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^0-9.-]/g, ''));
/* One sentence, in the language of the night. {0} takes a value; {0|star|stars} takes the first word when value 0 is one, else the second. */
function _t(id) {
  const s = TEXT[id];
  if (s.indexOf('{') < 0 && s.indexOf('}') < 0) return s;
  const a = arguments;
  return s.replace(/\{\{|\}\}|\{(\d+)(?:\|([^|}]*)\|([^}]*))?\}/g, (m, k, one, many) => m === '{{' ? '{' : m === '}}' ? '}' : one == null ? a[+k + 1] : (numberIn(a[+k + 1]) === 1 ? one : many));
}
function setLang(code) {
  if (!STRINGS[code] || code === LANG) return;
  try { localStorage.setItem(LANGKEY, code); } catch (e) { return; }
  location.reload();
}
/* The page is in one language from the moment it loads. When what is on it changes (the other save is opened, or a show is cleared
   and the first screen comes back) and that calls for the other language, the page loads again and comes back in it. */
function relang() {
  if (typeof FORCE_LANG === 'string' || (showLang() || deviceLang()) === LANG) return false;
  location.reload(); return true;
}
